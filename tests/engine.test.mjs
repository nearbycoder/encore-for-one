import test from 'node:test';
import assert from 'node:assert/strict';
import { make, wasm, step, show, campaign, K } from './driver.mjs';

const range=(g,b,n=9)=>Array.from(g.state.slice(b,b+n));
const score=(g,b)=>range(g,b).map(note=>note%4);
const units=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const all=units(80,i=>i);

test('freestanding library and ABI guards',()=>{
  assert.deepEqual(WebAssembly.Module.imports(wasm),[]);
  const g=make();
  for(const sym of ['game_init','game_step','game_read','game_quote','game_valid'])assert.equal(typeof g.e[sym],'function');
  assert.equal(g.e.game_init(g.ptr,0),0);
  assert.equal(g.e.game_read(g.ptr,2,0,0,0),0);
  assert.equal(g.e.game_step(g.ptr,2,0,0,0),0);
  assert.equal(g.e.game_valid(g.ptr,2),0);
  assert.equal(g.e.game_quote(g.ptr,2,1),0);
  const initial=g.snapshot();
  for(const [op,a,b] of [['advance'],['reprise'],['end',1],['buy',0],['buy',88],['role',5],['sandbox'],['step',1001],['strike',0],['strike',4],['speed',3],['note',3,4],['edit',8],['rose'],['replay',4],['look',K.COAT,1],['secret',4]]){
    assert.equal(g.send(op,a,b),0,op);
    assert.deepEqual(g.snapshot(),initial);
  }
  assert.equal(g.valid(initial),true);
});

test('first successful take, precise millisecond playback and first purchase',()=>{
  const g=make(),s=g.state;
  assert.deepEqual(g.marks(),[1,0,0,2,0,0,3,0,0]);
  assert.equal(g.send('strike',1),1);
  assert.equal(s[K.CLOCK],400);
  assert.equal(g.send('strike',2),0,'no repeated strikes in one beat');
  step(g,3727);assert.equal(g.send('strike',2),4);
  step(g,3370);assert.equal(g.send('strike',3),7);
  const reel=range(g,K.DRAFT);
  assert.deepEqual(reel.filter(Boolean).map(n=>n>>4),[400,527,297]);
  const quote=g.quote(K.LIVE);
  assert.equal(quote,52);
  const snapshot=g.snapshot();
  assert.ok(g.valid(snapshot));
  const copy=make();assert.ok(copy.restore(snapshot));step(copy,10000,true);
  step(g,10000,true);
  assert.equal(s[K.PAY],quote);
  assert.deepEqual(copy.snapshot(),g.snapshot());
  assert.deepEqual(range(g,K.REELS),reel);
  assert.equal(s[K.STAR],3);
  assert.equal(s[K.SCENE],1);
  assert.ok(!g.send('buy',0));
  assert.equal(show(g),10400);
  assert.ok(g.send('buy',0));
  assert.equal(s[K.CASH],32);
  assert.equal(s[K.CLOCK],0);
  const fee=g.read('auto');
  assert.equal(fee,18);
  step(g,K.LENGTH-1);assert.equal(s[K.WINDS],0);
  step(g,1);assert.equal(s[K.CASH],32+fee);
  assert.equal(s[K.WINDS],1);
  assert.deepEqual(units(9,j=>g.read('playing',0,j)),reel,'ties keep the player’s own first take');
  g.send('pause',1);const frozen=g.snapshot();step(g,30000);assert.deepEqual(g.snapshot(),frozen);
  g.send('pause',0);step(g,K.LENGTH);assert.equal(s[K.WINDS],2);
});

test('untimed editing, undo, redo, audition, skip cost and recovery',()=>{
  const g=make(),s=g.state;
  g.send('plan',1);g.send('note',0,1);
  assert.equal(g.read('next'),3);
  g.send('note',3,2);g.send('note',6,1);
  assert.equal(g.send('note',7,3),0);
  assert.equal(g.send('edit',1),1);assert.equal(g.read('count'),2);
  assert.equal(g.send('edit',1),1);assert.equal(g.read('count'),3);
  assert.equal(g.send('note',6,3),1);
  const original=g.snapshot();
  assert.equal(g.quote(),43);
  assert.deepEqual(g.snapshot(),original,'quoting is isolated');
  assert.equal(g.send('run',K.AUDITION),1);
  assert.equal(g.send('note',1,2),0);
  assert.equal(g.send('strike',1),0);
  step(g,2*K.LENGTH,true);
  assert.deepEqual(score(g,K.DRAFT),g.marks());
  assert.equal(s[K.SHOWS],0);
  assert.equal(s[K.CASH],0);
  g.send('run',K.STAGED);assert.equal(g.read('keep'),35);
  g.send('skip');assert.equal(s[K.PAY],15);
  assert.equal(s[K.MATCHES],3);
  assert.equal(s[K.SCENE],1);
  show(g,'live',[1,0,0,0,2]);
  assert.equal(s[K.FULL],0);assert.equal(s[K.SCENE],1);
  assert.equal(s[K.PAY],16);
  g.send('plan',1);g.send('edit',2);
  assert.equal(g.read('count'),2);assert.equal(g.read('variety'),2);
  g.send('note',g.read('next'),3);
  g.send('run',K.STAGED);step(g,K.LENGTH);
  assert.equal(s[K.PAY],43);
  assert.equal(s[K.SCENE],2);
});

test('a flying rose is optional, single use and can repair an entrance',()=>{
  const g=make(),s=g.state;
  assert.equal(g.read('rose'),-1);show(g);
  assert.ok(g.send('strike',1));assert.equal(g.send('rose'),0);
  const at=g.read('rose');
  assert.ok(at>4&&at<7);
  step(g,at*K.INTERVAL-s[K.CLOCK]);
  assert.equal(g.send('rose'),2);assert.equal(g.send('rose'),0);
  assert.equal(s[K.SAVES],1);
  assert.deepEqual(score(g,K.DRAFT).filter(Boolean),[1,2]);
  step(g,7*K.INTERVAL+400-s[K.CLOCK]);g.send('strike',3);
  step(g,20000,true);
  assert.equal(s[K.FULL],1);assert.equal(s[K.PAID_ROSE],2);
  assert.equal(s[K.ROSES],1);assert.equal(s[K.PAY],64);
});

test('pin, edit, reshuffle, restore the master and reject empty sources',()=>{
  const g=make(),s=g.state;show(g);
  const best=range(g,K.MASTERS);show(g,'plan',[3,2,1]);
  assert.ok(g.send('pin'));
  assert.deepEqual(score(g,K.REELS).slice(0,3),[3,2,1]);
  assert.equal(s[K.HAS_PIN],1);
  assert.equal(g.send('arrange',0,1),1);
  assert.deepEqual(score(g,K.REELS).slice(0,3),[2,3,1]);
  assert.ok(g.send('arrange',0,2*9+8));
  assert.equal(s[K.REELS+8]%4,1);
  const before=g.snapshot();assert.equal(g.send('arrange',0,2*9),0);
  assert.deepEqual(g.snapshot(),before);
  assert.ok(g.send('arrange',0,81));
  assert.deepEqual(range(g,K.REELS),best);assert.deepEqual(range(g,K.MASTERS),best);
  assert.equal(s[K.HAS_PIN],0);
});

test('unlocks, touring, three endings, original finale replay and isolated sandbox',()=>{
  const g=make(),s=g.state;
  const r=campaign(g,{method:'plan',order:all,stopAt:5});
  assert.equal(r.results.length,5);
  assert.equal(s[K.ROLE],5);assert.ok(g.read('tour')>0);
  assert.equal(g.send('end',1),0);
  let fx,peak=0;
  for(let n=0;n<3;n++){
    show(g,'plan');
    if(s[K.RATING]>=peak){fx=range(g,K.FX);peak=s[K.RATING];}
  }
  assert.equal(g.read('ready'),1);
  assert.ok(g.read('secret'));
  const cast=range(g,K.ARCHIVE,54);
  for(let i=0;i<6;i++)assert.equal(new Set(cast.slice(9*i,9*i+9).filter(Boolean).map(n=>n%4)).size,3);
  const decor=all.map(id=>g.read('decor',id));
  assert.ok(g.send('end',1));assert.ok(g.valid(g.snapshot()));
  assert.equal(s[K.ACT],6);
  assert.ok(g.send('role',0));
  assert.ok(g.send('refund'));
  assert.ok(g.send('replay',K.REPLAY));
  assert.deepEqual(units(54,i=>g.read('playing',Math.floor(i/9),i%9)),cast);
  assert.deepEqual(units(9,j=>g.read('performanceFx',j)),fx);
  assert.equal(g.read('backdrop'),5);
  for(const i of [0,38,40,43,44,46,47,70,71,74,77]) assert.equal(g.read('decor',i),decor[i]);
  const shows=s[K.SHOWS];step(g,20000,true);assert.equal(s[K.SHOWS],shows);
  for(const choice of [2,3]){
    assert.ok(g.send('reprise'));assert.equal(s[K.SCENE],0);
    for(let n=0;n<3;n++)show(g,'plan');
    assert.ok(g.send('end',choice));
  }
  assert.equal(s[K.ENDINGS],7);assert.equal(s[K.RUNS],3);
  const previous=g.snapshot();
  assert.equal(g.send('sandbox'),1);assert.equal(g.valid(g.snapshot()),false);
  assert.equal(s[K.SAB],1);assert.ok(all.every(id=>g.owns(id)));
  assert.equal(g.restore(previous),true);assert.deepEqual(g.snapshot(),previous);
  assert.equal(g.send('role',3),1);
  show(g,'plan');
  assert.equal(s[K.CHALLENGE],1);assert.ok(s[K.BONUS]>0);
  assert.equal(g.send('replay',K.GALLERY),1);assert.equal(g.send('skip'),3);
  assert.ok(g.valid(g.snapshot()));
});

test('the footlights can open the hidden ending independently of score marks',()=>{
  const g=make();
  assert.equal(g.read('secret'),0);
  for(let i=0;i<3;i++){
    assert.ok(g.send('secret',i));assert.ok(g.send('secret',i));
    assert.equal(g.read('secret'),Number(i===2));
  }
});

test('a full strip of duplicates can be mended without racing the needle',()=>{
  const g=make();
  show(g,'live',[2,2,2]);
  assert.equal(g.state[K.FULL],0);assert.equal(g.state[K.SCENE],0);
  g.send('plan',1);assert.ok(g.send('edit',9));
  assert.equal(g.read('count'),1);assert.equal(g.state[K.DRAFT+3]%4,2);
  for(let i=0;i<2;i++){const j=g.read('next');assert.ok(g.send('note',j,g.read('mark',j)));}
  g.send('run',K.STAGED);step(g,K.LENGTH);
  assert.equal(g.state[K.FULL],1);assert.equal(g.state[K.MATCHES],3);
});

test('the playbill can sync all three lights on a paused, unfinished recording',()=>{
  const g=make();
  g.send('strike',1);step(g,415);g.send('pause',1);
  const before=g.snapshot();
  for(let i=0;i<3;i++)assert.equal(g.send('secret',i),1);
  assert.equal(g.read('secret'),1);
  before[K.SECRET]=7;
  assert.deepEqual(g.snapshot(),before);
  assert.ok(g.valid(before));
});

test('encore commissions are counted in the best reel and cut exactly once on a skip',()=>{
  const g=make(),short=make();
  campaign(g);
  assert.equal(g.state[K.ACT],6);
  assert.ok(short.restore(g.snapshot()));
  const previous=g.state[K.BEST_PAY];
  const seq=g.marks();
  show(g,'plan',seq);
  show(short,'plan',seq,true);
  const full=g.state, cut=short.state;
  assert.equal(full[K.CHALLENGE],1);
  assert.equal(cut[K.CHALLENGE],1);
  assert.ok(full[K.PAY]>previous,'a new record');
  assert.equal(full[K.BEST_PAY],full[K.PAY]);
  assert.equal(full[K.SHOWCASE+full[K.ROLE]],full[K.PAY]);
  assert.equal(full[K.BONUS],cut[K.BONUS]);
  const fee=full[K.PAY]-full[K.BONUS];
  assert.equal(full[K.BONUS],Math.floor(fee/2));
  assert.equal(cut[K.PAY],Math.floor(fee*.35)+Math.floor(full[K.BONUS]*.35));
});

test('the workshop can try a future purchase without granting it or changing its prerequisites',()=>{
  const g=make(),s=g.state;
  show(g);
  const first=g.snapshot();
  assert.throws(()=>g.trial(0),/workshop/);
  assert.equal(g.e.game_trial(g.ptr,0,1),0);
  g.tryOut(sim=>{
    assert.equal(sim.trial(88),0);
    assert.equal(sim.trial(1),0);
    assert.equal(sim.trial(0),1);
    assert.ok(sim.read('auto'));
    assert.equal(sim.trial(2),0);
    assert.equal(sim.trial(60),1);
  });
  assert.deepEqual(g.snapshot(),first);
  show(g);g.send('buy',0);
  const bank=s[K.CASH];
  assert.ok(bank<g.read('cost',60));
  const marks=g.marks();
  g.send('plan',1);
  marks.forEach((a,j)=>{if(a)g.send('note',j,a);});
  assert.equal(g.quote(K.LIVE),52);
  const expected=g.tryOut(sim=>{
    assert.equal(sim.trial(60),1);
    assert.equal(sim.send('look',K.COAT,1),1);
    return sim.quote(K.LIVE);
  });
  assert.equal(bank,s[K.CASH]);
  assert.equal(g.owns(60),false);
  step(g,4*K.LENGTH);assert.ok(g.send('buy',60));assert.ok(g.send('look',K.COAT,1));
  show(g,'live',marks);
  assert.equal(s[K.PAY],expected);
  assert.ok(expected>52);
});

test('a single opening Moon and an untimed comeback can buy the key in two shows',()=>{
  const g=make(),s=g.state;
  assert.equal(g.read('comeback'),0);
  show(g,'live',[1]);
  assert.equal(s[K.CASH],8);
  assert.equal(g.read('comeback'),21);
  g.send('plan',1);assert.ok(g.send('edit',9));
  for(const a of [2,3])assert.ok(g.send('note',g.read('next'),a));
  assert.equal(g.quote(),64);
  g.send('run',K.AUDITION);step(g,K.LENGTH);
  assert.equal(g.read('comeback'),21,'audition does not use the bonus');
  g.send('run',K.STAGED);step(g,K.LENGTH);
  assert.equal(s[K.CHEERS],21);
  assert.equal(s[K.CASH],72);assert.equal(g.read('reason',0),0);
  show(g,'live',[1]);
  assert.equal(g.read('comeback'),0);
  show(g);
  assert.equal(s[K.CHEERS],0);assert.equal(s[K.PAY],52);
  assert.equal(s[K.BEST_PAY],64);
});

test('a late Player Piano purchase works across Encore requests and rests for the playable finale',()=>{
  const g=make(),s=g.state;
  campaign(g,{method:'plan',order:all});
  while(!g.owns(29)){
    for(const n of [20,22,24,26,28,29])g.send('buy',n);
    if(!g.owns(29))show(g,'plan');
    assert.ok(s[K.SHOWS]<110);
  }
  assert.equal(g.send('direct',1),1);
  const starting=s[K.SHOWS],wind=s[K.WINDS],prior=s[K.SCENE];
  for(let i=0;i<5;i++){
    step(g,K.LENGTH);assert.equal(s[K.RUN],K.STAGED);
    assert.deepEqual(score(g,K.DRAFT),g.marks());assert.ok(g.valid(g.snapshot()));
    step(g,K.LENGTH);
    assert.equal(s[K.SCENE],prior+i+1);
  }
  assert.equal(s[K.SHOWS],starting+5);assert.equal(s[K.WINDS],wind+5);
  assert.ok(s[K.CHALLENGE]>=1);
  assert.equal(g.send('reprise'),1);
  assert.equal(s[K.DIRECTOR],0);assert.equal(g.send('direct',1),0);
  step(g,K.LENGTH*3);assert.equal(s[K.SCENE],0);
  assert.ok(g.valid(g.snapshot()));
});
