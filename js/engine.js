const PX=Object.fromEntries(PROPS.map(p=>[p.id,p])), JX=Object.fromEntries(JOBS.map(j=>[j.id,j]));
const WEEK=6048e5, weekId=(t=Date.now())=>Math.floor((t-36e6)/WEEK); // the week rolls over Thursday 10:00 UTC
const nextReset=(t=Date.now())=>(weekId(t)+1)*WEEK+36e6;
/* When a job can be played again: after its cooldown, or at the weekly reset once its weekly limit is used up. */
function readyAt(s,j,t=Date.now()){
 const ran=s.week.id===weekId(t)?s.week.runs[j.id]||0:0;
 return j.cap&&ran>=j.cap?nextReset(t):s.last[j.id]?s.last[j.id]+j.cd*6e4:0;
}
const ready=(s,j,t=Date.now())=>readyAt(s,j,t)<=t;

const DEFAULTS=()=>({v:1,cash:0,reserve:100000,rank:null,players:1,hours:10,hard:false,plus:false,goal:'money',
 target:{name:'',price:0},owned:[],flags:{},done:{},hidden:{},ov:{},disc:{},mult:{},multWeek:null,loot:{},last:{},week:{id:weekId(),runs:{}}});

/* Accept only known fields from a stored or imported save */
function clean(x){
 const d=DEFAULTS(); if(!x||typeof x!=='object') return d;
 const N=(v,a,b,def)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):def, has=(o,k)=>o&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
 const all=[...PROPS,...JOBS,...PASSIVE].map(i=>i.id);
 d.cash=N(x.cash,0,1e11,0); d.reserve=N(x.reserve,0,1e11,1e5); d.rank=x.rank==null?null:N(x.rank,1,8000,null);
 d.players=N(Math.round(x.players),1,4,1); d.hours=N(x.hours,1,60,10); d.hard=!!x.hard; d.plus=!!x.plus;
 if(['money','passive','heists','target'].includes(x.goal)) d.goal=x.goal;
 if(x.target) d.target={name:String(x.target.name||'').slice(0,60),price:N(x.target.price,0,1e11,0)};
 if(Array.isArray(x.owned)) d.owned=[...new Set(x.owned.filter(i=>has(PX,i)))];
 for(const k in FLAGS) if(has(x.flags,k)&&x.flags[k]) d.flags[k]=true;
 for(const j of JOBS){ if(has(x.done,j.id)&&x.done[j.id]) d.done[j.id]=true; if(has(x.hidden,j.id)&&x.hidden[j.id]) d.hidden[j.id]=true; }
 for(const id of all){
  if(has(x.ov,id)&&typeof x.ov[id]==='object') for(const f of ['price','pay','first','min']){const v=N((x.ov[id]||{})[f],0,1e11,null); if(v!=null&&!(f==='min'&&v<1)) (d.ov[id]??={})[f]=v;}
  if(has(x.disc,id)){const v=N(x.disc[id],0,100,0); if(v) d.disc[id]=v;}
  if(has(x.mult,id)){const v=N(x.mult[id],1,5,1); if(v>1) d.mult[id]=v;}
 }
 d.multWeek=typeof x.multWeek==='number'?x.multWeek:null;
 if(x.week&&x.week.id===d.week.id) for(const j of JOBS){const v=N((x.week.runs||{})[j.id],0,999,0); if(v) d.week.runs[j.id]=v;}
 for(const id in LOOT) if(has(x.loot,id)) for(const k of ['target','extra']){const v=x.loot[id]?.[k]; if(typeof v==='string'&&has(LOOT[id][k],v)) (d.loot[id]??={})[k]=v;}
 for(const j of JOBS){const v=N((x.last||{})[j.id],1,Date.now(),null); if(v) d.last[j.id]=v;}
 return d;
}

const price=(s,id)=>{const p=PX[id];let v=s.ov[id]?.price??p.price;if(id==='mansion'&&s.plus&&s.ov[id]?.price==null)v-=2e6;return Math.round(v*(1-(s.disc[id]||0)/100));};
const lootOf=(s,j,picked=true)=>({...LOOT[j.id].def,...(picked&&s.loot[j.id])});
/* What n people carry out of a heist with selectable loot, before cuts */
function haul(s,j,first,n,picked){
 const L=LOOT[j.id],c=lootOf(s,j,picked),t=L.target[c.target],hard=s.hard?1.1:1;
 if(!L.extra) return (first?t.first:t.v)*hard*t.clear[n-j.minP];
 const e=n<(L.extra[c.extra].min||1)?L.extra.cash:L.extra[c.extra];
 return t.v*hard+L.safe+e.v*t.boost*BAGS[n];
}
const val=(s,j,f,picked)=>{const o=s.ov[j.id]?.[f];if(o!=null)return o;if(LOOT[j.id]&&(f==='pay'||f==='first'&&j.first))return Math.round(haul(s,j,f==='first',j.minP,picked));if(s.hard){if(f==='pay'&&j.hard)return j.hard;if(f==='first'&&j.hardFirst)return j.hardFirst;}return j[f];};
const minutes=(s,j,o)=>{if(s.ov[j.id]?.min!=null)return s.ov[j.id].min;let m=j.min;for(const k in j.mods||{})if(o.has(k))m*=j.mods[k];return m;};
/* Whole crew's money after cuts. picked: use the loot chosen for the next run, otherwise the usual loot. */
function total(s,j,first,n=j.minP,picked=true){
 let g=first?(val(s,j,'first',picked)??val(s,j,'pay',picked)):val(s,j,'pay',picked);
 if(LOOT[j.id]) g*=haul(s,j,first,n,picked)/haul(s,j,first,j.minP,picked); // scales a typed-in payout too
 else if(j.bag) g+=j.bag*(BAGS[n]-1);
 return g*(s.mult[j.id]||1)*(1-(j.cut||0));
}
/* Your money: an even share for heists, everything for host-paid jobs, minus the setup fee */
function net(s,j,first,n=j.minP,picked=true){
 return Math.round(total(s,j,first,n,picked)/(j.split||j.shared?n:1)-(j.fee||0)/(j.split?n:1));
}
/* Estimated time and take for each possible crew size. The normal duration is for the smallest crew. */
function crews(s,j,o,first){
 const base=minutes(s,j,o),out=[];
 for(let n=j.minP;n<=(j.maxP||4);n++){
  const min=base*(1-(j.par||0)*(1-j.minP/n)),pay=net(s,j,first,n);
  out.push({n,min,pay,total:total(s,j,first,n),hour:pay/min*60,faster:1-min/base,cd:n>1&&j.cdCrew||j.cd});
 }
 return out;
}
const ranked=(s,j)=>!(j.rank&&s.rank!=null&&s.rank<j.rank); // unknown rank counts as high enough
const playable=(s,j,o)=>!s.hidden[j.id]&&s.players>=j.minP&&ranked(s,j)&&j.needs.every(n=>o.has(n));

/* Fills the week, most profitable job first.
   steady: long-run average (first-run bonuses always available). Otherwise runs already done this week are subtracted. */
function fill(s,o,{steady=true,whole=false}={}){
 const T=s.hours*60, it=[];
 for(const j of JOBS){
  if(!playable(s,j,o)) continue;
  const m=minutes(s,j,o), ran=steady?0:(s.week.runs[j.id]||0);
  let max=j.cap?j.cap-ran:Math.max(1,T/(m+j.cd));
  const next=!steady&&!!s.loot[j.id],first=val(s,j,'first')!=null&&!ran; // chosen loot counts for one run only
  if(first||next){it.push({j,first,next,pay:net(s,j,first,j.minP,next),min:m,max:1});max-=1;}
  if(max>0) it.push({j,pay:net(s,j,false,j.minP,false),min:m,max});
 }
 for(const p of PASSIVE){
  if(!p.needs.every(n=>o.has(n))) continue;
  const f=p.f(o); if(f>0) it.push({p,pay:(s.ov[p.id]?.pay??p.pay)*f*(s.mult[p.id]||1),min:p.ov,max:s.hours});
 }
 it.sort((a,b)=>b.pay/b.min-a.pay/a.min);
 let left=T; const rows=[];
 for(const i of it){
  if(i.pay<=0||left<=0) continue;
  let r=Math.min(i.max,left/i.min);
  if(whole&&i.j) r=Math.min(Math.max(1,Math.floor(i.max)),Math.floor(left/i.min+.15));
  if(r<=0) continue;
  left-=r*i.min; rows.push({...i,runs:r,total:r*i.pay});
 }
 const passive=rows.filter(r=>r.p).reduce((a,r)=>a+r.total,0), total=rows.reduce((a,r)=>a+r.total,0);
 return {rows,passive,active:total-passive,total,items:it};
}
const rate=(s,o)=>Math.max(fill(s,o).total/s.hours,1);

function closure(ids,o){
 const out=[],go=id=>{if(o.has(id)||out.includes(id))return;const p=PX[id];if(p.parent)go(p.parent);(p.needs||[]).forEach(go);out.push(id);};
 ids.forEach(go); return out;
}
function bundles(o){
 const seen=new Set(),out=[],add=ids=>{const b=closure(ids,o),k=b.join();if(b.length&&!seen.has(k)){seen.add(k);out.push(b);}};
 for(const p of PROPS){
  if(p.noval) continue;
  if(!o.has(p.id)) add([p.id]);
  if(!p.parent){const u=PROPS.filter(x=>x.parent===p.id&&!x.noval&&!o.has(x.id)).map(x=>x.id);if(u.length) add([p.id,...u]);}
 }
 return out;
}
/* Next purchase. Score = hours to save up + hours until it pays for itself. */
function pick(s,o,cash){
 const base=fill(s,o), I=Math.max(base.total/s.hours,1), wait=c=>Math.max(0,c+s.reserve-cash)/I;
 if(s.goal==='heists'){
  const c=JOBS.filter(j=>j.heist&&!s.done[j.id]&&!s.hidden[j.id]&&s.players>=j.minP&&ranked(s,j)).map(j=>({ids:closure(j.needs,o),job:j})).filter(x=>x.ids.length)
   .map(x=>({...x,cost:x.ids.reduce((a,i)=>a+price(s,i),0)})).sort((a,b)=>a.cost-b.cost)[0];
  if(c) return {...c,wait:wait(c.cost),I,I2:rate(s,new Set([...o,...c.ids]))};
 }
 let best=null; const tgt=s.goal==='target'&&s.target.price>0&&!s._got?s.target.price:0;
 const T0=tgt?wait(tgt):Infinity;
 for(const ids of bundles(o)){
  const cost=ids.reduce((a,i)=>a+price(s,i),0), n=fill(s,new Set([...o,...ids]));
  const dA=(n.active-base.active)/s.hours,dP=(n.passive-base.passive)/s.hours,d=dA+dP;
  const worth=s.goal==='passive'?dP+.2*dA:d;
  if(worth<500||d<=0) continue;
  const w=wait(cost),I2=n.total/s.hours, back=cost/worth;
  const score=tgt?w+Math.max(0,tgt+s.reserve-Math.max(s.reserve,cash-cost))/I2:w+back;
  if(!best||score<best.score) best={ids,cost,wait:w,score,back:cost/d,gain:d,I,I2};
 }
 if(tgt&&(!best||best.score>T0*.97)) return {target:true,ids:[],cost:tgt,wait:T0,I,I2:I};
 return best;
}
function roadmap(s,n=6){
 const q={...s},o=new Set(s.owned),out=[]; let cash=s.cash,t=0;
 for(let i=0;i<n;i++){
  const b=pick(q,o,cash); if(!b) break;
  t+=b.wait; cash=Math.max(cash,b.cost+s.reserve)-b.cost;
  if(b.target) q._got=true; else {b.ids.forEach(x=>o.add(x)); if(b.job) q.done={...q.done,[b.job.id]:true};}
  out.push({...b,at:t});
 }
 return out;
}
/* Jobs to play now, best first. Jobs still on cooldown go last. */
function playNow(s){
 const o=new Set(s.owned),seen=new Set();
 let l=fill(s,o,{steady:false}).items.filter(i=>i.j&&i.pay>0&&(i.next||!s.loot[i.j.id])&&!seen.has(i.j.id)&&seen.add(i.j.id));
 if(s.goal==='heists'){const u=l.filter(i=>i.j.heist&&!s.done[i.j.id]);l=[...u,...l.filter(i=>!u.includes(i))];}
 return [...l.filter(i=>ready(s,i.j)),...l.filter(i=>!ready(s,i.j))];
}
function advise(s){
 const route=roadmap(s), jobs=playNow(s), next=route[0]||null; let buy=null,flag=null;
 if(next&&!next.target){
  const id=next.ids[0], pr=PX[id].prereq;
  if(pr&&!s.flags[pr]) flag=pr;
  buy={id,cost:price(s,id)};
 }
 if(next?.target) buy={target:true,cost:next.cost};
 const can=buy&&s.cash>=buy.cost+(buy.cost?s.reserve:0);
 return {route,jobs,next,buy,flag,can};
}
function parseMoney(t,lang='tr'){
  const en=lang==='en';
 t=String(t).trim().toLowerCase().replace(/[$\s]/g,''); if(!t) return 0;
 const m=t.match(/^([\d.,]+)(k|b|bin|m|mn|milyon|mr|milyar)$/);
 if(m){const v=parseFloat(en&&/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(m[1])?m[1].replace(/,/g,''):m[1].replace(',','.'));return isFinite(v)?Math.round(v*({k:1e3,b:en?1e9:1e3,bin:1e3,mr:1e9,milyar:1e9}[m[2]]||1e6)):null;}
 if(/^\d{1,3}[.,]\d{1,2}$/.test(t)) return Math.round(parseFloat(t.replace(',','.'))*1e6);
 return /^[\d.,]+$/.test(t)&&/\d/.test(t)?parseInt(t.replace(/\D/g,''),10):null;
}
