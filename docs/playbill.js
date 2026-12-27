import {KEYS,preferences} from './play/storage.js';
import {K} from './play/layout.js';
import {lines} from './audio/lines.js';
import {trades} from './play/trades.js';
import {stock} from './play/stock.js';
import {icon} from './play/icons.js';

const $=id=>document.getElementById(id);
const all=(sel,root=document)=>[...root.querySelectorAll(sel)];
const pressed=(element,on)=>element.setAttribute('aria-pressed',String(on));
const setIcon=(el,name)=>{el.innerHTML=icon(name);};
for(const el of all('[data-ico]'))setIcon(el,el.dataset.ico);
for(const cue of ['moon','','','trap','','','bow','','']){
  const tile=document.createElement('span');
  if(cue)setIcon(tile,cue);else tile.textContent='·';
  document.querySelector('.sample').append(tile);
}
const local=key=>{
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
};
const prefs=()=>preferences(local(KEYS.prefs));
function playLinks(){
  const file=local(KEYS.save);
  const started=file?.game==='encore-for-one'&&Array.isArray(file.score)&&
    (file.score[K.SHOWS]||file.score[K.RUN]||file.score.slice(K.DRAFT,K.DRAFT+9).some(Boolean));
  for(const el of all('[data-play]'))el.textContent=started?'Resume':'Play now';
  $('fresh').hidden=!!started;
  $('returning').hidden=!started;
}
playLinks();
const mobile=$('contents-key');
const contents=$('contents');
const menu=open=>{
  contents.classList.toggle('open',open);
  mobile.setAttribute('aria-expanded',String(open));
  mobile.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  setIcon(mobile,open?'close':'menu');
};
mobile.addEventListener('click',()=>menu(!contents.classList.contains('open')));
document.addEventListener('click',e=>{if(!e.composedPath().includes(mobile)&&contents.classList.contains('open'))menu(false);});
document.addEventListener('focusin',e=>{
  if(!mobile.contains(e.target)&&!contents.contains(e.target)&&contents.classList.contains('open'))menu(false);
});
mobile.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!e.shiftKey&&contents.classList.contains('open')){
    e.preventDefault();contents.querySelector('a').focus();
  }
});
let feedback;
function tell(str){
  clearTimeout(feedback);
  $('signal').textContent=str;
  $('signal').hidden=false;
  feedback=setTimeout(()=>$('signal').hidden=true,4700);
}
const normal=e=>e.button===0&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey;
const photos=[
  ['moon','Up goes the moon','The red needle crosses beat one as the paper moon lifts over the rooftops.'],
  ['workshop','The first purchase','The Workshop offers the Brass Key for 72 applause. The next automatic take will earn 18.'],
  ['bobbin','Bobbin takes over','Blue pins show Bobbin playing Moon, Trapdoor and Bow while new marks await the player.'],
  ['storm','A bolt and a trapdoor','Odo strikes a lightning bolt over the trapdoor as Bobbin disappears through the boards.'],
  ['villain','A laugh, doubled','A second Baron Tock appears in the Hall of Mirrors, and a rose flies in.'],
  ['plan','Rewriting the street','A three-cue plan shows a projected payout before the performance.'],
  ['street','The street on tiptoe','Lark kicks a house off its feet beneath an amber sky.'],
  ['light','The Moon Lens','Vesper lights up the moon as five players perform together under a rainbow.'],
  ['company','One minute more','The whole company meets a golden morning as the roof unfolds.'],
];
const imageFile=id=>'media/'+id+'.jpg';
const photo=$('photo'),cinema=$('cinema'),video=$('trailer');
let display=3;
const thumbs=photos.map(([id,name],i)=>{
  const btn=document.createElement('button');btn.className='thumb';
  const pic=document.createElement('img');
  pic.loading='lazy';pic.decoding='async';pic.width=224;pic.height=126;pic.alt='';
  pic.src='media/thumbs/'+id+'.webp';
  btn.append(pic);btn.setAttribute('aria-label','See '+name);
  btn.addEventListener('click',()=>show(i));
  document.querySelector('.thumbs').append(btn);
  return btn;
});
function show(i){
  display=(i+photos.length)%photos.length;
  const [id,name,alt]=photos[display];
  const src=imageFile(id);
  $('still').src=src;$('still').alt=alt;
  $('enlarge').href=src;
  $('plate-num').textContent='On stage · 0'+(display+1)+' / 0'+photos.length;
  $('plate-name').textContent=name;
  $('photo-name').textContent=name;
  $('original').href=src;
  if(photo.open){$('full').src=src;$('full').alt=alt;}
  thumbs.forEach((btn,n)=>pressed(btn,n===display));
  const row=thumbs[0].parentElement;
  row.scrollLeft=thumbs[display].offsetLeft-row.offsetLeft-(row.clientWidth-thumbs[display].clientWidth)/2;
}
show(display);
$('enlarge').addEventListener('click',e=>{
  if(!normal(e)||!photo.showModal)return;
  e.preventDefault();photo.showModal();show(display);
});
for(const el of all('[data-photo]'))el.addEventListener('click',()=>show(display+Number(el.dataset.photo)));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&contents.classList.contains('open')){menu(false);mobile.focus();}
  if((photo.open||$('gallery').contains(e.target))&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();show(display+(e.key==='ArrowLeft'?-1:1));
    if(thumbs.includes(e.target))thumbs[display].focus();
  }
});
const specialties=[3,12,29,34,42,58,68,73];
let department=3;
for(const btn of all('[data-trade]'))btn.addEventListener('click',()=>{
  department=(department+Number(btn.dataset.trade)+8)%8;
  const [name,glyph]=trades[department];
  const [invention,effect]=stock[specialties[department]];
  $('trade').textContent=name+' · '+(department+1)+' of 8';
  $('invention').textContent=invention;
  $('effect').textContent=effect;
  setIcon(document.querySelector('#specimen .stamp'),glyph);
});

const previews=all('[data-voice]');
const voice=new Audio(),effect=new Audio();
let chosen=previews[0];
const reader=$('read-line');
function speechUI(isPlaying){
  const name=chosen.querySelector('strong').textContent;
  setIcon(reader,isPlaying?'pause':'sound');
  reader.setAttribute('aria-label',(isPlaying?'Pause ':'Play ')+name+'’s line');
  for(const b of previews)pressed(b,isPlaying&&b===chosen);
}
function hush(){
  voice.pause();effect.pause();speechUI(false);
}
async function preview(btn){
  if(btn===chosen&&!voice.paused){hush();return;}
  hush();
  chosen=btn;
  const key=btn.dataset.voice;
  $('quotation').textContent='“'+lines[key][1]+'”';
  const house=prefs();
  if(house.muted||!house.speech){
    tell('Character audio is off in the game. You can change it in Menu → Settings.');return;
  }
  voice.src='audio/'+key+'.mp3';voice.volume=house.speech/100;
  speechUI(true);
  try {await voice.play();}catch(err){
    if(err.name!=='AbortError'){speechUI(false);tell('Couldn’t play the voice. The caption is below the cast.');}
  }
}
for(const button of previews)button.addEventListener('click',()=>preview(button));
reader.addEventListener('click',()=>preview(chosen));
voice.addEventListener('ended',()=>speechUI(false));

const lamps=all('[data-lamp]');
const collected=()=>{
  const n=local(KEYS.secrets);return Number.isInteger(n)&&n>=0&&n<=7?n:0;
};
let mask=collected();
function footlights(){
  const lit=lamps.filter((e,i)=>mask&(1<<i)).length;
  $('lamps').textContent=lit+' / 3';
  $('hint').textContent=mask===7?'All alight! You can now choose the third ending after the finale.':
    'Find the three footlights hidden on this playbill for another way to unlock an ending.';
  lamps.forEach((b,i)=>pressed(b,!!(mask&(1<<i))));
  return lit;
}
const clues=['A brass key glints under seat B12.','There’s a laugh behind the backdrop.','The ticket has your name on it.'];
footlights();
for(const [i,btn] of lamps.entries())btn.addEventListener('click',()=>{
  hush();
  mask|=collected()|(1<<i);
  let stored=true;
  try{localStorage.setItem(KEYS.secrets,String(mask));}catch{stored=false;}
  const lit=footlights();
  tell(!stored?'The footlight is on, but storage is blocked. You can still earn the ending by playing.':
    lit===3?'3 / 3 footlights · The third ending is available at the final curtain.':lit+' / 3 footlights · '+clues[i]);
  const house=prefs();
  if(house.effects&&!house.muted){
    effect.volume=.49*house.effects/100;
    effect.src='audio/'+(lit===3?'chime':['wind','clack','ding'][i])+'.mp3';
    effect.play().catch(()=>{});
  }
});

const film=quality=>quality===720?'media/encore-720.mp4':'media/encore.mp4';
let resolution=720,swapTime=null;
// WebKit can discard an early seek when a paused replacement file arrives.
// Keep the intended position even if the viewer switches again during loading.
video.addEventListener('loadedmetadata',()=>{
  if(swapTime===null)return;
  const position=swapTime;
  swapTime=null;
  video.currentTime=position;
});
function screen(quality){
  const position=swapTime??video.currentTime,perform=!video.paused;
  const captions=video.textTracks[0]?.mode;
  swapTime=position>0?position:null;
  resolution=quality;
  $('film-file').href=film(quality);
  all('[data-res]').forEach(btn=>pressed(btn,quality===Number(btn.dataset.res)));
  // No media is requested before Watch. Once open, a paused change of
  // resolution must still load a frame and allow seeking without pressing play.
  video.preload='auto';
  video.src=film(quality);
  video.load();
  if(captions&&video.textTracks[0])video.textTracks[0].mode=captions;
  if(perform)video.play().catch(()=>{});
}
for(const btn of all('[data-watch]'))btn.addEventListener('click',e=>{
  if(!normal(e)||!cinema.showModal)return;
  e.preventDefault();hush();
  cinema.showModal();
  if(!video.hasAttribute('src')){
    screen(resolution);video.textTracks[0].mode='showing';
  }
  if(video.ended)video.currentTime=0;
  video.play().catch(()=>{});
});
for(const btn of all('[data-res]'))btn.addEventListener('click',()=>{
  if(Number(btn.dataset.res)!==resolution)screen(Number(btn.dataset.res));
});
cinema.addEventListener('close',()=>video.pause());
for(const modal of [cinema,photo]){
  modal.querySelector('[data-close]').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const {left,right,top,bottom}=modal.getBoundingClientRect();
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)modal.close();
  });
}
window.addEventListener('pagehide',()=>{hush();video.pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();video.pause();}});
function sync(){mask|=collected();footlights();playLinks();}
window.addEventListener('storage',sync);
window.addEventListener('pageshow',sync);

// Keep the playbill usable from the sofa, including access to the film.
// Only react to fresh presses so a player returning from /play/ can let go.
const entrance=document.querySelector('.big-play');
let previous=null;
function navigatePad(){
  requestAnimationFrame(navigatePad);
  if(document.hidden||!navigator.getGamepads)return;
  let pad;
  try{pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard');}catch{return;}
  if(!pad){
    if(previous){previous=null;$('pad-hint').hidden=true;document.body.classList.remove('pad');}
    return;
  }
  const down=pad.buttons.map(b=>b.pressed||b.value>.55);
  down[12]||=pad.axes[1]<-.65;down[13]||=pad.axes[1]>.65;
  down[14]||=pad.axes[0]<-.65;down[15]||=pad.axes[0]>.65;
  const pressed=i=>down[i]&&!previous?.[i];
  if(!previous){
    $('pad-hint').hidden=false;
    if(document.activeElement===document.body)entrance.focus({preventScroll:true});
    previous=down;return;
  }
  if(down.some((_,i)=>pressed(i))){
    document.body.classList.add('pad');
    const modal=document.querySelector('dialog[open]');
    const targets=all('a[href],button,summary,video',modal||document).filter(el=>
      el.getClientRects().length&&!el.disabled&&!el.matches('.skip-nav'));
    const index=targets.indexOf(document.activeElement);
    const step=Number(pressed(13)||pressed(15))-Number(pressed(12)||pressed(14));
    if(pressed(1)&&modal)modal.close();
    else if(pressed(9)&&!modal)entrance.click();
    else if(pressed(1)&&!modal){menu(false);entrance.focus();}
    else if(step&&targets.length){
      const next=index<0?(modal?targets[0]:entrance):targets[(index+step+targets.length)%targets.length];
      next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});
    }else if(pressed(0)){
      if(document.activeElement===video)video.paused?video.play().catch(()=>{}):video.pause();
      else (targets[index]||(modal?targets[0]:entrance))?.click();
    }
  }
  previous=down;
}
if(typeof navigator.getGamepads==='function')requestAnimationFrame(navigatePad);
for(const name of ['pointerdown','keydown'])document.addEventListener(name,()=>document.body.classList.remove('pad'));
