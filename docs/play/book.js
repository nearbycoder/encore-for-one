export const roles = [
  { act:'I', title:'A Borrowed Moon', name:'Moon', person:'Bobbin', id:'pip', icons:['moon','trap','bow'],
    cues:['Moon','Trapdoor','Bow'], voice:'vesper2', line:'pip2',
    scenes:['The last stagehand','A second shadow','From the cellar','Out of order','The long way up','Paper gravity'],
    entry:'Closing night. Five coats hang in the wings. The people who wore them have gone. You are the last stagehand, and there is one person in the house. They have brought flowers.',
    note:'Under seat B12 you find a brass key and a folded copy of yourself. The copy knows the exact instant you stumbled. It does the stumble beautifully.',
    exit:'Bobbin can hold the moon for you. Send this little show down the line on the night train. In the next room there’s a thunder sheet shaking all by itself.',
    lesson:'Tap Moon to start. Follow the gold marks, or play all three cues your own way.' },
  { act:'II', title:'The Button Storm', name:'Storm', person:'Odo', id:'odo', icons:['cloud','bolt','rain'],
    cues:['Cloud','Bolt','Rain'], voice:'odo2', line:'odo3',
    scenes:['Three drops','Dry lightning','An inside sea','The keeper of weather','Kettle drum','No umbrella'],
    entry:'Odo could make a summer storm with a biscuit tin full of buttons. Tip the tin now and a row of tiny blue houses sails out. The rain has left a tide mark halfway up the walls.',
    note:'There is a message on the underside of the cloud. “That night the roof split. I ran up to the flies. The others came too.” He signed it with a thumbprint, the size of a boat.',
    exit:'The storm has a keeper again. In the wings a clock strikes eleven. Then eleven. Then, rather apologetically, eleven.',
    lesson:'The dots below a beat are your other players. Share their beats for duets.' },
  { act:'III', title:'A Villain in Time', name:'Villain', person:'Baron Tock', id:'tock', icons:['hat','laugh','fall'],
    cues:['Strut','Laugh','Fall'], voice:'tock1', line:'tock4',
    scenes:['A very grand entrance','Wrong-footed','The wrong eleven','Another minute','Catch a clock','The magnificent fall'],
    entry:'There is a villain in the clock. He is combing his moustache with the minute hand. “I only meant to borrow a minute,” he says. “I am usually very good at giving things back.”',
    note:'The Baron turned the theatre clock back to give the cast time to save the roof. Now every bow winds it back again. The clock has worn a hole in the same minute.',
    exit:'Tock hands you the minute hand. It smells of fresh paint. The street outside folds at the corner like a page.',
    lesson:'Try Fall on a Trapdoor beat with Banana Skin. Move Bobbin’s reel in Company.' },
  { act:'IV', title:'The Street on Tiptoe', name:'Scenery', person:'Lark', id:'lark', icons:['house','spin','dance'],
    cues:['House','Spin','Kick'], voice:'lark1', line:'lark4',
    scenes:['On the tiles','One two turn','Window seats','A toe in the river','A painted hand','All the way round'],
    entry:'Lark painted every window in the street a different yellow. She said you could tell who was in love by the shade. One of the shutters opens. A small painted hand waves at you.',
    note:'“We folded ourselves into rafters. Just until the rain stopped.” Her palm is printed in the wallpaper. “But when the audience clapped, we bowed. And the night began again.”',
    exit:'The houses have danced out of the way. Behind them hangs a lamp, still warm. Inside its glass, someone is applauding.',
    lesson:'Pair House with Rain or Spin with Bolt. Trick sets turn these meetings into gags.' },
  { act:'V', title:'The Last Light', name:'Lights', person:'Vesper', id:'vesper', icons:['light','tint','sweep'],
    cues:['Spot','Tint','Sweep'], voice:'vesper5', line:'vesper6',
    scenes:['A pinhole of light','Nose to nose','The upper circle','Row B, seat 12','A little warmer','The empty coat'],
    entry:'Vesper is the voice you heard when the curtain went up. You find her behind the face of the moon. The lone ticket in her pocket is for seat B12. She has been coming back to see you get it right.',
    note:'Five coats. Five parts. Five copies taking the weight of the roof. Now everyone has both hands free. Vesper turns her light on the last coat. It is yours.',
    exit:'The clock is nearly at eleven. The company is ready to step out of the paper. Call them by their cues, unfold the set, and give the minute hand one last push.',
    lesson:'Spot a Moon or Sweep a Bow. Try a gel and a costume together in Company.' },
  { act:'VI', title:'One Minute More', name:'Finale', person:'The company', id:'company', icons:['duet','unfold','bow'],
    cues:['Gather','Unfold','Bow'], voice:'pip6', line:'vesper7',
    scenes:['The company call','Set them free','The last word','A second life','On the road','An open house'],
    entry:'Every part on this stage is yours. Gather the players. Unfold the roof. Take a bow with them. Three curtains will carry us past eleven.',
    note:'Bobbin carries a chair into the stalls and sits down. From here, your whole impossible company fits between his hands.',
    exit:'The clock ticks forward. One small, ordinary tick. Nobody turns to paper. You have the next minute to spend however you like.',
    lesson:'Play all three cues at each of three curtains. Your strongest finale is kept for replay.' },
];
export const endings = [
  ['Leave the roof open','An open sky','Vesper tears the rain-stained paper along its old crease. The stars above the stage are real. Odo sets out his tin, just in case. You bring five chairs down from the wings and sit together until the sky turns pink.'],
  ['Board the night train','The travelling house','Lark folds the theatre small enough to fit in a hatbox. Odo carries the moon under his arm. At every station someone asks when the next show begins. The Baron checks his watch. “Whenever we like.”'],
  ['Give Bobbin the key','A matinée for one','Bobbin turns the key the other way. Morning floods the empty theatre. There is a single ticket on the sill, with your name on it. For the first time you take your seat. Behind the curtain your friends are making a storm.'],
];
export const encoreOrders=[
  'Land all three marks','Play a duet','Fill five beats together','Stage a gag, three precise cues or a three-beat chain','Share at least two beats',
];
export const moods=['Candlelight','Rose','Blue','Jade','Prism'];
export const springs=['Faithful','Eager','Drowsy','Contrary','Attentive'];
export const gags=['Trampoline','Feather Bed','Silver Lining','Lightning Rod','Banana Skin','Hall of Mirrors','Houseboat','Lamplighter','Moon Lens','Bouquet Cannon','Storm Glass','Spare Hands'];
export const head=(id='pip',extra='')=>'<span aria-hidden="true" class="portrait '+id+' '+extra+'"></span>';
export const speaker=who=>roles.find(r=>r.id===who)?.person||'The company';
export const fmt=n=>n.toLocaleString('en-US');
export function small(n){
  if(n<10000)return fmt(n);
  const v=n>=1000000?1e6:1e3;
  return (Math.floor(n*10/v)/10).toFixed(n>=100*v?0:1)+(v===1e6?'m':'k');
}
export const timeLabel=secs=>secs>=3600?Math.floor(secs/3600)+'h '+Math.floor((secs%3600)/60)+'m':secs>=60?Math.floor(secs/60)+'m '+(secs%60)+'s':secs+'s';
