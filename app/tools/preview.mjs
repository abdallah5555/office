/* preview.mjs — سيرفر محلي للمعاينة: نفس التطبيق + /api/data من نفس المصدر، من غير نشر */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
const ROOT = process.argv[2] || '/workspace/office-app/app/dist';
const PORT = Number(process.argv[3] || 8787);
const RAW = 'https://raw.githubusercontent.com/abdallah5555/office/main/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

async function liveData() {
  const out = {};
  const files = { state: 'state.json', backlog: 'backlog.json', issues: 'issues.json', decisions: 'decisions.md' };
  for (const [k, f] of Object.entries(files)) {
    try {
      const r = await fetch(RAW + f, { headers: { 'user-agent': 'preview' } });
      const t = await r.text();
      out[k] = f.endsWith('.json') ? JSON.parse(t) : t;
    } catch (_) {
      const t = await readFile(join(ROOT, 'data', f), 'utf8');
      out[k] = f.endsWith('.json') ? JSON.parse(t) : t;
    }
  }
  out.source = 'live'; out.source_updated_at = out.state && out.state.updated_at; out.fetched_at = new Date().toISOString();
  return out;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/data') {
    try { const d = await liveData(); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(d)); }
    catch (e) { res.writeHead(503); res.end(JSON.stringify({ error: String(e.message) })); }
    return;
  }
  let p = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = join(ROOT, decodeURIComponent(p));
  try {
    const s = await stat(file);
    if (!s.isFile()) throw 0;
    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(buf);
  } catch (_) {
    const idx = await readFile(join(ROOT, 'index.html'));
    res.writeHead(200, { 'content-type': TYPES['.html'] }); res.end(idx);
  }
}).listen(PORT, () => console.log('preview on http://localhost:' + PORT));
