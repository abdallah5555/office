#!/usr/bin/env node
/* watch.mjs — بيراقب ملفات المكتب وبيبعت إشعارات حقيقية عند الحاجات الأربعة.
   الاستخدام: node tools/watch.mjs [--dry] */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

const DRY = process.argv.includes('--dry');
const BASE = process.env.OFFICE_BASE || 'https://selim-group.pages.dev';
const RAW = 'https://raw.githubusercontent.com/abdallah5555/office/main/';
const STATE_FILE = process.env.WATCH_STATE || '/workspace/office-app/.state/last.json';
const KEY_FILE = process.env.NOTIFY_KEY_FILE || '/home/sandbox/.notify_key.txt';
const STALL_MIN = 75;
const OFFICE = process.env.OFFICE_API || "https://office-7q2m.pages.dev";
const PW_FILE = process.env.GATE_PW_FILE || "/home/sandbox/.vault/item-27663b/password";

/* ردود الموظفين الجديدة في الصندوق */
async function inboxReplies(prev) {
  try {
    const pw = readFileSync(PW_FILE, "utf8").trim();
    const r = await fetch(OFFICE + "/__unlock", { method: "POST", body: new URLSearchParams({ password: pw }), redirect: "manual" });
    const cookie = ((r.headers.get("set-cookie") || "").match(/office_gate=[^;]+/) || [])[0] || "";
    const j = await fetch(OFFICE + "/api/inbox", { headers: cookie ? { cookie } : {} }).then(x => x.json());
    const threads = (j && j.threads) || [];
    const seen = new Set(prev || []);
    const fresh = threads.filter(t => Number(t.unread_owner) > 0 && t.last_from === "employee" && !seen.has(t.thread + "|" + t.last_at));
    return { fresh, keys: threads.map(t => t.thread + "|" + t.last_at) };
  } catch (e) { return { fresh: [], keys: prev || [], error: e.message }; }
}

const ar = n => Number(n || 0).toLocaleString('ar-EG');
const get = async u => { const r = await fetch(u, { headers: { 'user-agent': 'office-watch' } }); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.text(); };

function openDecisions(md) {
  const sec = md.split(/^## /m).find(s => /^١\)/.test(s.trim())) || '';
  return sec.split('\n').filter(l => /^\s*-\s*\[\s*\]/.test(l)).map(l => {
    const clean = l.replace(/^\s*-\s*\[\s*\]\s*/, '').replace(/\*\*/g, '').trim();
    return clean.split('—')[0].trim();
  });
}

async function main() {
  const [stateTxt, decTxt] = await Promise.all([get(RAW + 'state.json'), get(RAW + 'decisions.md')]);
  const state = JSON.parse(stateTxt);
  const decs = openDecisions(decTxt);

  mkdirSync(dirname(STATE_FILE), { recursive: true });
  const prev = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : null;

  const now = Date.now();
  const items = [];

  // ١) قرارات مستنية
  const seenDecs = new Set(prev ? prev.decisions : []);
  for (const d of decs) if (!seenDecs.has(d)) items.push({ tag: 'dec', title: 'قرار مستني ردك', body: d });

  // ٢) وكلاء واقفين
  const evs = state.events || [];
  for (const [id, r] of Object.entries(state.roles || {})) {
    const last = evs.filter(e => e.role === id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).pop();
    if (!last) continue;
    const working = last.kind === 'start' || last.kind === 'progress';
    const mins = (now - Date.parse(last.at)) / 60000;
    if (working && mins > STALL_MIN && mins < 6 * 60) {
      const key = id + ':' + last.at;
      if (!(prev && (prev.stalled || []).includes(key))) items.push({ tag: 'stall', title: 'وكيل واقف', body: `${id}: ${last.task || ''} — من ${ar(Math.round(mins))} دقيقة` });
    }
  }

  // ٣) مخرجات جديدة
  const seenDel = new Set(prev ? prev.deliverables : []);
  const dels = (state.deliverables || []).slice(-5);
  for (const d of dels) {
    const key = (d.at || '') + '|' + (d.title || '');
    if (!seenDel.has(key) && prev) items.push({ tag: 'out', title: 'مخرج جديد', body: d.title || '' });
  }

  // ٤) ردود جديدة من الموظفين
  const inb = await inboxReplies(prev ? prev.inbox : null);
  inb.fresh.forEach(t => items.push({ tag: "reply", title: "رد جديد من الموظف", body: String(t.last_text || "").slice(0, 120) }));

  const next = {
    decisions: decs,
    deliverables: (state.deliverables || []).map(d => (d.at || '') + '|' + (d.title || '')).slice(-60),
    inbox: inb.keys,
    stalled: Object.entries(state.roles || {}).flatMap(([id]) => {
      const last = evs.filter(e => e.role === id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).pop();
      return last && (last.kind === 'start' || last.kind === 'progress') && (now - Date.parse(last.at)) / 60000 > STALL_MIN ? [id + ':' + last.at] : [];
    }),
    at: new Date().toISOString()
  };

  if (!prev) items.length = 0; // أول تشغيل = خط أساس، مش إشعارات
  const out = { checked: { decisions: decs.length, events: evs.length, deliverables: (state.deliverables || []).length, replies: inb.fresh.length }, firstRun: !prev, items };
  if (!DRY) {
    writeFileSync(STATE_FILE, JSON.stringify(next, null, 1));
    if (items.length) {
      const key = readFileSync(KEY_FILE, 'utf8').trim();
      const head = items[0];
      const body = items.length === 1 ? head.body : `${head.body} (+${ar(items.length - 1)} كمان)`;
      const r = await fetch(BASE + '/api/push/notify', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-office-key': key },
        body: JSON.stringify({ title: head.title, body, url: '/', tag: head.tag })
      });
      out.push = { status: r.status, body: (await r.text()).slice(0, 200) };
    }
  }
  console.log(JSON.stringify(out, null, 1));
}
main().catch(e => { console.error('WATCH FAIL', e.message); process.exit(1); });
