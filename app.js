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
const state={admin:false,birthdays:[],all:[],monthOpen:null,selectedSabbat:null,wandOpenSabbat:null};
const fmt=(d,m)=>String(d).padStart(2,'0')+' · '+months[m-1];
function sign(day,month){const ranges=[[1,19,'Capricornio'],[1,20,'Acuario'],[2,19,'Piscis'],[3,21,'Aries'],[4,20,'Tauro'],[5,21,'Géminis'],[6,21,'Cáncer'],[7,23,'Leo'],[8,23,'Virgo'],[9,23,'Libra'],[10,23,'Escorpio'],[11,22,'Sagitario']];const starts=[[1,20],[2,19],[3,21],[4,20],[5,21],[6,21],[7,23],[8,23],[9,23],[10,23],[11,22],[12,22]];let idx=0;for(let i=0;i<starts.length;i++){if(month>starts[i][0]||(month===starts[i][0]&&day>=starts[i][1]))idx=(i+1)%12;}return zodiac[idx][0]}
function moonName(date=new Date()){const syn=29.530588853,known=new Date(Date.UTC(2000,0,6,18,14));let age=((date-known)/86400000%syn+syn)%syn;return age<1.85?'Luna nueva':age<7.38?'Creciente':age<9.23?'Cuarto creciente':age<14.76?'Gibosa creciente':age<16.61?'Luna llena':age<22.14?'Gibosa menguante':age<23.99?'Cuarto menguante':'Menguante'}
function seasonFor(date){const m=date.getMonth(),d=date.getDate();const ordered=[...sabbats].sort((a,b)=>a.month-b.month||a.day-b.day);let current=ordered[ordered.length-1];for(const s of ordered){if(m>s.month||(m===s.month&&d>=s.day))current=s;else break}return current}
function polar(cx,cy,r,a){let t=(a-90)*Math.PI/180;return [cx+r*Math.cos(t),cy+r*Math.sin(t)]}
function arcPath(cx,cy,r,a0,a1){let p1=polar(cx,cy,r,a0),p2=polar(cx,cy,r,a1);return `M${p1[0]} ${p1[1]} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${p2[0]} ${p2[1]}`}
const sabbatThemes={
Yule:{bg:'#101923',panel:'#182733',accent:'#b9d6e5',glow:'#8bb7d5',text:'#e6f1f5',glyph:'❄',subtitle:'EL SOL RENACE EN LA OSCURIDAD'},
Imbolc:{bg:'#21182a',panel:'#30213a',accent:'#e2c6e9',glow:'#c6a2d6',text:'#f5eaf7',glyph:'✿',subtitle:'LA PRIMERA LUZ DESPIERTA'},
Ostara:{bg:'#18231d',panel:'#24372a',accent:'#c6dda0',glow:'#91b978',text:'#edf5e5',glyph:'❀',subtitle:'EL EQUILIBRIO DE LA PRIMAVERA'},
Beltane:{bg:'#2a1722',panel:'#3c2030',accent:'#e5a0b5',glow:'#d76e91',text:'#faeaf0',glyph:'⚘',subtitle:'EL FUEGO DE LA VIDA FLORECE'},
Litha:{bg:'#2b2114',panel:'#40301b',accent:'#efd08a',glow:'#e8a83d',text:'#fff4d9',glyph:'☼',subtitle:'LA PLENITUD DE LA LUZ'},
Lughnasadh:{bg:'#2a2016',panel:'#403020',accent:'#e2b777',glow:'#c58b48',text:'#f8eddb',glyph:'✺',subtitle:'LA PRIMERA COSECHA'},
Mabon:{bg:'#281b19',panel:'#3b2823',accent:'#d69b78',glow:'#bd7655',text:'#f5e6dc',glyph:'❧',subtitle:'LA BALANZA Y LA GRATITUD'},
Samhain:{bg:'#17131e',panel:'#282033',accent:'#c3a2d7',glow:'#8f6da8',text:'#eee5f4',glyph:'☽',subtitle:'EL VELO ENTRE LOS MUNDOS'}
};
function sectorPath(cx,cy,rOuter,rInner,a0,a1){const p1=polar(cx,cy,rOuter,a0),p2=polar(cx,cy,rOuter,a1),p3=polar(cx,cy,rInner,a1),p4=polar(cx,cy,rInner,a0),large=a1-a0>180?1:0;return `M${p1[0]} ${p1[1]} A${rOuter} ${rOuter} 0 ${large} 1 ${p2[0]} ${p2[1]} L${p3[0]} ${p3[1]} A${rInner} ${rInner} 0 ${large} 0 ${p4[0]} ${p4[1]} Z`}

function sabbatIllustration(index,x,y){
 const motifs=[
 '<path d="M0 -18 L-12 4 H12 Z M0 -9 L-9 9 H9 Z M0 8 V17 M-14 -12 L-18 -16 M14 -12 L18 -16"/><path d="M-18 0 l-4 -4 m4 4 l-4 4 M18 0 l4 -4 m-4 4 l4 4"/>',
 '<path d="M-8 15 V-3 Q-8 -13 0 -19 Q8 -13 8 -3 V15 Z M-12 15 H12 M0 -23 Q-4 -29 0 -33 Q4 -29 0 -23"/><path d="M-4 2 Q0 -5 4 2"/>',
 '<path d="M0 -19 C15 -8 13 11 0 18 C-13 11 -15 -8 0 -19Z M0 -14 V14 M-1 -3 Q-12 -13 -15 -8 M1 3 Q12 -7 15 -2"/><circle cx="0" cy="1" r="4"/>',
 '<path d="M0 17 C-18 6 -14 -7 0 -18 C14 -7 18 6 0 17Z M0 -15 V15 M-13 -4 L13 5 M13 -4 L-13 5"/><circle r="4"/>',
 '<circle r="9"/><path d="M0 -25 V-14 M0 14 V25 M-25 0 H-14 M14 0 H25 M-18 -18 L-10 -10 M10 10 L18 18 M18 -18 L10 -10 M-10 10 L-18 18"/><circle r="3"/>',
 '<path d="M0 18 V-17 M0 -8 Q-13 -17 -13 -25 Q-2 -24 0 -15 M0 -1 Q13 -10 13 -19 Q2 -18 0 -8 M0 7 Q-12 0 -16 -6 Q-4 -7 0 0"/><path d="M-5 18 H5"/>',
 '<path d="M0 -17 C-18 -17 -19 7 0 17 C19 7 18 -17 0 -17Z M0 -14 V14 M-2 -3 Q-13 -15 -17 -7 M2 2 Q13 -10 17 -2"/><path d="M0 -17 Q-3 -25 -10 -27"/>',
 '<path d="M-17 0 Q-4 -20 15 -12 Q2 -4 -17 0Z M-17 0 L17 0 M-7 0 L-2 12 L4 0 M-2 12 L-7 18 M-2 12 L5 17"/><path d="M12 -19 A12 12 0 1 0 22 -2 A10 10 0 0 1 12 -19Z"/>'
 ];
 return '<g class="sabbat-art" transform="translate('+x+' '+y+')"><circle class="sabbat-art-halo" r="34"/><circle class="sabbat-art-ring" r="30"/><path class="sabbat-art-vine" d="M-27 19 Q-39 0 -25 -22 M27 19 Q39 0 25 -22 M-28 8 Q-37 3 -38 -7 M28 8 Q37 3 38 -7"/><path class="sabbat-art-leaves" d="M-27 8 Q-40 -1 -38 -10 Q-27 -7 -27 8 M27 8 Q40 -1 38 -10 Q27 -7 27 8 M-24 -9 Q-32 -20 -26 -27 Q-18 -20 -24 -9 M24 -9 Q32 -20 26 -27 Q18 -20 24 -9"/><g class="sabbat-art-drawing">'+motifs[index]+'</g><circle class="sabbat-art-berry" cx="-31" cy="16" r="2.2"/><circle class="sabbat-art-berry" cx="31" cy="16" r="2.2"/><path class="sabbat-art-star" d="M0 -37 L2 -32 L7 -30 L2 -28 L0 -23 L-2 -28 L-7 -30 L-2 -32Z"/></g>';
}
function renderWheel(){
 const svg=$('#yearWheel'),cx=320,cy=320;let out='<defs>';
 out+='<radialGradient id="wheelPaper"><stop offset="0" stop-color="#30233a"/><stop offset=".72" stop-color="#211827"/><stop offset="1" stop-color="#120f18"/></radialGradient><radialGradient id="wheelCoreFill"><stop offset="0" stop-color="#3b2b45"/><stop offset="1" stop-color="#120f18"/></radialGradient><linearGradient id="wandGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#c5a66b"/><stop offset="1" stop-color="#8b65a3"/></linearGradient><filter id="wheelGlow"><feGaussianBlur stdDeviation="3"/></filter>';
 sabbats.forEach((s,i)=>{out+='<radialGradient id="sabbatFill'+i+'" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="'+s.color+'" stop-opacity=".34"/><stop offset="1" stop-color="#17111f" stop-opacity=".92"/></radialGradient>'});
 out+='</defs><circle cx="320" cy="320" r="310" fill="url(#wheelPaper)" stroke="var(--season-accent)" stroke-width="1.5"/><circle class="wheel-outer" cx="320" cy="320" r="304"/><circle class="wheel-outer-inner" cx="320" cy="320" r="294"/><circle class="wheel-outer-inner" cx="320" cy="320" r="282"/>';
 for(let i=0;i<8;i++){
  const s=sabbats[i],mid=i*45,active=state.selectedSabbat===s.name,open=state.wandOpenSabbat===s.name;
  const w=polar(cx,cy,178,mid),t=polar(cx,cy,251,mid),d=polar(cx,cy,225,mid),textAngle=mid>180?mid-180:mid;
  out+='<g class="wheel-sabbat-hit '+(active?'is-active':'')+'" data-sabbat="'+s.name+'" role="button" tabindex="0" aria-label="Seleccionar '+s.name+'">';
  out+='<path class="wheel-sector" d="'+sectorPath(cx,cy,280,194,mid-22.5,mid+22.5)+'" fill="url(#sabbatFill'+i+')"/>';
  out+='<path class="wheel-sector-ornament" d="'+arcPath(cx,cy,280,mid-22.5,mid+22.5)+'"/><path class="wheel-sector-ornament inner" d="'+arcPath(cx,cy,194,mid-22.5,mid+22.5)+'"/>';
  const p=polar(cx,cy,194,mid-22.5),q=polar(cx,cy,280,mid-22.5);
  out+='<path class="wheel-spoke" d="M'+p[0]+' '+p[1]+' L'+q[0]+' '+q[1]+'"/>';
  out+='<text class="wheel-sabbat '+(open?'wheel-sabbat-open':'')+'" transform="translate('+t[0]+' '+t[1]+') rotate('+textAngle+')" text-anchor="middle">'+s.name.toUpperCase()+'</text>';
  out+='<text class="wheel-date-label" x="'+d[0]+'" y="'+(d[1]+3)+'" text-anchor="middle">'+s.date.toUpperCase()+'</text></g>';
  out+='<g class="sabbat-wand-hit '+(open?'is-open':'')+'" data-wand-sabbat="'+s.name+'" role="button" tabindex="0" aria-label="Mostrar cumpleaños de '+s.name+'" transform="translate('+w[0]+' '+w[1]+') rotate('+(mid+45)+')"><circle class="wand-aura" r="22"/><path class="wand-shaft" d="M-10 12 L10 -12"/><path class="wand-handle" d="M-10 12 L-6 8"/><path class="wand-spark" d="M0 -23 L2 -17 L8 -15 L2 -13 L0 -7 L-2 -13 L-8 -15 L-2 -17 Z M17 1 L18 5 L22 6 L18 8 L17 12 L15 8 L11 6 L15 5 Z M-17 -7 L-16 -3 L-12 -2 L-16 0 L-17 4 L-19 0 L-23 -2 L-19 -3 Z"/></g>';
  if(open){
   const people=publicRecords().filter(x=>sabbatIndexForDate(new Date(2001,x.month-1,x.day))===i).sort(sortBirthdays);
   out+='<g class="wheel-inline-birthdays" transform="translate(320 320) rotate('+mid+')">';
   if(people.length){people.forEach((p,j)=>{const y=-207+j*9;out+='<g class="wheel-birthday-name" data-wheel-birthday="'+esc(p.id)+'" role="button" tabindex="0" aria-label="Abrir cumpleaños de '+esc(p.name)+'"><rect x="-77" y="'+(y-8)+'" width="154" height="10" rx="5"/><text x="0" y="'+y+'" text-anchor="middle" textLength="146" lengthAdjust="spacingAndGlyphs">'+esc(p.name)+' · '+fmt(p.day,p.month).split(' · ')[0]+'</text></g>'})}
   else{out+='<text class="wheel-no-birthdays" x="0" y="-205" text-anchor="middle">SIN CUMPLEAÑOS PÚBLICOS</text>'}
   out+='</g>';
  }
 }
 const signs=['♑','♒','♓','♈','♉','♊','♋','♌','♍','♎','♏','♐'],signNames=['CAPRICORNIO','ACUARIO','PISCIS','ARIES','TAURO','GÉMINIS','CÁNCER','LEO','VIRGO','LIBRA','ESCORPIO','SAGITARIO'];
 for(let i=0;i<12;i++){const p=polar(cx,cy,165,i*30);out+='<g class="wheel-zodiac-group" transform="translate('+p[0]+' '+p[1]+')"><text class="wheel-zodiac" text-anchor="middle" y="6">'+signs[i]+'</text><title>'+signNames[i]+'</title></g>'}
 const moons=['☽','◔','◐','◕','●','◕','◑','◔'];
 for(let i=0;i<8;i++){const p=polar(cx,cy,291,i*45+22.5);out+='<text class="wheel-moon" x="'+p[0]+'" y="'+(p[1]+5)+'" text-anchor="middle">'+moons[i]+'</text>'}
 [186,181,151,145,137,102].forEach((r,j)=>{out+='<circle class="wheel-filigree-ring ring-'+j+'" cx="320" cy="320" r="'+r+'"/>'});
 for(let i=0;i<64;i++){const ang=i*5.625,p=polar(cx,cy,i%4===0?282:285,ang),q=polar(cx,cy,i%4===0?289:287,ang);out+='<path class="wheel-tick" d="M'+p[0]+' '+p[1]+' L'+q[0]+' '+q[1]+'"/>'}
 for(let i=0;i<40;i++){const ang=i*9,p=polar(cx,cy,143,ang);out+='<g class="wheel-leaf" transform="translate('+p[0]+' '+p[1]+') rotate('+ang+')"><path d="M0 0 C-8 -5 -9 -15 0 -20 C9 -15 8 -5 0 0Z"/><path d="M0 0 L0 -17"/></g>'}
 for(let i=0;i<8;i++){const ang=i*45,p=polar(cx,cy,143,ang);out+='<g class="wheel-blossom" transform="translate('+p[0]+' '+p[1]+')"><ellipse rx="3.5" ry="8"/><ellipse rx="3.5" ry="8" transform="rotate(45)"/><ellipse rx="3.5" ry="8" transform="rotate(90)"/><ellipse rx="3.5" ry="8" transform="rotate(135)"/><circle r="3.2"/></g>'}
 [['WINTER',0],['SPRING',90],['SUMMER',180],['AUTUMN',270]].forEach(([name,angle])=>{const p=polar(cx,cy,87,angle);out+='<text class="wheel-inner-season" x="'+p[0]+'" y="'+(p[1]+3)+'" text-anchor="middle">'+name+'</text>'});
 out+='<circle class="wheel-core" cx="320" cy="320" r="69"/><circle class="wheel-core-inner" cx="320" cy="320" r="61"/><path class="wheel-compass" d="M320 244 L338 302 L396 320 L338 338 L320 396 L302 338 L244 320 L302 302 Z"/><path class="wheel-compass-small" d="M320 263 L331 309 L377 320 L331 331 L320 377 L309 331 L263 320 L309 309 Z"/><circle class="wheel-center-disc" cx="320" cy="320" r="43"/>';
 // Cada cumpleaños ocupa un punto propio en el anillo exterior: el ángulo sigue el día del año y las pistas radiales separan fechas cercanas.
 const wheelPeople=(state.admin?[...state.all]:publicRecords()).filter(p=>p&&Number(p.month)>=1&&Number(p.month)<=12&&Number(p.day)>=1&&Number(p.day)<=31).sort(sortBirthdays);
 const laneLast=Array(4).fill(null);
 wheelPeople.forEach((person,index)=>{
  const date=new Date(2000,Number(person.month)-1,Number(person.day));
  if(date.getMonth()!==Number(person.month)-1||date.getDate()!==Number(person.day))return;
  const dayOfYear=Math.floor((date-new Date(2000,0,1))/86400000);
  const baseAngle=dayOfYear/366*360;
  let lane=laneLast.findIndex(last=>last===null||Math.min(Math.abs(baseAngle-last),360-Math.abs(baseAngle-last))>1.65);
  const overflow=lane<0;
  if(overflow)lane=index%laneLast.length;
  laneLast[lane]=baseAngle;
  const overflowShift=overflow?(Math.floor(index/laneLast.length)+1)*2.1*(index%2===0?1:-1):0;
  const angle=baseAngle+overflowShift;
  const point=polar(cx,cy,264+lane*5.4,angle);
  out+='<g class="wheel-birthday-marker" data-wheel-birthday="'+esc(person.id)+'" role="button" tabindex="0" aria-label="Abrir cumpleaños de '+esc(person.name)+' · '+fmt(person.day,person.month)+'" transform="translate('+point[0]+' '+point[1]+')"><title>'+esc(person.name)+' · '+fmt(person.day,person.month)+'</title><circle class="wheel-birthday-hit" r="8.5"/><circle class="wheel-birthday-orbit" r="5.2"/><path class="wheel-birthday-wand" d="M-2.8 2.8 L2.8 -2.8 M1.1 -3.4 L3.4 -1.1 M-3.4 1.1 L-1.1 3.4"/></g>';
 });
 svg.setAttribute('aria-label','Rueda del año con ocho festividades, doce meses, signos zodiacales y '+wheelPeople.length+' cumpleaños representados.');
 svg.innerHTML=out;
 svg.querySelectorAll('[data-sabbat]').forEach(el=>{const choose=()=>selectSabbat(el.dataset.sabbat);el.addEventListener('click',choose);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}})});
 svg.querySelectorAll('[data-wand-sabbat]').forEach(el=>{const open=()=>toggleSabbatBirthdays(el.dataset.wandSabbat);el.addEventListener('click',e=>{e.stopPropagation();open()});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();open()}})});
 svg.querySelectorAll('[data-wheel-birthday]').forEach(el=>{const open=()=>openCard(el.dataset.wheelBirthday);el.addEventListener('click',e=>{e.stopPropagation();open()});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();open()}})});
}
function nextBirthdayDate(person){const now=new Date(),year=now.getFullYear();let date=new Date(year,person.month-1,person.day);date.setHours(12,0,0,0);if(date<new Date(now.getFullYear(),now.getMonth(),now.getDate()))date=new Date(year+1,person.month-1,person.day);return date}
function setSeasonVideo(name){const video=$('#seasonVideo');if(!video)return;const season=({Yule:'winter',Imbolc:'winter',Ostara:'spring',Beltane:'spring',Litha:'summer',Lughnasadh:'summer',Mabon:'autumn',Samhain:'autumn'})[name]||'winter';const source='/media/seasons/'+season+'.mp4';if(video.dataset.season===season)return;video.dataset.season=season;video.classList.add('is-changing');const swap=()=>{video.querySelector('source').src=source;video.load();const play=video.play();if(play&&play.catch)play.catch(()=>{});video.classList.remove('is-changing')};if(video.readyState>0){video.addEventListener('transitionend',swap,{once:true});setTimeout(()=>{if(video.classList.contains('is-changing'))swap()},450)}else swap()}
function selectSabbat(name){const s=sabbats.find(x=>x.name===name);if(!s)return;state.selectedSabbat=name;setSeasonVideo(name);const theme=sabbatThemes[name];document.documentElement.dataset.sabbat=name.toLowerCase();$('#seasonGlyph').textContent=theme.glyph;$('#seasonTitle').textContent=s.name+' · '+s.season;$('#seasonText').textContent=s.text;$('#sabbatName').textContent=s.name;$('#sabbatDate').textContent=s.date;$('#wheelCoreGlyph').textContent=theme.glyph;$('#wheelCoreSub').textContent=theme.subtitle;$('#sabbatStrip').querySelectorAll('[data-sabbat]').forEach(el=>el.classList.toggle('is-active',el.dataset.sabbat===name));renderWheel()}
function watchSeasonCalendar(){let activeDate=new Date().toLocaleDateString('en-CA');const sync=()=>{const now=new Date(),today=now.toLocaleDateString('en-CA');if(today!==activeDate){activeDate=today;state.wandOpenSabbat=null;selectSabbat(seasonFor(now).name)}};setInterval(sync,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});window.addEventListener('focus',sync)}
function renderSeason(){const now=new Date(),s=seasonFor(now);state.selectedSabbat=s.name;$('#todayLabel').textContent=now.toLocaleDateString('es-CO',{day:'numeric',month:'long'});$('#moonPhase').textContent=moonName(now);$('#sabbatStrip').innerHTML=sabbats.map(x=>`<button type="button" class="sabbat-item ${x.name===s.name?'is-active':''}" data-sabbat="${x.name}"><b>${x.glyph}</b><span>${x.name} · ${x.date}</span></button>`).join('');$('#sabbatStrip').querySelectorAll('[data-sabbat]').forEach(el=>el.addEventListener('click',()=>selectSabbat(el.dataset.sabbat)));selectSabbat(s.name)}
function sabbatIndexForDate(date){const key=date.getMonth()*100+date.getDate(),ordered=[...sabbats].sort((a,b)=>a.month-b.month||a.day-b.day);let idx=ordered.length-1;for(let i=0;i<ordered.length;i++){const boundary=ordered[i].month*100+ordered[i].day;if(key>=boundary)idx=i;else break}return sabbats.indexOf(ordered[idx])}
function toggleSabbatBirthdays(name){const opening=state.wandOpenSabbat!==name;state.wandOpenSabbat=opening?name:null;selectSabbat(name);if(opening)openSabbatBirthdayWindow(name);else closeSabbatBirthdayWindow()}
function openSabbatBirthdayWindow(name){
 const modal=$('#sabbatBirthdayModal'),title=$('#sabbatBirthdayTitle'),list=$('#sabbatBirthdayList');
 const items=publicRecords().filter(x=>sabbatIndexForDate(new Date(2001,x.month-1,x.day))===sabbats.findIndex(s=>s.name===name)).sort(sortBirthdays);
 const monthNames=[...new Set(items.map(x=>months[x.month-1]))];
 title.textContent='Celebraciones de '+name;
 $('#sabbatBirthdayIntro').textContent=items.length?'Meses comprendidos: '+monthNames.join(' · ')+'. '+items.length+' cumpleaños en este tramo del ciclo.':'Este tramo todavía no tiene cumpleaños públicos registrados. Los doce meses permanecen representados en la rueda.';
 list.innerHTML=items.length?items.map(x=>'<button type="button" class="sabbat-birthday-row" data-sabbat-person="'+esc(x.id)+'"><span class="sabbat-person-seal">✧</span><span class="sabbat-person-copy"><b>'+esc(x.name)+'</b><small>'+fmt(x.day,x.month)+' · '+sign(x.day,x.month)+'</small></span><span class="sabbat-person-arrow">↗</span></button>').join(''):'<div class="sabbat-empty-state"><span>☾</span><p>El círculo espera nuevas celebraciones.</p></div>';
 list.querySelectorAll('[data-sabbat-person]').forEach(el=>el.addEventListener('click',()=>{closeSabbatBirthdayWindow();openCard(el.dataset.sabbatPerson)}));
 modal.hidden=false;modal.querySelector('.sabbat-birthday-dialog').focus();
}
function closeSabbatBirthdayWindow(){$('#sabbatBirthdayModal').hidden=true}
function sortBirthdays(a,b){return a.month-b.month||a.day-b.day||a.name.localeCompare(b.name,'es')}
function publicRecords(){return state.all.filter(x=>x.privacy==='public')}
function renderBirthdays(){const visible=publicRecords().sort(sortBirthdays);state.birthdays=state.admin?[...state.all]:visible;renderMembers();$('#birthdayCount').textContent=visible.length;$('#emptyBirthdays').hidden=visible.length>0;$('#birthdayConstellation').innerHTML=visible.map(x=>`<button class="birthday-token season-${seasonFor(new Date(nextBirthdayDate(x))).name.toLowerCase()}" data-birthday="${esc(x.id)}"><span class="wand">🪄</span><span><span class="token-name">${esc(x.name)}</span><span class="token-date">${fmt(x.day,x.month)} · ${sign(x.day,x.month)}</span></span></button>`).join('');$('#monthList').innerHTML=months.map((m,i)=>{let rows=visible.filter(x=>x.month===i+1);return `<details class="month-item"><summary>${m}<span>${rows.length?rows.length+' ✧':'—'}</span></summary><div class="month-people">${rows.length?rows.map(x=>`<button data-birthday="${esc(x.id)}">${esc(x.name)} · ${x.day}</button>`).join(''):'Aún no hay celebraciones públicas.'}</div></details>`}).join('');document.querySelectorAll('[data-birthday]').forEach(el=>el.addEventListener('click',()=>openCard(el.dataset.birthday)));renderWheel()}
function renderMembers(){const list=$('#membersList');if(!list)return;const rows=[...(state.admin?state.all:publicRecords())].sort((a,b)=>a.name.localeCompare(b.name,'es'));list.innerHTML=rows.map(x=>'<div class="member-row"><span class="member-mark">✧</span><span class="member-name">'+esc(x.name)+'</span><span class="member-date">'+fmt(x.day,x.month)+'</span></div>').join('')||'<p class="members-empty">El directorio todavía no tiene integrantes visibles.</p>';}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openCard(id){let x=state.birthdays.find(y=>y.id===id);if(!x)return;const date=nextBirthdayDate(x),s=seasonFor(date),theme=sabbatThemes[s.name];$('#cardName').textContent=x.name;$('#cardDate').textContent=fmt(x.day,x.month);$('#cardZodiac').textContent=sign(x.day,x.month);$('#cardMoon').textContent='☾ Fase lunar del próximo cumpleaños: '+moonName(date);$('#cardSeason').textContent=theme.glyph+' '+s.season+' · '+s.name;$('#birthdayModal').querySelector('.birthday-card').dataset.season=s.name.toLowerCase();const crown={Yule:'❄ ✧ ❄ ✧ ❄',Imbolc:'✿ ❄ ✿ ❄ ✿',Ostara:'❀ ❁ ❀ ❁ ❀',Beltane:'⚘ ❀ ⚘ ❀ ⚘',Litha:'☼ ✧ ☼ ✧ ☼',Lughnasadh:'❋ 🌾 ❋ 🌾 ❋',Mabon:'🍂 ❧ 🍂 ❧ 🍂',Samhain:'☽ ✧ ☾ ✧ ☽'}[s.name]||'✧ ❀ ✧';$('#cardWreath').dataset.season=s.name.toLowerCase();$('#cardWreath').dataset.crown=crown;$('#cardWreath').textContent='';$('#cardWish').textContent='¡Feliz cumpleaños, '+x.name+'! Que esta nueva vuelta al sol te traiga magia, alegría y muchos motivos para florecer.';const photo=$('#cardPhoto');if(x.photo){photo.src=x.photo;photo.hidden=false}else{photo.removeAttribute('src');photo.hidden=true}$('#birthdayModal').hidden=false}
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
function excelDateParts(value){if(value instanceof Date&&!Number.isNaN(value.getTime()))return {day:value.getUTCDate(),month:value.getUTCMonth()+1};if(typeof value==='number'&&value>0){const d=XLSX.SSF.parse_date_code(value);if(d)return {day:d.d,month:d.m}}const s=String(value??'').trim();if(!s)return null;let m=s.match(/^(\d{1,2})[\/-](\d{1,2})(?:[\/-]\d{2,4})?$/);if(m)return {day:Number(m[1]),month:Number(m[2])};m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return {day:Number(m[3]),month:Number(m[2])};const names=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];const n=headerKey(s);for(let i=0;i<names.length;i++){if(n.includes(names[i])){const day=Number((s.match(/\d{1,2}/)||[])[0]);if(day)return {day,month:i+1}}}return null}
function parseExcelBirthdays(rows){if(!rows.length)throw Error('La hoja está vacía.');let headerAt=-1,headers=[];for(let i=0;i<Math.min(rows.length,12);i++){const h=rows[i].map(headerKey);if(h.some(x=>['nombre','nombres','nombrecompleto','name','fullname','persona','integrante','participante'].includes(x))){headerAt=i;headers=h;break}}if(headerAt<0)throw Error('No encontré una columna de nombres. Usa un encabezado como Nombre, y opcionalmente Día, Mes o Fecha de nacimiento.');const find=keys=>headers.findIndex(h=>keys.includes(h));const nameCol=find(['nombre','nombres','nombrecompleto','name','fullname','persona','integrante','participante']);const dayCol=find(['dia','diadenacimiento','day']);const monthCol=find(['mes','mesdenacimiento','month']);const dateCol=find(['fecha','fechadenacimiento','fechadenacimiento','cumpleanos','fechacumpleanos','birthday','date']);const privacyCol=find(['privacidad','visibilidad','privacy','visiblepara']);const photoCol=find(['foto','fotourl','photo','imagen','image']);if(nameCol<0)throw Error('Falta la columna Nombre.');const monthNames=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];const out=[];for(let i=headerAt+1;i<rows.length;i++){const row=rows[i]||[];const name=String(row[nameCol]??'').trim();if(!name)continue;let day=dayCol>=0?Number(row[dayCol]):NaN;let monthValue=monthCol>=0?row[monthCol]:'';let month=Number(monthValue);if(!Number.isFinite(month)||month<1||month>12){const mk=headerKey(monthValue);month=monthNames.findIndex(x=>headerKey(x)===mk)+1}if((!Number.isInteger(day)||!Number.isInteger(month))&&dateCol>=0){const p=excelDateParts(row[dateCol]);if(p){day=p.day;month=p.month}}if(!Number.isInteger(day)||day<1||day>31||!Number.isInteger(month)||month<1||month>12)throw Error('Revisa la fila '+(i+1)+': falta un día o mes válido para '+name+'.');const rawPrivacy=privacyCol>=0?headerKey(row[privacyCol]):'public';const privacy=['admin','privado','privada','soloadministracion','administracion','private'].includes(rawPrivacy)?'admin':'public';const photo=photoCol>=0?String(row[photoCol]??'').trim():'';out.push({name,day,month,privacy,...(photo.startsWith('https://')?{photo}: {})})}if(!out.length)throw Error('No encontré cumpleaños debajo de los encabezados.');return out}
async function importJson(){const file=$('#importFile').files[0];if(!file){$('#adminMessage').textContent='Selecciona tu archivo de Excel.';return}try{let records;if(/\.json$/i.test(file.name)){const data=JSON.parse(await file.text());records=Array.isArray(data)?data:data.birthdays;if(!Array.isArray(records))throw Error('El JSON no contiene una lista de cumpleaños.')}else{if(typeof XLSX==='undefined')throw Error('No se pudo cargar el lector de Excel. Recarga la página e inténtalo de nuevo.');const workbook=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});let rows=[];for(const sheet of workbook.SheetNames){const candidate=XLSX.utils.sheet_to_json(workbook.Sheets[sheet],{header:1,raw:true,defval:''});if(candidate.slice(0,12).some(r=>r.some(c=>['nombre','nombres','nombrecompleto','name','fullname','persona','integrante','participante'].includes(headerKey(c))))){rows=candidate;break}}records=parseExcelBirthdays(rows)}if(records.length>500)throw Error('Puedes importar un máximo de 500 cumpleaños por archivo.');if(!confirm('Se encontraron '+records.length+' cumpleaños. Los registros del archivo se añadirán o actualizarán sin borrar los demás. ¿Continuar?'))return;const result=await api('/import',{method:'POST',body:JSON.stringify({birthdays:records})});await loadData();$('#importFile').value='';$('#adminMessage').textContent='Importación completada: '+result.count+' cumpleaños.'}catch(e){$('#adminMessage').textContent=e.message}}
async function adminLogin(){const code=prompt('Código de administración:');if(!code)return;try{await api('/login',{method:'POST',body:JSON.stringify({code})});state.admin=true;$('#adminOpen').hidden=false;await loadData();showAdmin()}catch(e){alert(e.message)}}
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
 const unique=new Map();
 for(const b of out){const k=headerKey(b.name)+'|'+b.day+'|'+b.month;const prior=unique.get(k);if(!prior)unique.set(k,b);else if(b.privacy==='admin')prior.privacy='admin';}
 return [...unique.values()];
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
function init(){renderWheel();renderSeason();watchSeasonCalendar();months.forEach((m,i)=>$('#personMonth').add(new Option(m,i+1)));$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();$('#loginError').textContent='';try{await login($('#accessCode').value)}catch(err){$('#loginError').textContent=err.message}});$('#adminOpen').onclick=showAdmin;$('#currentCycleBtn').onclick=()=>{state.wandOpenSabbat=null;selectSabbat(seasonFor(new Date()).name)};const wheelSection=$('#rueda'),discoverBtn=$('#discoverWheel');wheelSection.hidden=true;discoverBtn.setAttribute('aria-controls','rueda');discoverBtn.setAttribute('aria-expanded','false');discoverBtn.innerHTML='Descubrir la rueda <span>↓</span>';discoverBtn.onclick=()=>{if(!wheelSection.hidden)return;wheelSection.hidden=false;discoverBtn.setAttribute('aria-expanded','true');discoverBtn.innerHTML='La rueda ha despertado <span>✧</span>';state.wandOpenSabbat=null;selectSabbat(seasonFor(new Date()).name);const frame=$('.wheel-frame');frame.classList.remove('wheel-awakened');void frame.offsetWidth;frame.classList.add('wheel-awakened');wheelSection.scrollIntoView({behavior:'smooth',block:'start'})};$('#logoutBtn').onclick=async()=>{try{await api('/logout',{method:'POST'})}catch{}location.reload()};$('#birthdayForm').addEventListener('submit',saveRecord);$('#cancelEdit').onclick=resetForm;$('#importBtn').onclick=importJson;document.querySelectorAll('[data-close-modal]').forEach(x=>x.onclick=closeCard);document.querySelectorAll('[data-close-sabbat-window]').forEach(x=>x.onclick=closeSabbatBirthdayWindow);document.querySelectorAll('[data-close-admin]').forEach(x=>x.onclick=closeAdmin);document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#sabbatBirthdayModal').hidden)closeSabbatBirthdayWindow();else if(!$('#birthdayModal').hidden)closeCard();else if(!$('#adminPanel').hidden)closeAdmin()});$('#socialLinks').querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{if(a.getAttribute('href')==='#'){e.preventDefault();alert('Los enlaces oficiales se configuran en la variable SOCIAL_LINKS del archivo app.js.')}}));api('/session').then(async d=>{state.admin=!!d.admin;$('#loginScreen').hidden=true;$('#app').hidden=false;$('#adminOpen').hidden=!state.admin;await loadData()}).catch(()=>{});}
init();