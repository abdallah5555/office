/* localqa.mjs — سيرفر محلي + صور لكل تاب، في عملية واحدة (من غير نشر) */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const A = Object.fromEntries(process.argv.slice(2).reduce((a, c, i, arr) => { if (c.startsWith('--')) a.push([c.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']); return a; }, []));
const ROOT = A.root || '/workspace/office-app/app/dist';
const PORT = Number(A.port || 8787);
const WIDTHS = (A.widths || '320,390').split(',').map(Number);
const TABS = (A.tabs || 'home,team,tasks,outputs,reports,meetings').split(',');
const SHOTS = A.shots || '/tmp/shots';
mkdirSync(SHOTS, { recursive: true });
const RAW = 'https://raw.githubusercontent.com/abdallah5555/office/main/';
const OFFICE = 'https://office-7q2m.pages.dev';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

/* نفس منطق /api/data: raw ممكن يرجّع نسخة قديمة، فبنجيب من كذا مصدر وناخد الأحَدث */
const SRCS = [
  { id: 'raw', u: f => RAW + f },
  { id: 'jsdelivr', u: f => `https://cdn.jsdelivr.net/gh/abdallah5555/office@main/${f}` },
  { id: 'githack', u: f => `https://raw.githack.com/abdallah5555/office/main/${f}` }
];
async function freshest(f) {
  const tries = SRCS.map(s => fetch(s.u(f), { headers: { 'cache-control': 'no-cache' } })
    .then(r => r.ok ? r.text() : Promise.reject(new Error(s.id + ' ' + r.status)))
    .then(t => ({ t, id: s.id })));
  const res = await Promise.allSettled(tries);
  const ok = res.filter(r => r.status === 'fulfilled').map(r => r.value);
  if (!ok.length) throw new Error('no source');
  const score = x => { try { const j = JSON.parse(x.t); return [Date.parse(j.updated_at || 0) || 0, x.t.length]; } catch (_) { return [0, x.t.length]; } };
  ok.sort((a, b) => { const [aa, al] = score(a), [ba, bl] = score(b); return (ba - aa) || (bl - al); });
  return ok[0].t;
}
async function liveData() {
  const out = {}; const files = { state: 'state.json', backlog: 'backlog.json', issues: 'issues.json', decisions: 'decisions.md' };
  for (const [k, f] of Object.entries(files)) {
    try { const t = await freshest(f); out[k] = f.endsWith('.json') ? JSON.parse(t) : t; }
    catch (_) { const t = await readFile(join(ROOT, 'data', f), 'utf8'); out[k] = f.endsWith('.json') ? JSON.parse(t) : t; }
  }
  out.source = 'live'; out.source_updated_at = out.state && out.state.updated_at; out.fetched_at = new Date().toISOString();
  return out;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/data') { const d = await liveData(); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(d)); return; }
  if (url.pathname.startsWith('/api/inbox') && A['mock-inbox']) {
    const now = Date.now();
    const threads = [
      { thread: 'agent-01M99J1TVSAVAQ7FAHQZ1QDGWK', last_at: new Date(now - 4 * 60000).toISOString(), last_from: 'employee', last_text: 'الشاشتين خلصوا، وباقي شاشة الدفع.', unread_owner: 2, unread_employee: 0, total: 5 },
      { thread: 'agent-01MABHN8ADJMSTHDC1J0AJ31GJ', last_at: new Date(now - 95 * 60000).toISOString(), last_from: 'owner', last_text: 'راجع قرار سقف الكاش قبل ما البنّاء ينفذ.', unread_owner: 0, unread_employee: 1, total: 3 }
    ];
    const messages = [
      { id: 'm1', from: 'owner', text: 'عايز الشاشات الثلاثة تخلص النهاردة قبل الضهر.', ts: new Date(now - 40 * 60000).toISOString(), status: 'answered', by: 'عبدالله' },
      { id: 'm2', from: 'employee', text: 'تمام. بدأت بشاشة الطلب وشاشة المحل، وبعدها شاشة الدفع.', ts: new Date(now - 32 * 60000).toISOString(), status: 'answered', by: 'البنّاء' },
      { id: 'm3', from: 'employee', text: 'الشاشتين خلصوا، وباقي شاشة الدفع.', ts: new Date(now - 4 * 60000).toISOString(), status: 'new', by: 'البنّاء' }
    ];
    const u = new URL(req.url, 'http://x');
    const body = u.searchParams.get('thread') ? { ok: true, messages } : { ok: true, v: 1, threads };
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body)); return;
  }
  if (url.pathname.startsWith('/api/inbox')) {
    try {
      const target = OFFICE + '/api/inbox' + (url.search || '');
      const r = await fetch(target, { method: req.method, headers: { 'content-type': 'application/json' }, body: req.method === 'POST' ? await new Promise(rs => { let b = ''; req.on('data', c => b += c); req.on('end', () => rs(b)); }) : undefined });
      const t = await r.text();
      res.writeHead(r.status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(t);
    } catch (e) { res.writeHead(503); res.end(JSON.stringify({ error: String(e.message) })); }
    return;
  }
  const p = url.pathname === '/' ? '/index.html' : url.pathname;
  try { const f = join(ROOT, decodeURIComponent(p)); const s = await stat(f); if (!s.isFile()) throw 0;
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(await readFile(f));
  } catch (_) { res.writeHead(200, { 'content-type': TYPES['.html'] }); res.end(await readFile(join(ROOT, 'index.html'))); }
});
await new Promise(r => server.listen(PORT, r));
const base = `http://localhost:${PORT}/`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const proc = spawn(process.env.CHROME_BIN || '/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'lq-'))}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; proc.stderr.on('data', c => { b += c; const m = b.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); }); setTimeout(() => rej(new Error('chrome timeout')), 20000); });
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || '').slice(0, 120)); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERR ' + (m.params.args[0]?.value || '').slice(0, 120)); };
const send = (me, pa = {}, sid) => { const i = ++id; const p = { id: i, method: me, params: pa }; if (sid) p.sessionId = sid; ws.send(JSON.stringify(p)); return new Promise((res, rej) => pend.set(i, { resolve: res, reject: rej })); };
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, s); await send('Runtime.enable', {}, s);
const ev = async (x, a) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: !!a }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result && r.result.value; };
const out = [];
for (const w of WIDTHS) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: w < 360 ? 660 : 844, deviceScaleFactor: 2, mobile: true }, s);
  await send('Page.navigate', { url: base }, s); await sleep(2500);
  for (const t of TABS) {
    await ev(`document.querySelector('.tab[data-tab="${t}"]') && document.querySelector('.tab[data-tab="${t}"]').click()`);
    await sleep(500);
    const info = await ev(`({vw:document.documentElement.clientWidth, sw:document.documentElement.scrollWidth, h:document.documentElement.scrollHeight, chars:document.body.innerText.length, head:document.body.innerText.slice(0,90).replace(/\\n/g,' | ')})`);
    await ev('window.scrollTo(0,0)');
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(info.h, 3200), scale: 1 } }, s);
    const p = join(SHOTS, `lq-${t}-${w}.png`);
    writeFileSync(p, Buffer.from(shot.data, 'base64'));
    const full = A.text ? await ev(`document.body.innerText`) : null;
    out.push({ tab: t, w, ...info, shot: p, ...(full ? { full } : {}) });
  }
}
// الصندوق والمحادثة
if (A.inbox) {
  for (const w of WIDTHS) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: w < 360 ? 660 : 844, deviceScaleFactor: 2, mobile: true }, s);
    await send('Page.navigate', { url: base }, s); await sleep(2600);
    const clickRes = await ev(`(()=>{try{const b=document.getElementById('btn-inbox'); if(!b) return 'no-button'; b.click(); return 'clicked'}catch(e){return 'ERR '+e.message}})()`);
    await sleep(1200);
    const info = await ev(`({vw:document.documentElement.clientWidth, sw:document.documentElement.scrollWidth, chars:document.body.innerText.length, text:document.body.innerText.slice(0,160).replaceAll(String.fromCharCode(10),' | ')})`);
    let shot = await send('Page.captureScreenshot', { format: 'png' }, s);
    writeFileSync(join(SHOTS, `lq-inbox-${w}.png`), Buffer.from(shot.data, 'base64'));
    out.push({ tab: 'inbox', w, clickRes, ...info, shot: join(SHOTS, `lq-inbox-${w}.png`) });
    const opened = await ev(`(()=>{const n=document.querySelector('[data-thread]'); if(!n) return 'no-threads'; n.click(); return 'ok'})()`);
    await sleep(1600);
    const cinfo = await ev(`({vw:document.documentElement.clientWidth, sw:document.documentElement.scrollWidth, chars:document.body.innerText.length, text:document.body.innerText.slice(0,160).replaceAll(String.fromCharCode(10),' | ')})`);
    shot = await send('Page.captureScreenshot', { format: 'png' }, s);
    writeFileSync(join(SHOTS, `lq-chat-${w}.png`), Buffer.from(shot.data, 'base64'));
    out.push({ tab: 'chat', w, opened, ...cinfo, shot: join(SHOTS, `lq-chat-${w}.png`) });
  }
}
if (A.rolesheet) {
  await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 660, deviceScaleFactor: 2, mobile: true }, s);
  await send('Page.navigate', { url: base }, s); await sleep(2500);
  await ev(`document.querySelector('.tab[data-tab="team"]').click()`); await sleep(600);
  const r = await ev(`(()=>{const n=document.querySelector('[data-role]'); if(!n) return 'no-role'; n.click(); return 'clicked'})()`);
  await sleep(900);
  const has = await ev(`!!document.getElementById('chat-open')`);
  let shot = await send('Page.captureScreenshot', { format: 'png' }, s);
  writeFileSync(join(SHOTS, 'lq-rolesheet-320.png'), Buffer.from(shot.data, 'base64'));
  out.push({ tab: 'rolesheet', w: 320, click: r, chatButton: has, shot: join(SHOTS, 'lq-rolesheet-320.png') });
}
console.log(JSON.stringify({ shots: out, logs: logs.slice(0, 8) }, null, 1));
ws.close(); proc.kill('SIGKILL'); server.close();
process.exit(0);
