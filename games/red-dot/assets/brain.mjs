// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {G,BAND,UNDER,REACH_X,JUMP_X,MAX_HP,ROOMBA,AMAGUE} from './rules.mjs';
import {clamp} from './util.mjs';
import {AMBUSH} from './night.mjs';
import {shutterOpen} from './mirror.mjs';
import {roombaAt} from './hazards.mjs';

const HOP={range:40,crouch:.1};

export const brain={
  lookAtLaser(){
    const L=this.laser;
    this.target=L.on&&!L.blocked?this.surfaceUnder(L.x,L.y):null;
    this.short=false;
    this.ghost=!!(this.level.risky&&L.on&&!this.target&&this.plats.some(p=>this.haunts(p)));
  },

  haunts(p){
    const L=this.laser;
    return p.state==='gone'&&L.x>=p.x-REACH_X&&L.x<=p.x+p.w+REACH_X&&p.y-L.y>=-UNDER&&p.y-L.y<=BAND;
  },

  coolDown(dt){
    const cat=this.cat;
    if(cat.swipe>0)cat.swipe-=dt;
    if(cat.happy>0)cat.happy-=dt;
    if(cat.land>0)cat.land-=dt;
  },

  shutterAllows(to){
    const s=this.level.shutter;
    return !s||to?.id!==s||shutterOpen(this);
  },

  blockedByShutter(){
    const T=this.target,P=this.cat.plat;
    return !!(T&&P&&!this.shutterAllows(T)&&this.canReach(P,T));
  },

  checkReach(){
    const P=this.cat.plat,T=this.target,on=this.laser.on;
    this.reach=!!(on&&T&&this.shutterAllows(T)&&this.canReach(P,T));
    this.need=!this.reach&&this.needsZoom()?'zoom':'';
    if(this.need)this.reach=true;
    if(!this.reach&&on&&this.level.risky&&this.nearMiss(P,T))this.reach=this.short=true;
    this.amague=on&&!this.reach&&this.canAmague(P,T)&&this.shutterAllows(T);
    if(this.reach)this.cat.amague=0;
  },

  stepAmague(dt,events){
    const cat=this.cat;
    if(cat.amague>0){
      if(!this.amague||this.stillT<AMAGUE.wait||cat.plan.to!==this.target){
        cat.amague=0;
        cat.plan=null;
        return true;
      }
      cat.amague-=dt;
      if(cat.amague<=0){
        cat.amague=0;
        this.launch(events);
      }
      return true;
    }
    if(!this.amague||this.stillT<AMAGUE.wait)return false;
    const T=this.target;
    cat.plan={
      to:T,
      amague:true,
      x:clamp(this.laser.x,T.x+4,T.x+T.w-4)-T.x
    };
    cat.amague=AMAGUE.windup;
    events.push({
      type:'amague',
      x:cat.x,
      y:cat.y-8
    });
    return true;
  },

  think(dt,events){
    const cat=this.cat;
    this.lookAtLaser();
    this.coolDown(dt);
    cat.goal=null;
    if(cat.air){cat.amague=0;return;}
    if(cat.plat.kind==='ambush')cat.ambushT+=dt;
    if(this.distracted(dt,events))return;
    this.checkReach();
    if(cat.crouch>0){
      cat.crouch-=dt;
      if(cat.crouch<=0)this.launch(events);
      return;
    }
    if(!this.reach)return this.stepAmague(dt,events);
    if(this.target===cat.plat)this.stalk(events);
    else if(this.need==='zoom')this.runUp();
    else this.lineUp();
  },

  hiding(){
    return this.cat.plat.kind==='ambush'&&this.cat.ambushT<AMBUSH.wait;
  },

  stalk(events){
    const cat=this.cat,L=this.laser,P=cat.plat;
    const gx=clamp(L.x,P.x+3,P.x+P.w-3),high=L.y<P.y-14;
    if(Math.abs(gx-cat.x)>2)cat.goal=gx;
    else if(high)this.readyPounce();
    if(!high&&Math.abs(L.x-cat.x)<8)this.tryCatch(events);
  },

  readyPounce(){
    const cat=this.cat,L=this.laser,P=cat.plat;
    if(Math.abs(L.x-cat.x)>=12||!this.canCatch())return;
    cat.plan={to:P,x:clamp(L.x,P.x+3,P.x+P.w-3)-P.x,pounce:P.y-L.y};
    cat.crouch=.14;
  },

  takeoff(){
    const P=this.cat.plat,T=this.target;
    let land=clamp(this.laser.x,T.x+6,T.x+T.w-6),launch;
    if(T.y>P.y&&land>P.x-6&&land<P.x+P.w+6){
      const left=land-P.x<P.x+P.w-land;
      launch=left?P.x+2:P.x+P.w-2;
      land=clamp(left?P.x-12:P.x+P.w+12,T.x+4,T.x+T.w-4);
    }else launch=clamp(land,P.x+3,P.x+P.w-3);
    return {land,launch};
  },

  hopOn(){
    const cat=this.cat,T=this.target,R=this.roomba,d=cat.x-R.x;
    if(Math.abs(d)>HOP.range)cat.goal=R.x+Math.sign(d)*(HOP.range-2);
    else{cat.plan={to:T,x:clamp(this.laser.x-T.x,6,T.w-6)};cat.crouch=HOP.crouch;}
  },

  lineUp(){
    if(this.hiding())return;
    if(this.target.kind==='roomba'&&this.cat.plat===this.floor)return this.hopOn();
    const cat=this.cat,P=cat.plat,T=this.target,{land,launch}=this.takeoff();
    if(Math.abs(launch-cat.x)>2)cat.goal=launch;
    else{cat.plan=this.short?{to:T,short:true,x:(T.x>P.x?1:-1)*JUMP_X*.7}:{to:T,x:land-T.x};cat.crouch=.16;}
  },

  arc(plan,from){
    if(plan.pounce!==undefined){
      const h=clamp(plan.pounce-8,4,BAND),vy0=Math.sqrt(2*G*h);
      return {vy0,flight:2*vy0/G};
    }
    const rise=from.y-plan.to.y;
    if(plan.amague||from.kind==='zoom'){
      const h=Math.max(rise,0)+(plan.amague?AMAGUE.h:26);
      const vy0=Math.sqrt(2*G*h);
      return {vy0,flight:vy0/G+Math.sqrt(2*(h-rise)/G)};
    }
    if(rise>0){
      const h=rise+(from.kind==='cushion'?16:12),vy0=Math.sqrt(2*G*h);
      return {vy0,flight:vy0/G+Math.sqrt(2*12/G)};
    }
    const h=8,vy0=Math.sqrt(2*G*h);
    return {vy0,flight:vy0/G+Math.sqrt(2*(h-rise)/G)};
  },

  landingX(plan,flight){
    if(plan.short)return this.cat.x+plan.x;
    const T=plan.to;
    if(T.kind==='roomba')return roombaAt(this.roomba,flight)-ROOMBA.w/2+plan.x;
    return (this.level.risky&&(T.swing||T.slide)?T.x:this.xAt(T,this.time+flight))+plan.x;
  },

  canLaunch(plan,from){
    const ok=plan.amague?this.canAmague(from,plan.to):plan.pounce!==undefined||plan.short||this.canReach(from,plan.to);
    return ok&&this.shutterAllows(plan.to);
  },

  launch(events){
    const cat=this.cat,plan=cat.plan,from=cat.plat;
    cat.plan=null;
    if(!plan||!this.canLaunch(plan,from))return;
    const {vy0,flight}=this.arc(plan,from),landX=this.landingX(plan,flight);
    const top=plan.amague?AMAGUE.speed:from.kind==='zoom'?260:170;
    cat.vx=clamp((landX-cat.x)/flight,-top,top);cat.vy=-vy0;
    if(Math.abs(cat.vx)>5)cat.face=cat.vx>0?1:-1;
    cat.air=true;
    cat.jump={
      to:plan.to,
      from,
      pounce:plan.pounce!==undefined,
      short:!!plan.short
    };
    cat.plat=null;
    const boing=from.kind==='cushion'&&!cat.jump.pounce&&!plan.amague;
    if(boing)from.hitT=this.time;
    events.push({
      type:'jump',
      x:cat.x,
      y:cat.y,
      pounce:cat.jump.pounce,
      boing,
      amague:plan.amague
    });
    if(from.kind==='ambush'&&!cat.jump.pounce)events.push({type:'ambush',x:cat.x,y:cat.y-24});
  },

  tryCatch(events){
    if(!this.canCatch())return;
    const L=this.laser;
    this.lastCatch={x:L.x,y:L.y};
    this.cat.swipe=.25;this.stats.catches++;
    if(this.catchCount<2){this.catchCount++;this.reward(events,'catch',L.x,L.y);}
    else{if(!this.demo)this.hp=Math.min(MAX_HP,this.hp+1);this.cat.happy=.4;}
  },

  move(dt,events){
    if(this.cat.air)this.soar(dt,events);
    else this.ground(dt,events);
  },

  soar(dt,events){
    const cat=this.cat,L=this.laser;
    const y0=cat.y;
    this.steer(dt);
    cat.vy+=G*dt;cat.x+=cat.vx*dt;cat.y+=cat.vy*dt;
    if(cat.x<4||cat.x>W-4){cat.x=clamp(cat.x,4,W-4);cat.vx=0;}
    if(L.on&&Math.hypot(cat.x+cat.face*6-L.x,cat.y-12-L.y)<10)this.tryCatch(events);
    if(cat.vy<=0)return;
    const p=this.landingPlat(y0);
    this.noteMiss(p,events);
    if(p)this.landOn(p,events);
  },
};
