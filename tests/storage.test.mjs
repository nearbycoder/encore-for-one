import { test } from 'node:test';
import assert from 'node:assert/strict';
import {make,K,show,step,campaign} from './driver.mjs';
import {KEYS,MAX_BYTES,preferences,encode,decode,storeFor,DEFAULTS} from '../docs/play/storage.js';
const db=()=>{
  const values=new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,val)=>values.set(key,String(val))};
};
const full=make();
campaign(full,{method:'plan',order:Array.from({length:80},(_,i)=>i)});
function production(){
  const g=make();assert.ok(g.restore(full.snapshot()));return g;
}

test('envelope checks reject damage, time travel, unsafe sizes and foreign files',()=>{
  const g=make(),now=Date.now();show(g);
  const json=encode(g.snapshot(),now);
  assert.ok(json.length<MAX_BYTES);
  assert.deepEqual(decode(g,json,now),{time:now,score:g.snapshot()});
  for(const raw of ['',null,'null','[1]','{','{"__proto__":{}}','{'.repeat(MAX_BYTES+1),
    json.replace('encore-for-one','new-show'),json.replace('"format":1','"format":2'),
    json.replace('"score":[1,52','"score":[1,25'),encode(g.snapshot(),now+32*86400000),
    encode(g.snapshot(),-500),encode(g.snapshot().slice(0,-1)),encode(g.snapshot().concat([2]))]){
    assert.equal(decode(g,raw,now),null);
  }
});

test('Blood validates even a new check word, failed loads are non-destructive',()=>{
  const g=make();show(g);
  const original=g.snapshot(),now=Date.now();
  for(const [index,bad] of [
    [K.ROLE,1],[K.ROLE,6],[K.ACT,7],[K.SCENE,4],[K.ACT,6],[K.CASH,53],[K.GROSS,53],[K.CASH,-5],
    [K.CLOCK,10800],[K.TOUR_CARRY,100],[K.TOUR_MS,10000],[K.SPEED,4],[K.DIRECTOR,1],
    [K.RUN,9],[K.RUN,4],[K.RUN,3],[K.REELS,4],[K.REELS,50001],[K.TAPE_STYLE+1,11],[K.QUALITY,99],
    [K.MASTERS,0],[K.TAPE,0],[K.MATCHES,4],[K.STAR,7],[K.STARS,4],
    [K.SECRET,8],[K.SAB,1],[K.MOOD,2],[K.COAT,1],[K.TEMPER,1],[K.OWN+29,1],[K.OWN+1,1],
    [K.OWN+87,21],[K.CAN_UNDO,3],[K.OWN,2],[K.HAS_PIN,2],[K.PAST_ROLE,6],[K.REPAIRED,2],
    [K.BREAKDOWN+3,-37],[K.BREAKDOWN+4,-41],[K.BREAKDOWN+2,-1],[K.FX+2,4096],[K.ARCHIVE_GAGS+4,4096],
    [K.SHOWS,1.5],[K.CASH,Infinity],[K.CASH,0x100000001],[K.CASH,NaN],[K.CASH,null],[K.CASH,'1'],
  ]){
    const data=original.slice();data[index]=bad;
    assert.equal(g.restore(data),false,'slot '+index+' rejects '+bad);
    assert.equal(decode(g,encode(data,now),now),null);
    assert.deepEqual(g.snapshot(),original);
  }
});
test('current → previous → safety, settings remain independent',()=>{
  const storage=db(),g=make(),save=storeFor(g,storage);
  assert.equal(save.current(),null);
  assert.ok(save.checkpoint());const start=g.snapshot();
  show(g);assert.ok(save.save());const first=g.snapshot();
  show(g);assert.ok(save.save());const second=g.snapshot();
  assert.deepEqual(save.current().score,second);
  assert.equal(save.current().recovered,false);
  storage.setItem(KEYS.save,'broken');
  assert.deepEqual(save.current().score,first);
  assert.equal(save.current().recovered,true);
  storage.setItem(KEYS.previous,'broken too');
  assert.deepEqual(save.current().score,start);
  storage.setItem(KEYS.backup,'?');assert.equal(save.current(),null);
  assert.equal(save.secrets(),0);storage.setItem(KEYS.secrets,7);assert.equal(save.secrets(),7);
  storage.setItem(KEYS.secrets,8);assert.equal(save.secrets(),0);
  assert.ok(save.setPrefs({...DEFAULTS,music:11,speech:0,big:true}));
  assert.equal(save.prefs().music,11);assert.equal(save.prefs().speech,0);
  assert.equal(save.prefs().big,true);
  assert.deepEqual(preferences({music:-1,effects:102,muted:1,big:'true',extra:32}),DEFAULTS);
  assert.ok(preferences(null,true).reduce);
});
test('blocked or full storage never prevents play or file export',()=>{
  const g=make();
  const storage=storeFor(g,{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}});
  assert.equal(storage.current(),null);assert.equal(storage.save(),false);assert.ok(storage.problem());
  show(g);assert.equal(storage.checkpoint(),false);
  assert.deepEqual(decode(g,encode(g.snapshot())).score,g.snapshot());
});
test('offline runs only tour companies, caps time, preserves the playhead and credit totals',()=>{
  const g=production(),s=g.state;
  g.send('refund');assert.equal(g.read('cap'),7200);
  const fee=g.read('tour');
  g.send('plan',0);g.send('strike',1);step(g,350);g.send('pause',1);
  const [a,b,c,w,showing]=[s[K.CASH],s[K.EARNED],s[K.GROSS],s[K.WINDS],s[K.SHOWS]];
  const gain=g.send('offline',999999999);
  assert.equal(gain,fee*720);assert.equal(s[K.CASH]-a,gain);assert.equal(s[K.EARNED]-b,gain);
  assert.equal(s[K.GROSS]-c,gain);assert.equal(s[K.CLOCK],750);
  assert.equal(s[K.WINDS],w);assert.equal(s[K.SHOWS],showing);
  assert.equal(s[K.HOLD],1);assert.ok(g.valid(g.snapshot()));
  g.send('stop');for(const id of [70,72,73])assert.ok(g.send('buy',id));
  assert.equal(g.read('cap'),21600);
  for(const id of [74,76])assert.ok(g.send('buy',id));
  assert.equal(g.read('cap'),28800);
  const once=g.send('offline',28801);
  assert.equal(once,g.read('tour')*2880);
  const none=make();show(none);show(none);none.send('buy',0);
  assert.equal(none.send('offline',7200),0);
});
test('real-time tour fractions carry across saves at every speed',()=>{
  const g=production(),s=g.state;
  const seen=s[K.TOUR_PAID],rate=g.read('tour'),carry=s[K.TOUR_MS];
  g.send('speed',0);step(g,731);
  const copy=make();assert.ok(copy.restore(g.snapshot()));
  copy.send('speed',2);step(copy,269);
  assert.equal(copy.state[K.TOUR_PAID]-seen,Math.floor((carry+rate*1000)/10000));
  assert.equal(copy.state[K.TOUR_MS],(carry+rate*1000)%10000);
});

test('an offline recap reports only the applause which fit in the box office',()=>{
  const g=production(),s=g.state;
  while(s[K.CASH]<K.LIMIT-1000000)g.send('offline',28800);
  const room=K.LIMIT-s[K.CASH];
  assert.equal(g.send('offline',28800),room);
  assert.equal(s[K.CASH],K.LIMIT);
  assert.equal(g.send('offline',28800),0);
  assert.equal(s[K.OFFLINE],0);
  assert.ok(g.valid(g.snapshot()));
});
