// © Gery Gerena — https://ggerena.cl
import {LEVELS,CHAPTERS,W} from './levels.mjs';
import {JUMP_H,JUMP_H_BOOST,JUMP_X,BAND,UNDER,REACH_X,START_HP,MAX_HP,BOX,ROOMBA,RULES,AMAGUE,POINTS,HEAL,ORNAMENTS,reachLimit} from './rules.mjs';
import {clamp} from './util.mjs';
import {hazards} from './hazards.mjs';
import {brain} from './brain.mjs';
import {feet} from './feet.mjs';
import {things} from './things.mjs';
import {night,AMBUSH,BED,ZOOM} from './night.mjs';
import {mirror} from './mirror.mjs';
import {fishing} from './fish.mjs';
import {vacuum} from './vacuum.mjs';
export {LEVELS,CHAPTERS,W};
export {G,RUN,ACCEL,JUMP_H,JUMP_H_BOOST,JUMP_X,BAND,REACH_X,START_HP,MAX_HP,BOX,FALL,SLIP,ROOMBA,DOG,RULES,AMAGUE,POINTS,ORNAMENTS,quakes} from './rules.mjs';

const makePlat=(p,i)=>({...p,i,base:p.x,dx:0,visited:p.kind==='floor',state:'rest',timer:0,shakeFor:BOX.shake,hitT:-9,changed:-9});
const makeItem=(it,plats)=>{
  const plat=plats.find(p=>p.id===it.on);
  return {...it,plat,x0:it.x,x:plat.x+it.x,y:plat.y,state:'rest',vx:0,vy:0,spin:0,angle:0,bounces:0};
};
const makeCat=(x,plat)=>({ambushT:0,dash:0,zoomT:0,kneadT:0,healed:0,kneading:false,distract:0,x,y:0,vx:0,vy:0,face:-1,plat,air:false,jump:null,plan:null,goal:null,crouch:0,amague:0,swipe:0,happy:0,run:false,land:0,hit:0,slip:0,slipT:0,slid:false});
const makeRoomba=R=>R?{x:R.x0,min:R.x0,max:R.x1,speed:R.speed,dir:1,hitT:-9,plat:{id:'roomba',kind:'roomba',x:R.x0-ROOMBA.w/2,w:ROOMBA.w,y:-7,visited:true,state:'rest',dx:0,changed:-9}}:null;
const makeDog=D=>D?{x:D.x0,min:D.x0,max:D.x1,speed:D.speed,dir:1,every:D.every,state:'walk',timer:D.every,changed:0,intro:!!D.intro,introDone:false}:null;
const sway=p=>Math.abs(p.swing??p.slide??0);
const NO_AMAGUE=/^(roomba|slip|ambush|bed|zoom)$/;
const BOOSTS={cushion:JUMP_H_BOOST,ambush:AMBUSH.height,bed:BED.height};
const jumpHeight=from=>BOOSTS[from.kind]??JUMP_H;
const jumpExtra=(from,z)=>from.kind==='zoom'&&z?ZOOM.x-JUMP_X:0;

export class World{
  constructor(source,{demo=false}={}){
    const custom=typeof source==='object',level=this.level=custom?source:LEVELS[source],index=custom?-1:source;
    this.index=index;this.demo=demo;this.time=0;this.flights=0;
    this.plats=level.plats.map(makePlat);
    this.floor=this.plats[0];
    this.items=level.items.map(it=>makeItem(it,this.plats));
    this.ornaments=this.items.filter(it=>ORNAMENTS.has(it.kind));
    this.goal=this.items.find(it=>it.kind==='goal');
    this.cat=makeCat(level.start,this.floor);
    this.hp=START_HP;this.score=0;this.combo=0;this.comboT=-99;
    this.status='play';this.reason='';this.mood='wait';
    this.laser={on:false,x:level.start,y:-12};
    this.anchor=null;this.stillT=0;this.offT=-3;this.farT=0;this.lastCatch=null;this.catchCount=0;this.touched=false;
    this.armed=index!==0;this.firstAim=null;
    this.target=null;this.reach=false;this.short=false;this.amague=false;this.ghost=false;this.safeUntil=0;
    this.roomba=makeRoomba(level.roomba);
    this.dog=makeDog(level.dog);
    this.stats={shelves:0,knocks:0,treats:0,catches:0,maxCombo:0,chaos:false,stealth:false,slips:0,scares:0,stuns:0};
    this.nightInit();
    this.fishInit();
    this.vacuumInit();
    this.dare='run';
    this.swing(0);
  }

  xAt(p,t){const amp=p.swing??p.slide;return amp?p.base+amp*Math.sin(2*Math.PI*t/p.period+(p.phase??0)):p.x;}
  swing(t){
    for(const p of this.plats){
      if(!p.swing&&!p.slide)continue;
      const x=this.xAt(p,t);
      p.dx=x-p.x;p.x=x;
    }
  }

  canReach(from,to,{fixed=false,zoom=fixed}={}){
    if(!from||!to)return false;
    if(from===to)return true;
    if(!fixed&&(from.state==='gone'||to.state==='gone'))return false;
    const fx=fixed?from.base:from.x,tx=fixed?to.base:to.x,span=fixed?sway(from)+sway(to):0;
    const rise=from.y-to.y,gap=Math.max(0,tx-(fx+from.w),fx-(tx+to.w))-span;
    const lim=reachLimit(jumpHeight(from),rise,jumpExtra(from,zoom||this.cat.zoomT>0));
    return lim>=0&&gap<=lim;
  }

  canAmague(from,to){
    if(!from||!to||from===to||from.state==='gone'||to.state==='gone')return false;
    if(NO_AMAGUE.test(from.kind)||to.kind==='roomba'||sway(from)||sway(to))return false;
    const rise=from.y-to.y,lim=reachLimit(jumpHeight(from),rise,jumpExtra(from,this.cat.zoomT>0));
    if(lim<0)return false;
    const gap=Math.max(0,to.x-(from.x+from.w),from.x-(to.x+to.w));
    return gap>lim+AMAGUE.minGap&&gap<=lim+AMAGUE.x;
  }

  surfaceUnder(x,y){
    let best=null,gap=Infinity;
    const R=this.roomba?.plat;
    for(const p of R&&y<=R.y+1&&y>=R.y-UNDER?[...this.plats,R]:this.plats){
      if(p.state==='gone'||x<p.x-REACH_X||x>p.x+p.w+REACH_X)continue;
      const d=p.y-y,far=Math.abs(d);
      if(d>=-UNDER&&d<=BAND&&far<gap){gap=far;best=p;}
    }
    return best;
  }

  reachableFrom(p){return p?this.plats.filter(q=>q!==p&&this.canReach(p,q)):[];}

  step(dt,input){
    const events=[];
    if(this.status!=='play')return events;
    this.time+=dt;
    this.swing(this.time);
    this.readLaser(input,dt);
    this.mirrorStep(events);
    this.boxes(dt,events);
    this.pets(dt,events);
    this.nightStep(dt,events);
    this.carry();
    this.think(dt,events);
    this.lure();
    this.move(dt,events);
    this.nightAct(dt,events);
    this.fishStep(events);
    this.touch(events);
    if(this.status!=='play')return events;
    this.bump(events);
    this.fall(dt,events);
    this.vacuumStep(dt,events);
    this.wakeHuman(events);
    if(this.status!=='play')return events;
    this.humans(dt,events);
    return events;
  }

  carry(){
    const cat=this.cat;
    if(!cat.air&&cat.plat.dx)cat.x+=cat.plat.dx;
    for(const it of this.items)if(it.state==='rest'){it.x=it.plat.x+it.x0;it.y=it.plat.y;}
  }

  nearMiss(from,to){
    if(!from||!to||from===to||from.state==='gone'||to.state==='gone')return false;
    const rise=from.y-to.y,gap=Math.max(0,to.x-(from.x+from.w),from.x-(to.x+to.w));
    if(rise>jumpHeight(from))return false;
    const lim=reachLimit(jumpHeight(from),rise,jumpExtra(from,this.cat.zoomT>0));
    return lim>=0&&gap>lim&&gap<=lim+5;
  }

  readLaser(input,dt){
    if(input&&input.on)this.aimLaser(input,dt);
    else{this.laser.on=false;this.offT+=dt;this.anchor=null;this.stillT=0;}
  }

  aimLaser(input,dt){
    const L=this.laser;
    const x=clamp(input.x,1,W-1),y=clamp(input.y,this.level.top+4,0);
    L.on=true;L.x=x;L.y=y;this.touched=true;this.offT=0;
    if(!this.armed)this.arm(x,y);
    if(!this.anchor||Math.hypot(x-this.anchor.x,y-this.anchor.y)>=RULES.stillMove){this.anchor={x,y};this.stillT=0;}
    else this.stillT+=dt;
  }

  arm(x,y){
    this.firstAim??={x,y};
    this.armed=Math.hypot(x-this.firstAim.x,y-this.firstAim.y)>=RULES.stillMove;
  }

  canCatch(){
    const c=this.lastCatch,L=this.laser;
    return !c||Math.hypot(L.x-c.x,L.y-c.y)>=RULES.catchMove;
  }

  reward(events,kind,x,y,times=1){
    this.combo=this.time-this.comboT<=RULES.comboWindow?this.combo+1:1;
    this.comboT=this.time;
    this.stats.maxCombo=Math.max(this.stats.maxCombo,this.combo);
    const mult=Math.min(5,this.combo),pts=POINTS[kind]*mult*times;
    if(!this.demo){this.score+=pts;this.hp=Math.min(MAX_HP,this.hp+HEAL[kind]);}
    this.cat.happy=.7;
    events.push({type:kind,x,y,pts,mult});
  }

  comboLive(){return this.combo>1&&this.time-this.comboT<=RULES.comboWindow;}

  countFar(dt){
    if(!this.laser.on||this.laser.memory||this.reach||this.amague||this.cat.amague>0||this.ghost||this.blockedByShutter())this.farT=0;
    else if(!this.cat.air)this.farT+=dt;
  }

  temper(){
    if(this.laser.memory)return {mood:'chase',drain:0,why:''};
    if(this.cozy()&&this.cat.plat.reserve<=0)return {mood:'wait',drain:0,why:''};
    const on=this.laser.on;
    if(this.farT>0)return this.farT>RULES.farGrace?{mood:'far',drain:RULES.drainFar,why:'far'}:{mood:'confused',drain:0,why:''};
    const idle=on?this.stillT-RULES.stillGrace:this.offT-RULES.offGrace;
    if(!this.armed||idle<=0)return {mood:on?'chase':'wait',drain:0,why:''};
    const angry=idle>RULES.angryAfter;
    return {mood:angry?'angry':'bored',drain:angry?RULES.drainAngry:RULES.drainBored,why:'bored'};
  }

  humans(dt,events){
    this.countFar(dt);
    const {mood,drain,why}=this.temper();
    if(mood!==this.mood){events.push({type:'mood',mood,prev:this.mood});this.mood=mood;}
    if(!this.demo)this.drainHp(dt,events,mood,drain,why);
  }

  drainHp(dt,events,mood,drain,why){
    if(drain){this.hp-=drain*dt;this.reason=why;}
    else if(mood==='chase')this.hp=Math.min(MAX_HP,this.hp+RULES.regen*dt);
    if(this.hp<=0){this.hp=0;this.status='lost';events.push({type:'lose',reason:this.reason});}
  }
}
Object.assign(World.prototype,hazards,brain,feet,things,night,mirror,fishing,vacuum);
