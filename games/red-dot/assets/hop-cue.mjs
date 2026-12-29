// © Gery Gerena — https://ggerena.cl
import {MEMORY} from './mirror.mjs';
import {clamp} from './util.mjs';

export const CUE={hold:1,rate:14,echo:2.5,fade:.4};

const landX=(p,x)=>clamp(x,p.x+6,p.x+p.w-6);

function firstSpot(world){
  const {cat,laser:L,level}=world;
  if(level.code!==1||world.stats.shelves||cat.air||!L.on)return null;
  const up=world.reachableFrom(cat.plat).filter(p=>p.y<cat.plat.y);
  if(!up.length)return null;
  const far=p=>Math.hypot(landX(p,L.x)-L.x,p.y-L.y);
  const p=up.includes(world.target)?world.target:up.reduce((a,b)=>far(b)<far(a)?b:a);
  return {key:p.id,x:landX(p,L.x),y:p.y};
}

function hiddenShelf(world){
  const {level,cat}=world,id=level.shutter??level.mirror?.to,p=id&&world.plats.find(q=>q.id===id);
  if(!p||p.visited||world.shutterDone)return null;
  const near=cat.air?cat.jump?.to===p:world.canReach(cat.plat,p);
  return near?p:null;
}

function mirrorSpot(world){
  const p=hiddenShelf(world),{mark,laser:L}=world;
  if(!p)return null;
  const key='eye:'+p.id,at=world.level.shutter?{x:p.x+p.w/2-18,y:p.y-26}:{x:landX(p,L.x),y:p.y};
  if(mark&&world.surfaceUnder(mark.x,mark.y)===p)return {key,...at,left:clamp((mark.until-world.time)/MEMORY,0,1)};
  return L.raw&&!world.level.shutter?{key,...at}:null;
}

const cueSpot=world=>world.demo||world.status!=='play'?null:firstSpot(world)??mirrorSpot(world);

export class HopCue{
  constructor(miss=null){this.spot=null;this.key='';this.age=0;this.k=0;this.miss=miss;this.seen=0;this.moved=false;this.echo=miss?1:0;}

  step(dt,world){
    const spot=cueSpot(world),key=spot?.key??'';
    this.age=key===this.key?this.age+dt:0;
    this.key=key;
    if(spot)this.spot=spot;
    const want=spot?spot.left??(this.age<CUE.hold?1:0):0;
    this.k+=(want-this.k)*Math.min(1,dt*CUE.rate);
    if(this.k<.02&&!want)this.k=0;
    this.stepEcho(dt,world);
  }

  stepEcho(dt,world){
    if(!this.echo)return;
    if(world.touched)this.seen+=dt;
    this.moved||=world.cat.air||this.seen>CUE.echo;
    if(this.moved)this.echo=Math.max(0,this.echo-dt/CUE.fade);
  }

  ears(cat){
    return this.k&&this.spot?{perk:this.k,turn:this.k*cat.face*clamp((this.spot.x-cat.x)/24,-1,1)}:null;
  }

  echoAt(world){
    const p=this.echo&&world.plats.find(q=>q.id===this.miss.id);
    return p?{x:p.x+this.miss.x,y:p.y}:null;
  }
}

export class MissTrace{
  constructor(){this.going=null;this.last=null;}

  jump(world){
    const {jump}=world.cat,to=jump?.to;
    this.going=!to||jump.pounce||!world.plats.includes(to)?null:{to,x:landX(to,world.laser.x)-to.x};
  }

  land(world){
    const p=world.cat.plat,go=this.going;
    this.going=null;
    if(!p)return;
    if(go&&p!==go.to&&p.y>go.to.y)this.last={id:go.to.id,x:go.x};
    else if(this.last&&p.y<=world.plats.find(q=>q.id===this.last.id).y)this.last=null;
  }
}
