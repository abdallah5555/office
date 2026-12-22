/* notify.mjs — يبعت إشعار لكل المشتركين. الاستخدام: node tools/notify.mjs "العنوان" "النص" [رابط] */
import { readFileSync } from 'node:fs';
const [title, body, url] = process.argv.slice(2);
const key = readFileSync(process.env.NOTIFY_KEY_FILE || '/home/sandbox/.notify_key.txt', 'utf8').trim();
const base = process.env.OFFICE_BASE || 'https://zewoo-office.pages.dev';
const r = await fetch(base + '/api/push/notify', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-office-key': key },
  body: JSON.stringify({ title: title || 'مكتب الشركة', body: body || '', url: url || '/' })
});
console.log(r.status, (await r.text()).slice(0, 300));
