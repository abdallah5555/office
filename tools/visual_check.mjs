#!/usr/bin/env node
/**
 * visual_check.mjs — فحص بصري للنص المقطوع، بيثبت إنه شاف الصفحة اللي المفروض يفحصها.
 *
 * node visual_check.mjs --url https://… --widths 320,390 [--storage-state s.json] [--min-chars 200]
 *
 * كود الخروج:
 *   0  الصفحة اتفحصت ومفيش نص مقطوع
 *   1  اتفحصت وفيه نص مقطوع
 *   2  ماقدرتش أفحص: اتحوّلت لصفحة تانية، أو الصفحة فاضية، أو المتصفح ماردّش
 *
 * بيشتغل من غير أي مكتبة: Chrome على CDP عن طريق WebSocket المدمج في Node 22.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = Object.fromEntries(
    process.argv.slice(2).reduce((acc, cur, i, arr) => {
        if (cur.startsWith('--')) acc.push([cur.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']);
        return acc;
    }, [])
);

const url = args.url;
const widths = (args.widths || '320,390').split(',').map((w) => parseInt(w.trim(), 10)).filter(Boolean);
const minChars = parseInt(args['min-chars'] || '200', 10);
const storageState = args['storage-state'] ? JSON.parse(readFileSync(args['storage-state'], 'utf8')) : null;

if (!url) {
    console.error('لازم --url');
    process.exit(2);
}

const CLIP_JS = `(() => {
  const out = [];
  for (const el of document.querySelectorAll('h1,h2,h3,p,span,div,button,a,label,input,textarea')) {
    if (el.children.length) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && el.scrollHeight <= el.clientHeight + 2) {
      out.push({ text: (el.innerText || el.value || '').trim().slice(0, 60), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, direction: cs.direction });
    }
  }
  return out;
})()`;

const INFO_JS = `({ url: location.href, title: document.title, chars: document.body ? document.body.innerText.length : 0 })`;

function launchChrome() {
    const profile = mkdtempSync(join(tmpdir(), 'vcheck-'));
    const bin = process.env.CHROME_BIN || 'google-chrome-stable';
    const proc = spawn(bin, [
        '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
        '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
    ], { stdio: ['ignore', 'pipe', 'pipe'] });

    return new Promise((resolve, reject) => {
        let buf = '';
        const onData = (chunk) => {
            buf += chunk.toString();
            const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
            if (m) {
                proc.stderr.off('data', onData);
                resolve({ proc, wsUrl: m[1] });
            }
        };
        proc.stderr.on('data', onData);
        proc.on('exit', (code) => reject(new Error(`chrome خرج بكود ${code}`)));
        setTimeout(() => reject(new Error('chrome مفتحش في ٢٠ ثانية')), 20000);
    });
}

class CDP {
    constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; }
    static async connect(wsUrl) {
        const ws = new WebSocket(wsUrl);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('فشل الاتصال بالمتصفح')); });
        const cdp = new CDP(ws);
        ws.onmessage = (ev) => {
            const msg = JSON.parse(ev.data);
            if (msg.id && cdp.pending.has(msg.id)) {
                const { resolve, reject } = cdp.pending.get(msg.id);
                cdp.pending.delete(msg.id);
                msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
            } else if (msg.method) {
                cdp.events.push(msg);
            }
        };
        return cdp;
    }
    send(method, params = {}, sessionId) {
        const id = ++this.id;
        const payload = { id, method, params };
        if (sessionId) payload.sessionId = sessionId;
        this.ws.send(JSON.stringify(payload));
        return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    }
    close() { try { this.ws.close(); } catch {} }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
    const { proc, wsUrl } = await launchChrome();
    const cdp = await CDP.connect(wsUrl);
    let failed = 0;

    try {
        const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
        const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
        await cdp.send('Page.enable', {}, sessionId);
        await cdp.send('Runtime.enable', {}, sessionId);
        await cdp.send('Network.enable', {}, sessionId);

        if (storageState) {
            for (const c of storageState.cookies || []) {
                try { await cdp.send('Network.setCookie', c, sessionId); } catch {}
            }
            if (storageState.origins) {
                for (const o of storageState.origins) {
                    await cdp.send('Page.navigate', { url: o.origin + '/' }, sessionId);
                    await sleep(2500);
                    for (const item of o.localStorage || []) {
                        await cdp.send('Runtime.evaluate', {
                            expression: `try{localStorage.setItem(${JSON.stringify(item.name)}, ${JSON.stringify(item.value)})}catch(e){}`,
                        }, sessionId).catch(() => {});
                    }
                }
            }
        }

        for (const width of widths) {
            await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 }, sessionId);
            await cdp.send('Page.navigate', { url }, sessionId);

            // استنى: ١.٥ ثانية الأول (التطبيق بيعمل hydrate)، وبعدين طول النص يفضل ثابت ٣ قراءات
            await sleep(1500);
            let lastLen = -1, stable = 0, info = null;
            for (let i = 0; i < 40; i++) {
                await sleep(300);
                const res = await cdp.send('Runtime.evaluate', { expression: INFO_JS, returnByValue: true }, sessionId).catch(() => null);
                info = res && res.result && res.result.value ? res.result.value : info;
                const len = info ? info.chars : 0;
                if (len >= minChars && len === lastLen) { stable++; if (stable >= 3) break; } else { stable = 0; }
                lastLen = len;
            }

            const finalUrl = info ? info.url : '';
            const norm = (u) => u.replace(/#.*$/, '').replace(/\/$/, '');
            if (!finalUrl || norm(finalUrl) !== norm(url)) {
                console.log(`FAIL  ${width}px  اتحوّلت الصفحة: طلبت ${url} ووصلت ${finalUrl || 'ولا حاجة'}`);
                console.log('      التحويل مش نجاح. الفحص اتوقف لأنه ماشافش الصفحة اللي المفروض يفحصها.');
                failed = Math.max(failed, 2);
                continue;
            }
            if (!info || info.chars < minChars) {
                console.log(`FAIL  ${width}px  الصفحة شبه فاضية: ${info ? info.chars : 0} حرف (الحد ${minChars})`);
                console.log('      «مفيش عيب» و«ماشفتش» حاجتين مختلفتين.');
                failed = Math.max(failed, 2);
                continue;
            }

            const clip = await cdp.send('Runtime.evaluate', { expression: CLIP_JS, returnByValue: true }, sessionId);
            const items = (clip.result && clip.result.value) || [];
            if (items.length) {
                failed = Math.max(failed, 1);
                console.log(`FAIL  ${width}px  ${items.length} عنصر نصه مقطوع (${info.chars} حرف اتقرت)`);
                for (const it of items.slice(0, 8)) {
                    console.log(`      ✗ «${it.text}» — ${it.scrollWidth}px جوه ${it.clientWidth}px (${it.direction})`);
                }
            } else {
                console.log(`PASS  ${width}px  ${info.chars} حرف، مفيش نص مقطوع`);
            }
        }
    } finally {
        cdp.close();
        proc.kill('SIGKILL');
    }

    if (failed === 2) { console.log('\nالنتيجة: ماقدرتش أفحص (تحويل أو صفحة فاضية).'); return 2; }
    if (failed === 1) { console.log('\nالنتيجة: فيه نص مقطوع.'); return 1; }
    console.log('\nالنتيجة: الصفحة اتفحصت ومفيش نص مقطوع.');
    return 0;
}

main().then((code) => process.exit(code)).catch((e) => { console.error('FAIL  ' + e.message); process.exit(2); });
