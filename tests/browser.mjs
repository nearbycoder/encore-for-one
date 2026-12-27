import {chromium,webkit,firefox} from 'playwright';
import {serve} from '../tools/serve.mjs';
import {playbill,lobbyPad,layoutBill} from './playbill.mjs';
import {interactions,mend,sound,tourMail} from './interactions.mjs';
import {journey} from './journey.mjs';
import {layout,accessibility} from './layout.mjs';
import {persistence} from './persistence.mjs';

const args=process.argv.slice(2);
const live=args.includes('--live');
const fullFilm=args.includes('--watch');
const engines=args.includes('--chromium')?[chromium]:[chromium,webkit,firefox];
const subset=args.filter(a=>!a.startsWith('--'));
const routes=['mouse','keyboard','phone','tablet','landscape','pad'];
const enabled=name=>!subset.length||subset.includes(name);
for(const want of subset){
  if(!['audio','playbill','layout','controls','mail','saves',...routes].includes(want))
    throw Error('Unrecognized test '+want);
}
const {server,url}=live?{url:'https://nearbycoder.github.io/encore-for-one/'}:await serve();
console.log('Testing',url);
try{
  for(const engine of engines){
    const b=await engine.launch();
    try{
      const engineName=engine.name(),touch=engine===webkit;
      console.log(engineName,b.version());
      if(enabled('audio'))await sound(b,url,{touch});
      if(enabled('playbill')){
        await playbill(b,url,{touch,long:fullFilm&&engine===chromium});
        if(engine===chromium&&!live){
          await playbill(b,url,{touch:true});
          await lobbyPad(b,url);
        }
      }
      if(enabled('layout')&&!live){
        await layout(b,url);await layout(b,url,{large:true});await layoutBill(b,url);
      }
      if(engine===chromium){
        if(enabled('controls'))await interactions(b,url);
        if(enabled('mail')&&!live)await tourMail(b,url);
        if(enabled('saves')&&!live)await persistence(b,url);
        if(enabled('layout')&&!live)await accessibility(b,url);
        for(const route of routes)if(enabled(route)&&(!live||subset.includes(route)))await journey(b,url,route);
      }else if(enabled('controls'))await mend(b,url,touch?'touch':'keyboard');
    }finally{await b.close();}
  }
}finally{server?.close();}
