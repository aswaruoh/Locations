// Main Campus plan viewer: window.CODE = "A-B12-GF-G003", window.DATA from data.js next to the floor images
(function(){
const D=window.DATA,$=i=>document.getElementById(i),COL=['#d6336c','#2b8a3e','#e8590c','#7048e8'],FN={GF:'الأرضي',FF:'الأول',SF:'الثاني'};
const base=document.currentScript.src.replace(/viewer\.js.*$/,'')+D.b+'/',site=location.pathname.replace(/\/MC\/A\/.*$/,'');
const split=c=>{const p=c.slice(D.b.length+1).split('-');return[p[0],p.slice(1).join('-')]};
let[tf,tc]=split(window.CODE),floor=tf,here=null,off={},vb,ptr=new Map();
const room=()=>D.floors[tf].rooms[tc],svg=$('svg');
$('sel').innerHTML=Object.keys(D.floors).map(f=>`<optgroup label="الدور ${FN[f]}">`+Object.keys(D.floors[f].rooms).sort().map(c=>`<option value="${f}-${c}">${c} - ${D.floors[f].rooms[c].n||''}</option>`).join('')+'</optgroup>').join('');
function routes(){const R=room();
  if(floor===tf)return R.r.map(([a,p])=>({id:tf+a,l:`من ${D.floors[tf].rooms[a].n} ${a}`,p}));
  if(floor!=='GF')return[];
  const seen={};return R.r.map(([a])=>D.up[tf][a]).filter(g=>g&&D.floors.GF.ent[g]&&!seen[g]&&(seen[g]=1)).map(g=>{const[e,p]=D.floors.GF.ent[g];return{id:'G'+g,l:`من ${D.floors.GF.rooms[e].n} ${e} إلى الدرج ${g}`,p}})}
function fit(all){const F=D.floors[floor],r=svg.getBoundingClientRect(),k=r.height/r.width||.6;let x0=0,y0=0,x1=F.w,y1=F.h;
  if(!all){const P=[];if(floor===tf)room().s.forEach(s=>P.push(...s));const q=routes(),H=here?here.points(floor):[];if(H.length)P.push(...H);else if(q[0])P.push(...(floor===tf?q[0].p.slice(-6):q[0].p));
    if(P.length){const X=P.map(p=>p[0]),Y=P.map(p=>p[1]);x0=Math.min(...X)-160;x1=Math.max(...X)+160;y0=Math.min(...Y)-160;y1=Math.max(...Y)+160}}
  let w=Math.max(x1-x0,(y1-y0)/k,700);vb=[(x0+x1-w)/2,(y0+y1-w*k)/2,w,w*k];view()}
function view(){svg.setAttribute('viewBox',vb.join(' '));const u=vb[2]/(svg.getBoundingClientRect().width||600);svg.querySelectorAll('[data-s]').forEach(g=>g.setAttribute('transform',`translate(${g.dataset.s}) scale(${u})`))}
function zoom(f,cx,cy){const F=D.floors[floor],w=Math.min(F.w*1.6,Math.max(250,vb[2]*f));f=w/vb[2];cx=cx??vb[0]+vb[2]/2;cy=cy??vb[1]+vb[3]/2;vb=[cx-(cx-vb[0])*f,cy-(cy-vb[1])*f,w,vb[3]*f];view()}
function draw(keep){if(here)here.refresh();const mine=here&&here.active();const F=D.floors[floor],R=room(),rs=routes(),code=`${D.b}-${tf}-${tc}`;
  $('code').textContent=code;$('name').textContent=R.n+' - الدور '+FN[tf];$('sel').value=tf+'-'+tc;document.title=code+' | جامعة حائل';
  $('tabs').innerHTML=Object.keys(D.floors).map(f=>`<button class="${f===floor?'on':''}" data-f="${f}">${FN[f]}${f===tf?' ★':''}</button>`).join('');
  $('gm').href=`https://www.google.com/maps?q=${R.g[0]},${R.g[1]}`;
  $('routes').innerHTML=rs.length?rs.map((r,i)=>`<label><input type="checkbox" data-r="${r.id}" ${off[r.id]?'':'checked'}><span class="sw" style="background:${COL[i%4]}"></span>${r.l}</label>`).join(''):'<div class="note">لا يوجد مسار معروض على هذا الدور.</div>';
  let s=`<image href="${base+floor}.png?v=${D.v}" width="${F.w}" height="${F.h}"/>`;
  if(floor===tf)R.s.forEach(p=>s+=`<polygon points="${p.join(' ')}" fill="#fcc419" fill-opacity=".45" stroke="#e67700" stroke-width="2.5" vector-effect="non-scaling-stroke" ${R.e?'':'stroke-dasharray="7 5"'}/>`);
  rs.forEach((r,i)=>{if(!off[r.id])s+=`<polyline points="${r.p.join(' ')}" fill="none" stroke="${COL[i%4]}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity="${mine?.25:.85}"/><g data-s="${r.p[0]}"><circle r="7" fill="#fff" stroke="${COL[i%4]}" stroke-width="4"/></g>`});
  if(mine)s+=here.svg(floor,(p,x)=>`<g data-s="${p}">${x}</g>`);
  if(floor===tf)R.p.forEach(p=>s+=`<g data-s="${p}"><circle r="18" fill="#e03131" opacity=".25"><animate attributeName="r" values="12;24;12" dur="1.6s" repeatCount="indefinite"/></circle><circle r="8" fill="#e03131" stroke="#fff" stroke-width="2.5"/><text y="-20" text-anchor="middle" font-size="17" font-weight="700" fill="#c92a2a" stroke="#fff" stroke-width="4" paint-order="stroke" direction="ltr">${tc}</text></g>`);
  svg.innerHTML=s;
  let t=floor===tf?'النقطة الحمراء هي مكان الفراغ.':(room().r.length?'الفراغ في دور آخر (★). هذا طريق الوصول إلى الدرج.':'الفراغ في دور آخر (★).'),w='';
  if(floor===tf){if(!R.e)w='الدائرة المتقطعة موقع تقريبي: لا يوجد جدار مرسوم يحدد هذا الفراغ.';if(R.m.length)w='المساحة المظللة مشتركة مع '+R.m.join(' و')+' لأن المخطط لا يرسم فاصلًا بينهما.';if(R.p.length>1)w='هذا الرقم مكتوب في '+R.p.length+' مواضع على المخطط.'}
  $('info').textContent=t;$('warn').textContent=w;
  if(!keep)fit();else view();
  try{history.replaceState(null,'',`${site}/MC/A/${D.b.slice(2)}/${tf}/${tc}/`)}catch(e){}}
$('tabs').onclick=e=>{const f=e.target.dataset.f;if(f){floor=f;draw()}};
$('routes').onchange=e=>{off[e.target.dataset.r]=!e.target.checked;draw(1)};
$('sel').onchange=e=>{const i=e.target.value.indexOf('-');tf=floor=e.target.value.slice(0,i);tc=e.target.value.slice(i+1);draw()};
$('in').onclick=()=>zoom(.6);$('out').onclick=()=>zoom(1.6);$('all').onclick=()=>fit(1);$('me').onclick=()=>{floor=tf;draw()};
const at=e=>{const r=svg.getBoundingClientRect();return[vb[0]+(e.clientX-r.left)/r.width*vb[2],vb[1]+(e.clientY-r.top)/r.height*vb[3]]};
svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);ptr.set(e.pointerId,e)};
svg.onpointermove=e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId),r=svg.getBoundingClientRect(),k=vb[2]/r.width;
  if(ptr.size===1){vb[0]-=(e.clientX-o.clientX)*k;vb[1]-=(e.clientY-o.clientY)*k;view()}
  else{const z=[...ptr.entries()].find(x=>x[0]!==e.pointerId)[1],d=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,c=at({clientX:(e.clientX+z.clientX)/2,clientY:(e.clientY+z.clientY)/2});zoom(d(o,z)/d(e,z),c[0],c[1])}
  ptr.set(e.pointerId,e)};
svg.onpointerup=svg.onpointercancel=e=>ptr.delete(e.pointerId);
svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.2:.83,...at(e))},{passive:false});
window.onresize=()=>fit();draw();
// route from the phone's location (assets/locate.js); the page works without it
const sc=document.createElement('script');sc.src=base.replace(/mc\/[^/]*\/$/,'')+'locate.js?v=1';sc.onload=()=>LOCATE.mount({ad:LOCATE.mc(D),D,first:tf+'-'+tc,cur:()=>[tf,tc],floor:()=>floor,
  dest:()=>room().g,go:f=>{floor=f;draw()},draw,ready:a=>{here=a},before:$('stage').closest('.card'),stage:$('stage').closest('.card')});document.head.append(sc);
})();
