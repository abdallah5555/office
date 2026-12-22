#!/usr/bin/env node
/* verify.mjs — أول شاشة على 320/390 + شيت الإشعارات + فحص المانيفست */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).reduce((a,c,i,arr)=>{if(c.startsWith('--'))a.push([c.slice(2),arr[i+1]&&!arr[i+1].startsWith('--')?arr[i+1]:'true']);return a;},[]));
const URL0 = A.url || 'https://zewoo-office.pages.dev/';
const PW = A.pwfile ? readFileSync(A.pwfile,'utf8').trim() : '';
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const proc = spawn(process.env.CHROME_BIN||'/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-port=0',`--user-data-dir=${mkdtempSync(join(tmpdir(),'vf-'))}`,'about:blank'],{stdio:['ignore','pipe','pipe']});
const wsUrl = await new Promise((res,rej)=>{let b='';proc.stderr.on('data',c=>{b+=c;const m=b.match(/DevTools listening on (ws:\/\/\S+)/);if(m)res(m[1]);});setTimeout(()=>rej(new Error('timeout')),20000);});
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let id=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}};
const send=(method,params={},sid)=>{const i=++id;const p={id:i,method,params};if(sid)p.sessionId=sid;ws.send(JSON.stringify(p));return new Promise((res,rej)=>pend.set(i,{resolve:res,reject:rej}));};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});
await send('Page.enable',{},s);await send('Runtime.enable',{},s);await send('Network.enable',{},s);
const ev=async(x,a)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:!!a},s);if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value;};
const out={};
// البوابة على 320 قبل الدخول
await send('Emulation.setDeviceMetricsOverride',{width:320,height:640,deviceScaleFactor:2,mobile:true},s);
await send('Page.navigate',{url:URL0},s); await sleep(1600);
let gshot=await send('Page.captureScreenshot',{format:'png'},s);
writeFileSync('/tmp/shots/gate-320.png',Buffer.from(gshot.data,'base64'));
out.gate=await ev(`({chars:document.body.innerText.length,logo:(document.querySelector('.logo')||{}).naturalWidth||0})`);
for (const w of [320,390]) {
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:w<360?640:844,deviceScaleFactor:2,mobile:true},s);
  await send('Page.navigate',{url:URL0},s); await sleep(1700);
  await ev(`(()=>{const i=document.querySelector('#p');if(!i)return 0;i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 1})()`);
  await sleep(3200);
  let shot=await send('Page.captureScreenshot',{format:'png'},s);
  writeFileSync(`/tmp/shots/first-${w}.png`,Buffer.from(shot.data,'base64'));
  out['first'+w]=await ev(`(()=>{const t=document.querySelector('.tabbar').getBoundingClientRect();const b=document.querySelector('.bar').getBoundingClientRect();const cards=[...document.querySelectorAll('.card')].slice(0,2).map(c=>Math.round(c.getBoundingClientRect().width));return {tabTop:Math.round(t.top),tabH:Math.round(t.height),barH:Math.round(b.height),innerH:innerHeight,cardW:cards}})()`);
  // شيت الإشعارات
  await ev(`document.getElementById('btn-bell').click()`); await sleep(600);
  shot=await send('Page.captureScreenshot',{format:'png'},s);
  writeFileSync(`/tmp/shots/notif-${w}.png`,Buffer.from(shot.data,'base64'));
  out['notif'+w]=await ev(`(()=>{const sh=document.querySelector('#sheet').getBoundingClientRect();return {top:Math.round(sh.top),h:Math.round(sh.height),hidden:document.querySelector('#sheet').hidden}})()`);
  await ev(`document.getElementById('backdrop').click()`); await sleep(300);
}
let inst=null; try{ inst=await send('Page.getInstallabilityErrors',{},s); }catch(e){ inst={error:e.message}; }
out.installability=inst;
const man=await send('Page.getAppManifest',{},s);
out.manifest={url:man.url,errors:(man.errors||[]).map(e=>e.message||e),hasManifest:!!man.data};
out.sw=await ev(`(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?{scope:r.scope,active:!!r.active}:null})()`,true);
out.display=await ev(`matchMedia('(display-mode: standalone)').matches`);
console.log(JSON.stringify(out,null,1));
ws.close();proc.kill('SIGKILL');
