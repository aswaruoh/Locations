const BASEPATH='/Locations';

const D=window.DATA;const COLS=['#d6336c','#2b8a3e','#e8590c','#7048e8','#0c8599'];
let here=null;const asset=document.currentScript.src.replace(/viewer\.js.*$/,'');
const q=new URLSearchParams(location.search);const flo=Object.keys(D.floors);
const all=[];flo.forEach(f=>Object.keys(D.floors[f].pts).forEach(c=>{all.push(f+'-'+c)}));
all.sort();let cur=window.CODE.replace(D.b+'-','');if(!all.includes(cur))cur=all[0];
let floor=cur.split('-')[0];const hidden={};
const $=id=>document.getElementById(id);
$('bt').textContent=D.title;
$('sel').innerHTML=all.map(c=>`<option value="${c}">${D.b}-${c}</option>`).join('');
function starts(f){return Object.keys(D.floors[f].pts).filter(c=>/^ST/.test(c)||(f==='G'&&/^(EN|DSE|EH)/.test(c)))}
function corridorX(f){const p=D.floors[f].pts;return p.COR?p.COR[0]:0.5}
function path(f,s,t,tc){const F=D.floors[f],p=F.pts,a=p[s],b=t,ce=tc&&F.cells&&F.cells[tc];
  if(F.land){const cy=p.COR?p.COR[1]:0.5;
    if(ce&&ce.d){const dx=ce.d[0];return [a,[a[0],cy],[dx,cy],[dx,ce.d[1]],[dx,b[1]],b]}
    return [a,[a[0],cy],[b[0],cy],b]}
  const cx=corridorX(f);
  if(ce&&ce.v){const v=ce.v;return [a,[cx,a[1]],[cx,v[0][1]],...v,b]} // private toilet: through its parent room
  if(ce&&ce.d){const dy=ce.d[1];return [a,[cx,a[1]],[cx,dy],[ce.d[0],dy],[b[0],dy],b]}
  return [a,[cx,a[1]],[cx,b[1]],b]}
function routesFor(f,tgt){ // list of {id,label,floor,pts,dash}
  const r=[],tf=cur.split('-')[0],tc=cur.slice(2),P=D.floors[f].pts;
  if(f===tf){starts(f).filter(s=>s!==tc).forEach(s=>{const lab=/^ST/.test(s)?'من الدرج '+s:'من المدخل '+s;r.push({id:f+s,label:lab,pts:path(f,s,tgt,tc),dash:false})})}
  else if(f==='G'){ // reach the stairs from entrances
    const ents=starts('G').filter(c=>!/^ST/.test(c)),sts=starts('G').filter(c=>/^ST/.test(c));
    ents.forEach(e=>sts.forEach(s=>r.push({id:'G'+e+s,label:`من ${e} إلى الدرج ${s}`,pts:path('G',e,P[s]),dash:true})))}
  return r}
function draw(){
  const F=D.floors[floor],tf=cur.split('-')[0],tc=cur.slice(2);
  if(here)here.refresh();const mine=here&&here.active();
  $('img').src=F.img;
  $('tabs').innerHTML=flo.map(f=>`<button class="${f===floor?'on':''}" onclick="setFloor('${f}')">${{G:'الأرضي',F:'الأول',S:'الثاني'}[f]||f}${f===tf?' ★':''}</button>`).join('');
  const rs=routesFor(floor,F.pts[tc]);
  $('routes').innerHTML=rs.length?rs.map((r,i)=>`<label><input type="checkbox" ${hidden[r.id]?'':'checked'} onchange="tog('${r.id}')"><span class="sw" style="background:${COLS[i%5]}${r.dash?';opacity:.6':''}"></span>${r.label}</label>`).join(''):'<div class="note">لا مسارات على هذا الدور.</div>';
  let s='';
  const ce=floor===tf&&F.cells&&F.cells[tc];
  if(ce){const r=ce.r;s+=`<rect x="${r[0]}" y="${r[1]}" width="${r[2]-r[0]}" height="${r[3]-r[1]}" fill="#fcc419" fill-opacity=".42" stroke="#e67700" style="stroke-width:2px" vector-effect="non-scaling-stroke"/>`}
  rs.forEach((r,i)=>{if(hidden[r.id])return;const c=COLS[i%5];
    s+=`<polyline points="${r.pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width=".009" stroke-linejoin="round" stroke-linecap="round" ${r.dash?'stroke-dasharray=".02 .014"':''} vector-effect="non-scaling-stroke" style="stroke-width:5px"${mine?' opacity=".25"':''}/>`});
  $('stage').style.cssText=mine?'margin:26px;width:auto':'';$('svg').style.overflow=mine?'visible':''; // room for a user standing outside the picture
  if(mine){const w=$('svg').clientWidth||360,h=w*F.h/F.w;s+=here.svg(floor,(p,x)=>`<g transform="translate(${p[0]},${p[1]}) scale(${1/w},${1/h})">${x}</g>`,[16/w,16/h])}
  const sx=F.w/F.h; // keep circles round: svg is stretched, so use ellipses via transform
  Object.entries(F.pts).forEach(([c,p])=>{const isT=f2=>floor===tf&&c===tc;
    if(/^ST|^EN/.test(c)){s+=`<g transform="translate(${p[0]},${p[1]}) scale(${1/F.w*1},${1/F.h})"><rect x="-13" y="-9" width="26" height="18" rx="4" fill="#fff" stroke="#071A5C"/><text direction="ltr" unicode-bidi="embed" y="4" text-anchor="middle" font-size="11" font-weight="700" fill="#071A5C">${c}</text></g>`}
    });
  if(floor===tf){const p=F.pts[tc];s+=`<g transform="translate(${p[0]},${p[1]}) scale(${1/F.w},${1/F.h})"><circle r="22" fill="#e03131" opacity=".25"><animate attributeName="r" values="14;28;14" dur="1.6s" repeatCount="indefinite"/></circle><circle r="11" fill="#e03131" stroke="#fff" stroke-width="3"/><text direction="ltr" unicode-bidi="embed" y="-30" text-anchor="middle" font-size="16" font-weight="700" fill="#e03131" stroke="#fff" stroke-width="3" paint-order="stroke">${tc}</text></g>`}
  $('svg').innerHTML=s;
  $('code').textContent=D.b+'-'+cur;
  const ll=D.locs[D.b+'-'+cur];$('gm').href=ll?`https://www.google.com/maps?q=${ll[0]},${ll[1]}`:'#';
  $('info').textContent=floor===tf?'النقطة الحمراء هي مكان الفراغ.':'الفراغ في دور آخر (★). اصعد بالدرج المبيّن ثم افتح تبويب الدور.';
  try{history.replaceState(null,'',BASEPATH+'/'+D.cx+'/'+D.b+'/'+cur.split('-')[0]+'/'+cur.split('-').slice(1).join('-'))}catch(e){}}
function setFloor(f){floor=f;draw()}function tog(id){hidden[id]=!hidden[id];draw()}
$('all').onclick=()=>{const rs=routesFor(floor,D.floors[floor].pts[cur.slice(2)]);const anyOn=rs.some(r=>!hidden[r.id]);rs.forEach(r=>hidden[r.id]=anyOn);draw()};
$('sel').onchange=e=>{cur=e.target.value;floor=cur.split('-')[0];draw()};$('sel').value=cur;draw();
// route from the phone's location (assets/locate.js); the page works without it
(()=>{const s=document.createElement('script');s.src=asset+'locate.js?v=1';s.onload=()=>LOCATE.mount({ad:LOCATE.aj(D,path),D,first:cur,cur:()=>[cur.split('-')[0],cur.slice(2)],floor:()=>floor,
  dest:()=>D.locs[D.b+'-'+cur],go:setFloor,draw,ready:a=>{here=a},before:$('stage').closest('.card'),stage:$('stage').closest('.card')});document.head.append(s);
  window.addEventListener('resize',()=>{if(here&&here.active())draw()})})();
