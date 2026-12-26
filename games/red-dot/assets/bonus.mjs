import {W,BOX,MAX_HP} from './world.mjs';
import {clamp} from './util.mjs';

export const BONUS={time:15,mice:6,pts:100,clear:400,dwell:.4,dip:.35,sink:.35,flap:.2,done:1};
export const BONUS_PLATS=[
  {id:'floor',x:0,w:W,y:0},
  {id:'r1',x:16,w:64,y:-24},
  {id:'r2',x:120,w:64,y:-24},
];

const MOUSE_SPOTS=[
  {y:0,x:24,dir:1,speed:24},
  {y:0,x:176,dir:-1,speed:28},
  {y:-24,x:48,dir:1,speed:22,min:18,max:78},
  {y:-24,x:152,dir:-1,speed:26,min:122,max:182},
  {y:0,x:100,dir:1,speed:32},
  {y:-24,x:32,dir:1,speed:30,min:18,max:78},
];

const TRANS={
  sink:{at:BONUS.sink,to:'close',ev:()=>({type:'cardboard'})},
  close:{at:BONUS.flap,to:'open',ev:()=>({type:'squeak',n:0})},
  open:{at:BONUS.flap,to:'play'},
  done:{at:BONUS.done,to:'exit',ev:()=>({type:'cardboard'})},
  exit:{at:BONUS.flap,to:'finished',ev:b=>({type:'bonus_done',score:b.score,caught:b.caught})},
};

export function secretBoxAt(world){
  const p=world?.cat?.plat;
  return world&&!world.demo&&world.status==='play'&&!world.cat.air&&p?.secret&&!p.secretUsed&&p.state==='shake'?p:null;
}

function leaving(world,p){
  const cat=world.cat,T=world.target;
  return !!(world.reach&&T&&T!==p||cat.crouch>0&&cat.plan&&cat.plan.to!==p);
}

export function secretDwell(world,dt){
  const p=secretBoxAt(world);
  if(!p||leaving(world,p)){
    for(const q of world?.plats??[])if(q.openK)q.openK=q.dwellT=0;
    return null;
  }
  p.dwellT=(p.dwellT??0)+dt;
  p.openK=BONUS.dip*Math.min(1,p.dwellT/BONUS.dwell);
  return p.dwellT>=BONUS.dwell?p:null;
}

export function applyBonusReturn(world,bonus){
  world.hp=MAX_HP;
  world.score+=bonus.score;
  const p=bonus.box;
  p.openK=p.dwellT=0;p.secretUsed=true;p.state='shake';p.timer=BOX.shake;p.changed=world.time;
  world.laser={on:false,x:world.cat.x,y:world.cat.y-6};
}

function makeMouse(i,catX){
  const s=MOUSE_SPOTS[i%MOUSE_SPOTS.length];
  const x=s.y===0&&Math.abs(s.x-catX)<36?(catX<W/2?174:26):s.x;
  return {id:i,x,y:s.y,dir:s.dir,speed:s.speed,min:s.min??10,max:s.max??W-10,alive:true,t:i*.7};
}

const overShelf=x=>(x>=14&&x<=82)||(x>=118&&x<=186);

export class BonusRun{
  constructor(box){
    this.box=box;this.phase='sink';this.phaseT=0;this.timeLeft=BONUS.time;
    this.score=0;this.caught=0;this.spawned=3;this.pulse=0;
    this.cat={x:100,y:0,vx:0,vy:0,face:1,air:false,run:false};
    this.laser={on:false,x:100,y:-12};
    this.mice=[makeMouse(0,100),makeMouse(1,100),makeMouse(2,100)];
  }

  step(dt,input){
    const events=[];
    this.phaseT+=dt;
    this.pulse=Math.max(0,this.pulse-dt*4);
    this.box.openK=this.phase==='sink'?BONUS.dip+(1-BONUS.dip)*Math.min(1,this.phaseT/BONUS.sink):1;
    if(this.phase==='play'){this.stepPlay(dt,input,events);return events;}
    const tr=TRANS[this.phase];
    if(tr&&this.phaseT>=tr.at){
      this.phase=tr.to;this.phaseT=0;
      if(tr.ev)events.push(tr.ev(this));
    }
    return events;
  }

  stepPlay(dt,input,events){
    this.timeLeft=Math.max(0,this.timeLeft-dt);
    this.steerCat(dt,input);
    this.moveCat(dt);
    this.stepMice(dt,events);
    if(this.caught>=BONUS.mice){
      this.score+=BONUS.clear;
      events.push({type:'bonus_clear',pts:BONUS.clear});
      this.phase='done';this.phaseT=0;
    }else if(this.timeLeft<=0){
      this.phase='done';this.phaseT=0;
    }
  }

  steerCat(dt,input){
    const c=this.cat;
    if(!input?.on){
      this.laser.on=false;
      c.vx-=Math.sign(c.vx)*Math.min(Math.abs(c.vx),900*dt);
      return;
    }
    this.laser={on:true,x:clamp(input.x,4,W-4),y:clamp(input.y,-84,0)};
    const dx=this.laser.x-c.x,want=Math.abs(dx)>2?Math.sign(dx)*108:0;
    c.vx+=clamp(want-c.vx,-900*dt,900*dt);
    if(Math.abs(dx)>2)c.face=dx>0?1:-1;
    if(c.air)return;
    if(this.laser.y<-14&&c.y===0&&overShelf(c.x)){c.air=true;c.vy=-205;}
    else if(this.laser.y>-8&&c.y<0){c.air=true;c.vy=-40;}
  }

  moveCat(dt){
    const c=this.cat;
    c.x=clamp(c.x+c.vx*dt,8,W-8);
    c.run=Math.abs(c.vx)>10;
    if(!c.air){if(c.y<0&&!overShelf(c.x)){c.air=true;c.vy=0;}return;}
    this.landCat(dt);
  }

  landCat(dt){
    const c=this.cat,y0=c.y;
    c.vy+=720*dt;c.y+=c.vy*dt;
    if(c.vy>0&&y0<=-24&&c.y>=-24&&overShelf(c.x)&&this.laser.y<=-10){c.y=-24;c.vy=0;c.air=false;}
    else if(c.y>=0){c.y=0;c.vy=0;c.air=false;}
  }

  stepMice(dt,events){
    for(const m of this.mice)if(m.alive)this.moveMouse(m,dt,events);
  }

  moveMouse(m,dt,events){
    const c=this.cat;
    m.t+=dt;m.x+=m.dir*m.speed*dt;
    if(m.x<m.min||m.x>m.max){m.x=clamp(m.x,m.min,m.max);m.dir=-m.dir;}
    if(Math.hypot(m.x-c.x,m.y-c.y)>12)return;
    m.alive=false;this.caught++;this.pulse=1;this.score+=BONUS.pts;
    events.push({type:'mouse_catch',x:m.x,y:m.y-6,n:this.caught,pts:BONUS.pts});
    if(this.spawned<BONUS.mice){this.mice.push(makeMouse(this.spawned,c.x));this.spawned++;}
  }
}
