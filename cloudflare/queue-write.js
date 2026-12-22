/**
 * مسار الكتابة للقرارات اللي بتوصل من تطبيق المكتب.
 *
 * ده مش ملف مستقل بيتنشر لوحده: بيتدمج جوه `functions/api/queue.js` بتاع مشروع
 * Pages (office-7q2m) اللي بيقرا بس دلوقتي. الجزء اللي تحت بيضيف POST على نفس المسار
 * من غير ما يلمس الـGET الموجود.
 *
 * العقد (زي ما اتطلب):
 *   POST /api/queue
 *   headers: x-office-source: <source>   (لازم يطابق OFFICE_SOURCE، افتراضي zewoo-office)
 *            content-type: application/json أو form-urlencoded
 *   body: type=decision، from=zewoo-office، by=عبدالله، title، answer، at
 *   اختياري: x-queue-key: <QUEUE_KEY> لو المفتاح متظبط
 *
 * التخزين: القرار بيتحط في `decisions-queue.json` في ريبو abdallah5555/office عن طريق
 * GitHub Contents API، عشان الحلقة بتاعت المكتب تقراه وتكتبه في decisions.md.
 * محتاج متغيرين في بيئة المشروع: GH_TOKEN (كتابة على الريبو) و QUEUE_KEY (سر، اختياري
 * بس مستحسن) و OFFICE_SOURCE (اختياري).
 */

const REPO = "abdallah5555/office";
const FILE = "decisions-queue.json";
const GH = "https://api.github.com";

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

function ghHeaders(env) {
  return {
    Authorization: `Bearer ${env.GH_TOKEN}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "office-queue",
    "content-type": "application/json",
  };
}

async function readQueue(env) {
  const res = await fetch(`${GH}/repos/${REPO}/contents/${FILE}?ref=main`, { headers: ghHeaders(env) });
  if (res.status === 404) return { items: [], sha: null };
  if (!res.ok) throw new Error(`read ${res.status}`);
  const body = await res.json();
  const text = decodeURIComponent(escape(atob(body.content.replace(/\n/g, ""))));
  const doc = JSON.parse(text || "{}");
  return { items: Array.isArray(doc.items) ? doc.items : [], sha: body.sha };
}

async function writeQueue(env, items, sha, message) {
  const doc = { v: 1, updated_at: new Date().toISOString(), items };
  const content = btoa(unescape(encodeURIComponent(JSON.stringify(doc, null, 1))));
  const payload = { message, content, branch: "main" };
  if (sha) payload.sha = sha;
  const res = await fetch(`${GH}/repos/${REPO}/contents/${FILE}`, {
    method: "PUT",
    headers: ghHeaders(env),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`write ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function parseBody(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) return await request.json();
  const form = await request.formData();
  const out = {};
  for (const [k, v] of form.entries()) out[k] = typeof v === "string" ? v : "";
  return out;
}

export async function onRequestPost({ request, env }) {
  if (env.QUEUE_KEY && request.headers.get("x-queue-key") !== env.QUEUE_KEY) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  const source = request.headers.get("x-office-source") || "";
  const expect = env.OFFICE_SOURCE || "zewoo-office";
  if (source && source !== expect) return json({ ok: false, error: "bad source" }, 403);

  let body;
  try {
    body = await parseBody(request);
  } catch {
    return json({ ok: false, error: "bad body" }, 400);
  }

  const type = (body.type || "").trim();
  const title = (body.title || "").trim();
  const answer = (body.answer || "").trim();
  if (type !== "decision") return json({ ok: false, error: "type لازم يكون decision" }, 400);
  if (!title || !answer) return json({ ok: false, error: "title و answer مطلوبين" }, 400);

  const item = {
    id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    from: (body.from || source || expect).trim(),
    by: (body.by || "عبدالله").trim(),
    title,
    answer,
    at: (body.at || new Date().toISOString()).trim(),
    received_at: new Date().toISOString(),
    status: "new",
  };

  try {
    const { items, sha } = await readQueue(env);
    items.push(item);
    const out = await writeQueue(env, items, sha, `queue: decision from the office app — ${title.slice(0, 60)}`);
    return json({ ok: true, id: item.id, queued: items.length, commit: out.commit.sha.slice(0, 7) }, 201);
  } catch (e) {
    return json({ ok: false, error: String(e.message || e) }, 502);
  }
}
