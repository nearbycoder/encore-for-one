import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { make, step, show, campaign, construct, K } from './driver.mjs';
import { stock } from '../docs/play/stock.js';
import { trades } from '../docs/play/trades.js';

const range=(n,f=i=>i)=>Array.from({length:n},(_,i)=>f(i));
const all=range(88), nodes=all.slice(0,80), ranks=all.slice(80);
const first=[1,0,0,2,0,0,3,0,0], adjacent=[1,2,3], far=[1,4,7];
const cues=(g,r)=>range(9,j=>g.state[K.REELS+r*9+j]%4);
const draft=g=>range(9,j=>g.state[K.DRAFT+j]%4);
const fill=(g,notes)=>{
  g.send('plan',1);g.send('edit',0);
  notes.forEach((n,j)=>{if(n)assert.ok(g.send('note',j,n));});
};
const buy=(g,id)=>{
  if(g.owns(id))return;
  const need=g.read('needs',id);
  if(need>=0)buy(g,need);
  assert.equal(g.read('reason',id),0,'available '+stock[id][0]);
  assert.equal(g.send('buy',id),1);
};
const set=(g,slot,id)=>assert.equal(g.send('look',slot,id),1,'equip '+slot+' / '+id);
const position=(g,r,places=[0,3,6])=>{
  for(let a=1;a<=3;a++){
    const from=cues(g,r).indexOf(a);
    assert.ok(from>=0);
    assert.ok(g.send('arrange',r,9*from+places[a-1]));
  }
};
const company=(g,places)=>range(6,r=>position(g,r,places));
const completed=make();
campaign(completed,{method:'plan',order:nodes});
// A legal, respecialized postgame save is the starting point for isolated
// comparisons. The separate reachability test earns everything in play.
completed.send('offline',8*3600);
completed.send('refund');
company(completed);
const source=completed.snapshot();
function stage(id,role=5){
  const g=make();
  assert.ok(g.restore(source));
  assert.ok(g.send('role',role));
  const need=g.read('needs',id);
  if(need>=0)buy(g,need);
  return g;
}
function compare(g,id,measure,ready=()=>{},condition=(a,b)=>b>a){
  const initial=g.snapshot();
  const before=measure(g);
  assert.ok(g.restore(initial));
  buy(g,id);ready(g);
  const after=measure(g);
  assert.ok(condition(before,after),stock[id][0]+' before '+before+', after '+after);
  assert.ok(g.valid(g.snapshot()));
}
const paid=(g,method='plan',seq=first)=>{show(g,method,seq);return g.state[K.PAY];};
const rank=g=>g.read('auto');
const tour=g=>g.read('tour');
const planned=g=>paid(g);
const live=g=>paid(g,'live',g.marks());
const cap=g=>g.read('cap');
const count=g=>g.read('capacity');
const eq=(a,b)=>assert.deepEqual(a,b);

test('deployed guide has exactly the 80 purchasable inventions',()=>{
  const guide=JSON.parse(readFileSync(new URL('../docs/upgrades.json',import.meta.url)));
  assert.equal(guide.title,'Encore for One');
  assert.equal(guide.upgrades.length,80);
  assert.equal(new Set(guide.upgrades.map(it=>it.name)).size,80);
  for(const [id,it] of guide.upgrades.entries()){
    eq(it,{id,name:stock[id][0],description:stock[id][1],branch:trades[Math.floor(id/10)][0]});
  }
});

test('reach 80 unique inventions and 160 ranks just by playing, then refund at exact cost',()=>{
  const g=make(),s=g.state;
  campaign(g,{order:nodes,method:'live',style:[[K.COAT,6],[K.MOOD,4]]});
  let takes=0;
  const shop=()=>construct(g,all);
  while(all.some(id=>!g.owns(id)||g.read('level',id)!==g.read('max',id))){
    shop();show(g,'live');
    if(++takes>320)assert.fail('postgame stalled');
  }
  assert.ok(nodes.every(id=>s[K.OWN+id]===1));
  assert.ok(ranks.every(id=>s[K.OWN+id]===20));
  const reel=g.snapshot().slice(K.REELS,K.REELS+54);
  const cost=all.slice(1).reduce((sum,id)=>{
    const probe=make();let p=0;
    for(let j=0;j<g.read('max',id);j++){
      // Price lookup only. Actual buying above always goes through Blood.
      probe.state[K.OWN+id]=j;p+=probe.read('cost',id);
    }
    return sum+p;
  },0);
  assert.equal(s[K.EARNED]-s[K.CASH],cost+72);
  for(const i of all){
    assert.equal(g.read('reason',i),1);
    assert.equal(g.send('buy',i),0);
  }
  assert.equal(g.send('refund'),cost);
  assert.equal(s[K.EARNED]-s[K.CASH],72);
  assert.equal(g.send('refund'),0);
  assert.ok(g.owns(0));
  assert.equal(s[K.COAT]+s[K.MOOD]+s[K.TEMPER],0);
  eq(g.snapshot().slice(K.REELS,K.REELS+54),reel);
  assert.ok(g.valid(g.snapshot()));
});

const checks=new Map();
const verify=(n,fn)=>checks.set(n,fn);
verify(0,()=>{
  const g=make();show(g);show(g);
  assert.equal(g.read('auto'),0);step(g,K.LENGTH);assert.equal(g.state[K.WINDS],0);
  buy(g,0);assert.ok(g.read('auto')>0);step(g,K.LENGTH);assert.equal(g.state[K.WINDS],1);
});
verify(1,(g,i)=>compare(g,i,rank));
for(const [index,id] of [2,4,6,8].entries())verify(id,(g,i)=>{
  // Use positions off the printed beats to distinguish Attentive from Faithful.
  position(g,0,far);const original=cues(g,0);
  assert.equal(g.send('look',K.TEMPER,index+1),0);
  buy(g,i);set(g,K.TEMPER,index+1);
  const result=range(9,j=>g.read('arranged',0,j)%4);
  const expected=[original.slice(1).concat(original[0]),[original[8],...original.slice(0,8)],[...original].reverse(),g.marks().map((n,j,a)=>n?a.slice(0,j+1).filter(Boolean).length:0)][index];
  eq(result,expected);eq(cues(g,0),original);
});
verify(3,(g,i)=>compare(g,i,sim=>{show(sim,'plan',[1,2]);return sim.state[K.REPAIRED];}));
verify(5,(g,i)=>{
  while(g.state[K.WINDS]%3!==2)step(g,K.LENGTH);
  const base=rank(g);buy(g,i);assert.equal(rank(g),2*base);
  step(g,K.LENGTH);assert.equal(g.state[K.LAST_AUTO],base*2);assert.equal(rank(g),base);
});
verify(7,(g,i)=>{
  company(g,far);fill(g,g.marks());
  compare(g,i,sim=>sim.read('fx',0)&2048);
});
verify(9,(g,i)=>compare(g,i,sim=>{show(sim,'plan');return sim.state[K.BONUS];}));
verify(10,(g,i)=>{const w=g.read('window');buy(g,i);assert.equal(g.read('window'),w+100);});
verify(11,(g,i)=>{
  g.send('role',0);g.send('plan',0);buy(g,i);
  g.send('strike',1);step(g,2400);
  assert.equal(g.send('strike',2),4,'moved from beat 3 onto beat 4');
});
verify(12,(g,i)=>{
  buy(g,i);g.send('plan',0);g.send('strike',1);step(g,3600);g.send('strike',2);
  assert.equal(g.send('rewind'),1);assert.equal(g.state[K.CLOCK],1200);assert.equal(g.read('count'),1);
  assert.equal(g.send('rewind'),0);
});
for(const i of [13,17])verify(i,(g,id)=>compare(g,id,count));
verify(14,(g,i)=>{
  assert.equal(g.send('speed',4),0);buy(g,i);assert.equal(g.send('speed',4),1);
  step(g,800);assert.equal(g.state[K.CLOCK],3200);
});
verify(15,(g,i)=>compare(g,i,sim=>{
  sim.send('plan',0);sim.send('strike',1);step(sim,1650);sim.send('strike',2);
  return sim.state[K.LATE];
}));
for(const i of [16,19,44,81])verify(i,(g,id)=>compare(g,id,live));
verify(18,(g,id)=>{g.send('speed',2);compare(g,id,live);});
for(const i of [20,24,28,40,46,51,52,54,55,57,58,59,70,71,74,79,82,84,85])verify(i,(g,id)=>compare(g,id,planned));
verify(21,(g,i)=>{
  g.send('plan',1);assert.equal(g.send('edit',3,0),0);buy(g,i);
  assert.equal(g.send('edit',3,0),1);eq(draft(g),cues(g,0));
});
for(const [id,cmd,expect] of [[22,4,[2,3,0,0,0,0,0,0,1]],[23,6,[0,0,0,0,0,0,3,2,1]]]){
  verify(id,(g,i)=>{
    fill(g,adjacent);assert.equal(g.send('edit',cmd),0);
    buy(g,i);assert.equal(g.send('edit',cmd),1);eq(draft(g),expect);
    if(i===22){g.send('edit',5);eq(draft(g).slice(0,3),adjacent);}
  });
}
verify(25,(g,i)=>{
  fill(g,[3,2,1]);assert.equal(g.send('edit',7),0);buy(g,i);assert.equal(g.send('edit',7),1);
  const result=draft(g);eq(result.filter(Boolean),[3,2,1]);eq(result.map(Boolean),g.marks().map(Boolean));
});
verify(26,(g,i)=>{
  g.send('plan',1);assert.equal(g.send('edit',8),0);buy(g,i);assert.equal(g.send('edit',8),1);eq(draft(g),g.marks());
});
verify(27,(g,i)=>compare(g,i,sim=>{show(sim,'plan',first,true);return sim.state[K.PAY];}));
verify(29,()=>{
  const g=make();
  campaign(g,{stopAt:4,method:'plan',order:nodes.filter(i=>i!==29)});
  g.send('offline',28800);assert.equal(g.send('direct',1),0);buy(g,29);
  assert.equal(g.send('direct',1),1);
  step(g,K.LENGTH);assert.equal(g.state[K.RUN],K.STAGED);eq(draft(g),g.marks());
  step(g,K.LENGTH);assert.equal(g.state[K.SCENE],1);assert.equal(g.state[K.FULL],1);
  assert.ok(g.valid(g.snapshot()));g.send('plan',1);assert.equal(g.state[K.DIRECTOR],0);
});
const trickCases=[
  [30,0,[1,2,3],1],[31,0,[2,1,3],1],[32,1,[3,1,2],0],
  [33,1,[1,0,0,2,3],3],[34,2,[1,0,0,3,2],3],[35,2,[1,2,2,3],2],
  [36,3,[2,3,0,0,0,0,1],6],[37,3,[1,0,0,2,3],3],[38,4,[1,2,3],0],
  [39,4,first,6],[43,1,[2,3,1],1],
];
for(const [i,role,seq,when] of trickCases)verify(i,(_,id)=>{
  const g=stage(id,role),flag=1<<(id===43?10:id-30);
  if(i===35)buy(g,13);
  fill(g,seq);assert.equal(g.read('fx',when)&flag,0);const quote=g.quote();
  buy(g,id);assert.ok(g.read('fx',when)&flag);
  assert.ok(g.quote()>quote);
  const next=g.quote();g.send('run',K.STAGED);step(g,K.LENGTH);
  assert.ok(g.state[K.DISCOVERED]&flag);assert.equal(g.state[K.PAY],next);
  assert.ok(g.valid(g.snapshot()));
});
for(const [j,i] of [41,42,45,48].entries())verify(i,(g,id)=>{
  const color=j+1;
  assert.equal(g.send('look',K.MOOD,color),0);
  compare(g,id,sim=>paid(sim,'plan',sim.marks()),sim=>set(sim,K.MOOD,color),(a,b)=>b!==a);
});
for(const i of [47,50,53,56])verify(i,(g,id)=>compare(g,id,sim=>paid(sim,'plan',adjacent)));
verify(49,(g,i)=>{buy(g,41);set(g,K.MOOD,1);compare(g,i,planned);});
for(let i=60;i<70;i++)verify(i,(g,id)=>{
  const costume=id-59;
  if(i===69||i===65){buy(g,30);buy(g,31);}
  if(i===63)buy(g,52);
  assert.equal(g.read('coat',costume),0);
  const measure=i===60?live:i===61?sim=>paid(sim,'plan',[2,1,3]):i===63?sim=>paid(sim,'plan',[0,1,0,0,2,0,0,3]):
    i===64?sim=>paid(sim,'plan',[0,1,2,0,3]):i===67?sim=>paid(sim,'plan',[1,2,0,0,0,0,0,0,3]):planned;
  const auto=rank(g),fee=tour(g);
  compare(g,id,measure,sim=>set(sim,K.COAT,costume),(a,b)=>a!==b);
  if(i===60)assert.ok(rank(g)<auto);
  if(i===63)assert.equal(g.state[K.DUETS],3);
  if(i===68){assert.ok(tour(g)>fee);assert.ok(rank(g)>auto);}
});
for(const i of [72,76,78,87])verify(i,(g,id)=>compare(g,id,tour));
verify(73,(g,i)=>compare(g,i,cap));
verify(75,(g,i)=>compare(g,i,rank));
verify(77,(g,i)=>{buy(g,41);set(g,K.MOOD,1);compare(g,i,planned);});
verify(80,(g,i)=>compare(g,i,rank));
verify(83,(g,i)=>{buy(g,30);compare(g,i,planned);});
verify(86,(g,i)=>{buy(g,60);set(g,K.COAT,1);compare(g,i,planned);});
for(const i of [24,28])verify(i,(g,id)=>compare(g,id,sim=>paid(sim,'plan',sim.marks())));
for(const i of all)test(String(i).padStart(2,'0')+' · '+stock[i][0],()=>{
  assert.ok(checks.has(i),'missing behavioral test');
  const g=stage(i);
  checks.get(i)(g,i);
  assert.ok(g.valid(g.snapshot()),'the real production must still save');
});

test('all 55 costume and lighting combinations keep valid signed receipts and exact quotes',()=>{
  const g=make();assert.ok(g.restore(source));
  for(let i=60;i<70;i++)buy(g,i);
  for(const i of [41,42,45,48,49])buy(g,i);
  let negatives=0;
  for(let mood=0;mood<=4;mood++){
    for(let coat=0;coat<=10;coat++){
      set(g,K.MOOD,mood);set(g,K.COAT,coat);
      fill(g,[3,1,2]);
      const quote=g.quote();g.send('run',K.STAGED);step(g,K.LENGTH);
      assert.equal(quote,g.state[K.PAY]);assert.ok(g.valid(g.snapshot()),'gel '+mood+', coat '+coat);
      if(g.state[K.BREAKDOWN+4]<0||g.state[K.BREAKDOWN+3]<0)negatives++;
    }
  }
  assert.ok(negatives>=2);
});
