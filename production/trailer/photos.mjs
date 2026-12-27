// Take press stills through the same production camera and event sequences
// as the film. Each picture is an unaltered viewport of the playable game.
import {studio} from './camera.mjs';
import {scene} from '../../tests/scenes.mjs';
import {shots} from './shots.mjs';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const path=fileURLToPath(new URL('../../docs/media/',import.meta.url));
const frames={
  live:{moon:1120},
  key:{workshop:1120},
  understudy:{bobbin:770},
  storm:{storm:2050},
  villain:{villain:5580},
  street:{plan:1140,street:5420},
  light:{light:1000},
  call:{company:2630},
};
await mkdir(path,{recursive:true});
const rig=await studio();
try{
  for(const take of shots){
    const chosen=frames[take.name];
    if(!chosen)continue;
    const game=scene(take.act,take.options);
    take.setup?.(game);
    const c=await rig.camera(game,{scale:1.5});
    const queue=take.events.slice();
    for(const [id,ms] of Object.entries(chosen)){
      while(queue.length&&queue[0][0]*1000<=ms){
        const [when,key]=queue.shift();
        await c.until(when*1000);
        if(typeof key==='number')await c.hit(key);
        else await c.input(key);
      }
      await c.until(ms);
      await c.still(path+id+'.jpg');
      console.log(id,ms);
    }
    await c.close();
  }
}finally{await rig.close();}
