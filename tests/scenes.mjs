// Rehearse through the public Blood ABI. Every screenshot and pickup starts
// with a real score which could be imported through Menu → Saves.
import assert from 'node:assert/strict';
import {make,K,show,construct} from './driver.mjs';
const preference=[0,30,70,40,20,10,60,50,1,31,71,41,21,11,51,61,32,42,52,72,12,22,2,62,13,33,43,53,73,23,3,63,34,54,74,24,14,44,4,64,35,55,75,25,15,45,5,65,36,76,56,26,16,46,6,66,17,37,77,57,27,47,7,67,38,48,58,78,28,18,8,68,39,49,59,79,29,19,9,69];
export const parts=[
  [1,0,0,2,0,0,3,0,0], // Bobbin
  [3,1,0,2,0,3,0,0,0], // Odo
  [1,0,2,3,0,2,0,0,0], // Tock
  [1,3,0,2,0,3,1,0,0], // Lark
  [1,0,2,1,0,0,3,2,0], // Vesper
  [1,0,0,2,0,0,3,0,0],
];
function learn(g,act,every,goal){
  let counter=0;
  const ids=preference.filter(i=>g.read('tier',i)<=act);
  do{
    show(g,act%2===0?'live':'plan');
    construct(g,ids);
    if(++counter>300)throw Error('Missed act '+act);
  }while((goal&&!g.read('ready'))||(every&&ids.some(i=>!g.owns(i))));
}
export function scene(act=0,{practice=false,finish=false,coat=0,mood=0,speed=1,plan=false,arrangement=parts,starts=0}={}){
  const g=make();
  for(let i=0;i<act;i++){
    learn(g,i,true,true);
    show(g,'plan',arrangement[i]);
    assert.equal(g.send('pin'),1);
    if(i<5)assert.equal(g.send('advance'),1);
    else assert.equal(g.send('end',1),1);
  }
  if(practice){
    learn(g,act,true,finish);
    while(g.read('sheet')!==0)show(g,'plan');
  }
  for(let j=0;j<starts;j++)show(g,'live');
  if(finish)while(!g.read('ready'))show(g,'live');
  assert.equal(g.send('speed',speed),1);
  assert.equal(g.send('plan',plan?1:0),1);
  assert.equal(g.send('look',K.COAT,coat),1);
  assert.equal(g.send('look',K.MOOD,mood),1);
  assert.ok(g.valid(g.snapshot()));
  return g;
}

// Six solutions using the supporting reels above, all valid without live timing.
export const postcardScores=[
  [1,2,1,3],
  [3,1,0,2],
  [1,2,0,3,2],
  [1,3,0,2],
  [1,0,2,0,0,0,3],
  [1,0,2,0,2,0,3,0,3],
];
