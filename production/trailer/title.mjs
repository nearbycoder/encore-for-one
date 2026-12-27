import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
const cache=new URL('../../.local/rushes/',import.meta.url);
await mkdir(cache,{recursive:true});
const b=await chromium.launch();
try{
  const page=await b.newPage({viewport:{width:1920,height:1080}});
  await page.goto(new URL('title.html',import.meta.url).href);
  await page.evaluate(()=>document.fonts.ready);
  if(!await page.evaluate(()=>document.fonts.check('790 300px Fraunces')))throw Error('Could not load the display font.');
  await page.screenshot({omitBackground:true,path:fileURLToPath(new URL('close.png',cache))});
}finally{await b.close();}
