import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Engine,K } from '../docs/play/engine.js';
export { K };
export const wasm = new WebAssembly.Module(readFileSync(new URL('../docs/play/game.wasm',import.meta.url)));
export const make = () => new Engine(wasm);

export function step(g, ms, untilEnd=false) {
  let elapsed=0;
  while(ms>0 && (!untilEnd || g.state[K.RUN])){
    const jump=Math.min(ms,1000,Math.ceil((K.LENGTH-g.state[K.CLOCK])*100/g.read('speed')));
    g.send('step',jump); elapsed+=jump; ms-=jump;
  }
  return elapsed;
}
export function show(g, method='live', seq=g.marks(), skip=false){
  let elapsed=0;
  g.send('stop');
  if(method==='live'){
    g.send('plan',0);
    let first=-1;
    seq.forEach((action,j)=>{
      if(!action) return;
      if(first<0) first=j;
      else {
        const aim=400+(j-first)*K.INTERVAL;
        elapsed+=step(g,Math.floor((aim-g.state[K.CLOCK])*100/g.read('speed')));
      }
      assert.ok(g.send('strike',action),'live strike '+j);
    });
  }else{
    g.send('plan',1); g.send('edit',0);
    if(!g.owns(26) || seq.join()!==g.marks().join()){
      seq.forEach((a,i)=>{if(a)assert.equal(g.send('note',i,a),1)});
    }else g.send('edit',8);
    assert.equal(g.send('run',2),1);
  }
  if(skip) g.send('skip');
  else elapsed+=step(g,30000,true);
  assert.equal(g.state[K.RUN],0);
  assert.ok(g.valid(g.snapshot()), 'valid after performance');
  return elapsed;
}
export function construct(g, order, spend=()=>true) {
  const purchases=[];
  for(const n of order) {
    if(!spend(n)||g.read('reason',n)!==0) continue;
    assert.ok(g.send('buy',n));
    purchases.push(n);
  }
  return purchases;
}
export function campaign(g, {method='live', order=[0], style=[], cast, limit=800, stopAt=6, speed=1, breakTime=0, direct=false}={}){
  const results=[];
  let elapsed=0, firstPurchase=0, curtains=0, owned=[];
  while(g.state[K.ACT]<stopAt&&curtains<limit){
    const act=g.state[K.ACT]; const before=elapsed;
    const buys=owned.length, n=g.state[K.SHOWS];
    while(!g.read('ready')&&curtains++<limit) {
      if(speed!==1&&act>0)g.send('speed',Math.min(speed,g.read('speedMax')));
      const how=typeof method==='function'?method(g):method;
      if(direct&&g.owns(29)&&act<5) {
        g.send('direct',1);
        elapsed+=step(g,Math.ceil((K.LENGTH-g.state[K.CLOCK])*100/g.read('speed')));
        elapsed+=step(g,30000,true);
      }else{
        const seq=cast?.(g)??g.marks();
        elapsed+=show(g,how,seq);
        elapsed+=step(g,breakTime);
      }
      const purchased=construct(g,order);
      if(purchased.length){
        if(!firstPurchase)firstPurchase=elapsed;
        owned.push(...purchased);
      }
      for(const [slot,value] of style) g.send('look',slot,value);
    }
    assert.ok(g.read('ready'),'stalled in '+act+' at '+g.state[K.GROSS]);
    results.push({act:act+1,seconds:Math.round((elapsed-before)/100)/10,takes:g.state[K.SHOWS]-n,upgrades:owned.length-buys,pay:g.state[K.PAY],gross:g.state[K.GROSS],cash:g.state[K.CASH],tour:g.read('tour')});
    if(act===5)assert.ok(g.send('end',1));
    else assert.ok(g.send('advance'));
    assert.ok(g.valid(g.snapshot()));
  }
  return {results,elapsed,curtains,owned,firstPurchase};
}
