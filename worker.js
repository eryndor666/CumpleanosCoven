const COOKIE = "coven_session";
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}
function b64u(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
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
function sameOrigin(req) {
  const origin = req.headers.get("Origin");
  if (!origin) return true;
  let parsed;
  try { parsed = new URL(origin); } catch { return false; }
  const host = parsed.hostname.toLowerCase();
  const allowed = host === "cumpleanoscoven.pages.dev" || host.endsWith(".cumpleanoscoven.pages.dev");
  return parsed.protocol === "https:" && allowed;
}
function validBirthday(b, requireId=true) {
  if(!b||typeof b.name!=="string"||!b.name.trim()||b.name.length>70||!Number.isInteger(b.day)||b.day<1||b.day>31||!Number.isInteger(b.month)||b.month<1||b.month>12||!["public","admin","private","discreet"].includes(b.privacy))return false;
  if(requireId && (typeof b.id!=="string"||!b.id||b.id.length>100))return false;
  if(b.photo && (typeof b.photo!=="string"||b.photo.length>2000||!/^https:\/\//i.test(b.photo)))return false;
  return true;
}
function normalize(b) { return {id:b.id,name:b.name.trim(),day:b.day,month:b.month,privacy:b.privacy==="public"?"public":"admin",photo:typeof b.photo==="string"&&b.photo.trim()?b.photo.trim():null}; }
function supabaseReady(env) { return typeof env.SUPABASE_URL==="string" && /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(env.SUPABASE_URL) && typeof env.SUPABASE_SECRET_KEY==="string" && env.SUPABASE_SECRET_KEY.startsWith("sb_secret_"); }
function supabaseEndpoint(env, query="") { return env.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/coven_birthdays"+(query?"?"+query:""); }
async function dbRequest(env, method, query="", body, prefer) {
  const headers={"apikey":env.SUPABASE_SECRET_KEY,"accept":"application/json"};
  if(body!==undefined)headers["content-type"]="application/json";
  if(prefer)headers["prefer"]=prefer;
  const response=await fetch(supabaseEndpoint(env,query),{method,headers,body:body===undefined||method==="DELETE"?undefined:JSON.stringify(body)});
  const raw=await response.text();
  let data=null;try{data=raw?JSON.parse(raw):null}catch{}
  if(!response.ok)throw new Error("Supabase respondió "+response.status);
  return data;
}
async function readAll(env) {
  if(supabaseReady(env))return await dbRequest(env,"GET","select=id,name,day,month,privacy,photo&order=month.asc,day.asc,name.asc")||[];
  return await env.BIRTHDAYS.get("all","json") || [];
}
async function saveRecord(env, record) {
  if(supabaseReady(env))return await dbRequest(env,"POST","on_conflict=id",record,"resolution=merge-duplicates,return=representation");
  const all=await readAll(env);const i=all.findIndex(x=>x.id===record.id);
  if(i<0)all.push(record);else all[i]=record;
  await env.BIRTHDAYS.put("all",JSON.stringify(all));return [record];
}
async function updateRecord(env,id,record) {
  if(supabaseReady(env))return await dbRequest(env,"PATCH","id=eq."+encodeURIComponent(id),record,"return=representation");
  const all=await readAll(env),i=all.findIndex(x=>x.id===id);if(i<0)return [];
  all[i]=record;await env.BIRTHDAYS.put("all",JSON.stringify(all));return [record];
}
async function deleteRecord(env,id) {
  if(supabaseReady(env))return await dbRequest(env,"DELETE","id=eq."+encodeURIComponent(id),"","return=representation");
  const all=await readAll(env),next=all.filter(x=>x.id!==id);if(next.length===all.length)return [];
  await env.BIRTHDAYS.put("all",JSON.stringify(next));return [{id}];
}
function asUuid(value) { return typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)?value:crypto.randomUUID(); }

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
    if(url.pathname==="/api/session"&&req.method==="GET")return json({ok:true,admin:role==="admin",database:supabaseReady(env)?"supabase":"kv"});
    try {
      if(url.pathname==="/api/birthdays"&&req.method==="GET"){
        const all=await readAll(env);
        return json({birthdays:role==="admin"?all:all.filter(b=>b.privacy==="public")});
      }
      if(role!=="admin")return json({error:"Solo administración puede realizar esta acción"},403);
      if(!sameOrigin(req))return json({error:"Origen no permitido"},403);

      if(url.pathname==="/api/import"&&req.method==="POST"){
        const body=await req.json().catch(()=>({})),list=body.birthdays;
        if(!Array.isArray(list)||list.length>500||!list.every(b=>validBirthday(b,false)))return json({error:"Archivo inválido. Revisa los campos y vuelve a importar."},400);
        const existing=await readAll(env);
        const key=b=>String(b.name||"").trim().toLocaleLowerCase("es")+"|"+b.day+"|"+b.month;
        const existingByKey=new Map(existing.map(b=>[key(b),b]));
        const normalized=list.map(b=>{const prior=existingByKey.get(key(b));return normalize({...b,id:prior?.id||asUuid(b.id)});});
        if(new Set(normalized.map(b=>key(b))).size!==normalized.length)return json({error:"El archivo contiene cumpleaños duplicados (mismo nombre, día y mes)."},400);
        if(supabaseReady(env)){
          if(normalized.length)await dbRequest(env,"POST","on_conflict=id",normalized,"resolution=merge-duplicates,return=minimal");
        } else {
          const byId=new Map(existing.map(b=>[b.id,b]));
          for(const b of normalized)byId.set(b.id,b);
          await env.BIRTHDAYS.put("all",JSON.stringify([...byId.values()]));
        }
        return json({ok:true,count:normalized.length,mode:"merge"});
      }
      if(url.pathname==="/api/birthdays"&&req.method==="POST"){
        const b=await req.json().catch(()=>({}));
        if(!validBirthday({...b,id:"new"}))return json({error:"Datos de cumpleaños inválidos"},400);
        const record=normalize({...b,id:crypto.randomUUID()});
        await saveRecord(env,record);return json({ok:true,id:record.id});
      }
      const match=url.pathname.match(/^\/api\/birthdays\/([^/]+)$/);
      if(match){
        const id=decodeURIComponent(match[1]);
        if(req.method==="PUT"){
          const b=await req.json().catch(()=>({}));
          if(!validBirthday({...b,id}))return json({error:"Datos inválidos"},400);
          const result=await updateRecord(env,id,normalize({...b,id}));
          if(!result?.length)return json({error:"No encontrado"},404);
          return json({ok:true});
        }
        if(req.method==="DELETE"){
          const result=await deleteRecord(env,id);
          if(!result?.length)return json({error:"No encontrado"},404);
          return json({ok:true});
        }
      }
      return json({error:"Ruta no encontrada"},404);
    } catch(error) {
      console.error("Birthday API failure:",error?.message||"unknown");
      return json({error:"No se pudo acceder a la base de datos. Revisa la configuración de Supabase."},502);
    }
  }
};
