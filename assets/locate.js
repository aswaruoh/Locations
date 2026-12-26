// "Route from my current location": phone GPS -> best entrance -> room. Loaded by both viewers (assets/viewer.js and assets/mc/viewer.js).
// The position is asked for on a press only and stays on the phone.
(function(){
const KY=110800,rad=Math.PI/180,NAME={G:'الأرضي',F:'الأول',S:'الثاني',GF:'الأرضي',FF:'الأول',SF:'الثاني'},BLUE='#1971c2';
const hyp=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// plan <-> ground from [[x,y],[lat,lon]] pairs: least squares, dropping stray points one at a time
function fit(pairs){
  let P=pairs.map(([p,g])=>[+p[0],+p[1],+g[0],+g[1]]).filter(r=>r.every(Number.isFinite));if(P.length<3)return null;
  const o=[2,3].map(i=>P.reduce((s,r)=>s+r[i],0)/P.length),kx=111320*Math.cos(o[0]*rad),toM=g=>[(g[1]-o[1])*kx,(g[0]-o[0])*KY];
  let f;
  for(;;){
    const n=P.length,c=[0,1].map(i=>P.reduce((s,r)=>s+r[i],0)/n),M=P.map(r=>toM([r[2],r[3]])),m=[0,1].map(i=>M.reduce((s,r)=>s+r[i],0)/n);
    let a=0,b=0,d=0;const u=[0,0],v=[0,0];
    P.forEach((r,k)=>{const x=r[0]-c[0],y=r[1]-c[1];a+=x*x;b+=x*y;d+=y*y;[0,1].forEach(i=>{const e=M[k][i]-m[i];u[i]+=x*e;v[i]+=y*e})});
    const q=a*d-b*b;if(!(q>1e-9*a*d))return null;
    const X=[0,1].map(i=>(u[i]*d-v[i]*b)/q),Y=[0,1].map(i=>(v[i]*a-u[i]*b)/q),D=X[0]*Y[1]-X[1]*Y[0];
    const p2m=p=>[0,1].map(i=>m[i]+X[i]*(p[0]-c[0])+Y[i]*(p[1]-c[1]));
    const m2p=e=>{const s=e[0]-m[0],t=e[1]-m[1];return[c[0]+(s*Y[1]-t*Y[0])/D,c[1]+(t*X[0]-s*X[1])/D]};
    const E=P.map((r,k)=>hyp(p2m(r),M[k])),err=Math.max(...E);
    f={toM,p2m,m2p,ll:p=>{const e=p2m(p);return[o[0]+e[1]/KY,o[1]+e[0]/kx]},ux:Math.hypot(...X),uy:Math.hypot(...Y),err,
      box:[0,1].map(i=>[Math.min(...P.map(r=>r[i])),Math.max(...P.map(r=>r[i]))])};
    if(err<1.5||n<=6)return f;
    P.splice(E.indexOf(err),1)}
}
const len=(pts,F)=>{const M=pts.map(F.p2m);let s=0;for(let i=1;i<M.length;i++)s+=hyp(M[i],M[i-1]);return s};
const cost=(o,fits)=>o.legs.reduce((s,l)=>s+len(l.pts,fits[l.f]),0);

// pos={ll:[lat,lon],acc}. state: far | near | inside | weak
function solve(pos,opts,fits,gf){
  const F=fits[gf],u=F.toM(pos.ll),last=Math.min(...opts.map(o=>o.last));let r=null;
  opts.forEach(o=>{if(o.last!==last)return;const dist=hyp(u,F.p2m(o.legs[0].pts[0])),c=dist+cost(o,fits);if(!r||c<r.cost)r={opt:o,dist,cost:c}});
  const p=F.m2p(u),q=p.map((v,i)=>Math.min(F.box[i][1],Math.max(F.box[i][0],v))),out=hyp(u,F.p2m(q));
  r.p=p;r.acc=pos.acc;r.state=pos.acc>Math.max(30,r.dist*.25)?'weak':out>120?'far':out>3?'near':'inside';return r}

// Aja data. EH is the inner door from the distribution hall, so it is a last resort. path() is the viewer's own.
function aj(D,path){const G=D.floors.G.pts,ents=Object.keys(G).filter(c=>/^(EN|DSE|EH)/.test(c)),sts=Object.keys(G).filter(c=>/^ST/.test(c));
  const ent=e=>({id:e,name:'المدخل '+e,last:/^EH/.test(e)?1:0,note:/^EH/.test(e)?'هذا المدخل داخلي من الموزع، فادخل الموزع أولًا.':''}),go=(f,s,c)=>s===c?[D.floors[f].pts[c],D.floors[f].pts[c]]:path(f,s,D.floors[f].pts[c],c);
  return{gf:'G',target:(f,c)=>D.floors[f].pts[c],
    pairs:f=>Object.keys(D.floors[f].pts).filter(c=>!/^LNK/.test(c)&&D.locs[`${D.b}-${f}-${c}`]).map(c=>[D.floors[f].pts[c],D.locs[`${D.b}-${f}-${c}`]]),
    opts(f,c){if(f==='G')return ents.map(e=>({...ent(e),legs:[{f,pts:go('G',e,c)}]}));
      return ents.flatMap(e=>sts.filter(s=>D.floors[f].pts[s]).map(s=>({...ent(e),stair:s,legs:[{f:'G',pts:path('G',e,G[s])},{f,pts:go(f,s,c)}]})))}}}

// Main Campus data. Service doors are a last resort.
function mc(D){const GF=D.floors.GF,R=GF?GF.rooms:{},isE=c=>R[c]&&/مدخل/.test(R[c].n)&&!/قاعة/.test(R[c].n);
  const ent=e=>{const s=/خدمة|حيوان/.test(R[e].n);return{id:e,name:`${R[e].n} ${e}`,last:s?1:0,note:s?'هذا مدخل خدمة، ولا يوجد مدخل آخر مرتبط بهذا الفراغ على المخطط.':''}};
  const to=g=>{const l=R[g]?R[g].r.filter(([a])=>isE(a)):[],x=GF.ent[g];if(x&&!l.some(([a])=>a===x[0]))l.push(x);return l};
  return{gf:'GF',target:(f,c)=>D.floors[f].rooms[c].p[0],
    pairs:f=>Object.values(D.floors[f].rooms).filter(r=>r.p.length===1&&r.g).map(r=>[r.p[0],r.g]),
    opts(f,c){if(!GF)return[];const r=D.floors[f].rooms[c],self=[r.p[0],r.p[0]];
      if(f==='GF'){if(isE(c))return[{...ent(c),legs:[{f,pts:self}]}];
        const d=r.r.filter(([a])=>isE(a));if(d.length)return d.map(([e,p])=>({...ent(e),legs:[{f,pts:p}]}));
        return r.r.flatMap(([g,p])=>to(g).map(([e,q])=>({...ent(e),legs:[{f,pts:q.concat(p)}]})))}
      const up=D.up[f]||{},s=r.r.map(([a,p])=>[up[a],p]);if(up[c])s.push([up[c],self]);
      return s.filter(([g])=>g).flatMap(([g,p])=>to(g).map(([e,q])=>({...ent(e),stair:g,legs:[{f:'GF',pts:q},{f,pts:p}]})))}}}

// ---- card, status and drawing ----
const metres=d=>d<1000?Math.max(5,Math.round(d/5)*5)+' م':(d/1000).toFixed(1)+' كم';
function draw(res,fits,gf,f,g,box){const l=res.opt.legs.find(x=>x.f===f);if(!l)return'';
      const line=(p,w,c,x='')=>`<polyline points="${p.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${c}" style="stroke-width:${w}px" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" ${x}/>`;
      const tag=(y,t,k='middle')=>`<text y="${y}" direction="rtl" text-anchor="${k}" font-size="13" font-weight="700" fill="${BLUE}" stroke="#fff" stroke-width="4" paint-order="stroke">${t}</text>`,a=l.pts[0];
      let s=line(l.pts,9,'#fff')+line(l.pts,5.5,BLUE);
      if(f===gf&&res.state!=='far'){let u=res.p,cut=false;
        if(box){const k=[0,1].map(i=>{const d=u[i]-a[i],lim=d>0?1+box[i]:-box[i];return u[i]>1+box[i]||u[i]<-box[i]?(lim-a[i])/d:1}),t=Math.min(...k);
          if(t<1){cut=true;u=[0,1].map(i=>a[i]+(u[i]-a[i])*t)}
          s+=`<clipPath id="hc"><rect x="${-box[0]}" y="${-box[1]}" width="${1+2*box[0]}" height="${1+2*box[1]}"/></clipPath>`}
        if(!cut){const F=fits[gf];s+=`<ellipse ${box?'clip-path="url(#hc)"':''} cx="${u[0]}" cy="${u[1]}" rx="${res.acc/F.ux}" ry="${res.acc/F.uy}" fill="${BLUE}" fill-opacity=".12" stroke="${BLUE}" stroke-opacity=".4" style="stroke-width:1px" vector-effect="non-scaling-stroke"/>`}
        s+=line([u,a],3,BLUE,'stroke-dasharray="2 7"')+g(u,`<circle r="7.5" fill="${BLUE}" stroke="#fff" stroke-width="3"/>`+tag(box&&u[1]<0?24:-13,cut?'موقعك خارج الرسم - '+metres(res.dist):'موقعك',box?u[0]>.7?'start':u[0]<.3?'end':'middle':'middle'))}
      return s+g(a,`<circle r="6" fill="#fff" stroke="${BLUE}" stroke-width="4"/>`)}
function mount(A){ // A={ad,D,cur():[floor,room],first,dest():[lat,lon],go(floor),draw(),before,stage}
  const fits={},ad=A.ad,gf=ad.gf;for(const f in A.D.floors)fits[f]=fit(ad.pairs(f));
  let pos=null,res=null,msg='',busy=false;
  const card=document.createElement('div');card.className='card';
  card.innerHTML='<style>#hb{width:100%;background:'+BLUE+';border-color:'+BLUE+';color:#fff;font-weight:700;padding:12px}#hb:disabled{opacity:.6}#hs{font-size:14px;line-height:1.8}#hs>*{margin-top:8px}#hs a{display:block;text-align:center}#hs button{display:block;width:100%;text-align:start}</style><button id="hb" type="button"></button><div id="hs" role="status" aria-live="polite"></div>';
  A.before.before(card);const hb=card.querySelector('#hb'),hs=card.querySelector('#hs');
  const link=(ll,t)=>ll?`<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${ll.map(v=>(+v).toFixed(7)).join(',')}">${t}</a>`:'';
  const options=()=>{const[f,c]=A.cur();return fits[gf]&&fits[f]?ad.opts(f,c):[]};
  function refresh(){ // called by the viewer on every draw
    const o=options();res=pos&&o.length?solve(pos,o,fits,gf):null;if(res&&res.state==='weak')res.off=true;panel()}
  function panel(){const[f,c]=A.cur(),room=link(A.dest(),'الاتجاهات إلى الفراغ في خرائط جوجل');let h='';
    hb.disabled=busy;hb.textContent=busy?'جارٍ تحديد موقعك…':pos?'تحديث موقعي':'المسار من موقعي الحالي';
    if(msg)h=`<div>${msg}</div>`+room;
    else if(pos&&!res)h='<div>لا يوجد مسار مرسوم من مدخل إلى هذا الفراغ على المخطط.</div>'+room;
    else if(res&&res.off)h=`<div>دقة موقعك ضعيفة (حوالي ${metres(res.acc)})، فلا يمكن تحديد المدخل الأنسب. اقترب من مكان مكشوف ثم اضغط «تحديث موقعي».</div>`+room;
    else if(res){const x=res.opt,t=fits[f],there=res.state!=='far'&&f+'-'+c===A.first&&hyp(t.toM(pos.ll),t.p2m(ad.target(f,c)))<Math.max(15,res.acc);
      h=`<div>أنسب مدخل مرتبط بهذا الفراغ: <b>${x.name}</b>، ويبعد عنك حوالي ${metres(res.dist)} في خط مستقيم.</div>`;
      if(x.note)h+=`<div>${x.note}</div>`;
      if(res.state==='inside')h+='<div>إذا كنت داخل المبنى فدقة الموقع أقل، ولا يمكن معرفة الدور الذي أنت فيه.</div>';
      if(there)h+='<div>غالبًا أنت عند هذا الفراغ. للوصول إلى مكان آخر اختره من قائمة الفراغات.</div>';
      if(res.dist>25)h+=link(fits[gf].ll(x.legs[0].pts[0]),'الاتجاهات إلى المدخل في خرائط جوجل');
      if(x.legs[1])h+=`<button type="button" data-f="${gf}">1. الدور ${NAME[gf]}: من المدخل إلى الدرج ${x.stair}</button><button type="button" data-f="${f}">2. الدور ${NAME[f]||f}: من الدرج إلى ${c}</button>`;
      h+='<button type="button" data-x="1" style="text-align:center">إخفاء مساري</button>'}
    hs.innerHTML=h;hs.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===A.floor()))}
  const show=()=>A.stage.scrollIntoView({behavior:'smooth',block:'nearest'});
  function done(best,err){busy=false;pos=best;
    msg=best?'':err===1?'لم يُسمح للصفحة بمعرفة موقعك. فعّل إذن الموقع من إعدادات المتصفح ثم أعد المحاولة، أو استخدم المسارات المعروضة.':'تعذر تحديد موقعك. تأكد من تشغيل خدمة الموقع ثم أعد المحاولة، أو استخدم المسارات المعروضة.';
    refresh();if(res&&!res.off){A.go(gf);show()}else A.draw()}
  function locate(){
    if(!options().length){msg='لا يوجد مسار مرسوم من مدخل إلى هذا الفراغ على المخطط.';panel();return}
    if(!navigator.geolocation)return done(null,2);
    busy=true;msg='';panel();let best=null,timer,id,over=false;
    const end=e=>{if(over)return;over=true;clearTimeout(timer);navigator.geolocation.clearWatch(id);done(best,e)};
    id=navigator.geolocation.watchPosition(p=>{const a=p.coords.accuracy;if(!best||a<=best.acc)best={ll:[p.coords.latitude,p.coords.longitude],acc:a};
      if(a<=15)end();else timer=timer||setTimeout(end,6000)}, // the clock starts at the first reading, not while the permission question is open
      e=>{if(e.code===1||!best)end(e.code)},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
    if(over)navigator.geolocation.clearWatch(id)}
  hb.onclick=locate;
  hs.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x){pos=res=null;msg='';A.draw()}else{A.go(b.dataset.f);show()}};
  let last='';
  const api={
    active:()=>!!(res&&!res.off),
    refresh(){const k=A.cur().join('-');if(k!==last){if(last)msg='';last=k}refresh()},
    // points the picture should show on this floor
    points(f){if(!api.active())return[];const l=res.opt.legs.find(x=>x.f===f);return(l?l.pts:[]).concat(f===gf&&res.state!=='far'?[-1,1].map(k=>[res.p[0]+k*Math.max(res.acc,15)/fits[gf].ux,res.p[1]+k*Math.max(res.acc,15)/fits[gf].uy]):[])},
    // g(point,inner) wraps inner so that it is drawn in screen pixels; box=[x,y] is the free margin around a picture that cannot be moved (0..1 units)
    svg:(f,g,box)=>api.active()?draw(res,fits,gf,f,g,box):''};
  A.ready(api);A.draw();return api}

const api={fit,solve,cost,aj,mc,mount,draw};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.LOCATE=api;
})();
