import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const base = new URL('../', import.meta.url);
const text = readFileSync(new URL('sim/layout.blood',base),'utf8');
const out = [...text.matchAll(/^const (\w+): (?:u64|i32) = (\d+)/gm)].map(([,k,n])=>'  '+k+': '+n+',');
if (out.length<50) throw new Error('No ABI in sim/layout.blood');
const dest=fileURLToPath(new URL('docs/play/layout.js',base));
const file = '// Generated from sim/layout.blood with node tools/bindings.mjs\nexport const K = Object.freeze({\n'+out.join('\n')+'\n});\n';
if (process.argv.includes('--check')) {
  if (readFileSync(dest,'utf8') !== file) throw new Error('Run node tools/bindings.mjs');
} else writeFileSync(dest,file);
const catalogue = readFileSync(new URL('sim/workshop.blood',base),'utf8');
const items = [...catalogue.matchAll(/^\s*(?:\d+,\s*)?\/\/ (?:8\d )?([^|\n]+?) \| (.+)$/gm)].map(([,name,effect])=>[name,effect]);
if(items.length!==88) throw new Error('Incorrect invention count '+items.length);
const inventory='// Printed catalogue generated from sim/workshop.blood\nexport const stock = [\n'+items.map(a=>'  '+JSON.stringify(a)+',').join('\n')+'\n];\n';
const names = new URL('docs/play/stock.js',base);
if(process.argv.includes('--check')){
  if(readFileSync(names,'utf8')!==inventory) throw new Error('Rebuild the catalogue');
}else writeFileSync(names,inventory);
const {trades}=await import('../docs/play/trades.js');
const upgrades=items.slice(0,80).map(([name,description],id)=>({id,branch:trades[Math.floor(id/10)][0],name,description}));
const guide=JSON.stringify({title:'Encore for One',upgrades})+'\n';
const guideFile=new URL('docs/upgrades.json',base);
if(process.argv.includes('--check')){
  if(readFileSync(guideFile,'utf8')!==guide) throw new Error('Rebuild the player guide');
}else writeFileSync(guideFile,guide);
