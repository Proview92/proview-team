// @ts-nocheck
// Phone notifications (Web Push) for Proview Team, with nothing but the built-in Web Crypto.
//
//   encryptPayload  RFC 8291, "aes128gcm": only the phone that subscribed can read the message
//   vapidAuth       RFC 8292: signs each request so the push service knows it is this app sending
//   pushHostOk      a subscription may only point at a real push service (Apple, Google, Mozilla, Microsoft)
//
// Kept as plain JavaScript on purpose, so the same file runs in the tests under Node.

const enc = new TextEncoder();
export const b64u = (buf) => {
  const a = new Uint8Array(buf); let s = "";
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const ub64 = (s) => {
  s = String(s || "").replace(/-/g, "+").replace(/_/g, "/"); s += "=".repeat((4 - (s.length % 4)) % 4);
  const b = atob(s); const a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
};
const cat = (...parts) => {
  const o = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)); let i = 0;
  for (const x of parts) { o.set(x, i); i += x.length; }
  return o;
};
async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, len * 8));
}

const PUSH_HOSTS = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
export function pushHostOk(endpoint) {
  try {
    const u = new URL(String(endpoint || ""));
    return u.protocol === "https:" && !u.username && !u.password && (!u.port || u.port === "443") && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch (_) { return false; }
}

export async function encryptPayload(sub, bytes) {
  const ua = ub64(sub.p256dh), auth = ub64(sub.auth);
  if (ua.length !== 65 || auth.length < 16) throw new Error("bad subscription keys");
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // one record: the message, then 0x02 to say "this is the last record"
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(bytes, new Uint8Array([2]))));
  // header: salt (16) | record size (4, = 4096) | length of our public key (1) | our public key (65)
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}

export async function vapidAuth(endpoint, pub, priv, subject) {
  const p = ub64(pub);
  if (p.length !== 65) throw new Error("bad VAPID public key");
  const jwk = { kty: "EC", crv: "P-256", x: b64u(p.slice(1, 33)), y: b64u(p.slice(33, 65)), d: String(priv), ext: true };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + claims)));
  return "vapid t=" + head + "." + claims + "." + b64u(sig) + ", k=" + pub;
}

// Sends one notification. Returns the push service's HTTP status (201 = accepted; 404 or 410 = that phone
// has unsubscribed, so the subscription should be forgotten), or 0 if it could not be sent at all.
export async function sendPush(sub, payload, vapid, fetchFn) {
  try {
    if (!pushHostOk(sub.endpoint)) return 0;
    const body = await encryptPayload(sub, enc.encode(JSON.stringify(payload)));
    const res = await (fetchFn || fetch)(sub.endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidAuth(sub.endpoint, vapid.pub, vapid.priv, vapid.subject),
        "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "43200", Urgency: "normal",
      },
      body,
    });
    try { await res.text(); } catch (_) { /* nothing to read */ }
    return res.status;
  } catch (e) { console.error("push", e); return 0; }
}
