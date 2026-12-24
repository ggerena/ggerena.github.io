// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {surface} from './pixel.mjs';

const TAU=Math.PI*2,MOTES=28,REACH=36,BURST=46,HALO=16;
const X0=-4,X1=W+4,CORAL='#ff8266',DUST='#fff1d6';
const DAY_GLOW=18,NIGHT_GLOW=24;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const ease=(k,dt)=>1-Math.exp(-k*dt);
const wrap=(v,lo,span)=>lo+(((v-lo)%span)+span)%span;

function spawn(y0,h){
  const bx=rnd(-5,5),by=rnd(-4,2);
  return {x:rnd(X0,X1),y:rnd(y0,y0+h),vx:bx,vy:by,bx,by,r:rnd(.5,1.3),a:rnd(.14,.36),ph:rnd(0,TAU),tw:rnd(.8,2.2)};
}

function haloArt(){
  const c=surface(HALO,HALO),g=c.getContext('2d'),r=HALO/2;
  const grad=g.createRadialGradient(r,r,0,r,r,r);
  grad.addColorStop(0,'rgba(255,214,150,.95)');
  grad.addColorStop(.3,'rgba(255,130,85,.5)');
  grad.addColorStop(.65,'rgba(255,60,80,.16)');
  grad.addColorStop(1,'rgba(255,60,80,0)');
  g.fillStyle=grad;g.fillRect(0,0,HALO,HALO);
  return c;
}

export class AirFX{
  constructor(){
    this.world=null;this.motes=[];this.winY=-200;this.winH=200;
    this.wasAir=false;this.halo=null;this.night=false;this.laser=null;
  }
  view(y,h){
    if(y===this.winY&&h===this.winH)return;
    this.winY=y;this.winH=h;
    for(const m of this.motes)this.wrapMote(m);
  }
  sync(world){
    if(world===this.world)return;
    this.world=world;this.night=!!world.level.night;this.laser=world.laser;
    this.motes=Array.from({length:MOTES},()=>spawn(this.winY,this.winH));
    this.wasAir=false;
  }
  update(dt,world,calm){
    this.sync(world);
    const c=world.cat,impact=this.wasAir&&!c.air?clamp(c.hit/360,.3,1):0;
    this.wasAir=c.air;
    if(calm)return;
    if(impact)this.burst(c,impact);
    this.pushCat(dt,c);
    this.stepMotes(dt);
  }
  pushCat(dt,c){
    const cvx=c.vx||0,cvy=c.air?c.vy||0:0,speed=Math.hypot(cvx,cvy);
    if(speed<6)return;
    const cx=c.x,cy=c.y-12,gain=dt*4,dir=Math.abs(cvx)>=Math.abs(cvy)?Math.sign(cvx):-Math.sign(cvy);
    for(const m of this.motes){
      const dx=m.x-cx,dy=m.y-cy,d=Math.sqrt(dx*dx+dy*dy);
      if(d>=REACH)continue;
      const nx=dx/(d||1),ny=dy/(d||1),p=1-d/REACH,f=p*p*gain,swirl=dir*speed*f*.9;
      m.vx+=cvx*f-ny*swirl;m.vy+=cvy*f+nx*swirl;
    }
  }
  burst(c,strength){
    const cx=c.x,cy=c.y-4,dir=c.face||1,power=48*strength;
    for(const m of this.motes){
      const dx=m.x-cx,dy=m.y-cy,d=Math.sqrt(dx*dx+dy*dy);
      if(d>=BURST)continue;
      const nx=dx/(d||1),ny=dy/(d||1),p=(1-d/BURST)*power;
      m.vx+=(nx*.8-ny*dir*.5)*p;
      m.vy+=(ny*.5+nx*dir*.4-.35)*p;
    }
  }
  stepMotes(dt){
    const k=ease(1.1,dt);
    for(const m of this.motes){
      m.vx+=(m.bx-m.vx)*k;m.vy+=(m.by-m.vy)*k;
      m.x+=m.vx*dt;m.y+=m.vy*dt;
      this.wrapMote(m);
    }
  }
  wrapMote(m){
    m.x=wrap(m.x,X0,X1-X0);
    m.y=wrap(m.y,this.winY,Math.max(1,this.winH));
  }
  moteLook(m,t){
    const tw=.75+.25*Math.sin(t*m.tw+m.ph);
    let a=m.a*tw*(this.night?.15:.55),col=DUST;
    const L=this.laser;
    if(L?.on){
      const reach=this.night?NIGHT_GLOW:DAY_GLOW,d=Math.hypot(m.x-L.x,m.y-L.y);
      if(d<reach){
        const k=1-d/reach;
        col=CORAL;
        a=this.night?Math.max(a,k*.95):Math.min(1,a+k*k*.75);
      }
    }
    return {a,col};
  }
  drawMotes(ctx,t){
    ctx.save();
    ctx.globalCompositeOperation=this.night?'lighter':'source-over';
    for(const m of this.motes){
      const {a,col}=this.moteLook(m,t),s=m.r>1?2:1;
      ctx.globalAlpha=a;ctx.fillStyle=col;ctx.fillRect(Math.round(m.x),Math.round(m.y),s,s);
    }
    ctx.restore();
  }
  drawBloom(ctx,x,y,t,calm){
    if(!this.halo)this.halo=haloArt();
    const p=calm?.5:.5+.5*Math.sin(t*6),rz=11+p*2.5,size=Math.round(rz*2);
    ctx.save();
    ctx.globalCompositeOperation=this.night?'lighter':'source-over';
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha=this.night?.5+p*.22:.24+p*.12;
    ctx.drawImage(this.halo,Math.round(x-rz),Math.round(y-rz),size,size);
    ctx.restore();
  }
}
