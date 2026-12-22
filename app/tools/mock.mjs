#!/usr/bin/env node
/* mock.mjs — يعرض تبويب الفريق باسم قسم معدّل من غير ما نلمس بيانات المكتب الحقيقية */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const A=Object.fromEntries(process.argv.slice(2).reduce((a,c,i,arr)=>{if(c.startsWith('--'))a.push([c.slice(2),arr[i+1]&&!arr[i+1].startsWith('--')?arr[i+1]:'true']);return a;},[]));
const URL0=A.url||'https://selim-group.pages.dev/';
const PW=readFileSync(A.pwfile,'utf8').trim();
const D='/workspace/office-app/app/public/data/';
const state=JSON.parse(readFileSync(D+'state.json','utf8'));
state.departments.forEach(d=>{ if(d.id==='zewoo') d.name=A.name||'قسم التطوير'; });
const payload=JSON.stringify({
  state, backlog:JSON.parse(readFileSync(D+'backlog.json','utf8')),
  issues:JSON.parse(readFileSync(D+'issues.json','utf8')),
  decisions:readFileSync(D+'decisions.md','utf8'), source:'mock', fetched_at:new Date().toISOString()
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const proc=spawn(process.env.CHROME_BIN||'/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars','--remote-debugging-port=0',`--user-data-dir=${mkdtempSync(join(tmpdir(),'mk-'))}`,'about:blank'],{stdio:['ignore','pipe','pipe']});
const wsUrl=await new Promise((res,rej)=>{let b='';proc.stderr.on('data',c=>{b+=c;const m=b.match(/DevTools listening on (ws:\/\/\S+)/);if(m)res(m[1]);});setTimeout(()=>rej(new Error('timeout')),20000);});
const ws=new WebSocket(wsUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let id=0;const pend=new Map();
const send=(me,pa={},sid)=>{const i=++id;const p={id:i,method:me,params:pa};if(sid)p.sessionId=sid;ws.send(JSON.stringify(p));return new Promise((res,rej)=>pend.set(i,{resolve:res,reject:rej}));};
ws.onmessage=async e=>{
  const m=JSON.parse(e.data);
  if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);return;}
  if(m.method==='Fetch.requestPaused'){
    const {requestId}=m.params;
    await send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'content-type',value:'application/json; charset=utf-8'},{name:'cache-control',value:'no-store'}],body:Buffer.from(payload).toString('base64')},m.sessionId);
  }
};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});
await send('Page.enable',{},s);await send('Runtime.enable',{},s);await send('Network.enable',{},s);
const ev=async(x,a)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:!!a},s);return r.result&&r.result.value;};
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true},s);
await send('Page.navigate',{url:URL0},s);await sleep(1700);
await ev(`(()=>{const i=document.querySelector('#p');if(i){i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 1}return 0})()`);
await sleep(3000);
await send('Fetch.enable',{patterns:[{urlPattern:'*/api/data*'}]},s);
const out={};
for(const w of [320,390]){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:w<360?660:844,deviceScaleFactor:2,mobile:true},s);
  await send('Page.reload',{},s);await sleep(3200);
  await ev(`document.querySelector('.tab[data-tab="team"]').click()`);await sleep(800);
  out['w'+w]=await ev(`(()=>{
    const txt=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/قسم|زيو|تطوير/.test(e.innerText||'')).map(e=>e.innerText.trim());
    const hit=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&(e.innerText||'').trim()===${JSON.stringify(A.name||'قسم التطوير')});
    if(hit) hit.scrollIntoView({block:'center'});
    return {vw:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,found:!!hit,txt:txt.slice(0,8)};
  })()`);
  await sleep(600);
  const shot=await send('Page.captureScreenshot',{format:'png'},s);
  writeFileSync(`/tmp/shots/mock-team-${w}.png`,Buffer.from(shot.data,'base64'));
}
console.log(JSON.stringify(out,null,1));
ws.close();proc.kill('SIGKILL');
