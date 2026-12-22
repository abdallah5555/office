/* Web Push: VAPID (RFC 8292) + aes128gcm payload (RFC 8291) on WebCrypto */
const enc = new TextEncoder();

export function b64url(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const b of u8) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64url(str) {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const s = atob((str + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

function concat(...arrs) {
  const len = arrs.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrs) { out.set(a, off); off += a.length; }
  return out;
}

async function hkdf(ikm, salt, info, bits) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bits));
}

export async function encryptPayload(payload, p256dhB64, authB64) {
  const uaPublic = unb64url(p256dhB64);
  const authSecret = unb64url(authB64);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));

  const keyInfo = concat(enc.encode("WebPush: info\0"), uaPublic, asPublic);
  const ikm = await hkdf(shared, authSecret, keyInfo, 256);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 128);
  const nonce = await hkdf(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 96);

  const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plaintext = concat(enc.encode(payload), new Uint8Array([2]));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aesKey, plaintext));

  const rs = new Uint8Array([0, 0, 16, 0]);
  const idlen = new Uint8Array([asPublic.length]);
  return concat(salt, rs, idlen, asPublic, ct);
}

export async function vapidHeaders(endpoint, privateJwk, publicKeyB64, ttl) {
  const header = { typ: "JWT", alg: "ES256" };
  const claims = {
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: "mailto:office@zewoo.pages.dev"
  };
  const b64 = o => b64url(enc.encode(JSON.stringify(o)));
  const signingInput = `${b64(header)}.${b64(claims)}`;
  const key = await crypto.subtle.importKey("jwk", privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(signingInput)));
  const jwt = `${signingInput}.${b64url(sig)}`;
  return {
    Authorization: `WebPush ${jwt}`,
    "Crypto-Key": `p256ecdsa=${publicKeyB64}`,
    TTL: String(ttl || 86400)
  };
}

const ALLOWED = [
  "fcm.googleapis.com", "android.googleapis.com", "updates.push.services.mozilla.com",
  "push.services.mozilla.com", "web.push.apple.com", "wns.windows.com",
  "notify.windows.com", "push.apple.com"
];

export function endpointAllowed(endpoint) {
  try {
    const u = new URL(endpoint);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED.some(d => host === d || host.endsWith("." + d));
  } catch (_) { return false; }
}

export async function sendWebPush({ subscription, payload, privateJwk, publicKey, ttl }) {
  if (!subscription || !subscription.endpoint) throw new Error("subscription_missing");
  if (!endpointAllowed(subscription.endpoint)) throw new Error("endpoint_not_allowed");
  const keys = subscription.keys || {};
  if (!keys.p256dh || !keys.auth) throw new Error("keys_missing");

  const body = await encryptPayload(payload, keys.p256dh, keys.auth);
  const headers = Object.assign(
    { "content-type": "application/octet-stream", "content-encoding": "aes128gcm", urgency: "high" },
    await vapidHeaders(subscription.endpoint, privateJwk, publicKey, ttl)
  );
  const res = await fetch(subscription.endpoint, { method: "POST", headers, body });
  return { status: res.status, ok: res.ok, text: res.ok ? "" : (await res.text()).slice(0, 300) };
}
