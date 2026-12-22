#!/usr/bin/env node
/* morning.mjs — ملخص الصبح في إشعار واحد */
import { readFileSync } from 'node:fs';
const BASE = process.env.OFFICE_BASE || 'https://zewoo-office.pages.dev';
const RAW = 'https://raw.githubusercontent.com/abdallah5555/office/main/';
const KEY = readFileSync(process.env.NOTIFY_KEY_FILE || '/home/sandbox/.notify_key.txt', 'utf8').trim();
const ar = n => Number(n || 0).toLocaleString('ar-EG');
const get = async u => { const r = await fetch(u, { headers: { 'user-agent': 'office-morning' } }); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.text(); };

const state = JSON.parse(await get(RAW + 'state.json'));
const dec = await get(RAW + 'decisions.md');
const openSec = dec.split(/^## /m).find(s => /^١\)/.test(s.trim())) || '';
const decs = openSec.split('\n').filter(l => /^\s*-\s*\[\s*\]/.test(l)).map(l => l.replace(/^\s*-\s*\[\s*\]\s*/, '').replace(/\*\*/g, '').split('—')[0].trim());

const since = Date.now() - 24 * 3600 * 1000;
const dels = (state.deliverables || []).filter(d => Date.parse(d.at) > since);
const evs = state.events || [];
const working = Object.entries(state.roles || {}).filter(([id]) => {
  const last = evs.filter(e => e.role === id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).pop();
  return last && (last.kind === 'start' || last.kind === 'progress');
}).map(([id]) => id);

const lines = [];
lines.push(`آخر ٢٤ ساعة: ${ar(dels.length)} مخرج جديد، و${ar(working.length)} وكيل شغال دلوقتي.`);
if (dels.length) lines.push('أحدثهم: ' + dels.slice(-3).map(d => d.title).join(' · '));
if (decs.length) lines.push(`مستني قرارك: ${ar(decs.length)} — ${decs[0]}`);
const body = lines.join('\n').slice(0, 380);

const r = await fetch(BASE + '/api/push/notify', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-office-key': KEY },
  body: JSON.stringify({ title: 'صباح الخير — ملخص المكتب', body, url: '/', tag: 'morning' })
});
console.log(JSON.stringify({ status: r.status, body, sent: (await r.text()).slice(0, 200) }, null, 1));
