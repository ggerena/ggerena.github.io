import {MOST,CHORUS,chorusTier} from './world.mjs?v=41';
import {t} from './i18n.mjs?v=45';
import {sfx} from './sound.mjs?v=41';
import {C} from './pixel.mjs?v=36';
import {S,scene,say,calmScreen} from './state.mjs?v=31';

export const PARTY=['#ff92b4','#5cc4e6','#ffc845','#b48cf0','#8fdc7a'];
export function talk(x,y,value,color=C.white,size=13){
  S.says=S.says.filter(s=>Math.hypot(s.x-x,s.y-y)>14);
  S.says.push({x,y,value,color,size,life:1.1});
}
function chorusTalk(gate,n){
  const value=chorusTier(n)?t('chorusBoost',{n}):t('chorusMore',{need:CHORUS});
  talk(gate.x,gate.y-104,value,C.sunL,14);
  say(`${t('gateSay')}. ${value}`);
}
function tickled({pad,body},now,hit){
  const solo=body.n===1;
  scene.dent(body,0,-1,solo?2.2:1.2);scene.mood(body,solo?'happy':'squish',.6,now);
  if(now-(pad.rang??-9)<.12)return;
  pad.rang=now;pad.laughs=(pad.laughs??0)+1;
  scene.spark(pad.x,pad.y-22,'bit',solo?8:3,['#ffe27a','#fff3dc','#ffb45e']);
  hit(solo?()=>sfx.giggle(pad.laughs):sfx.pof);
}
const REACTORS={
  pollen(e,{hit}){
    scene.sign(e.x,e.y,e.reach);
    for(const m of e.hit)scene.spark(m.x,m.y-8,'bit',8,['#ffe27a','#ffffff']);
    hit(()=>{sfx.pollen(e.hit.length);if(e.hit.length){talk(e.hit[0].x,e.hit[0].y-28,t('achoo'),C.sunL,15);say(t('achooSay'));}});
  },
  wake(e,{world,now,hit}){
    scene.moodAll(world,'happy',1,now);scene.spark(e.x,e.y-14,'leaf',10);scene.shake=1;
    hit(()=>{sfx.yawn();talk(e.x,e.y-60,t('yawn'),C.sunL,17);say(t('yawnSay'));});
  },
  bump(e,{now,hit}){
    const force=Math.min(1,e.speed/420);
    scene.dent(e.body,e.nx,e.ny,force*1.5);
    if(e.speed>170&&now-S.rang>.07){S.rang=now;hit(()=>sfx.bump(force,e.body.n));}
    if(e.speed>300)scene.spark(e.body.x-e.nx*e.body.r,e.body.y-e.ny*e.body.r,'bit',4,['#ffffff','#f4dcab'],.5);
  },
  jump(e,{now,hit}){
    scene.dent(e.body,-e.nx,-e.ny,-1.1);
    if(now-S.rang>.05){S.rang=now;hit(()=>sfx.jump(e.body.n));}
  },
  boing(e,{now,hit}){
    if(e.pad.ticklish){tickled(e,now,hit);return;}
    scene.dent(e.body,0,-1,2.2);scene.mood(e.body,'happy',.7,now);
    scene.spark(e.pad.x,e.pad.y-20,'bit',8,['#ffe1e6','#f78bab','#ffe27a']);
    hit(sfx.boing);
  },
  split(e,{world,now,hit}){
    scene.moodAll(world,'happy',.5,now);scene.spark(e.x,e.y,'bit',12,['#ff7660','#ffc9a8','#93dc78']);
    hit(()=>{sfx.split(e.count);say(t('splitSay',{count:e.count}));});
  },
  alone(_,{world,now,hit}){
    scene.mood(world.lead,'worry',.8,now);
    hit(()=>{sfx.tight();talk(world.lead.x,world.lead.y-28,t('needFruit'),C.sunL,11);});
  },
  sing(_,{hit}){hit(sfx.call);},
  join(e,{world,now,hit}){
    scene.pulse(world.lead,.5);scene.spark(e.x,e.y,e.whole?'heart':'note',e.whole?5:1);
    hit(()=>{if(e.whole){sfx.whole();say(t('whole'));}else sfx.join(e.count);});
    if(e.whole)scene.mood(world.lead,'happy',1,now);
  },
  tight(_,{world,now,hit}){
    scene.moodAll(world,'worry',1,now);
    hit(()=>{sfx.tight();talk(world.lead.x,world.lead.y-28,t('tight'),C.sunL,11);});
  },
  fruit(e,{now,hit}){
    scene.pulse(e.body,e.first?1.3:.8);scene.mood(e.body,'puff',e.first?.9:.45,now);
    scene.spark(e.x,e.y,e.first?'note':'bit',e.first?4:9,['#f76c9c','#ffe27a','#93dc78']);
    hit(()=>{if(e.first)sfx.duet();else sfx.fruit(e.count);talk(e.x,e.y-22,e.full?t('full'):'+1',C.white,17);say(t('countSay',{count:e.count,most:MOST}));});
  },
  note(e,{now,hit}){
    S.run=now-S.ran<.7?S.run+1:0;S.ran=now;
    scene.spark(e.x,e.y,'bit',3,['#ffe36e','#fffbd0'],.6);
    hit(()=>sfx.note(S.run));
  },
  pal(e,{world,now,hit}){
    scene.spark(e.x,e.y,'heart',6);scene.moodAll(world,'happy',1.2,now);
    hit(()=>{sfx.pal(e.count);talk(e.x,e.y-24,t('pal'),C.sunL,17);say(t('palSay'));});
  },
  flag(e,{hit}){
    scene.spark(e.flag.x+12,e.flag.y-44,'bit',12,PARTY);
    hit(()=>{sfx.flag();talk(e.flag.x,e.flag.y-74,t('flag'),C.white,14);});
  },
  gate(e,{world,now,hit}){
    const chorus=e.count,big=chorusTier(chorus);
    scene.moodAll(world,'sing',1.2+big*.25,now);
    scene.spark(e.gate.x,e.gate.y-70,'note',6+big*4);
    if(big)scene.spark(e.gate.x,e.gate.y-64,'starMini',big*4);
    hit(()=>{sfx.gate(chorus);chorusTalk(e.gate,chorus);});
  },
  wind(e,{now,hit}){hit(()=>{sfx.wind();scene.mood(e.body,'happy',.8,now);});},
  squash(e,{now,hit}){
    S.combo=now-S.squashed<3?S.combo+1:0;S.squashed=now;
    S.freeze=.07;scene.shake=1;
    scene.dent(e.body,0,-1,2);scene.mood(e.body,'happy',.8,now);
    scene.spark(e.x,e.y,'bit',16,['#463660','#9484b8','#ffffff','#ffe27a'],1.3);scene.spark(e.x,e.y-8,'starMini',5);
    hit(()=>{sfx.squash(S.combo);talk(e.x,e.y-26,S.combo?t('plopCombo',{n:S.combo+1}):t('plop'),C.sunL,19);});
  },
  hurt(e,{world,now,hit}){
    S.freeze=.08;scene.shake=1;scene.moodAll(world,'ouch',.9,now);
    scene.spark(e.x,e.y,'bit',10,['#ea4546','#ffc9a8']);
    hit(()=>{sfx.hurt();talk(e.x,e.y-24,'−1',C.hotL,18);say(t('hurtSay',{count:e.count}));});
  },
  awning(e,{now,hit}){
    scene.dent(e.body,e.aw.nx,e.aw.ny,1.6);scene.mood(e.body,'happy',.6,now);
    hit(()=>sfx.awning(e.speed));
  },
  landed(e,{now,hit}){
    scene.dent(e.body,0,-1,1.8);scene.mood(e.body,'happy',1,now);
    scene.spark(e.x,e.y,'bit',10,['#ffffff','#f4dcab','#b5ec85'],.7);
    hit(()=>{sfx.plop();talk(e.x,e.y-34,t('plop'),C.sunL,17);say(t('escapeSay'));});
  },
  cheer(e,{world,now,hit}){
    for(const spot of e.spots)scene.spark(spot.x,spot.y-24,'heart',3);
    scene.moodAll(world,'happy',1,now);
    hit(()=>{sfx.cheer();talk(e.x,e.y-40,t('bravo'),C.sunL,15);});
  },
  squeeze(e,{now,hit}){
    scene.dent(e.body,e.nx,0,1.4);scene.mood(e.body,'squish',1,now);scene.sign(e.x,e.y);
    hit(sfx.squeeze);
  },
  tickle(e,{now,hit}){
    scene.mood(e.body,'happy',.5,now);scene.spark(e.x,e.y-10,'note',1);
    hit(()=>sfx.tickle(e.index));
  },
  arc(e,{hit}){
    scene.spark(e.x,e.y,'starMini',6);
    hit(()=>{sfx.arc();talk(e.x,e.y-22,t('arc'),C.sunL,13);});
  },
  chef(e,{hit}){hit(()=>{sfx.chef(e.mode);if(e.mode==='scared')say(t('chefScared'));});},
  down(_,{finish}){finish(false);},
  goal(_,{finish}){finish(true);},
};
export function react(event,finish){
  const handler=REACTORS[event.type];
  if(!handler)return;
  const quiet=calmScreen(S.screen);
  handler(event,{world:S.world,now:S.t,finish,hit:sound=>{if(!quiet)sound();}});
}
