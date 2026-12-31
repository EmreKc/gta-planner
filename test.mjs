// Çalıştır: node test.mjs
import fs from 'node:fs'; import assert from 'node:assert/strict';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const src=read('./js/data.js')+read('./js/engine.js');
await import('./js/lang/tr.js'); await import('./js/lang/en.js');
const E=new Function(src+';return{PROPS,JOBS,PX,DEFAULTS,clean,fill,pick,roadmap,advise,parseMoney,closure,price,net,JX,rate,weekId,nextReset,readyAt,ready,playNow,crews,LOOT,total}')();
const mk=x=>({...E.DEFAULTS(),...x}), ids=E.PROPS.map(p=>p.id);
// veri bütünlüğü
assert.equal(new Set(ids).size,ids.length);
for(const p of E.PROPS) for(const n of [p.parent,...(p.needs||[])].filter(Boolean)) assert(E.PX[n],n);
for(const j of E.JOBS) for(const n of j.needs) assert(E.PX[n],n);
// para girişi
for(const [t,v] of [['1.500.000',15e5],['1,500,000',15e5],['1,5M',15e5],['2.2m',22e5],['800k',8e5],['1,5',15e5],['$2.200.000',22e5],['250',250],['',0],['abc',null],['3 milyon',3e6]]) assert.equal(E.parseMoney(t),v,t);
assert.equal(E.parseMoney('2b','en'),2e9); assert.equal(E.parseMoney('2b','tr'),2000); assert.equal(E.parseMoney('1,500k','en'),15e5); assert.equal(E.parseMoney('1.5M','en'),15e5);
// every language has the same keys and covers all data
const keys=o=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?keys(v).map(x=>k+'.'+x):[k]).sort();
assert.deepEqual(keys(LANG.en),keys(LANG.tr));
for(const l of Object.values(LANG)){for(const p of E.PROPS) assert(l.p[p.id]?.why&&l.ui.cats[p.cat??E.PX[p.parent].cat],p.id);for(const j of E.JOBS) assert(l.j[j.id]?.how,j.id);
 for(const p of E.PROPS) if(p.parent) assert(l.check[p.id]??l.check[p.parent]??l.check[E.PX[p.parent].cat],p.id);
 for(const k in l.buy) assert(k==='default'||E.PX[k]||l.ui.cats[k],k);}
// süre bütçesi aşılmaz, haftalık üst sınır korunur
for(const H of [1,5,10,40]) for(const o of [[],ids]) for(const whole of [false,true]){const r=E.fill(mk({hours:H,players:4}),new Set(o),{whole}).rows;const m=r.reduce((a,x)=>a+x.runs*x.min,0);assert(m<=H*60*1.05+30,`${H} ${m}`);assert(r.filter(x=>x.j?.id==='salv').reduce((a,x)=>a+x.runs,0)<=3);}
// tek oyuncuya 2+ oyunculu iş önerilmez
for(const g of ['money','passive','heists','target']){const s=mk({goal:g,cash:5e7,target:{name:'x',price:8e6}});const a=E.advise(s);assert(a.jobs.every(i=>i.j.minP===1));assert(!a.route.some(r=>r.ids.includes('arcade')&&g!=='passive'),g);
 const seen=new Set();for(const r of a.route)for(const i of r.ids){assert(!seen.has(i));seen.add(i);const p=E.PX[i];if(p.parent)assert(seen.has(p.parent));(p.needs||[]).forEach(n=>assert(seen.has(n)));}}
// cooldowns, weekly limit and reset (Thursday 10:00 UTC)
{const thu=Date.UTC(2026,11,31,10),t=thu-36e5; assert.equal(E.nextReset(t),thu); assert.equal(E.nextReset(thu),thu+6048e5); assert.equal(E.weekId(thu),E.weekId(t)+1);
 const c=mk({last:{cayo:t}}); assert(!E.ready(c,E.JX.cayo,t+143*6e4)); assert(E.ready(c,E.JX.cayo,t+144*6e4));
 const v=mk({last:{salv:t},week:{id:E.weekId(t),runs:{salv:3}}}); assert.equal(E.readyAt(v,E.JX.salv,t),thu); assert(E.ready(v,E.JX.salv,thu));
 v.week.runs.salv=2; assert(E.ready(v,E.JX.salv,t));
 const now=mk({last:{cluckin:Date.now()}}); assert.notEqual(E.playNow(now)[0].j.id,'cluckin'); assert.deepEqual(E.clean(JSON.parse(JSON.stringify(now))).last,now.last);}
// crew sizes: base matches the solo figures, more people never slower, host pay constant, heists split
for(const j of E.JOBS){const s=mk({}),c=E.crews(s,j,new Set(),false);assert.equal(c[0].n,j.minP);assert.equal(c[0].min,j.min);assert.equal(c[0].pay,E.net(s,j,false),j.id);
 c.forEach((x,i)=>{if(i){assert(x.min<=c[i-1].min);assert(j.split||j.shared?x.pay<c[i-1].pay:x.pay===c[0].pay,j.id);}});}
// selectable loot
{const j=E.JX.cayo,near=(a,b)=>assert(Math.abs(a/b-1)<.01,`${a} ${b}`);
 near(E.net(mk({hard:true,loot:{cayo:{target:'tequila',extra:'cash'}}}),j,false),637440); // GTA BOOM's worked solo example
 for(const id in E.LOOT) for(const k in E.LOOT[id].target){const s=mk({loot:{[id]:{target:k}}}),c=E.crews(s,E.JX[id],new Set(),false);
  c.forEach((x,i)=>{if(i) assert(x.total>=c[i-1].total,id+k);}); assert.deepEqual(E.clean(JSON.parse(JSON.stringify(s))),s); for(const l of Object.values(LANG)) assert(l.ui.loot[k]);}
 for(const l of Object.values(LANG)) for(const k in E.LOOT.cayo.extra) assert(l.ui.loot[k]);
 const base=mk({owned:['kosatka']}),pink=mk({owned:['kosatka'],loot:{cayo:{target:'pink'}}}),o=new Set(['kosatka']);
 assert.equal(E.fill(base,o).total,E.fill(pink,o).total); // the long-run plan ignores the pick
 const it=E.playNow(pink).find(i=>i.j.id==='cayo'); assert(it.next&&it.pay>E.playNow(base).find(i=>i.j.id==='cayo').pay);
 assert.deepEqual(E.clean({loot:{cayo:{target:'__proto__',extra:5},zzz:{}}}).loot,{});
 const typed=mk({ov:{cayo:{pay:1e6}}}); assert.equal(E.net(typed,j,false),780000);}
// how-to tab: every top-level property has a guide in each language, and no stray keys
for(const l of Object.values(LANG)){
 for(const p of E.PROPS) if(!p.parent) assert(l.g[p.id],p.id);
 for(const k in l.g) assert(['upgrade','labels','map','lead','yours','none'].includes(k)||E.PX[k],k);
 assert(l.g.upgrade&&l.g.map.items.length>5);
}
// offline app: every local file the page uses is saved, and the newest copy wins when online
{const vm=await import('node:vm'),page=read('./gta-planner.html'),sw=read('./sw.js');
 const used=[...page.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m=>m[1]).concat(JSON.parse(read('./manifest.json')).icons.map(i=>i.src));
 for(const f of used){assert(sw.includes(`'${f}'`),f);assert(fs.existsSync(new URL(f,import.meta.url)),f);}
 const saved=new Map(),on={};let net=()=>({ok:true,body:'v1',clone(){return this}});
 vm.runInNewContext(sw,{URL,self:{location:{origin:'https://x'},addEventListener:(t,f)=>on[t]=f},
  caches:{open:async()=>({put:async(k,v)=>saved.set(k,v),match:async k=>saved.get(k)})},fetch:async()=>net()});
 const get=()=>{let r;on.fetch({request:{method:'GET',url:'https://x/a.js'},respondWith:p=>r=p});return r;};
 assert.equal((await get()).body,'v1'); net=()=>({ok:true,body:'v2',clone(){return this}}); assert.equal((await get()).body,'v2');
 net=()=>{throw new Error('offline')}; assert.equal((await get()).body,'v2');
 net=()=>({ok:false,body:'500'}); assert.equal((await get()).body,'v2');}
// low rank is never sent to buy an apartment
for(const g of ['money','heists']) assert(!E.advise(mk({goal:g,rank:5,players:4,cash:5e7})).route.some(r=>r.ids.includes('apartment')),g);
// hepsi varken çökmüyor
assert.equal(E.advise(mk({owned:ids})).buy,null);
// indirim, kaydet/yükle, bozuk kayıt
assert.equal(E.price(mk({disc:{kosatka:50}}),'kosatka'),11e5);
const s=mk({cash:123,owned:['kosatka'],ov:{cayo:{pay:7e5}},mult:{cayo:2}});assert.deepEqual(E.clean(JSON.parse(JSON.stringify(s))),s);
for(const bad of [null,5,'x',{owned:['zzz','__proto__'],cash:'1',ov:{cayo:null},week:null,target:5,mult:{cayo:'a'}}]) {const c=E.clean(bad);assert.deepEqual(c.owned,[]);E.advise(c);}
console.log('Bütün testler geçti\n');
const show=(t,x)=>{const s=mk(x),a=E.advise(s);console.log(`== ${t} | ${Math.round(E.rate(s,new Set(s.owned))/1e3)}K/saat | iş: ${a.jobs.slice(0,3).map(i=>i.j.id+' '+Math.round(i.pay/i.min*.06)+'K/s')} | al: ${a.buy?.id} ${a.can?'(yetiyor)':''} ${a.flag||''}`);a.route.forEach(r=>console.log('  ',r.at.toFixed(1)+'s',r.target?'HEDEF':r.ids.join('+'),r.cost.toLocaleString(),Math.round(r.I2/1e3)+'K/s'));};
show('sıfır',{});show('3M solo',{cash:3e6});show('2 kişi 5M',{cash:5e6,players:2});show('pasif 5M',{cash:5e6,goal:'passive'});show('soygun',{cash:1e6,goal:'heists',players:2});
show('hedef mk2',{cash:1e6,goal:'target',target:{name:'mk2',price:8e6}});show('orta',{cash:4e6,owned:['kosatka','agency','bunker','nightclub'],hours:15});show('zor',{hard:true,cash:2e6});show('az saat',{hours:3,cash:3e6});
