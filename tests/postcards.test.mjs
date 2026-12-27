import {test} from 'node:test';
import assert from 'node:assert/strict';
import {make,show,step,K} from './driver.mjs';
import {scene,postcardScores} from './scenes.mjs';
import {stops,received} from '../docs/play/postcards.js';
import {encode,decode} from '../docs/play/storage.js';

test('postmarks require a complete encore performance, persist and survive changing the ending',()=>{
  const g=scene(6),s=g.state;
  assert.equal(s[K.POSTCARDS],0);
  assert.equal(stops.length,6);
  g.send('role',0);
  show(g,'plan',[1,2,1,2,1]);
  assert.equal(s[K.FULL],0);assert.equal(s[K.POSTCARDS],0);
  show(g,'plan',[1,2,3]);assert.equal(s[K.POSTCARDS],0);
  for(const [i,seq] of postcardScores.entries()){
    assert.equal(g.send('role',i),1);
    g.send('plan',1);
    for(const [j,a] of seq.entries())if(a)assert.ok(g.send('note',j,a));
    assert.equal(g.read('preview',K.STAGED,9),3,stops[i][0]);
    assert.ok(g.send('run',K.AUDITION));step(g,K.LENGTH);
    assert.equal(received(s[K.POSTCARDS]),i);
    const amount=g.quote();assert.ok(amount>0);
    assert.equal(received(s[K.POSTCARDS]),i);
    assert.ok(g.send('run',K.STAGED));step(g,K.LENGTH);
    assert.equal(received(s[K.POSTCARDS]),i+1);assert.equal(s[K.PAY],amount);
    assert.ok(g.valid(g.snapshot()));
    assert.deepEqual(decode(g,encode(g.snapshot())).score,g.snapshot());
  }
  assert.equal(s[K.POSTCARDS],63);
  assert.ok(g.send('reprise'));assert.ok(g.valid(g.snapshot()));
  for(let i=0;i<3;i++)show(g);
  assert.ok(g.send('end',2));
  assert.equal(s[K.POSTCARDS],63);
  const broken=g.snapshot();broken[K.POSTCARDS]=64;assert.equal(g.valid(broken),false);
  const fresh=make(),initial=fresh.snapshot();initial[K.POSTCARDS]=1;
  assert.equal(fresh.valid(initial),false);
});
test('live cues earn the same six letters and a refund never erases correspondence',()=>{
  const g=scene(6);
  for(const [i,seq] of postcardScores.entries()){
    g.send('role',i);show(g,'live',seq);
    assert.equal(received(g.state[K.POSTCARDS]),i+1);
  }
  assert.ok(g.send('refund'));assert.equal(g.state[K.POSTCARDS],63);
});
