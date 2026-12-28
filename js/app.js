/* State, saving, language and events. */
const KEY='gta-planner-v1', LKEY='gta-planner-lang';
let S,TX,lang,view='plan';

// Saves made before the language option existed were Turkish, so keep them that way.
function startLang(){
  try{const l=localStorage.getItem(LKEY);if(LANG[l])return l;if(localStorage.getItem(KEY))return 'tr';}catch(e){}
  return /^tr/i.test(navigator.language)?'tr':'en';
}
function setLang(l){
  lang=l;TX=LANG[l];
  document.documentElement.lang=l;document.title=TX.ui.title;$('#cash').placeholder=TX.ui.cashPh;
  document.querySelectorAll('[data-t]').forEach(e=>e.textContent=TX.ui[e.dataset.t]);
  document.querySelectorAll('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.lang===l));
}
function load(){try{const r=localStorage.getItem(KEY);return clean(r?JSON.parse(r):null);}catch(e){return clean(null);}}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(S));$('#saved').textContent=TX.ui.saved;}
 catch(e){$('#saved').textContent=TX.ui.saveFail;}
}
function rollWeek(){const w=weekId();if(S.week.id!==w)S.week={id:w,runs:{}};}
/* ---------- Updating ---------- */
function outputs(){ // while typing only results refresh, so focus is kept
 rollWeek();save();
 if(view==='plan') renderPlan(renderSigns());
 else{
  document.querySelectorAll('.js-strip').forEach(e=>e.innerHTML=strip());
  const o=new Set(S.owned);
  if(view==='props'){const b=fill(S,o).total;document.querySelectorAll('[data-gain]').forEach(e=>e.textContent=gainText(e.dataset.gain,b,o));}
  else{document.querySelectorAll('[data-crew]').forEach(e=>e.innerHTML=crewCells(JX[e.dataset.crew],o));document.querySelectorAll('[data-rate]').forEach(e=>{const j=JX[e.dataset.rate];if(playable(S,j,o)){const n=net(S,j,val(S,j,'first')!=null&&!S.week.runs[j.id]);e.textContent=TX.ui.takeRate(fmt(n),short(n/minutes(S,j,o)*60));}});}
 }
}
/* Which jobs are ready, and which week it is. When this changes the page needs a redraw. */
const status=()=>weekId()+':'+JOBS.filter(j=>ready(S,j)).map(j=>j.id);
let drawn='';
function tick(){
 const f=document.activeElement,typing=f&&f.matches('input:not([type=checkbox]):not([type=radio]),select');
 if(status()!==drawn&&!typing) return render(); // if typing, try again on the next tick
 document.querySelectorAll('[data-wait]').forEach(b=>{const j=JX[b.dataset.id];if(!ready(S,j))b.textContent=TX.ui.readyIn(left(readyAt(S,j)));});
 document.querySelectorAll('[data-reset]').forEach(e=>e.textContent=TX.ui.resets(when(nextReset()),left(nextReset())));
}
function render(){
 const f=document.activeElement,key=f&&(f.id?'#'+f.id:['own','done','hide','flag','set'].map(k=>f.dataset?.[k]&&`[data-${k}="${f.dataset[k]}"]`).find(Boolean));
 for(const v of ['plan','props','jobs']) $('#v-'+v).hidden=v!==view;
 document.querySelectorAll('nav button').forEach(b=>b.dataset.view===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 if(document.activeElement!==$('#cash')) $('#cash').value=S.cash?fmt(S.cash):'';
 rollWeek();save();drawn=status();
 if(view==='plan'){renderPlan(renderSigns());renderChar();} else if(view==='props') renderProps(); else renderJobs();
 if(key) $(key)?.focus({preventScroll:true});
}
let undo=null,tt;
function toast(msg,prev){undo=prev||null;const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>${prev?`<button data-act="undo">${TX.ui.undo}</button>`:''}`;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,8000);}
const snap=()=>JSON.stringify(S);

document.addEventListener('input',e=>{
 const t=e.target,d=t.dataset;
 if(d.money){
  const v=parseMoney(t.value,lang); t.setAttribute('aria-invalid',v==null); if(v==null) return;
  if(d.money==='cash') S.cash=v; else if(d.money==='reserve') S.reserve=v; else if(d.money==='target') S.target.price=v;
  else{const def=d.money==='price'?PX[d.id].price:null; if(t.value.trim()===''||v===def){if(S.ov[d.id]){delete S.ov[d.id][d.money];}} else (S.ov[d.id]??={})[d.money]=v;}
  outputs();
 } else if('min' in d){const v=+t.value;if(v>=1){(S.ov[d.id]??={}).min=v;outputs();}}
 else if(t.id==='hours'){S.hours=+t.value;$('#hl').textContent=TX.ui.hoursLabel(S.hours);outputs();}
 else if(t.id==='tn'){S.target.name=t.value;outputs();}
 else if(t.id==='rank'){S.rank=t.value?Math.max(1,+t.value):null;outputs();}
});
document.addEventListener('change',e=>{
 const t=e.target,d=t.dataset,flip=(o,k)=>{t.checked?o[k]=true:delete o[k];};
 if(d.money){const v=d.money==='cash'?S.cash:d.money==='reserve'?S.reserve:d.money==='target'?S.target.price:d.money==='price'?(S.ov[d.id]?.price??PX[d.id].price):val(S,JX[d.id],d.money);
  t.value=v||d.money!=='cash'&&d.money!=='target'?fmt(v):'';t.removeAttribute('aria-invalid');return;}
 if(t.name==='players') S.players=+t.value;
 else if(t.id==='goal') S.goal=t.value;
 else if(d.set) S[d.set]=t.checked;
 else if(d.flag) flip(S.flags,d.flag);
 else if(d.done) flip(S.done,d.done);
 else if(d.hide) flip(S.hidden,d.hide);
 else if(d.own){const set=new Set(S.owned);if(t.checked) closure([d.own],set).forEach(i=>set.add(i)); else{set.delete(d.own);PROPS.forEach(p=>p.parent===d.own&&set.delete(p.id));}S.owned=[...set];}
 else if(d.loot){const L=LOOT[d.id],c={...lootOf(S,JX[d.id]),[d.loot]:t.value};
  if(Object.keys(L.def).every(k=>c[k]===L.def[k])) delete S.loot[d.id]; else S.loot[d.id]=c;
  if(S.ov[d.id]){delete S.ov[d.id].pay;delete S.ov[d.id].first;}} // a typed-in payout belonged to the old loot
 else if(d.disc){+t.value?S.disc[d.disc]=+t.value:delete S.disc[d.disc];S.multWeek=weekId();}
 else if(d.mult){+t.value>1?S.mult[d.mult]=+t.value:delete S.mult[d.mult];S.multWeek=weekId();}
 else if(t.id==='file'){const f=t.files[0];if(!f)return;f.text().then(x=>{const j=JSON.parse(x);if(!j||j.v!==1)throw 0;const p=snap();S=clean(j);render();toast(TX.ui.restored,p);}).catch(()=>toast(TX.ui.badFile));t.value='';return;}
 else return;
 render();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button'); if(!b) return;
 if(b.dataset.lang){setLang(b.dataset.lang);try{localStorage.setItem(LKEY,lang);}catch(e){}$('#toast').hidden=true;renderFoot();render();return;}
  if(b.dataset.view){view=b.dataset.view;render();scrollTo(0,0);return;}
 const id=b.dataset.id,p=snap();
 switch(b.dataset.act){
  case 'ran':{rollWeek();const j=JX[id];if(!ready(S,j)){render();break;}const first=val(S,j,'first')!=null&&!S.week.runs[id],n=net(S,j,first);S.cash=Math.max(0,S.cash+n);S.week.runs[id]=(S.week.runs[id]||0)+1;S.done[id]=true;S.last[id]=Date.now();delete S.loot[id];render();toast(TX.ui.added(fmt(n)),p);break;}
  case 'ready':{const j=JX[id];delete S.last[id];if(j.cap&&S.week.runs[id]>=j.cap)S.week.runs[id]=j.cap-1;render();toast(TX.ui.unlocked,p);break;}
  case 'buy':{if(id==='_target'){S.cash=Math.max(0,S.cash-S.target.price);const n=targetName();S.target={name:'',price:0};S.goal='money';render();toast(TX.ui.boughtTarget(n),p);break;}
   const c=price(S,id);S.cash=Math.max(0,S.cash-c);S.owned.push(id);render();toast(TX.ui.boughtItem(fullName(id),fmt(c)),p);break;}
  case 'flag':S.flags[id]=true;render();toast(TX.ui.stored,p);break;
  case 'clearWeek':S.mult={};S.disc={};S.multWeek=null;render();toast(TX.ui.cleared,p);break;
  case 'export':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download=TX.ui.backupFile;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3);break;}
  case 'import':$('#file').click();break;
  case 'reset':S=DEFAULTS();render();toast(TX.ui.wiped,p);break;
  case 'undo':if(undo){S=clean(JSON.parse(undo));undo=null;$('#toast').hidden=true;render();}break;
 }
});
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){S=load();render();}}); // keep two open tabs in sync
setLang(startLang());S=load();renderFoot();render();
setInterval(tick,15e3);document.addEventListener('visibilitychange',()=>document.hidden||tick());
