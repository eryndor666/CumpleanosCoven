const COOKIE = "coven_session";
const encoder = new TextEncoder();

function normalizeSecret(value) {
  let result = String(value || "").trim();
  if (result.length >= 2 && ((result[0] === '"' && result.at(-1) === '"') || (result[0] === "'" && result.at(-1) === "'"))) {
    result = result.slice(1, -1).trim();
  }
  return result;
}
function b64u(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}
async function makeSession(secret, role = "visitor") {
  const payload = b64u(encoder.encode(JSON.stringify({ role, exp: Date.now() + 12 * 60 * 60 * 1000 })));
  return payload + "." + await sign(payload, secret);
}
async function validSession(request, secret) {
  if (!secret) return false;
  const raw = (request.headers.get("Cookie") || "").split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!raw) return false;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return false;
  const expected = await sign(payload, secret);
  if (signature.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < signature.length; i++) diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return false;
  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
    const data = JSON.parse(decoded);
    return data.exp > Date.now() && ["visitor", "admin"].includes(data.role);
  } catch { return false; }
}
function secureResponse(response) {
  const headers = new Headers(response.headers);
  headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  headers.set("cache-control", "private, no-store, no-cache, max-age=0");
  headers.set("referrer-policy", "no-referrer");
  headers.set("x-content-type-options", "nosniff");
  headers.set("x-frame-options", "DENY");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
function page(message = "") {
  const error = message ? '<p class="error" role="alert">' + message + '</p>' : "";
  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#17121f"><meta name="robots" content="noindex,nofollow"><title>Acceso · Cumpleaños Coven</title><style>
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 25%,#392443 0,#211827 42%,#100d14 100%);color:#eee5dc;font-family:Georgia,serif}.gate{width:min(100%,470px);padding:48px 38px;border:1px solid #a88b62;border-radius:3px;background:linear-gradient(145deg,rgba(47,32,54,.96),rgba(20,16,25,.98));box-shadow:0 25px 90px #0009;text-align:center;position:relative}.gate:before,.gate:after{content:"✧";position:absolute;color:#c5a66b;font-size:22px}.gate:before{top:14px;left:18px}.gate:after{right:18px;bottom:14px}.sigil{font-size:42px;color:#c5a66b;margin-bottom:12px}.eyebrow{font:11px Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#c5a66b}h1{font-size:clamp(36px,9vw,48px);font-weight:400;margin:14px 0}h1 em{color:#c9acd4}.copy{color:#c5bacb;line-height:1.7;margin:0 auto 30px;max-width:310px}label{display:block;text-align:left;font:12px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#d6c6dc;margin:0 0 9px}input{width:100%;padding:15px 14px;background:#120e18;border:1px solid #725a79;color:#fff;font-size:16px;outline:none}input:focus{border-color:#c5a66b;box-shadow:0 0 0 2px #c5a66b33}button{width:100%;margin-top:13px;padding:14px;background:#c5a66b;color:#1a1420;border:0;font:700 12px Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer}button:hover{background:#dec18a}.foot{margin-top:25px;color:#8f7d96;font-size:12px}.error{color:#efb2b2;font:13px Arial,sans-serif;margin:14px 0 0}
  </style></head><body><main class="gate"><div class="sigil">☽ ✧ ☾</div><p class="eyebrow">Círculo privado · Bogotá</p><h1>Cumpleaños <em>Coven</em></h1><p class="copy">Un pequeño santuario para recordar y celebrar cada nacimiento. Introduce el código del círculo para continuar.</p><form method="post" action="/__auth/login"><label for="code">Código de acceso</label><input id="code" name="code" type="password" autocomplete="current-password" required autofocus><button type="submit">Entrar al círculo ✧</button></form>${error}<p class="foot">✦ Solo las personas invitadas pueden entrar ✦</p></main></body></html>`, { status: message ? 401 : 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}
export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const isFormLogin = url.pathname === "/__auth/login" && request.method === "POST";
  const isApiLogin = url.pathname === "/api/login" && request.method === "POST";
  if (isFormLogin || isApiLogin) {
    const accessCode = normalizeSecret(env.ACCESS_CODE);
    const adminCode = normalizeSecret(env.ADMIN_CODE);
    const sessionSecret = normalizeSecret(env.SESSION_SECRET);
    if (!accessCode || !sessionSecret) {
      const message = "Falta configurar ACCESS_CODE y SESSION_SECRET en Cloudflare Pages.";
      return isApiLogin ? Response.json({ error: message }, { status: 503 }) : new Response(message, { status: 503 });
    }
    const origin = request.headers.get("Origin");
    if (origin) {
      let parsedOrigin;
      try { parsedOrigin = new URL(origin); } catch {
        return new Response("Origen no permitido.", { status: 403 });
      }
      // Trust only the portal's official Pages hostname (including its
      // generated deployment subdomains), never an arbitrary external site.
      const originHost = parsedOrigin.hostname.toLowerCase();
      const allowedOrigin = originHost === "cumpleanoscoven.pages.dev" ||
        originHost.endsWith(".cumpleanoscoven.pages.dev");
      if (parsedOrigin.protocol !== "https:" || !allowedOrigin) {
        return new Response("Origen no permitido.", { status: 403 });
      }
    }
    let supplied = "";
    try {
      if (isApiLogin || (request.headers.get("content-type") || "").includes("application/json")) {
        const body = await request.json();
        supplied = String(body.code || "");
      } else {
        const form = await request.formData();
        supplied = String(form.get("code") || "");
      }
    } catch {
      supplied = "";
    }
    supplied = supplied.trim();
    const matches = async candidate => {
      if (!candidate) return false;
      const [a, b] = await Promise.all([
        crypto.subtle.digest("SHA-256", encoder.encode(supplied)),
        crypto.subtle.digest("SHA-256", encoder.encode(candidate))
      ]);
      const aa = new Uint8Array(a), bb = new Uint8Array(b);
      let diff = 0;
      for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i];
      return diff === 0;
    };
    const role = await matches(adminCode) ? "admin" : (await matches(accessCode) ? "visitor" : null);
    if (!role) {
      const message = "El código no es correcto. Inténtalo de nuevo.";
      return isApiLogin ? Response.json({ error: message }, { status: 401, headers: { "cache-control": "no-store" } }) : page(message);
    }
    const token = await makeSession(sessionSecret, role);
    const cookie = COOKIE + "=" + token + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200";
    if (isApiLogin) {
      return Response.json({ ok: true, admin: role === "admin" }, { headers: { "set-cookie": cookie, "cache-control": "no-store" } });
    }
    return new Response(null, { status: 303, headers: { "location": "/", "set-cookie": cookie, "cache-control": "no-store" } });
  }
  if (await validSession(request, normalizeSecret(env.SESSION_SECRET))) return secureResponse(await next());
  return secureResponse(page());
}
