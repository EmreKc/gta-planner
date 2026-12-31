/* Rendering. Reads the state S and the language TX, both set in app.js. */
const $=q=>document.querySelector(q);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(n,o)=>n.toLocaleString(TX.locale,o);
const fmt=n=>'$'+num(Math.round(n));
const short=n=>n>=1e6?'$'+num(n/1e6,{maximumFractionDigits:n>=1e7?1:2})+'M':n>=1e3?'$'+num(Math.round(n/1e3))+'K':fmt(n);
const hrs=h=>h<.1?TX.ui.now:h<1?TX.ui.minutes(Math.max(5,Math.round(h*12)*5)):TX.ui.hours(num(h<10?Math.round(h*2)/2:Math.round(h)));
const mins=m=>m>=120?hrs(m/60):TX.ui.minutes(Math.round(m));
const jn=j=>TX.j[j.id].n;
const names=ids=>ids.map(i=>{const p=PX[i],n=TX.p[i].n;return p.parent&&!ids.includes(p.parent)?`${TX.p[p.parent].n} ${n}`:n;}).join(' + ');
const fullName=id=>PX[id].parent?`${TX.p[PX[id].parent].n}: ${TX.p[id].n}`:TX.p[id].n;
const targetName=()=>S.target.name||TX.ui.goalName;

const when=t=>new Date(t).toLocaleString(TX.locale,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const left=t=>{const m=Math.max(1,Math.ceil((t-Date.now())/6e4));return TX.ui.wait(Math.floor(m/1440),Math.floor(m/60)%24,m%60);};
/* Weekly reset countdown in the header */
function drawReset(){
  const t=nextReset(),m=Math.max(1,Math.ceil((t-Date.now())/6e4)),w=TX.ui.wait;
  $('#reset-left').textContent=[w(Math.floor(m/1440),Math.floor(m/60)%24,0),w(0,0,m%60)].filter(Boolean).join(' ');
  $('#reset-at').textContent=when(t);
}
const doneBtn=(j,cls='')=>{const c=`class="btn ${cls}" data-id="${j.id}"`;
  return ready(S,j)?`<button ${c} data-act="ran">${TX.ui.ran}</button>`:`<button ${c} data-wait disabled>${TX.ui.readyIn(left(readyAt(S,j)))}</button>`;};

/* ---------- Plan ---------- */
function jobSign(i,tab,small){
  const j=i.j,u=TX.ui;
  return `<div class="sign ${small?'small':''}"><span class="tab">${tab}</span><h2>${esc(jn(j))}</h2>
   <p class="big num">${u.about(fmt(i.pay),mins(i.min))}</p>
   ${small?'':`<p>${i.first?u.firstNote:''}${esc(TX.j[j.id].how)}</p>`}
   <div class="foot">${doneBtn(j)}</div></div>`;
}
function renderSigns(){
  const a=advise(S),j=a.jobs[0],u=TX.ui; let L='',R='';
  const flagSign=()=>`<div class="sign"><span class="tab">${u.playNow}</span><h2>${TX.f[a.flag].title}</h2><p>${TX.f[a.flag].how}</p><div class="foot"><button class="btn" data-act="flag" data-id="${a.flag}">${u.finished}</button></div></div>`;
  const why=()=>{const b=a.next; if(b.target) return u.targetReady;
   return esc(TX.p[a.buy.id].why)+(b.job?` ${u.neededFor(esc(jn(b.job)))}`:b.back?` ${u.payback(b.ids.length>1?esc(names(b.ids)):'',hrs(b.back))}`:'');};
  const bname=a.buy&&esc(a.buy.target?targetName():fullName(a.buy.id));
  if(a.can&&a.flag) L=flagSign();
  else if(a.can) L=`<div class="sign"><span class="tab">${u.buyNow}</span><h2>${bname}</h2><p class="big num">${u.affordable(fmt(a.buy.cost))}</p><p>${why()}</p><div class="foot"><button class="btn" data-act="buy" data-id="${a.buy.target?'_target':a.buy.id}">${u.bought}</button></div></div>`;
  else if(j) L=jobSign(j,u.playNow);
  else L=`<div class="sign"><span class="tab">${u.playNow}</span><h2>${u.noJobs}</h2><p>${u.noJobsText}</p></div>`;
  if(a.can) R=j?jobSign(j,u.playNext,true):'';
  else if(a.buy){
   const need=a.buy.cost+S.reserve,miss=need-S.cash,n=j?Math.ceil(miss/j.pay):0;
   R=`<div class="sign small"><span class="tab">${u.nextBuy}</span><h2>${bname}</h2><p class="big num">${u.missing(fmt(miss))}</p>
    <div class="bar" role="img" aria-label="${u.saved_pct(Math.floor(S.cash/need*100))}"><i style="width:${Math.min(100,S.cash/need*100)}%"></i></div>
    <p>${j&&n<=3&&!j.first&&!j.next?u.runsEnough(n):u.timeToSave(hrs(miss/a.next.I))}${S.reserve?u.keeping(short(S.reserve)):''}</p></div>`;
  } else R=`<div class="sign small"><span class="tab">${u.nextBuy}</span><h2>${u.noBuy}</h2><p>${u.noBuyText}</p></div>`;
  $('#signs').innerHTML=`<div class="gantry">${L}${R}</div>`;
  return a;
}
function renderPlan(a){
  const w=fill(S,new Set(S.owned),{steady:false,whole:true}), rows=[...w.rows].sort((x,y)=>(!!x.p)-(!!y.p)), alt=a.jobs[1],u=TX.ui;
  const empty=!S.cash&&!S.owned.length;
  $('#plan').innerHTML=`
  ${empty?`<p class="note">${u.emptyNote}</p>`:''}
  <section class="sec"><h2>${u.roadmap}</h2>
   <p class="lead">${u.roadmapLead}</p>
   ${a.route.length?`<ol class="route">${a.route.map(b=>`<li><h3>${esc(b.target?targetName():names(b.ids))}</h3><span class="when num">${b.at<.1?u.atNow:u.later(hrs(b.at))}</span>
    <p class="num">${fmt(b.cost)}${b.target?u.reached:b.job?u.forJob(esc(jn(b.job))):u.raises(short(b.I),short(b.I2))}</p></li>`).join('')}</ol>`:`<p>${u.noRoute}</p>`}
  </section>
  <section class="sec"><h2>${u.week}</h2>
   <p class="lead">${u.weekLead(S.hours)}${alt?u.fallback(esc(jn(alt.j))):''}</p>
   <table><thead><tr><th>${u.thJob}</th><th class="r">${u.thRuns}</th><th class="r">${u.thTime}</th><th class="r">${u.thPay}</th></tr></thead>
   <tbody>${rows.map(r=>`<tr><td>${esc(r.j?jn(r.j):TX.s[r.p.id].n)}${r.first?u.firstRun:''}${r.next?` (${Object.values(lootOf(S,r.j)).map(k=>u.loot[k]).join(' + ')})`:''}</td><td class="r num">${r.j?r.runs:u.passive}</td><td class="r num">${mins(r.runs*r.min)}</td><td class="r num">${fmt(r.total)}</td></tr>`).join('')}</tbody>
   <tfoot><tr><td colspan="3">${u.weekTotal}</td><td class="r num">${fmt(w.total)}</td></tr></tfoot></table>
  </section>`;
}
function renderChar(){
  const u=TX.ui;
  $('#char').innerHTML=`<h2>${u.character}</h2>
  <fieldset class="f"><legend>${u.players}</legend><div class="seg">${[1,2,3,4].map(n=>`<label><input type="radio" name="players" value="${n}" ${S.players===n?'checked':''}><span>${n}</span></label>`).join('')}</div>
   <small>${u.playersHint}</small></fieldset>
  <div class="f"><label for="hours" id="hl">${u.hoursLabel(S.hours)}</label><input type="range" id="hours" min="1" max="60" value="${S.hours}"></div>
  <div class="f"><label for="goal">${u.goal}</label><select id="goal">${Object.entries(u.goals).map(([k,v])=>`<option value="${k}" ${S.goal===k?'selected':''}>${v}</option>`).join('')}</select></div>
  <div id="tg" ${S.goal==='target'?'':'hidden'}><div class="f"><label for="tn">${u.targetName}</label><input type="text" id="tn" maxlength="60" value="${esc(S.target.name)}" placeholder="${u.targetNamePh}"></div>
   <div class="f"><label for="tp">${u.targetPrice}</label><input type="text" id="tp" data-money="target" value="${S.target.price?fmt(S.target.price):''}" placeholder="${u.targetPricePh}"></div></div>
  <div class="f"><label for="rank">Rank</label><input type="number" id="rank" min="1" max="8000" value="${S.rank??''}" placeholder="${u.rankPh}"><small>${u.rankHint}</small></div>
  <div class="f"><label for="res">${u.reserve}</label><input type="text" id="res" data-money="reserve" value="${fmt(S.reserve)}"><small>${u.reserveHint}</small></div>
  <div class="f"><label class="check"><input type="checkbox" data-set="hard" ${S.hard?'checked':''}><span>${u.hard}</span></label></div>
  <div class="f"><label class="check"><input type="checkbox" data-set="plus" ${S.plus?'checked':''}><span>${u.plus}<small>${u.plusHint}</small></span></label></div>
  ${Object.keys(FLAGS).map(k=>`<div class="f"><label class="check"><input type="checkbox" data-flag="${k}" ${S.flags[k]?'checked':''}><span>${TX.f[k].n}</span></label></div>`).join('')}`;
}

/* ---------- Properties ---------- */
function gainText(id,base,o){
  if(o.has(id)) return '';
  const p=PX[id]; if(p.parent&&!o.has(p.parent)) return '';
  const ids=closure([id],o),n=fill(S,new Set([...o,...ids])).total,d=(n-base)/S.hours;
  return d>=500?TX.ui.gain(short(d)):'';
}
/* Upgrades: where to see if you own it. Properties: where to buy it. */
const whereText=p=>p.parent?TX.check[p.id]??TX.check[p.parent]??TX.check[PX[p.parent].cat]:TX.buy[p.id]??TX.buy[p.cat]??TX.buy.default;
function propRow(p,o,base){
  const own=o.has(p.id),lock=p.parent&&!o.has(p.parent),g=gainText(p.id,base,o),u=TX.ui,discs=[0,10,15,20,25,30,35,40,50,60,70,100],cur=S.disc[p.id]||0;
  if(!discs.includes(cur)) discs.push(cur);
  return `<div class="item ${p.parent?'sub':''} ${lock?'off':''}"><label class="check"><input type="checkbox" data-own="${p.id}" ${own?'checked':''} ${lock?'disabled':''}>
   <span><span class="name">${esc(TX.p[p.id].n)}</span><span class="desc">${esc(TX.p[p.id].why)}${p.est?u.estPrice:''}</span><span class="desc where"><b>${p.parent?u.checkAt:u.buyAt}</b> ${esc(whereText(p))}</span><span class="gain num" data-gain="${p.id}">${g}</span></span></label>
   <div><label class="mini" for="pr-${p.id}">${u.price}</label><input class="num" type="text" id="pr-${p.id}" data-money="price" data-id="${p.id}" value="${fmt(S.ov[p.id]?.price??p.price)}"></div>
   <div><label class="mini" for="ds-${p.id}">${u.discount}</label><select id="ds-${p.id}" data-disc="${p.id}">${discs.map(v=>`<option value="${v}" ${cur===v?'selected':''}>${v?u.pct(v):u.none}</option>`).join('')}</select></div></div>`;
}
const strip=()=>{const a=advise(S),u=TX.ui,b=a.buy&&esc(a.buy.target?targetName():fullName(a.buy.id));
  return a.can&&!a.flag?u.stripBuy(b):a.can?u.stripPlay(TX.f[a.flag].title):`${a.jobs[0]?u.stripPlay(esc(jn(a.jobs[0].j))):u.noJobs}${b?u.stripNext(b):''}`;};
function stale(){return S.multWeek!=null&&S.multWeek!==weekId()&&(Object.keys(S.mult).length||Object.keys(S.disc).length)?
  `<div class="note">${TX.ui.stale}<button class="btn plain" data-act="clearWeek">${TX.ui.clearAll}</button></div>`:'';}
function renderProps(){
  const o=new Set(S.owned),base=fill(S,o).total,cats=[...new Set(PROPS.filter(p=>p.cat).map(p=>p.cat))],u=TX.ui;
  const spent=S.owned.reduce((a,i)=>a+(S.ov[i]?.price??PX[i].price),0);
  $('#v-props').innerHTML=`<div class="strip js-strip">${strip()}</div>${stale()}
  <p class="lead">${u.propsLead}${S.owned.length?u.owned(S.owned.length,short(spent)):''}</p>
  ${cats.map(c=>`<section class="sec"><h2>${u.cats[c]}</h2>${PROPS.filter(p=>p.cat===c).map(p=>propRow(p,o,base)+PROPS.filter(x=>x.parent===p.id).map(x=>propRow(x,o,base)).join('')).join('')}</section>`).join('')}`;
}

/* ---------- Jobs ---------- */
function crewCells(j,o){
  const u=TX.ui,c=crews(S,j,o,val(S,j,'first')!=null&&!S.week.runs[j.id]),best=c.reduce((a,b)=>b.hour>a.hour?b:a,c[0]);
  return c.map(x=>`<li class="num ${x===best?'best':''}"><b>${u.people(x.n)}</b>~${mins(x.min)}${x.faster>.005?` (${u.faster(u.pct(Math.round(x.faster*100)))})`:''}<br>${j.split||j.shared?`${u.crewTotal(short(x.total))}<br>`:''}${u.crewTake(short(x.pay),short(x.hour))}${j.cdCrew?`<br>${u.cooldown(TX.ui.minutes(x.cd))}`:''}${LOOT[j.id]?.extra&&x.n<(LOOT[j.id].extra[lootOf(S,j).extra].min||1)?`<br>${u.goldSolo}`:''}${x===best?`<em>${u.bestHour}</em>`:''}</li>`).join('');
}
const lootPick=j=>{const L=LOOT[j.id],c=L&&lootOf(S,j),u=TX.ui;
  return L?['target','extra'].filter(k=>L[k]).map(k=>`<div><label class="mini" for="${k}-${j.id}">${k==='target'?u.lootTarget:u.lootExtra}</label><select id="${k}-${j.id}" data-loot="${k}" data-id="${j.id}">${Object.keys(L[k]).map(v=>`<option value="${v}" ${c[k]===v?'selected':''}>${u.loot[v]}</option>`).join('')}</select></div>`).join(''):'';};
function jobRow(j,o){
  const miss=closure(j.needs,o),ran=S.week.runs[j.id]||0,ok=playable(S,j,o),first=val(S,j,'first')!=null&&!ran,u=TX.ui;
  const block=miss.length?u.required(esc(names(miss))):S.players<j.minP?u.minPlayers(j.minP):!ranked(S,j)?u.needRank(j.rank):S.hidden[j.id]?u.hiddenJob:'';
  const n=net(S,j,first),h=n/minutes(S,j,o)*60, fld=(f,l,m)=>`<div><label class="mini" for="${f}-${j.id}">${l}</label><input class="num" id="${f}-${j.id}" ${m?`type="text" data-money="${f}" value="${fmt(val(S,j,f))}"`:`type="number" min="1" max="2000" data-min value="${Math.round(minutes(S,j,o))}"`} data-id="${j.id}"></div>`;
  return `<article class="job ${ok?'':'locked'}"><div class="head"><h3>${esc(jn(j))}</h3><span class="num" data-rate="${j.id}">${block||u.takeRate(fmt(n),short(h))}</span></div>
  <p class="hint">${esc(TX.j[j.id].how)}${j.est?u.estJob:''}</p>
  <div class="fields">${lootPick(j)}${fld('pay',LOOT[j.id]?u.grossPay:u.normalPay,1)}${j.first!=null?fld('first',u.firstPay,1):''}${fld('min',u.duration)}
   <div><label class="mini" for="mu-${j.id}">${u.bonus}</label><select id="mu-${j.id}" data-mult="${j.id}">${[1,1.5,2,3,4,5].map(v=>`<option value="${v}" ${(S.mult[j.id]||1)===v?'selected':''}>${v===1?u.none:num(v)+'x'}</option>`).join('')}</select></div></div>
  ${(j.maxP||4)>j.minP?`<div class="crew"><p class="hint">${u.crew} ${LOOT[j.id]||j.bag?u.crewLoot:j.split?u.crewSplit:u.crewHost}</p><ul data-crew="${j.id}">${crewCells(j,o)}</ul></div>`:''}
  <div class="acts">${ok?doneBtn(j,'line'):''}${ok&&!ready(S,j)?`<button class="btn plain" data-act="ready" data-id="${j.id}">${u.unlock}</button>`:''}<span class="hint">${u.runs(ran,j.cap)}${S.last[j.id]?`. ${u.lastDone(when(S.last[j.id]))}`:''}${ran&&val(S,j,'first')!=null?`. ${u.bonusBack(when(nextReset()))}`:''}</span>
   <label class="check"><input type="checkbox" data-done="${j.id}" ${S.done[j.id]?'checked':''}><span>${u.doneBefore}</span></label>
   <label class="check"><input type="checkbox" data-hide="${j.id}" ${S.hidden[j.id]?'checked':''}><span>${u.dontSuggest}</span></label></div></article>`;
}
function renderJobs(){
  const o=new Set(S.owned),sc=j=>net(S,j,val(S,j,'first')!=null&&!S.week.runs[j.id])/minutes(S,j,o),u=TX.ui;
  const ok=JOBS.filter(j=>playable(S,j,o)).sort((a,b)=>ready(S,b)-ready(S,a)||sc(b)-sc(a)),no=JOBS.filter(j=>!playable(S,j,o)).sort((a,b)=>sc(b)-sc(a));
  $('#v-jobs').innerHTML=`<div class="strip js-strip">${strip()}</div>${stale()}
  <p class="lead">${u.jobsLead}</p>
  <section class="sec"><h2>${u.canDo}</h2>${ok.map(j=>jobRow(j,o)).join('')||`<p>${u.noneDo}</p>`}</section>
  <section class="sec"><h2>${u.cannot}</h2>${no.map(j=>jobRow(j,o)).join('')||`<p>${u.allOpen}</p>`}</section>`;
}
/* ---------- How to play ---------- */
const guideFor=id=>TX.g[id]||(PX[id].parent?TX.g.upgrade:null);
function renderGuide(){
  const G=TX.g,items=PROPS.filter(p=>S.owned.includes(p.id));
  const row=(g,k)=>g[k]?`<p><b>${G.labels[k]}</b> ${esc(g[k])}</p>`:'';
  const card=p=>{const g=guideFor(p.id);return `<article class="guide-card"><h3>${esc(fullName(p.id))}</h3>${row(g,'do')}${row(g,'links')}${row(g,'auto')}</article>`;};
  $('#v-guide').innerHTML=`<p class="lead">${G.lead}</p>
  <section class="sec"><h2>${G.yours}</h2>${items.length?items.map(card).join(''):`<p>${G.none}</p>`}</section>
  <section class="sec"><h2>${G.map.title}</h2><ol class="map">${G.map.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></section>`;
}
function renderFoot(){
  const u=TX.ui,src=[['GrindMap','https://grindmap.com/guides/gta-online-heists-payouts'],['GTA Boss','https://www.gtaboss.gg/gta-5-online/guides/solo-money-making-guide-gta-online'],['GTA Top','https://gta-top.com/en/gta-online/businesses'],['GTAside','https://gtaside.com/tips/gta5/best-businesses/'],['TimeSaver','https://timesaver.gg/blog/gta-online-best-things-to-buy']];
  $('#foot').innerHTML=`<p>${u.foot1}</p>
  <p><button class="btn line" data-act="export">${u.export}</button> <button class="btn line" data-act="import">${u.import}</button> <button class="btn line" data-act="reset">${u.reset}</button><input type="file" id="file" accept=".json,application/json" hidden></p>
  <p>${u.foot2(src.map(([n,l])=>`<a href="${l}" target="_blank" rel="noopener noreferrer">${n}</a>`).join(', '))}</p>
  <p>${u.foot3}</p>`;
}
