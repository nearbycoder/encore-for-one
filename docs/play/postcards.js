import {K} from './engine.js';
import {roles,head,gags} from './book.js';
import {icon} from './icons.js';
import {btn,dis,foot,tab,val} from './dialog-ui.js';

// These are souvenirs earned in Encore. Blood checks both stage directions
// in a single complete take and records each destination in the score.
export const stops=[
  ['Soft landing','Featherdown',
    'Play Moon before Trapdoor.','Play Moon again after Trapdoor.',
    'Fourth Knot makes room for the extra Moon. Remember to Bow.',
    'I found a feather inside my winding key. Every thirteen turns I sneeze. The children here have counted. They stay for the second show to make sure.'],
  ['Sun shower','Tin Harbour',
    'Play Rain with Bobbin’s Moon.','Play Bolt with his Trapdoor.',
    'Open Company → Reels to read Bobbin’s timing. His blue pins are on the Moon reel.',
    'The harbour master bought a ticket for the rain. I told him we’d brought our own. He sat in the front row with a tin cup and listened for the old roof.'],
  ['Double trouble','The Mirror Inn',
    'Play Fall with Bobbin’s Trapdoor.','Play Laugh twice.',
    'Use Fourth Knot. Save room for Strut and Fall.',
    'My reflection insisted on a room of his own, then charged me for the view. I put him to work at the box office. At last someone understands my figures.'],
  ['Seaside waltz','Dovetail Quay',
    'Play House with Odo’s Rain.','Play Spin with his Bolt.',
    'Match the Storm reel. Swap its cues in Company to make room for a Kick between the two.',
    'One of the houses slipped its moorings. It danced halfway to the lighthouse before we caught it. There were two cups of tea waiting in the upstairs window.'],
  ['A garden of light','Orchard Square',
    'Play Spot with Bobbin’s Moon.','Play Sweep with his Bow.',
    'Check the order on the Moon reel. The two meetings can happen in either order.',
    'They planted the paper roses after the show. I went back this morning with my lamp. You should have seen the bees.'],
  ['Nine lives','The old stage door',
    'Fill all nine beats between you and the cast.','Play at least three duets and put Bow on beat 9.',
    'Spread the supporting reels across the empty beats. A duet needs a lead cue too. Try the Faithful temperament.',
    'We saved you a chair. It has a brass plate on the back and all of us have had a go at spelling your name. Come in through the front this time.'],
];
export const received=mask=>stops.filter((_,i)=>mask&(1<<i)).length;
export function postcard(company){
  const {game:g}=company.app,s=g.state,slot=company.destination;
  const [title,town,first,second,hint,message]=stops[slot],r=roles[slot];
  const mask=s[K.POSTCARDS],done=!!(mask&(1<<slot));
  const current=s[K.ROLE]===slot,busy=company.app.running();
  const progress=current&&s[K.RUN]<K.REPLAY?g.read('preview',K.STAGED,9):0;
  const tabBar=stops.map((_,i)=>tab('destination',i,
    (i+1)+(mask&(1<<i)?icon('star',13):''),slot===i,
    ' data-focus="stop-'+i+'" aria-label="'+(i+1)+' · '+roles[i].person+((mask&(1<<i))?', received':'')+'"')).join('');
  const task=(n,line)=>{
    const title=slot<5?gags[slot*2+n]:n===0?'Full house':'Final bow';
    const ink=done||!!(progress&(1<<n));
    return '<div class="post-task'+(ink?' stamped':'')+'">'+icon(ink?'check':'star',20)+
      '<div><b>'+title+'</b><p>'+line+'</p></div></div>';
  };
  const notice=mask===63?'Six postcards, six stars. The company has hung a gold crest over the old stage.':
    'Each card hangs a star over the Encore stage. Collect all six for the gilded crest.';
  const switching=!current&&g.read('count')&&!busy;
  return '<div class="tabs postal-tabs">'+tabBar+'</div>'+
    '<article class="postcard"><div class="post-header"><div><div class="kicker">'+(done?'Posted from':'Next stop')+' · '+town+'</div><h3>'+title+'</h3></div>'+
      '<div class="post-stamp">'+head(r.id)+'</div></div>'+
      (done?'<blockquote>“'+message+'”</blockquote><p class="signature-note">With love, '+r.person+'</p>':'<p>Lead the <b>'+r.name+'</b> part. Complete both directions in one full take to get a postcard from '+r.person+'.</p>')+
      '</article><div class="post-tasks">'+task(0,first)+task(1,second)+'</div>'+
      (!done?'<p class="notice">'+hint+(slot<5?' Find both effects in Workshop → Trick sets.':'')+'</p>':'')+
      '<p class="fineprint"><b>'+received(mask)+' / 6 received.</b> '+notice+'</p>'+
      (switching?'<p class="fineprint">Changing parts replaces the strip on the writing desk. Saved reels stay intact.</p>':'')+
      foot(btn('back','Back','plain'),
        company.app.tracking===slot?btn('untrack','Show house requests','plain'):btn('rehearse',(done?'Play ':'Rehearse ')+r.name,'',val(slot)+dis(busy)));
}
