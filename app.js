const $=s=>document.querySelector(s);
const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const sabbats=[
{name:'Yule',date:'21 dic',month:11,day:21,glyph:'❄',season:'Invierno',text:'La noche más larga guarda la promesa del regreso de la luz.',color:'#a6b8c8'},
{name:'Imbolc',date:'1 feb',month:1,day:1,glyph:'✿',season:'Primeras luces',text:'La tierra comienza a despertar. La semilla recuerda cómo florecer.',color:'#d9c6df'},
{name:'Ostara',date:'20 mar',month:2,day:20,glyph:'❀',season:'Primavera',text:'Equilibrio, brotes nuevos y la promesa de una vida que renace.',color:'#a9bd83'},
{name:'Beltane',date:'1 may',month:4,day:1,glyph:'⚘',season:'Floración',text:'La abundancia abre sus pétalos: el mundo se llena de color y deseo.',color:'#c78b9b'},
{name:'Litha',date:'21 jun',month:5,day:21,glyph:'☼',season:'Verano',text:'La luz alcanza su plenitud. Celebramos el fuego y la generosidad.',color:'#d8b875'},
{name:'Lughnasadh',date:'1 ago',month:7,day:1,glyph:'✺',season:'Primera cosecha',text:'Agradecemos los frutos del trabajo y todo aquello que ya maduró.',color:'#c99a65'},
{name:'Mabon',date:'22 sep',month:8,day:22,glyph:'❧',season:'Otoño',text:'La balanza vuelve a su centro. Hojas doradas, gratitud y descanso.',color:'#b77c61'},
{name:'Samhain',date:'31 oct',month:9,day:31,glyph:'☽',season:'Umbral',text:'El velo se vuelve tenue. Honramos la memoria y el misterio.',color:'#96769d'}
];
const zodiac=[['Capricornio',19],['Acuario',18],['Piscis',20],['Aries',19],['Tauro',20],['Géminis',20],['Cáncer',22],['Leo',22],['Virgo',22],['Libra',22],['Escorpio',21],['Sagitario',21]];
const state={admin:false,birthdays:[],all:[],monthOpen:null};
const fmt=(d,m)=>String(d).padStart(2,'0')+' · '+months[m-1];
function sign(day,month){const bounds=[20,19,21,20,21,21,23,23,23,23,22,22];let idx=month-1;if(day>bounds[idx])idx=(idx+1)%12;return zodiac[idx][0]}
function moonName(date=new Date()){const syn=29.530588853,known=new Date(Date.UTC(2000,0,6,18,14));let age=((date-known)/86400000%syn+syn)%syn;return age<1.85?'Luna nueva':age<7.38?'Creciente':age<9.23?'Cuarto creciente':age<14.76?'Gibosa creciente':age<16.61?'Luna llena':age<22.14?'Gibosa menguante':age<23.99?'Cuarto menguante':'Menguante'}
function seasonFor(date){const m=date.getMonth(),d=date.getDate();let current=sabbats[0];for(const s of sabbats){if(m>s.month||(m===s.month&&d>=s.day))current=s}if(m===0&&d<1)current=sabbats[7];return current}
function polar(cx,cy,r,a){let t=(a-90)*Math.PI/180;return [cx+r*Math.cos(t),cy+r*Math.sin(t)]}
function arcPath(cx,cy,r,a0,a1){let p1=polar(cx,cy,r,a0),p2=polar(cx,cy,r,a1);return `M${p1[0]} ${p1[1]} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${p2[0]} ${p2[1]}`}
function renderWheel(){const svg=$('#yearWheel'),cx=320,cy=320;let out='<defs><radialGradient id="core"><stop stop-color="#52365b"/><stop offset="1" stop-color="#21182a"/></radialGradient></defs>';for(let r of [92,116,143,190,224,252,280,302])out+=`<circle class="wheel-ring" cx="320" cy="320" r="${r}" stroke-width="${r===252?2:1}"/>`;for(let i=0;i<8;i++){let a=i*45, p=polar(cx,cy,268,a);let color=['#9aaec0','#c8b4d0','#a9bd83','#c78b9b','#d8b875','#c99a65','#b77c61','#96769d'][i];out+=`<path d="${arcPath(cx,cy,252,a-19,a+19)}" fill="none" stroke="${color}" stroke-width="23" stroke-linecap="round" opacity=".3"/>`;let [x,y]=polar(cx,cy,218,a);out+=`<text class="wheel-sabbat" x="${x}" y="${y+5}" text-anchor="middle">${sabbats[i].name}</text>`;let [gx,gy]=polar(cx,cy,174,a);out+=`<text class="wheel-symbol" x="${gx}" y="${gy+7}" text-anchor="middle">${sabbats[i].glyph}</text>`;let [zx,zy]=polar(cx,cy,286,a+22.5);out+=`<text class="wheel-small" x="${zx}" y="${zy+3}" text-anchor="middle">${['♑','♒','♓','♈','♉','♊','♋','♌'][i]}</text>`;let [mx,my]=polar(cx,cy,286,a-22.5);out+=`<text class="wheel-small" x="${mx}" y="${my+3}" text-anchor="middle">${['☽','◐','○','◑','☾','◕','●','◔'][i]}</text>`;let [px,py]=polar(cx,cy,303,a);out+=`<text class="wheel-symbol" x="${px}" y="${py+4}" text-anchor="middle" font-size="12">✧</text>`;}for(let i=0;i<12;i++){let a=i*30,[x,y]=polar(cx,cy,120,a);out+=`<text class="wheel-label" x="${x}" y="${y+4}" text-anchor="middle">${['♑','♒','♓','♈','♉','♊','♋','♌','♍','♎','♏','♐'][i]}</text>`;}for(let i=0;i<48;i++){let a=i*7.5,[x,y]=polar(cx,cy,i%4===0?260:258,a);out+=`<circle cx="${x}" cy="${y}" r="${i%4===0?2:1}" fill="#c5a66b" opacity=".7"/>`;}out+='<circle cx="320" cy="320" r="85" fill="url(#core)" stroke="#c5a66b" stroke-opacity=".55"/>';svg.innerHTML=out}
function renderSeason(){const now=new Date(),s=seasonFor(now);$('#seasonGlyph').textContent=s.glyph;$('#seasonTitle').textContent=s.season;$('#seasonText').textContent=s.text;$('#sabbatName').textContent=s.name;$('#sabbatDate').textContent=s.date;$('#moonPhase').textContent=moonName(now);$('#todayLabel').textContent=now.toLocaleDateString('es-CO',{day:'numeric',month:'long'});$('#sabbatStrip').innerHTML=sabbats.map(x=>`<div class="sabbat-item"><b>${x.glyph}</b><span>${x.name} · ${x.date}</span></div>`).join('')}
function sortBirthdays(a,b){return a.month-b.month||a.day-b.day||a.name.localeCompare(b.name,'es')}
function publicRecords(){return state.all.filter(x=>x.privacy==='public')}
function renderBirthdays(){const visible=publicRecords().sort(sortBirthdays);state.birthdays=visible;$('#birthdayCount').textContent=visible.length;$('#emptyBirthdays').hidden=visible.length>0;$('#birthdayConstellation').innerHTML=visible.map(x=>`<button class="birthday-token" data-birthday="${esc(x.id)}"><span class="wand">⚚</span><span><span class="token-name">${esc(x.name)}</span><span class="token-date">${fmt(x.day,x.month)}</span></span></button>`).join('');$('#monthList').innerHTML=months.map((m,i)=>{let rows=visible.filter(x=>x.month===i+1);return `<details class="month-item"><summary>${m}<span>${rows.length?rows.length+' ✧':'—'}</span></summary><div class="month-people">${rows.length?rows.map(x=>`<button data-birthday="${esc(x.id)}">${esc(x.name)} · ${x.day}</button>`).join(''):'Aún no hay celebraciones públicas.'}</div></details>`}).join('');document.querySelectorAll('[data-birthday]').forEach(el=>el.addEventListener('click',()=>openCard(el.dataset.birthday)))}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openCard(id){let x=state.birthdays.find(y=>y.id===id);if(!x)return;$('#cardName').textContent=x.name;$('#cardDate').textContent=fmt(x.day,x.month);$('#cardZodiac').textContent=sign(x.day,x.month);let wreath=['❀ ✧ ❀','✿ ☽ ✿','❁ ✧ ❁','⚘ ☾ ⚘'][Math.floor((x.month-1)/3)];$('#cardWreath').textContent=wreath;const photo=$('#cardPhoto');if(x.photo){photo.src=x.photo;photo.hidden=false}else{photo.removeAttribute('src');photo.hidden=true}$('#birthdayModal').hidden=false}
function closeCard(){$('#birthdayModal').hidden=true}
async function api(path,options={}){let res=await fetch('/api'+path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});let data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||'No se pudo completar la solicitud');return data}
async function loadData(){const data=await api('/birthdays');state.all=data.birthdays||[];renderBirthdays();if(state.admin)renderAdmin()}
async function login(code){let data=await api('/login',{method:'POST',body:JSON.stringify({code})});state.admin=!!data.admin;$('#loginScreen').hidden=true;$('#app').hidden=false;$('#adminOpen').hidden=!state.admin;await loadData()}
function showAdmin(){if(!state.admin)return;$('#adminPanel').hidden=false;renderAdmin()}
function closeAdmin(){$('#adminPanel').hidden=true;resetForm()}
function resetForm(){$('#birthdayForm').reset();$('#editId').value='';$('#cancelEdit').hidden=true;$('#adminMessage').textContent=''}
function renderAdmin(){if(!state.admin)return;let rows=[...state.all].sort(sortBirthdays);$('#adminCount').textContent=rows.length;$('#adminBirthdayList').innerHTML=rows.map(x=>`<div class="admin-row"><div><b>${esc(x.name)}</b><small>${fmt(x.day,x.month)} · ${x.privacy==='public'?'Visibles al círculo':'Solo administración'}</small></div><button data-edit="${esc(x.id)}">Editar</button><button data-delete="${esc(x.id)}" aria-label="Eliminar ${esc(x.name)}">×</button></div>`).join('')||'<p class="admin-intro">Todavía no hay registros.</p>';document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editRecord(b.dataset.edit));document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteRecord(b.dataset.delete))}
function editRecord(id){let x=state.all.find(y=>y.id===id);if(!x)return;$('#editId').value=x.id;$('#personName').value=x.name;$('#personDay').value=x.day;$('#personMonth').value=x.month;$('#personPrivacy').value=x.privacy;$('#personPhoto').value=x.photo||'';$('#cancelEdit').hidden=false;$('#personName').focus()}
async function deleteRecord(id){let x=state.all.find(y=>y.id===id);if(!x||!confirm('¿Eliminar el cumpleaños de '+x.name+'?'))return;try{await api('/birthdays/'+encodeURIComponent(id),{method:'DELETE'});await loadData()}catch(e){alert(e.message)}}
async function saveRecord(e){e.preventDefault();let id=$('#editId').value;let body={name:$('#personName').value.trim(),day:Number($('#personDay').value),month:Number($('#personMonth').value),privacy:$('#personPrivacy').value,photo:$('#personPhoto').value.trim()};try{await api('/birthdays'+(id?'/'+encodeURIComponent(id):''),{method:id?'PUT':'POST',body:JSON.stringify(body)});resetForm();await loadData();$('#adminMessage').textContent='Nacimiento guardado.'}catch(e){$('#adminMessage').textContent=e.message}}
function headerKey(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function excelDateParts(value){if(value instanceof Date&&!Number.isNaN(value.getTime()))return {day:value.getUTCDate(),month:value.getUTCMonth()+1};if(typeof value==='number'&&value>0){const d=XLSX.SSF.parse_date_code(value);if(d)return {day:d.d,month:d.m}}const s=String(value??'').trim();if(!s)return null;let m=s.match(/^(\d{1,2})[\/-](\d{1,2})(?:[\/-]\d{2,4})?$/);if(m)return {day:Number(m[1]),month:Number(m[2])};m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return {day:Number(m[3]),month:Number(m[2])};return null}
function parseExcelBirthdays(rows){
 if(!rows.length)throw Error('La hoja está vacía.');
 const norm=rows.map(r=>(r||[]).map(headerKey));
 const headerAt=norm.findIndex(r=>r.some(h=>h.includes('nombreomagico')||h.includes('comotegustariaquellamaramos')||['nombre','nombres','name','fullname'].includes(h)));
 if(headerAt<0)throw Error('No reconocí los encabezados de este Excel. Comprueba que estás subiendo el archivo de respuestas del formulario del Coven.');
 const headers=norm[headerAt],find=(fn)=>headers.findIndex(fn);
 const magicCol=find(h=>h.includes('nombreomagico')||h.includes('nombremagico')||h==='nombre'||h==='name');
 const preferredCol=find(h=>h.includes('comotegustariaquellamaramos')||h.includes('llamaramos')||h.includes('nombrepreferido')||h==='alias');
 const dayCol=find(h=>h==='dia'||h==='diadenacimiento'||h==='day');
 const monthCol=find(h=>h==='mes'||h==='mesdenacimiento'||h==='month');
 const dateCol=find(h=>h.includes('que dia es tu cumpleanos')||h.includes('fechadenacimiento')||h==='fecha'||h==='birthday');
 const consentCol=find(h=>h.includes('autorizas')||h.includes('compartanconlosintegrantes')||h.includes('compartir')&&h.includes('cumpleanos')||h.includes('visibilidad')||h.includes('privacidad'));
 const photoCol=find(h=>h==='foto'||h==='fotourl'||h==='photo'||h==='imagen');
 const monthNames=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
 const out=[];
 for(let i=headerAt+1;i<rows.length;i++){
  const row=rows[i]||[];
  const preferred=preferredCol>=0?String(row[preferredCol]??'').trim():'';
  const magic=magicCol>=0?String(row[magicCol]??'').trim():'';
  const name=(preferred||magic).trim();
  if(!name)continue;
  let day=dayCol>=0?parseInt(String(row[dayCol]??'').trim(),10):NaN;
  let monthValue=monthCol>=0?row[monthCol]:'';
  let month=parseInt(String(monthValue??'').trim(),10);
  if(!Number.isInteger(month)||month<1||month>12)month=monthNames.findIndex(x=>headerKey(x)===headerKey(monthValue))+1;
  if((!Number.isInteger(day)||!Number.isInteger(month))&&dateCol>=0){const p=excelDateParts(row[dateCol]);if(p){day=p.day;month=p.month}}
  if(!Number.isInteger(day)||day<1||day>31||!Number.isInteger(month)||month<1||month>12)throw Error('Revisa la fila '+(i+1)+': no pude leer el día y el mes del cumpleaños de '+name+'.');
  const consent=consentCol>=0?headerKey(row[consentCol]):'';
  const privacy=consent.includes('prefieromantener')||consent.includes('privado')||consent.includes('soloconozcanlaspersonasencargadas')?'admin':'public';
  const photo=photoCol>=0?String(row[photoCol]??'').trim():'';
  out.push({name,day,month,privacy,...(photo.startsWith('https://')?{photo}:{})});
 }
 if(!out.length)throw Error('Encontré los encabezados, pero no hay respuestas con nombres y cumpleaños debajo.');
 const seen=new Set(),dupes=[];
 for(const b of out){const k=headerKey(b.name)+'|'+b.day+'|'+b.month;if(seen.has(k))dupes.push(b.name);seen.add(k)}
 if(dupes.length)throw Error('Hay respuestas repetidas para: '+[...new Set(dupes)].join(', ')+'. Corrige o elimina las filas repetidas en el Excel antes de importar.');
 return out;
}
async function importJson(){
 const file=$('#importFile').files[0];
 if(!file){$('#adminMessage').textContent='Selecciona el archivo Excel del Coven.';return}
 try{
  let records;
  if(/\.json$/i.test(file.name)){const data=JSON.parse(await file.text());records=Array.isArray(data)?data:data.birthdays;if(!Array.isArray(records))throw Error('El JSON no contiene una lista de cumpleaños.')}
  else{
   if(typeof XLSX==='undefined')throw Error('No se pudo cargar el lector de Excel. Comprueba tu conexión y recarga la página.');
   const workbook=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
   let rows=null;
   for(const sheet of workbook.SheetNames){const candidate=XLSX.utils.sheet_to_json(workbook.Sheets[sheet],{header:1,raw:true,defval:''});if(candidate.some(r=>r.some(c=>headerKey(c).includes('nombreomagico')||headerKey(c).includes('comotegustariaquellamaramos')||headerKey(c)==='nombre'))){rows=candidate;break}}
   if(!rows)throw Error('No encontré la hoja de respuestas del formulario. Verifica que seleccionaste el Excel correcto.');
   records=parseExcelBirthdays(rows);
  }
  if(records.length>500)throw Error('Puedes importar un máximo de 500 cumpleaños por archivo.');
  const preview=records.slice(0,6).map(b=>b.name+' — '+String(b.day).padStart(2,'0')+'/'+String(b.month).padStart(2,'0')).join('\n');
  if(!confirm('El archivo contiene '+records.length+' cumpleaños.\\n\\n'+preview+(records.length>6?'\n… y '+(records.length-6)+' más.':'')+'\\n\\nLos cumpleaños se añadirán o actualizarán sin borrar los demás. ¿Continuar?'))return;
  const result=await api('/import',{method:'POST',body:JSON.stringify({birthdays:records})});
  await loadData();$('#importFile').value='';$('#adminMessage').textContent='Importación completada: '+result.count+' cumpleaños.';
 }catch(e){$('#adminMessage').textContent=e.message||'No se pudo leer el archivo.'}
}async function adminLogin(){const code=prompt('Código de administración:');if(!code)return;try{await api('/login',{method:'POST',body:JSON.stringify({code})});state.admin=true;$('#adminOpen').hidden=false;await loadData();showAdmin()}catch(e){alert(e.message)}}
function init(){renderWheel();renderSeason();months.forEach((m,i)=>$('#personMonth').add(new Option(m,i+1)));$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();$('#loginError').textContent='';try{await login($('#accessCode').value)}catch(err){$('#loginError').textContent=err.message}});$('#adminOpen').onclick=showAdmin;$('#adminLoginBtn').onclick=adminLogin;$('#logoutBtn').onclick=async()=>{try{await api('/logout',{method:'POST'})}catch{}location.reload()};$('#birthdayForm').addEventListener('submit',saveRecord);$('#cancelEdit').onclick=resetForm;$('#importBtn').onclick=importJson;document.querySelectorAll('[data-close-modal]').forEach(x=>x.onclick=closeCard);document.querySelectorAll('[data-close-admin]').forEach(x=>x.onclick=closeAdmin);$('#socialLinks').querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{if(a.getAttribute('href')==='#'){e.preventDefault();alert('Los enlaces oficiales se configuran en la variable SOCIAL_LINKS del archivo app.js.')}}));api('/session').then(async d=>{state.admin=!!d.admin;$('#loginScreen').hidden=true;$('#app').hidden=false;$('#adminOpen').hidden=!state.admin;await loadData()}).catch(()=>{});}
init();