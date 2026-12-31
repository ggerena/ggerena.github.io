// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {sfx} from './sound.mjs';
import {t} from './i18n.mjs';

const POP_COLOR={catch:'#ffffff',shelf:'#fff09a',knock:'#dcc2ff',treat:'#9be084',goal:'#ffc63f',sneeze:'#9be084',dare:'#ffc63f',loot:'#ffc63f'};
const GOLD=['#ffc63f','#fff09a','#d2801f','#ffffff'];
const CRASH={clock:()=>sfx.ring(),yarn:()=>sfx.plop(),frame:()=>sfx.shatter(),bottle:()=>sfx.tinkle()};
const CRASH_COLORS={clock:['#ee3b48','#ffc63f','#fff6e2'],frame:['#ffffff','#fff09a','#bfe6f5','#d9a560'],bottle:['#e8fff6','#7fd4b8','#bfe6f5','#ffffff']};
const MOOD_SFX={confused:()=>sfx.confused(),far:()=>sfx.angry(),angry:()=>sfx.angry(),bored:()=>sfx.bored()};

export function createReactors({scene,S,finish}){
  function reactPoints(e){
    scene.pop(e.x,e.y,`+${e.pts}${e.mult>1?' x'+e.mult:''}`,POP_COLOR[e.type]);
    if(e.type==='catch')sfx.catch(e.mult);
    else if(e.type==='shelf')sfx.shelf(e.mult);
    else if(e.type==='treat'){sfx.treat();scene.spark(e.x,e.y,['#ffc63f','#fff09a','#d2801f'],12);}
    if(e.mult>1)sfx.combo(e.mult);
    if(e.type!=='catch')scene.spark(e.x,e.y,['#fff09a','#ffffff'],6,.7);
  }
  function hurt(e,key){
    sfx.scare();
    scene.jolt(1.6);
    scene.pop(e.x,e.y,t(key,{dmg:e.dmg}),'#ff6f95');
    scene.spark(e.x,e.y+10,['#ffffff','#ff6f95','#c9ccd8'],8,.6);
  }
  function ripple(e,w){
    if(!w.level.noise)return;
    S.loudAt=S.t;
    scene.wave(e.x,-2,e.amount);
  }
  function loud(e,w){
    if(!w.level.noise)return;
    ripple(e,w);
    scene.pop(w.cat.x,w.cat.y-34,t('noisePop'),'#ff6f95');
  }
  return {
    amague:e=>{sfx.amague();scene.spark(e.x,e.y+8,['#ffc63f','#fff09a'],5,.4);},
    jump:(e,w)=>{S.trace.jump(w);if(!e.pounce)S.jumped=true;(e.pounce?sfx.pounce:e.amague?sfx.amagueJump():e.boing?sfx.boing:sfx.jump)();},
    land:(_e,w)=>{S.trace.land(w);sfx.land();},
    tip:()=>sfx.tip(),
    creak:()=>sfx.creak(),
    collapse:e=>{sfx.collapse();scene.spark(e.x,e.y+6,e.kind==='box'?['#d9a560','#a8743a','#f3e3b8']:['#f2c48a','#c98b4f','#8f5a32'],8,.7);},
    respawn:()=>sfx.respawn(),
    drop:(_e,w)=>{if(!w.demo)sfx.confused();},
    fish:(e,w)=>{if(w.demo)return;sfx.fish();scene.cheer(e.x,e.y-14);scene.pop(e.x,e.y-6,t('fishPop'),'#ffc63f');},
    tempt:(_e,w)=>{if(!w.demo)sfx.tempt();},
    slip:()=>sfx.slip(),
    roomba_hit:e=>hurt(e,'scare'),dog_hit:e=>{sfx.bark();hurt(e,'scare');},fall_hit:e=>hurt(e,'fallHit'),
    gulp:e=>{sfx.gulp(e.load);scene.spark(e.x,e.y-2,['#cdb9a2','#e9dccb','#ffc63f'],e.full?10:5,.45);},
    sneeze:e=>scene.pop(e.x,e.y+10,`+${e.pts}${e.mult>1?' x'+e.mult:''}`,POP_COLOR.sneeze),
    dare:e=>{reactPoints(e);sfx.fish();scene.pop(e.x,e.y-12,t('dare'),'#ffffff');},
    achoo:e=>{S.hold=.035;sfx.sneeze(e.load);scene.jolt(.7+e.load*.3);scene.pop(e.x,e.y-34,t('sneeze'),'#ffffff');scene.spark(e.x,e.y-2,['#cdb9a2','#e9dccb','#9be084','#ffc63f'],6+e.load*5,.8+e.load*.2);},
    dog_warn:()=>sfx.growl(),
    dog_demo:e=>{sfx.bark();scene.jolt(.9);scene.pop(e.x,e.y-8,t('woof'),'#ffc63f');},
    dog_bark:(e,w)=>{sfx.bark();scene.jolt(1.4);scene.pop(e.x,e.y-8,t('woof'),'#ffc63f');loud(e,w);},
    dog_stun:e=>{sfx.dogStun();scene.pop(e.x,e.y-6,t('dogStun'),'#9be084');scene.spark(e.x,e.y,['#ffc63f','#fff09a','#ffffff'],10,.7);},
    bounce:e=>{sfx.bounce(e.n);scene.spark(e.x,e.y-2,['#b79cf0','#e4d8ff'],3,.4);},
    crash:e=>{(CRASH[e.kind]??sfx.crash)();if(e.kind!=='yarn')scene.spark(e.x,e.y-3,CRASH_COLORS[e.kind]??['#f6f1e7','#ee3b48','#c96a3f','#5b9bd5'],10,.8);},
    chaos:(e,w)=>{if(w.demo)return;sfx.chaos();scene.jolt(2);scene.pop(W/2,w.cat.y-34,t('chaos'),'#ff6f95');scene.pop(W/2,w.cat.y-22,`+${e.pts}`,'#ffc63f');scene.spark(W/2,w.cat.y-30,['#ff6f95','#ffc63f','#9be084','#5cc4e6','#ffffff'],28,1.5);},
    ambush:e=>{sfx.boing();scene.pop(e.x,e.y,t('ambush'),'#ffc63f');scene.spark(e.x,e.y+20,['#d9a560','#f1c98a','#ffffff'],12,.9);},
    zoomies:e=>{sfx.pounce();scene.pop(e.x,e.y,t('zoomies'),'#ffc63f');},
    knead:e=>{sfx.confused();scene.pop(e.x,e.y,t('knead'),'#ff6f95');},
    heal:e=>{if(e.first)sfx.purr();scene.heal(e.x,e.y);},
    shutter_open:()=>sfx.click(),
    loot_burst:e=>{sfx.plop();sfx.mrrp();scene.spark(e.x,e.y,GOLD,20,1);},
    loot:e=>{reactPoints(e);sfx.treat();scene.spark(e.x,e.y,GOLD,12);},
    unroll:e=>{sfx.plop();scene.pop(e.x,e.y,t('unroll'),'#ffffff');},
    flit:e=>{sfx.respawn();scene.pop(e.x,e.y,t('flit'),'#6fb0f2');scene.spark(e.x,e.y+10,['#6fb0f2','#d9eefc','#ffffff'],8,.6);},
    blackout:(e,world)=>{sfx.collapse();scene.pop(e.x,e.y,t(world.level.theme==='moonroof'?'cloud':'blackout'),'#fff09a');},
    fly_buzz:e=>{sfx.slip();scene.pop(e.x,e.y-6,t('flyBuzz'),'#fff09a');},
    fly_shoo:e=>{sfx.laser();scene.pop(e.x,e.y-6,t('flyShoo'),'#9be084');},
    swat:reactPoints,
    noise:(e,w)=>{if(e.muffled){ripple(e,w);sfx.hum();scene.pop(e.x,e.y,t('humPop'),'#9be084');}else loud(e,w);},
    stealth:(e,w)=>{if(w.demo)return;scene.pop(W/2,w.cat.y-34,t('stealth'),'#9be084');scene.pop(W/2,w.cat.y-22,`+${e.pts}`,'#ffc63f');},
    catch:reactPoints,
    shelf:reactPoints,
    knock:reactPoints,
    treat:reactPoints,
    goal:reactPoints,
    mood:(e,w)=>{if(!w.demo)MOOD_SFX[e.mood]?.();},
    win:()=>finish(true),
    lose:()=>finish(false),
  };
}
