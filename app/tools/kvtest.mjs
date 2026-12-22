#!/usr/bin/env node
/* kvtest.mjs — إثبات كامل: جهاز حقيقي يسجّل، إشعار حقيقي يوصل، واشتراك ميت يتمسح */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const A=Object.fromEntries(process.argv.slice(2).reduce((a,c,i,arr)=>{if(c.startsWith('--'))a.push([c.slice(2),arr[i+1]&&!arr[i+1].startsWith('--')?arr[i+1]:'true']);return a;},[]));
const URL0='https://zewoo-office.pages.dev/';
const PW=readFileSync(A.pwfile,'utf8').trim();
const KEY=readFileSync('/home/sandbox/.notify_key.txt','utf8').trim();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const proc=spawn(process.env.CHROME_BIN||'/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=0',`--user-data-dir=${mkdtempSync(join(tmpdir(),'kv-'))}`,'about:blank'],{stdio:['ignore','pipe','pipe']});
const wsUrl=await new Promise((res,rej)=>{let b='';proc.stderr.on('data',c=>{b+=c;const m=b.match(/DevTools listening on (ws:\/\/\S+)/);if(m)res(m[1]);});setTimeout(()=>rej(new Error('timeout')),20000);});
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let id=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}};
const send=(me,pa={},sid)=>{const i=++id;const p={id:i,method:me,params:pa};if(sid)p.sessionId=sid;ws.send(JSON.stringify(p));return new Promise((res,rej)=>pend.set(i,{resolve:res,reject:rej}));};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});
await send('Page.enable',{},s);await send('Runtime.enable',{},s);await send('Network.enable',{},s);
const ev=async(x,a)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:!!a},s);if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+' '+(r.exceptionDetails.exception?.description||''));return r.result.value;};
const out={};
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true},s);
await send('Page.navigate',{url:URL0},s);await sleep(1800);
await ev(`(()=>{const i=document.querySelector('#p');if(i){i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 1}return 0})()`);
await sleep(3200);
await send('Browser.grantPermissions',{origin:'https://zewoo-office.pages.dev',permissions:['notifications']},s).catch(e=>out.grantErr=e.message);
await send('Page.reload',{},s);await sleep(3200);
// من الواجهة نفسها: الجرس ← شغّل الإشعارات
await ev(`document.getElementById('btn-bell').click()`);await sleep(500);
out.sheetBefore=await ev(`document.querySelector('#sheet-body').innerText.slice(0,120)`);
await ev(`document.getElementById('btn-enable').click()`);
await sleep(4500);
out.subEndpoints=await ev(`(async()=>{const r=await navigator.serviceWorker.ready;const s=await r.pushManager.getSubscription();return s?{host:new URL(s.endpoint).host,len:s.endpoint.length}:null})()`,true);
out.sheetAfter=await ev(`(async()=>{document.getElementById('backdrop').click();document.getElementById('btn-bell').click();await new Promise(r=>setTimeout(r,400));return document.querySelector('#sheet-body').innerText.slice(0,160)})()`,true);
// إشعار حقيقي من السيرفر
const sendNotify=async(title,body)=>{
  const r=await fetch(URL0+'api/push/notify',{method:'POST',headers:{'content-type':'application/json','x-office-key':KEY},body:JSON.stringify({title,body,url:'/'})});
  return {status:r.status,body:(await r.text()).slice(0,300)};
};
out.notify1=await sendNotify('المكتب','إشعار حقيقي من السيرفر — لو وصلك، القناة شغالة على الجهاز.');
await sleep(5000);
const tg=await send('Target.getTargets');
const sw=(tg.targetInfos||[]).find(t=>t.type==='service_worker');
if(sw){const att=await send('Target.attachToTarget',{targetId:sw.targetId,flatten:true});const sid=att.sessionId;await send('Runtime.enable',{},sid);
  const r2=await send('Runtime.evaluate',{expression:'self.registration.getNotifications().then(l=>JSON.stringify(l.map(n=>n.title+" | "+n.body)))',awaitPromise:true,returnByValue:true},sid);
  out.swNotifications=r2.result&&r2.result.value;}
out.pageSaw=await ev(`JSON.stringify(window.__lastPush||null)`);
// إشعار تاني: لازم الاشتراك الميت يتمسح
out.notify2=await sendNotify('المكتب','تاني واحد — للتأكد إن الاشتراك الميت اتمسح.');
out.notify3=await sendNotify('المكتب','تالت واحد — العدد لازم يبقى واحد.');
console.log(JSON.stringify(out,null,1));
ws.close();proc.kill('SIGKILL');
