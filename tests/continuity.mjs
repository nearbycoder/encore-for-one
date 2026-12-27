// Can a player save at any point? Mix ordinary commands, including some
// which the game should decline (e.g. an unavailable tool or a full strip).
// Each rehearsal starts at a curtain reached by actually playing the game.
import assert from 'node:assert/strict';
import {scene} from './scenes.mjs';
import {make,K} from './driver.mjs';
import {encode,decode} from '../docs/play/storage.js';

const extended=process.argv.includes('--extended');
const seed=extended?5329:4181;
const repetitions=extended?400:40;
const fresh=make();
let rand=seed,commands=0,roundTrips=0;
function int(limit){
  rand=(Math.imul(1664525,rand)+1013904223)>>>0;
  return Math.floor(limit*rand/4294967296);
}
const choose=options=>options[int(options.length)];

function next(g,allowReturns){
  const s=g.state,choices=[];
  function add(weight,...action){
    for(let i=0;i<weight;i++)choices.push(action);
  }
  add(7,'step',1+int(1000));
  add(1,'speed',int(1+g.read('speedMax')));
  add(1,'offline',int(34000));
  if(s[K.HOLD])add(17,'pause',0);
  else add(1,'pause',1);
  if(s[K.RUN]){
    add(1,'skip');
    add(1,'stop');
    add(2,'rose');
    if(s[K.RUN]===K.LIVE){
      add(6,'strike',1+int(3));
      add(1,'rewind');
    }
  }else{
    if(s[K.PENCIL]){
      add(10,'note',int(9),int(4));
      add(6,'edit',int(10),int(6));
      add(5,'run',choose([K.STAGED,K.STAGED,K.AUDITION]));
    }else add(5,'strike',1+int(3));
    add(2,'plan',1-s[K.PENCIL]);
    add(1,'snap',int(2));
    add(1,'wide',int(2));
    add(3,'buy',int(88));
    add(1,'pin');
    add(1,'secret',int(3));
    if(allowReturns)add(1,'refund');
    add(2,'arrange',int(s[K.ACT]+1),int(82));
    add(1,'direct',int(2));
    add(1,'look',K.MOOD,int(5));
    add(1,'look',K.COAT,int(11));
    add(1,'look',K.TEMPER,int(5));
    if(g.read('ready'))add(2,'advance');
    if(s[K.ACT]===5)add(3,'end',1+int(3));
    if(s[K.ACT]===6){
      add(2,'role',int(6));
      add(1,'reprise');
      add(2,'replay',K.REPLAY,int(2));
    }
    if(s[K.BEST_PAY])add(1,'replay',K.GALLERY);
  }
  return choose(choices);
}

for(let act=0;act<=6;act++){
  const g=scene(act,{practice:act!==6});
  const atCurtain=g.snapshot();
  for(let r=0;r<repetitions;r++){
    assert.ok(g.restore(atCurtain));
    const recent=[];
    for(let i=0;i<300;i++){
      const action=next(g,r%2===1);
      recent.push(action);
      if(recent.length>20)recent.shift();
      try{
        g.send(...action);
        commands++;
        const score=g.snapshot();
        assert.ok(g.valid(score),'A reachable score failed Blood validation');
        if(i%13===0){
          const file=decode(fresh,encode(score));
          assert.ok(file&&fresh.restore(file.score));
          assert.deepEqual(fresh.snapshot(),score);
          roundTrips++;
        }
      }catch(error){
        console.error({seed,act,repetition:r,step:i,recent});
        throw error;
      }
    }
  }
}
console.log('Seed '+seed+' · valid after '+commands+' commands · '+roundTrips+' exact save round trips');
