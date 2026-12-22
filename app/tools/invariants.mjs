#!/usr/bin/env node
/* invariants.mjs — فحص آلي لأرقام المبنى: مجموع موظفين الأقسام لازم يساوي عدد الموظفين الكلي،
   وكل قسم لازم يعرض عدد أدواره الحقيقي. بيشتغل على اللايف أو المحلي.
   node tools/invariants.mjs --url https://selim-group.pages.dev/ --pwfile /path/pw */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const A = Object.fromEntries(process.argv.slice(2).reduce((a, c, i, arr) => { if (c.startsWith('--')) a.push([c.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']); return a; }, []));
const URL0 = A.url || 'https://selim-group.pages.dev/';
const PW = A.pwfile ? readFileSync(A.pwfile, 'utf8').trim() : '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const proc = spawn(process.env.CHROME_BIN || '/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'iv-'))}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; proc.stderr.on('data', c => { b += c; const m = b.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); }); setTimeout(() => rej(new Error('chrome timeout')), 20000); });
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}, sid) => { const i = ++id; const p = { id: i, method, params }; if (sid) p.sessionId = sid; ws.send(JSON.stringify(p)); return new Promise((res, rej) => pend.set(i, { resolve: res, reject: rej })); };
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, s); await send('Runtime.enable', {}, s);
const ev = async (x, a) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: !!a }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result.value; };

await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 660, deviceScaleFactor: 2, mobile: true }, s);
await send('Page.navigate', { url: URL0 }, s); await sleep(1800);
if (PW) { await ev(`(()=>{const i=document.querySelector('#p');if(!i)return 0;i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 1})()`); await sleep(3200); }

const res = await ev(`fetch('/api/data',{cache:'no-store'}).then(r=>r.json()).then(j=>{
  const st=j.state||{};
  const deps=st.departments||[];
  const roleIds=Object.keys(st.roles||{});
  const ar=n=>parseInt(String(n).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9]/g,''),10);
  const deptOf=id=>{const by=deps.find(d=>d&&((d.members||[]).includes(id)||d.head===id)); return by?by.id:null};
  const counts={};
  const unknown=[];
  roleIds.forEach(id=>{const d=deptOf(id); if(d===null){unknown.push(id)} else {counts[d]=(counts[d]||0)+1}});
  // أرقام المبنى من الشاشة
  const rows=[...document.querySelectorAll('.bf')].map(n=>({
    dept:(n.querySelector('.bf-nm')||{}).textContent||'',
    shown:ar((n.querySelector('.bf-n b')||n.querySelector('.bf-n')||{}).textContent||'0')
  }));
  const strip=[...document.querySelectorAll('.ns')].map(n=>({n:ar((n.querySelector('b')||{}).textContent||'0'), label:(n.querySelector('span')||{}).textContent||''}));
  const totalShown=(strip.find(x=>x.label.includes('موظف'))||{}).n;
  const hallCounts=[...document.querySelectorAll('.hall')].map(n=>({dept:n.getAttribute('data-dept'), shown:ar(((n.querySelector('.hp-count')||{}).textContent||'0'))}));
  const sumRows=rows.reduce((a,b)=>a+b.shown,0);
  return {roles:roleIds.length, depts:deps.length, counts, unknown, rows, totalShown, sumRows, hallCounts,
    expected:Object.fromEntries(deps.map(d=>[d.name,(d.members||[]).length]))};
})`, true);

const fails = [];
if (res.sumRows !== res.roles) fails.push(`مجموع سطور المبنى ${res.sumRows} ≠ عدد الموظفين ${res.roles}`);
if (res.totalShown !== res.roles) fails.push(`رقم الإحصاء ${res.totalShown} ≠ عدد الموظفين ${res.roles}`);
if (res.unknown.length) fails.push(`أدوار من غير قسم: ${res.unknown.join(',')}`);
res.rows.forEach(r => {
  const exp = res.expected[r.dept];
  if (exp === undefined) fails.push(`قسم في المبنى مش في الداتا: ${r.dept}`);
  else if (r.shown !== exp) fails.push(`${r.dept}: معروض ${r.shown} والمتوقع ${exp}`);
});
res.hallCounts.forEach(h => {
  const exp = res.counts[h.dept];
  if (h.shown !== exp) fails.push(`قاعة ${h.dept}: معروض ${h.shown} والمتوقع ${exp}`);
});
const sumCounts = Object.values(res.counts).reduce((a, b) => a + b, 0);
if (sumCounts !== res.roles) fails.push(`مجموع الأقسام ${sumCounts} ≠ ${res.roles}`);
console.log(JSON.stringify({ ok: !fails.length, fails, data: res }, null, 1));
ws.close(); proc.kill('SIGKILL');
if (fails.length) process.exitCode = 1;
