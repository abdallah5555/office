#!/usr/bin/env node
/* qa.mjs — فحص التطبيق على مقاسات الموبايل + إثبات إن الإشعار وصل فعلاً */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const A = Object.fromEntries(process.argv.slice(2).reduce((acc, cur, i, arr) => {
  if (cur.startsWith('--')) acc.push([cur.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']);
  return acc;
}, []));
const URL0 = A.url || 'https://zewoo-office.pages.dev/';
const WIDTHS = (A.widths || '320,390').split(',').map(w => parseInt(w, 10)).filter(Boolean);
const SHOTS = A.shots || '/tmp/shots';
const PW = A.pwfile ? readFileSync(A.pwfile, 'utf8').trim() : '';
mkdirSync(SHOTS, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));

function launch() {
  const profile = mkdtempSync(join(tmpdir(), 'qa-'));
  const bin = process.env.CHROME_BIN || '/usr/bin/google-chrome';
  const proc = spawn(bin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
    { stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((res, rej) => {
    let buf = '';
    proc.stderr.on('data', c => {
      buf += c.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { proc.stderr.removeAllListeners('data'); res({ proc, wsUrl: m[1] }); }
    });
    proc.on('exit', c => rej(new Error('chrome exit ' + c)));
    setTimeout(() => rej(new Error('chrome timeout')), 20000);
  });
}

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); }
  static async connect(u) {
    const ws = new WebSocket(u);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws fail')); });
    const c = new CDP(ws);
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id && c.pending.has(m.id)) {
        const { resolve, reject } = c.pending.get(m.id); c.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      }
    };
    return c;
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id; const p = { id, method, params }; if (sessionId) p.sessionId = sessionId;
    this.ws.send(JSON.stringify(p));
    return new Promise((res, rej) => this.pending.set(id, { resolve: res, reject: rej }));
  }
  close() { try { this.ws.close(); } catch {} }
}

const CLIP_JS = `(() => {
  const out = [];
  for (const el of document.querySelectorAll('h1,h2,h3,p,span,div,button,a,label,input')) {
    if (el.children.length) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && el.scrollHeight <= el.clientHeight + 2)
      out.push({ text: (el.innerText || el.value || '').trim().slice(0, 50), sw: el.scrollWidth, cw: el.clientWidth });
  }
  const de = document.documentElement;
  return { clip: out, hScroll: de.scrollWidth > de.clientWidth + 1, docW: de.scrollWidth, vw: de.clientWidth, chars: document.body ? document.body.innerText.length : 0 };
})()`;

async function main() {
  const { proc, wsUrl } = await launch();
  const cdp = await CDP.connect(wsUrl);
  const out = { widths: [], push: null, errors: [] };
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Network.enable', {}, sessionId);

    const ev = async (expr, opts = {}) => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: !!opts.await }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || ''));
      return r.result.value;
    };
    const nav = async (url, wait = 2200) => { await cdp.send('Page.navigate', { url }, sessionId); await sleep(wait); };

    // 1) دخول
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
    await nav(URL0, 1800);
    const beforeLogin = await ev('document.title + "|" + (document.querySelector("#p") ? "gate" : "app")');
    await ev(`(()=>{const i=document.querySelector('#p');if(!i)return 'no-gate';i.value=${JSON.stringify(PW)};document.getElementById('f').requestSubmit();return 'sent';})()`);
    await sleep(3000);
    const afterLogin = await ev('document.title + "|" + (document.querySelector("#p") ? "gate" : "app")');
    const cookies = await cdp.send('Network.getCookies', { urls: [URL0] }, sessionId);
    const ck = (cookies.cookies || []).map(c => `${c.name}=${c.value}`).join('; ');
    out.login = { beforeLogin, afterLogin, hasCookie: !!ck };

    // 2) مقاسات
    for (const w of WIDTHS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: w < 360 ? 640 : 844, deviceScaleFactor: 2, mobile: true }, sessionId);
      await nav(URL0, 2600);
      await sleep(1200);
      const info = await ev(CLIP_JS);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
      const p = join(SHOTS, `home-${w}.png`);
      writeFileSync(p, Buffer.from(shot.data, 'base64'));
      out.widths.push({ width: w, chars: info.chars, hScroll: info.hScroll, docW: info.docW, vw: info.vw, clipped: info.clip.slice(0, 8), shot: p });
    }

    // 3) إشعارات: إذن + اشتراك
    const origin = new URL(URL0).origin;
    await cdp.send('Browser.grantPermissions', { origin, permissions: ['notifications'] }, sessionId).catch(e => out.errors.push('grant: ' + e.message));
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
    await nav(URL0, 2600);
    const perm = await ev('Notification.permission');
    const subJson = await ev(`(async()=>{
      const reg = await navigator.serviceWorker.ready;
      const kr = await fetch('/api/push/key'); if(!kr.ok) return 'key '+kr.status;
      const {key} = await kr.json();
      const pad='='.repeat((4-key.length%4)%4); const raw=atob((key+pad).replace(/-/g,'+').replace(/_/g,'/'));
      const u8=Uint8Array.from(raw,c=>c.charCodeAt(0));
      let sub = await reg.pushManager.getSubscription();
      if(!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:u8});
      return JSON.stringify(sub.toJSON());
    })()`, { await: true });
    out.push = { perm, subOk: subJson && subJson.startsWith('{') };
    if (!(subJson && subJson.startsWith('{'))) { out.push.error = String(subJson).slice(0, 200); }
    else {
      const sub = JSON.parse(subJson);
      out.push.endpointHost = new URL(sub.endpoint).host;
      // 4) ابعت من السيرفر
      const r = await fetch(new URL('/api/push/send', URL0), {
        method: 'POST', headers: { 'content-type': 'application/json', cookie: ck },
        body: JSON.stringify({ subscription: sub, title: 'مكتب الشركة', body: 'إشعار تجريبي — لو وصلك، الإشعارات شغالة.' })
      });
      out.push.sendStatus = r.status;
      out.push.sendBody = (await r.text()).slice(0, 200);
      await sleep(5000);
      // 5) اتأكد إن الإشعار وصل: من الـservice worker نفسه
      const tg = await cdp.send('Target.getTargets');
      const sw = (tg.targetInfos || []).find(t => t.type === 'service_worker');
      let swNotifs = null;
      if (sw) {
        const att = await cdp.send('Target.attachToTarget', { targetId: sw.targetId, flatten: true });
        const sid = att.sessionId;
        await cdp.send('Runtime.enable', {}, sid);
        const r2 = await cdp.send('Runtime.evaluate', { expression: 'self.registration.getNotifications().then(l=>JSON.stringify(l.map(n=>({title:n.title,body:n.body}))))', awaitPromise: true, returnByValue: true }, sid);
        swNotifs = r2.result && r2.result.value;
      }
      out.push.swTarget = !!sw;
      out.push.notifications = swNotifs;
      // 6) وكمان من الصفحة (postMessage)
      const pageSaw = await ev('JSON.stringify(window.__lastPush||null)');
      out.push.pageSaw = pageSaw;
    }
    console.log(JSON.stringify(out, null, 1));
  } finally {
    cdp.close(); proc.kill('SIGKILL');
  }
}
main().catch(e => { console.error('QA FAIL', e.message); process.exit(1); });
