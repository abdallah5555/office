#!/usr/bin/env node
/* livecheck.mjs — فحص الشاشات على اللايف: كل تاب على 320 و390،
   مفيش سحب أفقي، مفيش شاشة فاضية، مفيش اسم دور إنجليزي.
   node tools/livecheck.mjs --url https://selim-group.pages.dev/ --pwfile /path/pw */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const A = Object.fromEntries(process.argv.slice(2).reduce((a, c, i, arr) => { if (c.startsWith('--')) a.push([c.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']); return a; }, []));
const URL0 = A.url || 'https://selim-group.pages.dev/';
const PW = A.pwfile ? readFileSync(A.pwfile, 'utf8').trim() : '';
const TABS = (A.tabs || 'home,team,tasks,outputs,reports,meetings').split(',');
const WIDTHS = (A.widths || '320,390').split(',').map(Number);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const proc = spawn(process.env.CHROME_BIN || '/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'lc-'))}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; proc.stderr.on('data', c => { b += c; const m = b.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); }); setTimeout(() => rej(new Error('chrome timeout')), 20000); });
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}, sid) => { const i = ++id; const p = { id: i, method, params }; if (sid) p.sessionId = sid; ws.send(JSON.stringify(p)); return new Promise((res, rej) => pend.set(i, { resolve: res, reject: rej })); };
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, s); await send('Runtime.enable', {}, s);
const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result.value; };

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, s);
await send('Page.navigate', { url: URL0 }, s); await sleep(1800);
if (PW) { await ev(`(()=>{const i=document.querySelector('#p');if(!i)return 0;i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 1})()`); await sleep(3400); }

const tabs = [];
for (const w of WIDTHS) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: w < 360 ? 660 : 844, deviceScaleFactor: 2, mobile: true }, s);
  await send('Page.navigate', { url: URL0 }, s); await sleep(2600);
  for (const tab of TABS) {
    const clicked = await ev(`(()=>{const n=document.querySelector('.tab[data-tab="${tab}"]'); if(!n) return false; n.click(); return true})()`);
    await sleep(650);
    const info = await ev(`({text:document.body.innerText, sw:document.documentElement.scrollWidth, vw:document.documentElement.clientWidth})`);
    tabs.push({ tab, w, clicked, ...info });
  }
}
console.log(JSON.stringify({ url: URL0, tabs }, null, 1));
ws.close(); proc.kill('SIGKILL');
