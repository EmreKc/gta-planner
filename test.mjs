// Çalıştır: node test.mjs
import fs from 'node:fs'; import assert from 'node:assert/strict';
const h=fs.readFileSync(new URL('./gta-planner.html',import.meta.url),'utf8');
const src=h.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const E=new Function(src+';return{PROPS,JOBS,PX,DEFAULTS,clean,fill,pick,roadmap,advise,parseMoney,closure,price,net,JX,rate,weekId}')();
const mk=x=>({...E.DEFAULTS(),...x}), ids=E.PROPS.map(p=>p.id);
// veri bütünlüğü
assert.equal(new Set(ids).size,ids.length);
for(const p of E.PROPS) for(const n of [p.parent,...(p.needs||[])].filter(Boolean)) assert(E.PX[n],n);
for(const j of E.JOBS) for(const n of j.needs) assert(E.PX[n],n);
// para girişi
for(const [t,v] of [['1.500.000',15e5],['1,500,000',15e5],['1,5M',15e5],['2.2m',22e5],['800k',8e5],['1,5',15e5],['$2.200.000',22e5],['250',250],['',0],['abc',null],['3 milyon',3e6]]) assert.equal(E.parseMoney(t),v,t);
// süre bütçesi aşılmaz, haftalık üst sınır korunur
for(const H of [1,5,10,40]) for(const o of [[],ids]) for(const whole of [false,true]){const r=E.fill(mk({hours:H,players:4}),new Set(o),{whole}).rows;const m=r.reduce((a,x)=>a+x.runs*x.min,0);assert(m<=H*60*1.05+30,`${H} ${m}`);assert(r.filter(x=>x.j?.id==='salv').reduce((a,x)=>a+x.runs,0)<=3);}
// tek oyuncuya 2+ oyunculu iş önerilmez
for(const g of ['money','passive','heists','target']){const s=mk({goal:g,cash:5e7,target:{name:'x',price:8e6}});const a=E.advise(s);assert(a.jobs.every(i=>i.j.minP===1));assert(!a.route.some(r=>r.ids.includes('arcade')&&g!=='passive'),g);
 const seen=new Set();for(const r of a.route)for(const i of r.ids){assert(!seen.has(i));seen.add(i);const p=E.PX[i];if(p.parent)assert(seen.has(p.parent));(p.needs||[]).forEach(n=>assert(seen.has(n)));}}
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
