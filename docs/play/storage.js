// Small, portable JSON envelopes. The check word catches accidental damage.
// All game-specific validation is done by game_valid in Blood.
export const KEYS = Object.freeze({
  save:'encore.one.production.v1', previous:'encore.one.previous.v1',
  backup:'encore.one.safety.v1', prefs:'encore.one.house.v1', secrets:'encore.one.footswitch.v1',
});
export const MAX_BYTES = 48 * 1024;
export const DEFAULTS = Object.freeze({
  music:48, effects:65, speech:86, muted:false, captions:true, reduce:false, calm:false,
  big:false, economy:false, ticks:true, autoVoice:true, tutorial:true, high:false,
});
export function preferences(values, reduced=false){
  const clean = {...DEFAULTS, reduce:reduced, calm:reduced};
  if (!values || typeof values !== 'object') return clean;
  for(const [k,v] of Object.entries(DEFAULTS)){
    if(typeof v==='boolean' && typeof values[k]==='boolean') clean[k]=values[k];
    if(typeof v==='number' && Number.isInteger(values[k]) && values[k]>=0 && values[k]<=100) clean[k]=values[k];
  }
  return clean;
}
function word(str){
  let h=0x811c9dc5;
  for(let i=0;i<str.length;i++) h=Math.imul(h^str.charCodeAt(i),0x01000193);
  return (h>>>0).toString(16).padStart(8,'0');
}
const stamp = (time,score) => word(JSON.stringify(['encore-for-one',1,time,score]));
export function encode(score,time=Date.now()){
  return JSON.stringify({game:'encore-for-one',format:1,time,score,check:stamp(time,score)});
}
export function decode(game, raw, now=Date.now()) {
  if(typeof raw!=='string'||raw.length>MAX_BYTES) return null;
  try {
    const data=JSON.parse(raw);
    if(!data||data.game!=='encore-for-one'||data.format!==1||
       !Number.isSafeInteger(data.time)||data.time<0||data.time>now+31*86400000||
       !game.valid(data.score)||data.check!==stamp(data.time,data.score)) return null;
    return {score:data.score,time:data.time};
  } catch { return null; }
}
export function storeFor(game, storage){
  let fault=false;
  function get(k){
    try { return storage.getItem(k); }
    catch { fault=true; return null; }
  }
  function set(k,data){
    try { storage.setItem(k,data); return true; }
    catch { fault=true; return false; }
  }
  function load(key=KEYS.save,now=Date.now()) { return decode(game,get(key),now); }
  function current(){
    const main=get(KEYS.save);
    const safe=decode(game,main);
    if(safe) return {...safe,recovered:false};
    const spare=load(KEYS.previous) || load(KEYS.backup);
    if(spare) return {...spare,recovered:true};
    return null;
  }
  function save(now=Date.now()){
    const data=game.snapshot();
    if(!game.valid(data)) return false;
    const old=get(KEYS.save);
    const prior=decode(game,old,now);
    if(prior && now-prior.time>=0) set(KEYS.previous,old);
    return set(KEYS.save,encode(data,now));
  }
  function checkpoint(){
    const data=game.snapshot();
    if(!game.valid(data)) return false;
    return set(KEYS.backup,encode(data));
  }
  function prefs(reduced=false){
    try { return preferences(JSON.parse(get(KEYS.prefs)),reduced); }
    catch { return preferences(null,reduced); }
  }
  function secrets(){
    const n=Number(get(KEYS.secrets));
    return Number.isInteger(n)&&n>=0&&n<8?n:0;
  }
  return {load,save,current,checkpoint,secrets,prefs,raw:get,problem:()=>fault,
    setPrefs:values=>set(KEYS.prefs,JSON.stringify(preferences(values)))};
}
