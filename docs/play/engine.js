import { K } from './layout.js';
export { K };

export const Cmd = Object.freeze({
  step:0, strike:1, speed:2, pause:3, skip:4, rewind:5, stop:6, offline:7, plan:8,
  note:9, edit:10, run:11, buy:12, refund:13, look:14, wide:15, snap:16, direct:17,
  advance:18, end:19, role:20, reprise:21, replay:22, pin:23, secret:24, sandbox:25, rose:26, arrange:27,
});
export const Ask = Object.freeze({
  ready:0, goal:1, scenes:2, unit:3, sheet:4, mark:5, next:6, capacity:7,
  window:8, speedMax:9, speed:10, auto:11, tour:12, cap:13, count:14, variety:15,
  keep:16, cost:17, reason:18, needs:19, tier:20, level:21, max:22, playing:23,
  arranged:24, fx:25, preview:26, support:27, gel:28, spring:29, coat:30,
  secret:31, skipMin:32, rose:33, performanceFx:34, decor:35, backdrop:36, comeback:37,
});

// No emulation and no rule fallback. The view and tests both use this ABI.
export class Engine {
  constructor(wasm) {
    this.e = new WebAssembly.Instance(wasm, {}).exports;
    this.e.__wasm_call_ctors?.();
    this.ptr = this.e.blood_alloc(K.SIZE*4,16) >>> 0;
    this.tmp = this.e.blood_alloc(K.SIZE*4,16) >>> 0;
    this.paper = this.e.blood_alloc(K.SIZE*4,16) >>> 0;
    if (!this.ptr || !this.tmp || !this.paper) throw new Error('Unable to allocate the score.');
    this.reset();
  }
  get state() {
    if (this.views?.buffer !== this.e.memory.buffer)
      this.views = new Int32Array(this.e.memory.buffer,this.ptr,K.SIZE);
    return this.views;
  }
  reset() { this.e.game_init(this.ptr,K.SIZE); }
  send(name,a=0,b=0) {
    if (!Object.hasOwn(Cmd,name) || !Number.isInteger(a) || !Number.isInteger(b)) return 0;
    return this.e.game_step(this.ptr,K.SIZE,Cmd[name],a,b);
  }
  read(name,a=0,b=0) {
    if (!Object.hasOwn(Ask,name)) throw new Error('Unknown query '+name);
    return this.e.game_read(this.ptr,K.SIZE,Ask[name],a,b);
  }
  owns(i) { return this.state[K.OWN+i] > 0; }
  quote(mode=K.STAGED) {
    const copy = new Int32Array(this.e.memory.buffer,this.paper,K.SIZE);
    copy.set(this.state);
    return this.e.game_quote(this.paper,K.SIZE,mode);
  }
  trial(id) {
    if(this.ptr!==this.tmp)throw new Error('A trial needs a separate workshop score.');
    return this.e.game_trial(this.ptr,K.SIZE,id);
  }
  marks() { return Array.from({length:9},(_,i)=>this.read('mark',i)); }
  snapshot() { return Array.from(this.state); }
  valid(array) {
    if (!Array.isArray(array)||array.length!==K.SIZE||
      array.some(n=>!Number.isSafeInteger(n)||n< -2147483648||n>2147483647)) return false;
    new Int32Array(this.e.memory.buffer,this.tmp,K.SIZE).set(array);
    return this.e.game_valid(this.tmp,K.SIZE)===1;
  }
  restore(array) {
    if (!this.valid(array)) return false;
    this.state.set(array);
    return true;
  }
  // Evaluate shop previews on an isolated copy using the same Blood commands.
  tryOut(fn) {
    const original = this.ptr;
    const copy = new Int32Array(this.e.memory.buffer,this.tmp,K.SIZE);
    copy.set(this.state);
    this.ptr = this.tmp;
    this.views = null;
    try { return fn(this); }
    finally { this.ptr = original; this.views = null; }
  }
}
export async function loadEngine() {
  const response = await fetch(new URL('./game.wasm', import.meta.url));
  if (!response.ok) throw new Error('Could not load the clockwork.');
  return new Engine(await WebAssembly.compile(await response.arrayBuffer()));
}
