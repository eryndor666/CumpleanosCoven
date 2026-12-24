const COOKIE = "coven_session";
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}
function b64u(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, ""); }
function fromB64u(s) { s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4)s+="="; return Uint8Array.from(atob(s),c=>c.charCodeAt(0)); }
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}
async function makeToken(role, env) {
  const payload = b64u(encoder.encode(JSON.stringify({role, exp:Date.now()+12*60*60*1000})));
  return payload + "." + await sign(payload, env.SESSION_SECRET);
}
async function getRole(req, env) {
  if (!env.SESSION_SECRET) return null;
  const raw=(req.headers.get("Cookie")||"").split(";").map(v=>v.trim()).find(v=>v.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
  if(!raw)return null;
  const [payload,sig]=raw.split(".");
  if(!payload||!sig)return null;
  const expected=await sign(payload,env.SESSION_SECRET);
  if(sig.length!==expected.length)return null;
  let diff=0;for(let i=0;i<sig.length;i++)diff|=sig.charCodeAt(i)^expected.charCodeAt(i);
  if(diff!==0)return null;
  try { const p=JSON.parse(new TextDecoder().decode(fromB64u(payload))); return p.exp>Date.now()&&["visitor","admin"].includes(p.role)?p.role:null; } catch { return null; }
}
function sameOrigin(req) { return !req.headers.get("Origin") || req.headers.get("Origin")===new URL(req.url).origin; }
function validBirthday(b, requireId=true) {
  if(!b||typeof b.name!=="string"||!b.name.trim()||b.name.length>70||!Number.isInteger(b.day)||b.day<1||b.day>31||!Number.isInteger(b.month)||b.month<1||b.month>12||!["public","admin","private","discreet"].includes(b.privacy))return false;
  if(requireId && (typeof b.id!=="string"||!b.id||b.id.length>100))return false;
  if(b.photo && (typeof b.photo!=="string"||b.photo.length>2000||!/^https:\/\//i.test(b.photo)))return false;
  return true;
}
function normalize(b) { return {...b, privacy:b.privacy==="public"?"public":"admin"}; }
async function readAll(env) { return await env.BIRTHDAYS.get("all","json") || []; }

export default {
  async fetch(req, env) {
    const url=new URL(req.url);
    if(!url.pathname.startsWith("/api/"))return env.ASSETS.fetch(req);
    if(!env.SESSION_SECRET)return json({error:"Falta configurar SESSION_SECRET en Cloudflare Pages."},503);

    if(url.pathname==="/api/logout"&&req.method==="POST")return json({ok:true},200,{"set-cookie":COOKIE+"=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"});
    const role=await getRole(req,env);
    if(!role)return json({error:"Acceso no autorizado"},401);

    if(url.pathname==="/api/login"&&req.method==="POST"){
      if(!sameOrigin(req))return json({error:"Origen no permitido"},403);
      if(!env.ADMIN_CODE)return json({error:"Falta configurar ADMIN_CODE en Cloudflare Pages."},503);
      const body=await req.json().catch(()=>({}));
      if(String(body.code||"")!==env.ADMIN_CODE)return json({error:"Código de administración incorrecto"},401);
      const token=await makeToken("admin",env);
      return json({ok:true,admin:true},200,{"set-cookie":COOKIE+"="+token+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200"});
    }
    if(url.pathname==="/api/session"&&req.method==="GET")return json({ok:true,admin:role==="admin"});
    if(url.pathname==="/api/birthdays"&&req.method==="GET"){
      const all=await readAll(env);
      return json({birthdays:role==="admin"?all:all.filter(b=>b.privacy==="public")});
    }
    if(role!=="admin")return json({error:"Solo administración puede realizar esta acción"},403);
    if(!sameOrigin(req))return json({error:"Origen no permitido"},403);

    if(url.pathname==="/api/import"&&req.method==="POST"){
      const body=await req.json().catch(()=>({})), list=body.birthdays;
      if(!Array.isArray(list)||list.length>500||!list.every(b=>validBirthday(b,false)))return json({error:"Archivo inválido. Revisa los campos y vuelve a importar."},400);
      const normalized=list.map(b=>normalize({...b,id:typeof b.id==="string"&&b.id?b.id:crypto.randomUUID()}));
      if(new Set(normalized.map(b=>b.id)).size!==normalized.length)return json({error:"Hay identificadores repetidos."},400);
      await env.BIRTHDAYS.put("all",JSON.stringify(normalized));
      return json({ok:true,count:normalized.length});
    }
    if(url.pathname==="/api/birthdays"&&req.method==="POST"){
      const b=await req.json().catch(()=>({}));
      if(!validBirthday({...b,id:"new"}))return json({error:"Datos de cumpleaños inválidos"},400);
      const all=await readAll(env), record=normalize({...b,id:crypto.randomUUID()});
      all.push(record);await env.BIRTHDAYS.put("all",JSON.stringify(all));return json({ok:true,id:record.id});
    }
    const match=url.pathname.match(/^\/api\/birthdays\/([^/]+)$/);
    if(match){
      const id=decodeURIComponent(match[1]);let all=await readAll(env);
      if(req.method==="PUT"){
        const b=await req.json().catch(()=>({}));
        if(!validBirthday({...b,id}))return json({error:"Datos inválidos"},400);
        const i=all.findIndex(x=>x.id===id);if(i<0)return json({error:"No encontrado"},404);
        all[i]=normalize({...b,id});await env.BIRTHDAYS.put("all",JSON.stringify(all));return json({ok:true});
      }
      if(req.method==="DELETE"){
        const next=all.filter(x=>x.id!==id);if(next.length===all.length)return json({error:"No encontrado"},404);
        await env.BIRTHDAYS.put("all",JSON.stringify(next));return json({ok:true});
      }
    }
    return json({error:"Ruta no encontrada"},404);
  }
};
