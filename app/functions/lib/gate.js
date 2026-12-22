const enc = new TextEncoder();

export const b64url = buf => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export async function hmac(data, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

export async function sha256(text) {
  return b64url(await crypto.subtle.digest("SHA-256", enc.encode(String(text))));
}

export function safeEqual(a, b) {
  const x = String(a), y = String(b);
  if (x.length !== y.length) return false;
  let out = 0;
  for (let i = 0; i < x.length; i++) out |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return out === 0;
}

export function cookieName() { return "office_session"; }

export function readCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
}

export async function makeSession(env) {
  const exp = Date.now() + 30 * 24 * 3600 * 1000;
  const sig = await hmac(String(exp), env.GATE_SECRET || "dev-secret");
  return `${exp}.${sig}`;
}

export async function validSession(request, env) {
  const v = readCookie(request, cookieName());
  if (!v || !v.includes(".")) return false;
  const [exp, sig] = v.split(".");
  const n = Number(exp);
  if (!n || n < Date.now()) return false;
  const want = await hmac(String(exp), env.GATE_SECRET || "dev-secret");
  return safeEqual(sig, want);
}

export async function passwordOk(password, env) {
  if (!env.GATE_PASSWORD || !password) return false;
  return safeEqual(await sha256(password), await sha256(env.GATE_PASSWORD));
}

export function gatePage(msg = "") {
  return `<!doctype html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#12213a"><meta name="robots" content="noindex, nofollow">
<title>مكتب الشركة</title>
<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/zewoo-icon-192.png">
<style>
@font-face{font-family:"Cairo";font-style:normal;font-weight:400 900;font-display:swap;src:url("/fonts/cairo-arabic.woff2") format("woff2")}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 18px;
 background:linear-gradient(180deg,#12213a 0%,#1f3754 55%,#f7f1e7 55%,#f7f1e7 100%);
 font-family:"Cairo","Segoe UI",system-ui,-apple-system,sans-serif;color:#12213a;-webkit-text-size-adjust:100%}
.card{width:min(360px,100%);background:#fff;border:1px solid #eadfcd;border-radius:22px;
 padding:26px 22px 22px;box-shadow:0 18px 44px rgba(18,33,58,.22)}
.logo{width:64px;height:64px;border-radius:18px;display:block;margin:0 auto 14px;box-shadow:0 6px 18px rgba(18,33,58,.18)}
h1{font-size:19px;margin:0 0 4px;text-align:center;font-weight:800}
p.sub{margin:0 0 20px;color:#7b6f5f;font-size:12.5px;text-align:center}
label{display:block;font-size:12.5px;font-weight:700;margin-bottom:6px}
input{width:100%;min-height:52px;border:1.5px solid #eadfcd;border-radius:15px;padding:0 16px;font:inherit;font-size:16px;
 background:#fbf7f0;color:#12213a;outline:none}
input:focus{border-color:#d9a441;background:#fff}
button{width:100%;min-height:52px;margin-top:12px;border:0;border-radius:15px;font:inherit;font-weight:800;font-size:15px;
 background:linear-gradient(180deg,#e3b055,#d9a441);color:#3a2a08;cursor:pointer}
button:active{transform:scale(.99)}
button[disabled]{opacity:.6}
.err{min-height:20px;margin-top:10px;font-size:12.5px;color:#b23a2e;font-weight:700;text-align:center}
.foot{margin-top:16px;font-size:11px;color:#a2968a;text-align:center}
</style></head><body>
<form class="card" id="f">
  <img class="logo" src="/icons/zewoo-icon-192.png" alt="">
  <h1>مكتب الشركة</h1>
  <p class="sub">اكتب كلمة السر عشان تدخل</p>
  <label for="p">كلمة السر</label>
  <input id="p" name="password" type="password" inputmode="numeric" autocomplete="current-password" autofocus required>
  <button id="b" type="submit">دخول</button>
  <div class="err" id="e">${msg}</div>
  <div class="foot">زيو دليفري · المكتب الداخلي</div>
</form>
<script>
const f=document.getElementById('f'),p=document.getElementById('p'),b=document.getElementById('b'),e=document.getElementById('e');
f.addEventListener('submit',async ev=>{
  ev.preventDefault(); b.disabled=true; e.textContent='';
  try{
    const r=await fetch('/api/unlock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:p.value})});
    if(r.ok){location.replace('/');return;}
    const j=await r.json().catch(()=>({}));
    e.textContent = j.error==='locked_out' ? 'محاولات كتير غلط — استنى '+Math.ceil((j.retry_after||60)/60)+' دقيقة' : 'كلمة السر غلط';
  }catch(_){ e.textContent='مفيش اتصال — جرّب تاني'; }
  b.disabled=false; p.select();
});
</script></body></html>`;
}
