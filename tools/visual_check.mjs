#!/usr/bin/env node
/**
 * visual_check.mjs — فحص صفحة على عرض شاشة محدد وطباعة عيب في كل سطر.
 *
 * الاستخدام:
 *   node visual_check.mjs <url> [width] [options]
 *   node visual_check.mjs --url https://zewoo.pages.dev/offers --width 390
 *
 * الخيارات:
 *   --width N        عرض الشاشة (افتراضي 390)
 *   --height N       ارتفاع الشاشة (افتراضي 844)
 *   --settle MS      أقل وقت استنى قبل الفحص (افتراضي 1800)
 *   --timeout MS     أقصى وقت استنى لحد ما الصفحة تستقر (افتراضي 20000)
 *   --tolerance N    قد إيه الفرق بين scrollWidth و clientWidth يتحسب قطع (افتراضي 2)
 *   --click SEL      دوس على عنصر بالسلكتور قبل الفحص (يتكرر)
 *   --click-text TXT دوس على زرار نصه فيه TXT قبل الفحص (يتكرر)
 *   --wait-text TXT  استنى لحد ما النص يظهر؛ لو مظهرش الفحص يفشل بكود 2
 *   --local-storage FILE  ملف JSON فيه مفاتيح localStorage تتحط قبل التحميل (جلسة/حالة)
 *   --chrome PATH    مسار كروم (أو متغير البيئة CHROME_PATH)
 *   --json           اطبع النتيجة JSON بدل سطور
 *   --quiet          اطبع العيوب بس، من غير ملخص
 *
 * المخرج: سطر لكل عيب بالشكل  RULE<TAB>SELECTOR<TAB>TEXT
 * كود الخروج: 1 فيه عيب، 0 نضيف، 2 الفحص نفسه ما اشتغلش.
 *
 * القواعد: brand-spelling | retired-number | test-data | missing-alt | text-truncated
 *
 * محتاج مشغّل متصفح: playwright أو playwright-core أو puppeteer أو puppeteer-core
 * (بيجرّبهم بالترتيب). لو مفيش متصفح مثبّت، مرّر --chrome أو حط CHROME_PATH.
 */

import { readFileSync } from 'node:fs';

const RULES = {
    'brand-spelling': 'الاسم مكتوب «زيو دليفي» ناقص حرف',
    'retired-number': 'الرقم القديم 01110663570',
    'test-data': 'كلام أو بيانات تجريبية ظاهرة للعميل',
    'missing-alt': 'صورة من غير alt',
    'text-truncated': 'نص أو عنصر أوسع من مكانه فبيتقطع',
};

function parseArgs(argv) {
    const out = { url: '', width: 390, height: 844, settle: 1800, tolerance: 2, timeout: 20000, chrome: process.env.CHROME_PATH || '', json: false, quiet: false, clicks: [], clickTexts: [], waitText: '', localStorage: '' };
    const positional = [];
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        const next = () => argv[++i];
        if (a === '--url') out.url = next();
        else if (a === '--width') out.width = parseInt(next(), 10);
        else if (a === '--height') out.height = parseInt(next(), 10);
        else if (a === '--settle') out.settle = parseInt(next(), 10);
        else if (a === '--timeout') out.timeout = parseInt(next(), 10);
        else if (a === '--tolerance') out.tolerance = parseInt(next(), 10);
        else if (a === '--chrome') out.chrome = next();
        else if (a === '--click') out.clicks.push(next());
        else if (a === '--click-text') out.clickTexts.push(next());
        else if (a === '--wait-text') out.waitText = next();
        else if (a === '--local-storage') out.localStorage = next();
        else if (a === '--json') out.json = true;
        else if (a === '--quiet') out.quiet = true;
        else if (a === '--help' || a === '-h') out.help = true;
        else if (a.startsWith('--')) throw new Error('خيار مش معروف: ' + a);
        else positional.push(a);
    }
    if (!out.url && positional.length) out.url = positional[0];
    if (positional.length > 1 && !argv.includes('--width')) out.width = parseInt(positional[1], 10);
    if (!Number.isFinite(out.width) || out.width < 200) throw new Error('العرض لازم يكون رقم 200 أو أكتر');
    return out;
}

// الفحص نفسه — بيتنفّذ جوه الصفحة
function inspectPage(tolerance) {
    const findings = [];
    const seen = new Set();
    const push = (rule, el, text) => {
        const selector = describe(el);
        const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
        const key = rule + '|' + selector + '|' + clean;
        if (seen.has(key)) return;
        seen.add(key);
        findings.push({ rule, selector, text: clean });
    };
    const describe = (el) => {
        if (!el || el.nodeType !== 1) return '(text)';
        if (el.id) return '#' + el.id;
        const parts = [];
        let n = el;
        while (n && n.nodeType === 1 && parts.length < 4) {
            let s = n.tagName.toLowerCase();
            const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
            if (cls.length) s += '.' + cls.join('.');
            const parent = n.parentElement;
            if (parent) {
                const sameTag = Array.prototype.filter.call(parent.children, (x) => x.tagName === n.tagName);
                if (sameTag.length > 1) s += ':nth-of-type(' + (sameTag.indexOf(n) + 1) + ')';
            }
            parts.unshift(s);
            n = parent;
        }
        return parts.join(' > ');
    };
    const visible = (el) => {
        if (!el || el.nodeType !== 1) return false;
        if (el.closest('[hidden],[aria-hidden="true"]')) return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
        return el.getClientRects().length > 0;
    };
    const norm = (s) => s.replace(/\s+/g, ' ').trim();
    const BRAND = /زيو\s*دليف[\u0621-\u064A]*/g;
    const RETIRED = ['01110663570', '٠١١١٠٦٦٣٥٧٠'];
    const TEST_WORDS = /(^|[^\p{L}])(QA|test|dummy|placeholder|Lorem|TODO)([^\p{L}]|$)/iu;
    const TEST_AR = /اختبار|تجربة|للعرض/;

    // ١) فحص النصوص
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const p = node.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            const tag = p.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') return NodeFilter.FILTER_REJECT;
            if (!visible(p)) return NodeFilter.FILTER_REJECT;
            return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
    });
    let node;
    while ((node = walker.nextNode())) {
        const text = norm(node.nodeValue);
        const el = node.parentElement;
        for (const m of text.matchAll(BRAND)) {
            if (norm(m[0]) !== 'زيو دليفري') push('brand-spelling', el, text);
        }
        if (RETIRED.some((n) => text.includes(n))) push('retired-number', el, text);
        if (TEST_WORDS.test(text) || TEST_AR.test(text)) push('test-data', el, text);
    }

    // ٢) صور من غير alt (الـalt الفاضي بيتحسب صورة تزينية ومش عيب)
    document.querySelectorAll('img').forEach((img) => {
        if (!img.hasAttribute('alt') && visible(img)) push('missing-alt', img, img.currentSrc || img.src || '');
    });

    // ٣) نص مقطوع: العنصر أوسع من نفسه. الحاويات اللي بتسكرول بنفسها مش عيب.
    // بنبلّغ عن أعمق عنصر بس، عشان مايتكررش نفس القطع على كل الآباء.
    const overflowing = [];
    const overflowSet = new Set();
    document.querySelectorAll('body *').forEach((el) => {
        if (!visible(el)) return;
        const cs = getComputedStyle(el);
        if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return;
        const over = el.scrollWidth - el.clientWidth;
        if (over <= tolerance) return;
        const own = Array.prototype.filter.call(el.childNodes, (n) => n.nodeType === 3).map((n) => n.nodeValue).join(' ');
        const text = norm(own) || norm(el.innerText || '').slice(0, 120);
        if (!text) return;
        overflowing.push({ el, text });
        overflowSet.add(el);
    });
    for (const item of overflowing) {
        const hasFlaggedChild = Array.prototype.some.call(item.el.querySelectorAll('*'), (d) => overflowSet.has(d));
        if (!hasFlaggedChild) push('text-truncated', item.el, item.text);
    }

    // ٤) الصفحة نفسها أعرض من الشاشة
    const doc = document.documentElement;
    if (doc.scrollWidth - window.innerWidth > tolerance) {
        push('text-truncated', document.body, 'الصفحة أعرض من الشاشة: ' + doc.scrollWidth + ' > ' + window.innerWidth);
    }
    return findings;
}

async function loadDriver(preferredChrome) {
    const tries = ['playwright', 'playwright-core', 'puppeteer', 'puppeteer-core'];
    for (const name of tries) {
        try {
            const mod = await import(name);
            return { name, mod: mod.default || mod };
        } catch (_) { /* جرّب اللي بعده */ }
    }
    throw new Error('مفيش مشغّل متصفح. نصّب واحد: npm i playwright && npx playwright install chromium');
}

async function waitForSettled(page, opts) {
    const started = Date.now();
    let last = -1;
    let stableFor = 0;
    while (Date.now() - started < opts.timeout) {
        let len = 0;
        try {
            len = await page.evaluate(() => (document.body ? document.body.innerText.trim().length : 0));
        } catch (_) { len = 0; }
        if (len >= 120 && len === last) {
            stableFor += 400;
            if (stableFor >= 800 && Date.now() - started >= opts.settle) return;
        } else {
            stableFor = 0;
            last = len;
        }
        await new Promise((r) => setTimeout(r, 400));
    }
}

async function clickByText(page, text) {
    return page.evaluate((needle) => {
        const els = Array.from(document.querySelectorAll('button,a,[role="button"],input[type="button"]'));
        const hit = els.find((el) => (el.innerText || el.value || '').replace(/\s+/g, ' ').trim().includes(needle));
        if (!hit) return false;
        hit.click();
        return true;
    }, text);
}

async function waitForText(page, text, timeout) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
        const ok = await page.evaluate((needle) => (document.body ? document.body.innerText : '').includes(needle), text).catch(() => false);
        if (ok) return true;
        await new Promise((r) => setTimeout(r, 400));
    }
    return false;
}

async function prepare(page, opts) {
    for (const sel of opts.clicks) {
        try { await page.click(sel, { timeout: 5000 }); } catch (_) { /* اختياري */ }
        await new Promise((r) => setTimeout(r, 600));
    }
    for (const text of opts.clickTexts) {
        const hit = await clickByText(page, text).catch(() => false);
        if (!hit) console.error('تنبيه: مالقيتش زرار فيه «' + text + '»');
        await new Promise((r) => setTimeout(r, 900));
    }
    await waitForSettled(page, opts);
    if (opts.waitText) {
        const ok = await waitForText(page, opts.waitText, opts.timeout);
        if (!ok) throw new Error('الصفحة ما وصلتش للنص المتوقع «' + opts.waitText + '» خلال ' + opts.timeout + ' مللي — الفحص اتوقف بدل ما يعدّي على صفحة غلط');
        await waitForSettled(page, opts);
    }
}

function readStorageSeed(path) {
    if (!path) return null;
    const data = JSON.parse(readFileSync(path, 'utf8'));
    const out = {};
    for (const [k, v] of Object.entries(data)) out[k] = typeof v === 'string' ? v : JSON.stringify(v);
    return out;
}

async function run(opts) {
    const driver = await loadDriver(opts.chrome);
    const viewport = { width: opts.width, height: opts.height };
    const seed = readStorageSeed(opts.localStorage);
    let browser, page, close;

    if (driver.name.startsWith('playwright')) {
        const { chromium } = driver.mod;
        const launchOpts = { headless: true, args: ['--no-sandbox'] };
        if (opts.chrome) launchOpts.executablePath = opts.chrome;
        else launchOpts.channel = 'chrome';
        try {
            browser = await chromium.launch(launchOpts);
        } catch (e) {
            browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
        }
        page = await browser.newPage({ viewport, isMobile: opts.width < 600, deviceScaleFactor: 1 });
        close = () => browser.close();
        if (seed) await page.addInitScript((entries) => { try { for (const k of Object.keys(entries)) localStorage.setItem(k, entries[k]); } catch (_) {} }, seed);
        await page.goto(opts.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(async () => {
            await page.goto(opts.url, { waitUntil: 'load', timeout: 45000 }).catch(() => {});
        });
        await prepare(page, opts);
    } else {
        const puppeteer = driver.mod;
        const launchOpts = { headless: 'new', args: ['--no-sandbox'] };
        if (opts.chrome) launchOpts.executablePath = opts.chrome;
        browser = await puppeteer.launch(launchOpts);
        page = await browser.newPage();
        await page.setViewport({ ...viewport, isMobile: opts.width < 600, deviceScaleFactor: 1 });
        close = () => browser.close();
        if (seed) await page.evaluateOnNewDocument((entries) => { try { for (const k of Object.keys(entries)) localStorage.setItem(k, entries[k]); } catch (_) {} }, seed);
        await page.goto(opts.url, { waitUntil: 'networkidle', timeout: 30000 }).catch(async () => {
            await page.goto(opts.url, { waitUntil: 'load', timeout: 45000 }).catch(() => {});
        });
        await prepare(page, opts);
    }

    let findings = [];
    try {
        findings = await page.evaluate(inspectPage, opts.tolerance);
    } finally {
        await close();
    }
    return { driver: driver.name, findings };
}

(async () => {
    let opts;
    try {
        opts = parseArgs(process.argv.slice(2));
    } catch (e) {
        console.error('خطأ في المدخلات: ' + e.message);
        process.exit(2);
    }
    if (opts.help || !opts.url) {
        console.log('node visual_check.mjs <url> [width] [--height 844] [--settle 1800] [--tolerance 2] [--timeout 20000] [--click SEL] [--click-text TXT] [--wait-text TXT] [--local-storage FILE] [--chrome PATH] [--json] [--quiet]');
        process.exit(opts.help ? 0 : 2);
    }
    try {
        const { driver, findings } = await run(opts);
        if (opts.json) {
            console.log(JSON.stringify({ url: opts.url, width: opts.width, driver, findings }, null, 2));
        } else {
            for (const f of findings) console.log(f.rule + '\t' + f.selector + '\t' + f.text);
        }
        if (!opts.quiet && !opts.json) {
            const counts = findings.reduce((acc, f) => ((acc[f.rule] = (acc[f.rule] || 0) + 1), acc), {});
            const summary = findings.length
                ? findings.length + ' عيب على ' + opts.url + ' عند عرض ' + opts.width + ' — ' + Object.keys(counts).map((k) => k + ':' + counts[k]).join('، ')
                : 'نضيف: ' + opts.url + ' عند عرض ' + opts.width;
            console.error(summary);
        }
        process.exit(findings.length ? 1 : 0);
    } catch (e) {
        console.error('الفحص ما اشتغلش: ' + (e && e.message ? e.message : e));
        process.exit(2);
    }
})();
