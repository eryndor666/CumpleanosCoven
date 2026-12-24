const COOKIE = "coven_session";
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function b64u(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64u(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}
async function session(req, env) {
  const cookie = req.headers.get("Cookie") || "";
  const raw = cookie.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!raw || !env.SESSION_SECRET) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = await sign(payload, env.SESSION_SECRET);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(fromB64u(payload)));
    if (p.exp < Date.now()) return null;
    return p.role;
  } catch {
    return null;
  }
}
function sameOrigin(req) {
  return req.headers.get("Origin") === new URL(req.url).origin;
}
function validBirthday(b) {
  return b && typeof b.id === "string" && b.id.length < 100 &&
    typeof b.name === "string" && b.name.trim().length > 0 && b.name.length <= 70 &&
    Number.isInteger(b.day) && b.day >= 1 && b.day <= 31 &&
    Number.isInteger(b.month) && b.month >= 1 && b.month <= 12 &&
    ["public", "discreet", "private"].includes(b.visibility);
}
async function readAll(env) {
  return await env.BIRTHDAYS.get("all", "json") || [];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (!env.SESSION_SECRET) return json({ error: "Falta configurar SESSION_SECRET en Cloudflare Pages." }, 503);

    if (url.pathname === "/api/logout" && req.method === "POST") {
      return json({ ok: true }, 200, {
        "set-cookie": `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`
      });
    }

    const role = await session(req, env);
    if (!role) return json({ error: "Acceso no autorizado" }, 401);

    if (url.pathname === "/api/session" && req.method === "GET") {
      return json({ ok: true, admin: role === "admin" });
    }
    if (url.pathname === "/api/birthdays" && req.method === "GET") {
      const all = await readAll(env);
      return json({ birthdays: role === "admin" ? all : all.filter(b => b.visibility !== "private") });
    }

    if (role !== "admin") return json({ error: "Solo administración puede realizar esta acción" }, 403);
    if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);

    if (url.pathname === "/api/admin/import" && req.method === "POST") {
      const body = await req.json();
      const list = body.birthdays;
      if (!Array.isArray(list) || list.length > 500 || !list.every(validBirthday)) {
        return json({ error: "Archivo inválido. Revisa los campos y vuelve a importar." }, 400);
      }
      const ids = new Set();
      for (const b of list) {
        if (ids.has(b.id)) return json({ error: "Hay identificadores repetidos." }, 400);
        ids.add(b.id);
      }
      await env.BIRTHDAYS.put("all", JSON.stringify(list));
      return json({ ok: true, count: list.length });
    }

    if (url.pathname === "/api/admin/birthdays" && req.method === "POST") {
      const b = await req.json();
      if (!validBirthday(b)) return json({ error: "Datos de cumpleaños inválidos" }, 400);
      const all = await readAll(env);
      if (all.some(x => x.id === b.id)) return json({ error: "Ya existe ese identificador" }, 409);
      all.push(b);
      await env.BIRTHDAYS.put("all", JSON.stringify(all));
      return json({ ok: true });
    }

    const match = url.pathname.match(/^\/api\/admin\/birthdays\/([^/]+)$/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      let all = await readAll(env);
      if (req.method === "PUT") {
        const b = await req.json();
        if (!validBirthday(b) || b.id !== id) return json({ error: "Datos inválidos" }, 400);
        const i = all.findIndex(x => x.id === id);
        if (i < 0) return json({ error: "No encontrado" }, 404);
        all[i] = b;
        await env.BIRTHDAYS.put("all", JSON.stringify(all));
        return json({ ok: true });
      }
      if (req.method === "DELETE") {
        all = all.filter(x => x.id !== id);
        await env.BIRTHDAYS.put("all", JSON.stringify(all));
        return json({ ok: true });
      }
    }
    return json({ error: "Ruta no encontrada" }, 404);
  }
};
