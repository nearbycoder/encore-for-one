// Position in the final timeline is given in comments. Events are real input
// seconds within each shot. Numbers are the three pads, strings are buttons.
import assert from 'node:assert/strict';

export const shots=[
  {name:'house',act:0,frames:144,events:[]},                             // 0.000
  {name:'live',act:0,frames:243,events:[                               // 4.800
    [.60,1],[4.20,2],[4.28,'#speed'],[6.04,3],
  ]},
  {name:'key',act:0,options:{starts:2},start:.31,frames:81,events:[               // 12.900
    [.04,'#workshop'],[1.85,'#offer [data-action=buy]'],
  ]},
  {name:'understudy',act:0,options:{starts:2,speed:2},frames:135,        // 15.600
    setup:g=>assert.ok(g.send('buy',0)),events:[]},
  {name:'storm',act:1,options:{practice:true,mood:2,coat:3,speed:2},     // 20.100
    frames:147,events:[[.15,1],[1.95,2],[3.75,3]]},
  {name:'villain',act:2,options:{practice:true,mood:1,coat:1},           // 25.000
    frames:198,events:[[.40,1],[1.6,2],[4,3],[5.20,2]]},
  {name:'street',act:3,options:{practice:true,plan:true,speed:2},        // 31.600
    frames:176,setup:g=>{
      for(const [j,n] of [[0,1],[3,3],[6,3]])assert.ok(g.send('note',j,n));
    },events:[[.18,'.beat[data-idx="3"]'],[.77,2],[1.37,'#run']]},
  {name:'light',act:4,options:{practice:true,mood:4,coat:8},             // 37.467
    frames:160,events:[[.20,1],[3.80,2]]},
  {name:'call',act:5,options:{mood:4,speed:2},frames:276,                // 42.800
    events:[[.06,1],[1.86,2],[3.66,3],[4.43,'#rose']]},
];
