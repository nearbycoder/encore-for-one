import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {serve} from '../tools/serve.mjs';
import {lines} from '../docs/audio/lines.js';
import {speaker} from '../docs/play/book.js';
import {stock} from '../docs/play/stock.js';
import {shots} from '../production/trailer/shots.mjs';

const root=new URL('../docs/',import.meta.url);
const file=key=>readFileSync(new URL(key,root));
const media=JSON.parse(file('release.json'));
const inventory=JSON.parse(file(media.upgrades));

test('release manifest, game, workshop, guide and voice sample agree',()=>{
  execFileSync(process.execPath,['tools/bindings.mjs','--check'],{cwd:new URL('../',import.meta.url)});
  assert.equal(media.title,'Encore for One');
  assert.equal(media.repo,'https://github.com/nearbycoder/encore-for-one');
  assert.equal(media.slug,'encore-for-one');assert.equal(media.play,'play/');
  assert.equal(media.wasm,media.play+'game.wasm');
  assert.equal(media.upgradeCount,inventory.upgrades.length);
  assert.equal(stock.length,media.upgradeCount+8);
  assert.ok(media.tagline.length>30);
  const voice=lines[media.voice.split('/').at(-1).split('.')[0]];
  assert.equal(media.voiceText,voice[1]);
  assert.equal(media.voiceName,speaker(voice[0]));
  assert.equal(media.voiceName,'Bobbin');
  assert.equal(Object.keys(lines).length,28);
  for(const line of Object.keys(lines))assert.ok(file('audio/'+line+'.mp3').length>1000);
  assert.equal(readdirSync(new URL('audio/',root)).filter(name=>name.endsWith('.mp3')).length,50);
  assert.doesNotMatch(JSON.stringify(inventory)+JSON.stringify(media),/\bPip\b/);
});

test('subpath and all release assets resolve with local filenames',()=>{
  const all=[media.play+'index.html',media.cover,...media.screenshots,media.trailer,media.trailerHD,media.poster,media.captions,media.transcript,media.voice,media.wasm,media.upgrades];
  assert.ok(media.screenshots.length>=5);
  assert.equal(new Set(all).size,all.length);
  for(const path of all){
    assert.match(path,/^[a-z0-9.\-_/]+$/);
    assert.ok(new URL(path,root).href.startsWith(root.href));
    assert.ok(file(path).length>0);
  }
  const stills=media.screenshots.map(file);
  for(let i=0;i<stills.length;i++){
    assert.ok(!stills.slice(i+1).some(a=>isDeepStrictEqual(stills[i],a)));
    assert.ok(file(media.screenshots[i].replace('media/','media/thumbs/').replace('.jpg','.webp')).length>1000);
  }
  for(const path of ['index.html','play/index.html','playbill.css','shared.css','signature.css','play/play.css','play/sheets.css']){
    const source=file(path).toString();
    for(const m of source.matchAll(/(?:\b(?:href|src)="|\burl\(['"]?)([^"')]+)/g)){
      const href=m[1];
      if(href.startsWith('#')||href.startsWith('https:')||href.startsWith('data:'))continue;
      const target=new URL(href,new URL(path,root));
      assert.ok(target.href.startsWith(root.href),path+' → '+href);
      assert.ok(statSync(target).isDirectory()||statSync(target).size>0,href);
    }
  }
});

test('52-second cut uses all 1,560 frames with ordered English narration captions and transcript',()=>{
  assert.equal(shots.length,9);
  assert.equal(shots.reduce((n,x)=>n+x.frames,0),52*30);
  const vtt=file(media.captions).toString().trim().split(/\n\n/);
  const prose=file(media.transcript).toString().replace(/\s+/g,' ');
  assert.equal(vtt.shift(),'WEBVTT');
  const sec=s=>s.split(':').reduce((n,x)=>n*60+Number(x),0);
  let cursor=0;
  for(const chunk of vtt){
    const [times,...text]=chunk.split('\n');
    const [start,end]=times.split(' --> ').map(t=>sec(t.split(' ')[0]));
    assert.ok(start>=cursor&&start<end&&end<=52);
    cursor=end;
    assert.ok(text.length>0);
    for(const line of text)if(!line.startsWith('['))assert.ok(prose.includes(line),line);
  }
  assert.equal(vtt.length,22);
});

test('local release serves WebAssembly and captions, supports byte ranges and rejects invalid seeks',async t=>{
  const {server,url}=await serve();
  t.after(()=>server.close());
  const get=(path,range)=>fetch(url+path,range?{headers:{range:'bytes='+range}}:{});
  const wasm=await get(media.wasm);
  assert.equal(wasm.headers.get('content-type'),'application/wasm');
  const mod=await WebAssembly.compileStreaming(wasm);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
  assert.equal((await get(media.captions)).headers.get('content-type'),'text/vtt');
  const movie=media.trailerHD,len=statSync(new URL(movie,root)).size;
  const part=await get(movie,'0-1023');
  assert.equal(part.status,206);assert.equal(part.headers.get('content-type'),'video/mp4');
  assert.equal(part.headers.get('content-range'),'bytes 0-1023/'+len);
  assert.equal((await part.arrayBuffer()).byteLength,1024);
  const end=await get(movie,'-17');
  assert.equal(end.status,206);assert.equal((await end.arrayBuffer()).byteLength,17);
  assert.equal((await get(movie,len+'-')).status,416);
  assert.equal((await get('does-not-exist')).status,404);
});
