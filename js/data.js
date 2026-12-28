/* Prices and payouts, compiled 28 December 2026. All display text lives in js/lang/.
   est:true -> sources give no clear figure or disagree, so the value is an estimate.
   cd -> minutes before the job can be started again (solo, where it differs). cap -> runs per week.
   Crew size (guesses, no source measures this): par -> share of the run that extra people can split up. maxP -> largest crew, 4 if missing.
   shared -> the take is split evenly and the host pays the setup fee (split: a fixed payout and the fee are both split).
   Otherwise the host is paid in full. bag -> loot one more full bag adds. cdCrew -> cooldown after a crew run. */
const PROPS = [
 // Solo businesses
 {id:'acid',cat:'priority',price:750000,prereq:'firstDose'},
 {id:'acid.equip',parent:'acid',price:250000,prereq:'fooligan'},
 {id:'kosatka',cat:'priority',price:2200000},
 {id:'kosatka.sparrow',parent:'kosatka',price:1815000},
 {id:'agency',cat:'priority',price:2010000},
 {id:'autoshop',cat:'priority',price:1670000},
 {id:'mckenzie',cat:'priority',price:1475000},
 {id:'salvage',cat:'priority',price:1620000},
 {id:'salvage.tow',parent:'salvage',price:650000},
 // Heist properties
 {id:'apartment',cat:'heist',price:200000},
 {id:'arcade',cat:'heist',price:1235000},
 {id:'arcade.mct',parent:'arcade',price:1740000,noval:true},
 {id:'facility',cat:'heist',price:1250000},
 {id:'mansion',cat:'heist',price:11500000},
 {id:'mansion.art',parent:'mansion',price:4700000},
 // Passive income
 {id:'nightclub',cat:'passive',price:1080000},
 {id:'nightclub.staff',parent:'nightclub',price:475000},
 {id:'nightclub.equip',parent:'nightclub',price:1425000},
 {id:'nightclub.tech',parent:'nightclub',price:878000},
 {id:'bunker',cat:'passive',price:1165000},
 {id:'bunker.equip',parent:'bunker',price:1155000},
 {id:'bunker.staff',parent:'bunker',price:598500},
 {id:'carwash',cat:'passive',price:1000000},
 {id:'smoke',cat:'passive',price:850000,needs:['carwash']},
 {id:'heli',cat:'passive',price:900000,needs:['carwash']},
 // MC
 {id:'clubhouse',cat:'mc',price:200000},
 {id:'coke',cat:'mc',price:975000,needs:['clubhouse']},
 {id:'coke.equip',parent:'coke',price:935000},
 {id:'coke.staff',parent:'coke',price:390000},
 {id:'meth',cat:'mc',price:910000,needs:['clubhouse']},
 {id:'meth.equip',parent:'meth',price:1100000},
 {id:'meth.staff',parent:'meth',price:331500},
 {id:'cashf',cat:'mc',price:845000,needs:['clubhouse']},
 {id:'cashf.equip',parent:'cashf',price:880000},
 {id:'cashf.staff',parent:'cashf',price:273000},
 {id:'weed',cat:'mc',price:715000,needs:['clubhouse']},
 {id:'weed.equip',parent:'weed',price:990000,est:true},
 {id:'weed.staff',parent:'weed',price:273000,est:true},
 {id:'docs',cat:'mc',price:650000,needs:['clubhouse']},
 // Other
 {id:'office',cat:'other',price:1000000},
 {id:'crates',cat:'other',price:1900000,est:true,needs:['office']},
 {id:'vehwh',cat:'other',price:1500000,needs:['office']},
 {id:'bail',cat:'other',price:1650000},
 {id:'garment',cat:'other',price:2350000},
 {id:'hangar',cat:'other',price:1200000},
 {id:'terrorbyte',cat:'other',price:1375000,needs:['nightclub'],noval:true},
 {id:'kuruma',cat:'vehicles',price:525000,noval:true},
 {id:'mk2',cat:'vehicles',price:8000000,noval:true}
];
const JOBS = [
 {id:'cluckin',heist:true,needs:[],minP:1,pay:400000,first:600000,min:50,cd:60,par:.3},
 {id:'knoway',needs:[],minP:1,pay:245000,first:455700,hard:367500,hardFirst:683550,min:75,cd:60,est:true,par:.3},
 {id:'cayo',heist:true,needs:['kosatka'],minP:1,cut:.12,fee:100000,min:75,cd:144,est:true,mods:{'kosatka.sparrow':.8},par:.4,shared:true,cdCrew:48},
 {id:'titan',heist:true,needs:['mckenzie'],minP:1,pay:500000,first:750000,hard:750000,hardFirst:1125000,min:60,cd:60,par:.35},
 {id:'dre',heist:true,needs:['agency'],minP:1,pay:900000,first:1099800,min:140,cd:60,est:true,par:.3},
 {id:'autoc',needs:['autoshop'],minP:1,pay:200000,cut:.1,min:35,cd:0,par:.3},
 {id:'salv',needs:['salvage'],minP:1,pay:320000,fee:20000,min:75,cd:0,cap:3,par:.3},
 {id:'tow',needs:['salvage.tow'],minP:1,pay:45000,min:17,cd:3,est:true,maxP:1},
 {id:'kortz',heist:true,needs:['mansion.art'],minP:1,pay:390000,first:1700000,fee:100000,min:88,cd:144,par:.4,shared:true,bag:280000,cdCrew:48},
 {id:'casino',heist:true,needs:['arcade'],minP:2,first:true,cut:.22,fee:25000,shared:true,min:110,cd:48,est:true,par:.5},
 {id:'doom',heist:true,needs:['facility'],minP:2,pay:2000000,split:2,min:210,cd:48,est:true,par:.3},
 {id:'fleeca',heist:true,needs:['apartment'],minP:2,rank:12,pay:250000,first:375000,split:2,min:40,cd:0,est:true,maxP:2},
 {id:'classic',heist:true,needs:['apartment'],minP:4,rank:12,pay:475000,first:712500,split:4,min:80,cd:0,est:true},
 {id:'pacific',heist:true,needs:['apartment'],minP:4,rank:12,pay:1125000,fee:100000,split:4,min:105,cd:0},
 {id:'phone',needs:['agency'],minP:1,pay:45000,min:10,cd:10,est:true,par:.1},
 {id:'security',needs:['agency'],minP:1,pay:50000,min:15,cd:5,est:true,par:.2},
 {id:'bounty',needs:['bail'],minP:1,pay:40000,min:20,cd:5,est:true,par:.2},
 {id:'fib',needs:['garment'],minP:1,pay:150000,first:300000,fee:20000,min:50,cd:20,est:true,par:.3},
 {id:'vehc',needs:['vehwh'],minP:1,pay:80000,min:30,cd:0,par:.2},
 {id:'crate',needs:['crates'],minP:1,pay:2220000,fee:666000,min:720,cd:0,par:.6},
 {id:'air',needs:['hangar'],minP:1,pay:80000,min:60,cd:0,est:true,par:.6},
 {id:'vip',needs:[],minP:1,pay:24000,min:12,cd:3,par:.2}
];
/* Heists where you pick what is stolen. Values after update 1.73, Normal, before cuts.
   Cayo: target + safe + one bag of extra loot per person. boost -> weaker targets raise the extra loot. min -> people needed to reach it.
   Casino: clear -> share of the vault that 2, 3 or 4 people empty in time (guess). Hard mode adds 10% to the target. */
const LOOT={
 cayo:{def:{target:'tequila',extra:'coke'},safe:50000,
  target:{tequila:{v:400000,boost:1.2},ruby:{v:560000,boost:1.1},bonds:{v:616000,boost:1.05},pink:{v:910000,boost:1},panther:{v:1900000,boost:1}},
  extra:{gold:{v:446625,min:2},coke:{v:360450},weed:{v:318600},art:{v:303750},cash:{v:291600}}},
 casino:{def:{target:'vcash'},
  target:{vcash:{v:1480500,first:2753730,clear:[.85,1,1]},vart:{v:1645000,first:3059700,clear:[1,1,1]},vgold:{v:1809500,first:3365670,clear:[.85,1,1]},vdiamond:{v:2303000,first:4283580,clear:[.85,1,1]}}}
};
const BAGS=[0,1,1.9,2.6,3.2]; // full bags 0-4 people bring out; later bags are harder to fill (guess)
const lvl=(id,none,eq,st)=>o=>{const e=o.has(id+'.equip'),s=o.has(id+'.staff');return e&&s?1:e?eq:s?st:none};
const FEED=['coke','meth','cashf','weed','docs','bunker'];
const PASSIVE = [
 {id:'p.acid',needs:['acid'],pay:50000,f:o=>o.has('acid.equip')?1:.4,ov:3},
 {id:'p.bunker',needs:['bunker'],pay:57700,f:lvl('bunker',.16,.57,.42),ov:3},
 {id:'p.coke',needs:['clubhouse','coke'],pay:67500,f:lvl('coke',.35,.7,.5),ov:4},
 {id:'p.meth',needs:['clubhouse','meth'],pay:43100,f:lvl('meth',.35,.7,.5),ov:4},
 {id:'p.cashf',needs:['clubhouse','cashf'],pay:40800,f:lvl('cashf',.35,.7,.5),ov:4},
 {id:'p.weed',needs:['clubhouse','weed'],pay:36600,f:lvl('weed',.35,.7,.5),ov:4},
 {id:'p.docs',needs:['clubhouse','docs'],pay:22500,f:()=>.4,ov:4},
 {id:'p.safe',needs:['nightclub'],pay:58000,f:o=>o.has('nightclub.staff')?1:.86,ov:4},
 {id:'p.ware',needs:['nightclub'],pay:50000,f:o=>Math.min(FEED.filter(x=>o.has(x)).length,o.has('nightclub.tech')?5:1)/5*(o.has('nightclub.equip')?1:.5),ov:1},
 {id:'p.wash',needs:['carwash'],pay:37500,f:o=>Math.min(1,.35+.15*(o.has('smoke')+o.has('heli'))+.05*[...FEED,'acid','nightclub'].filter(x=>o.has(x)).length),ov:1.5,est:true},
 {id:'p.arc',needs:['arcade'],pay:6000,f:()=>1,ov:.5}
];
const FLAGS={firstDose:{},fooligan:{}}; // prerequisite tasks
