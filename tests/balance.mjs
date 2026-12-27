import { make, K, campaign, show, step, construct } from './driver.mjs';
import assert from 'node:assert/strict';
const order=(...branches)=>Array.from({length:10},(_,i)=>branches.map(b=>b*10+i)).flat();
export const routes={
  'live':{order:order(1,6,5,7,4,3,0,2),style:[[K.COAT,1],[K.MOOD,3]]},
  'pencil':{method:'plan',order:order(2,4,5,0,7,3,6,1),style:[[K.TEMPER,4],[K.MOOD,1]]},
  'production':{method:'plan',order:order(3,4,7,6,5,0,2,1),style:[[K.COAT,6],[K.MOOD,4]]},
  'clockwork':{method:'plan',order:[0,20,22,24,26,28,29,1,2,3,4,5,6,40,41,50,52,51,54,55,70,72,74,75,76],direct:true,style:[[K.MOOD,1]]},
  'fast':{method:'plan',order:order(2,1,7,3,5,0,6,4),speed:4},
  'key only':{method:'live',order:[0]},
};
for(const [label,setup] of Object.entries(routes)){
  const g=make();
  const r=campaign(g,setup);
  assert.equal(g.state[K.ACT],6);
  if(setup.direct)assert.ok(g.owns(29)&&g.state[K.WINDS]>=2,'director must run in the campaign');
  assert.ok(r.firstPurchase>=15000 && r.firstPurchase<=40000);
  console.log(label,Math.round(r.elapsed/1000)+'s',r.curtains+' takes',r.owned.length+' upgrades',r.firstPurchase/1000+'s to key');
  console.log(r.results.map(a=>[a.seconds,a.takes,a.upgrades,a.gross].join('/')).join('  '));
}

// A separate, deterministic stress pass for late taps and missed entrances.
// The opening gesture always lands. Later cues have a 23% chance of being
// omitted. Each attempt, including a mended one, uses the deployed WebAssembly.
function imperfect(seed,assist){
  const g=make(),s=g.state;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  let ms=0,key=0,takes=0,fixes=0;
  while(s[K.ACT]<6){
    assert.ok(++takes<500,'stalled before the finale');
    const marks=g.marks();
    if(assist&&s[K.SHOWS]&&!s[K.FULL]&&s[K.ROLE]===s[K.PAST_ROLE]){
      assert.ok(g.send('plan',1));assert.ok(g.send('edit',9));
      for(const [j,n] of marks.entries())if(n&&!s[K.DRAFT+j])assert.ok(g.send('note',j,n));
      assert.ok(g.send('run',K.STAGED));
      ms+=step(g,K.LENGTH,true);fixes++;
    }else{
      g.send('plan',0);
      assert.equal(g.send('strike',marks[0]),1);
      for(let j=1;j<9;j++)if(marks[j]&&random()>=.23){
        const target=j*K.INTERVAL+Math.floor(150+random()*925);
        ms+=step(g,target-s[K.CLOCK],true);
        g.send('strike',marks[j]);
      }
      ms+=step(g,K.LENGTH,true);
    }
    const ids=Array.from({length:80},(_,i)=>i);
    for(let j=ids.length-1;j>0;j--){
      const i=Math.floor(random()*(j+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    construct(g,ids);
    if(!key&&g.owns(0))key=ms;
    if(g.read('ready')){
      if(s[K.ACT]===5)assert.equal(g.send('end',1),1);
      else assert.equal(g.send('advance'),1);
    }
    assert.ok(g.valid(g.snapshot()));
    if(s[K.ACT]!==6)ms+=step(g,5000);
  }
  return {key:key/1000,duration:ms/1000,takes,fixes};
}
const pct=(arr,q)=>arr.slice().sort((a,b)=>a-b)[Math.floor((arr.length-1)*q)];
for(const assisted of [false,true]){
  const series=Array.from({length:64},(_,k)=>imperfect(7124+5021*k,assisted));
  const secs=series.map(a=>a.key),time=series.map(a=>a.duration/60);
  console.log(assisted?'Mend after a miss':'Late live',series.length,'runs, median/p90 key',pct(secs,.5),pct(secs,.9),'seconds, median/p90 ending',pct(time,.5).toFixed(1),pct(time,.9).toFixed(1),'minutes, median takes',pct(series.map(a=>a.takes),.5));
  assert.ok(pct(secs,.5)>=15&&pct(secs,.5)<=40);
  assert.ok(pct(time,.9)<65);
}

// Continue in the same production through all 36 variations, then rescore
// the finale for the other two endings. No offline grants or sandbox here.
for(const label of ['live','pencil','production','fast']){
  const g=make(),s=g.state,setup=routes[label];
  const r=campaign(g,setup);
  const ids=[...setup.order,80,81,82,83,84,85,86,87];
  const how=setup.method??'live';
  let t=0,takes=0,completed=0,maxed=0;
  const each=()=>{
    if(setup.speed)g.send('speed',setup.speed);
    t+=show(g,how);
    takes++;
    while(construct(g,ids).length){}
    if(!completed&&ids.slice(0,80).every(id=>g.owns(id)))completed=t;
    if(!maxed&&ids.every(id=>g.read('reason',id)===1))maxed=t;
    assert.ok(g.valid(g.snapshot()));
  };
  while(!maxed&&takes<250)each();
  assert.ok(maxed>0&&completed>0);
  for(let role=0;role<6;role++){
    g.send('role',role);
    for(let j=0;j<6;j++)each();
  }
  assert.equal(s[K.STAR],108);assert.ok(s[K.CHALLENGE]>=12);
  for(const n of [2,3]){
    assert.equal(g.send('reprise'),1);
    while(!g.read('ready'))each();
    assert.equal(g.send('end',n),1);
  }
  assert.equal(s[K.ENDINGS],7);assert.ok(g.valid(g.snapshot()));
  console.log(label,'after ending: all inventions in',Math.round(completed/1000)+'s, all ranks in',Math.round(maxed/1000)+'s, 108 marks,',s[K.CHALLENGE],'requests and 3 endings by',Math.round((r.elapsed+t)/1000)+'s total');
}
