#!/usr/bin/env node
/* shots.mjs — صور لكل شاشة على مقاس 320 و390 */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).reduce((a, c, i, arr) => { if (c.startsWith('--')) a.push([c.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']); return a; }, []));
const URL0 = A.url || 'https://selim-group.pages.dev/';
const W = (A.widths || '320,390').split(',').map(Number);
const SHOTS = A.shots || '/tmp/shots';
const PW = A.pwfile ? readFileSync(A.pwfile, 'utf8').trim() : '';
mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const proc = spawn(bin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'sh-'))}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; proc.stderr.on('data', c => { b += c; const m = b.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); }); setTimeout(() => rej(new Error('chrome timeout')), 20000); });
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } };
const send = (method, params = {}, sessionId) => { const i = ++id; const p = { id: i, method, params }; if (sessionId) p.sessionId = sessionId; ws.send(JSON.stringify(p)); return new Promise((res, rej) => pend.set(i, { resolve: res, reject: rej })); };
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, s); await send('Runtime.enable', {}, s); await send('Network.enable', {}, s);
const ev = async (x, awaitP) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: !!awaitP }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, s);
await send('Page.navigate', { url: URL0 }, s); await sleep(1800);
await ev(`(()=>{const i=document.querySelector('#p');if(!i)return 0;i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 1})()`);
await sleep(3200);
const report = [];
for (const w of W) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: w < 360 ? 660 : 844, deviceScaleFactor: 2, mobile: true }, s);
  await send('Page.navigate', { url: URL0 }, s); await sleep(3000);
  for (const tab of ['home', 'team', 'tasks', 'outputs', 'reports', 'meetings']) {
    await ev(`document.querySelector('.tab[data-tab="${tab}"]').click()`);
    await sleep(700);
    const info = await ev(`({h:document.documentElement.scrollHeight, w:document.documentElement.scrollWidth, vw:document.documentElement.clientWidth, chars:document.body.innerText.length})`);
    // scroll top
    await ev('window.scrollTo(0,0)');
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(info.h, 2600), scale: 1 } }, s);
    const p = join(SHOTS, `${tab}-${w}.png`);
    writeFileSync(p, Buffer.from(shot.data, 'base64'));
    report.push({ tab, w, ...info, shot: p });
  }
}
// الصندوق والمحادثة
await ev(`document.getElementById('btn-inbox').click()`); await sleep(1500);
{
  const info = await ev(`({vw:document.documentElement.clientWidth, sw:document.documentElement.scrollWidth, chars:document.body.innerText.length})`);
  const shot = await send('Page.captureScreenshot', { format: 'png' }, s);
  writeFileSync(join(SHOTS, 'live-inbox-390.png'), Buffer.from(shot.data, 'base64'));
  report.push({ tab: 'inbox', w: 390, ...info });
  await ev(`(()=>{const n=document.querySelector('[data-thread]'); if(n) n.click(); return !!n})()`); await sleep(1800);
  const ci = await ev(`({vw:document.documentElement.clientWidth, sw:document.documentElement.scrollWidth, chars:document.body.innerText.length})`);
  const cs = await send('Page.captureScreenshot', { format: 'png' }, s);
  writeFileSync(join(SHOTS, 'live-chat-390.png'), Buffer.from(cs.data, 'base64'));
  report.push({ tab: 'chat', w: 390, ...ci });
}
await ev(`document.getElementById('backdrop').click()`); await sleep(300);
// شيت موظف
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, s);
await ev(`document.querySelector('.tab[data-tab="team"]').click()`); await sleep(500);
await ev(`document.querySelector('[data-role="builder"]').click()`); await sleep(600);
let shot = await send('Page.captureScreenshot', { format: 'png' }, s);
writeFileSync(join(SHOTS, 'sheet-390.png'), Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify(report, null, 1));
ws.close(); proc.kill('SIGKILL');
