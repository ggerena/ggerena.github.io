// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {G,JUMP_X,MAX_HP} from './rules.mjs';
import {clamp,ease,lerp} from './util.mjs';
import {VAC} from './vacuum.mjs';

export const AMBUSH={wait:.6,height:88};
export const BED={height:84,hop:170};
export const KNEAD={delay:.35,rate:9,reserve:36,beat:12};
export const LOOT={at:.75,time:.8,rise:44,side:24};
export const hidesLoot=p=>!!p.treasure&&!p.treasureTaken;
export const ZOOM={x:92,run:70,time:6,speed:170};
export const boxReady=(cat,p)=>!cat.air&&cat.plat===p&&cat.ambushT>=AMBUSH.wait;
export const rugCharge=(cat,p)=>cat.air||cat.plat!==p?0:cat.zoomT>0?1:Math.min(1,cat.dash/ZOOM.run);
export const FLY={near:30,hold:2.2,rest:4,shoo:10};
export const DARK={at:1.6,fade:.5,depth:.93,beam:42};
export const NOISE={per:36,bark:36,decay:11,calm:3,max:100};

export function darkness(world){
  if(!world.level.dark)return 0;
  const fall=clamp((world.time-DARK.at)/DARK.fade,0,1),back=world.status==='won'?1-clamp((world.goal.endT??0)/.4,0,1):1;
  return DARK.depth*fall*back;
}

function rugTip(world){
  const goal=world.rugGoal();
  return world.need==='zoom'||!!goal&&!goal.visited&&world.target===world.cat.plat;
}

export function nightTip(world){
  const cat=world.cat;
  if(cat.distract>0)return 'tipFly';
  if(world.level.noise==='lose'&&world.noise>=60)return 'tipNoise';
  if(rugTip(world))return 'tipZoom';
  if(cat.kneading)return 'tipKneading';
  if(!cat.air&&cat.plat.kind==='blanket'&&cat.plat.reserve>0&&world.hp<70)return 'tipKnead';
  return '';
}

export const night={
  nightInit(){
    for(const p of this.plats){
      if(p.kind==='paper'){p.state='gone';p.timer=Infinity;}
      if(p.kind==='blanket')p.reserve=KNEAD.reserve;
    }
    this.noise=0;this.need='';this.loot=null;
    const F=this.level.fly;
    this.fly=F?{spot:0,x:F.spots[0].x,y:F.spots[0].y,hx:F.spots[0].x,hy:F.spots[0].y,calm:2}:null;
    if(this.level.hp&&!this.demo)this.hp=this.level.hp;
  },

  nightStep(dt,events){
    const cat=this.cat;
    cat.zoomT=Math.max(0,cat.zoomT-dt);
    this.noise=Math.max(0,this.noise-NOISE.decay*(cat.kneading?NOISE.calm:1)*dt);
    if(this.fly)this.flyStep(dt);
    if(this.loot)this.lootStep(dt,events);
    if(this.level.dark&&this.time>=DARK.at&&this.time-dt<DARK.at)events.push({type:'blackout',x:W/2,y:cat.y-40});
  },

  flyStep(dt){
    const f=this.fly,F=this.level.fly,L=this.laser,s=F.spots[f.spot];
    f.hx+=(s.x-f.hx)*ease(2.5,dt);f.hy+=(s.y-f.hy)*ease(2.5,dt);
    f.x=clamp(f.hx+Math.sin(this.time*1.7)*F.rx+Math.sin(this.time*9)*2,4,W-4);
    f.y=f.hy+Math.sin(this.time*2.9)*F.ry+Math.cos(this.time*11)*2;
    f.calm=Math.max(0,f.calm-dt);
  },

  shooFly(events){
    const f=this.fly,L=this.laser;
    if(!L.on||Math.hypot(L.x-f.x,L.y-f.y)>=FLY.shoo)return false;
    events.push({type:'fly_shoo',x:f.x,y:f.y});
    this.flyAway(FLY.rest);
    return true;
  },

  flyAway(rest){
    const f=this.fly;
    f.spot=(f.spot+1)%this.level.fly.spots.length;f.calm=rest;this.cat.distract=0;
  },

  distracted(dt,events){
    const f=this.fly,cat=this.cat,P=cat.plat;
    if(!f)return false;
    if(this.shooFly(events))return false;
    const gap=Math.hypot(cat.x-f.x,cat.y-10-f.y);
    if(cat.distract<=0){
      if(f.calm>0||gap>=FLY.near)return false;
      cat.distract=FLY.hold;
      events.push({type:'fly_buzz',x:f.x,y:f.y});
    }
    cat.distract-=dt;
    cat.crouch=0;cat.amague=0;cat.plan=null;this.reach=true;this.amague=false;this.stillT=0;
    cat.goal=clamp(f.x,P.x+3,P.x+P.w-3);
    cat.face=f.x>cat.x?1:-1;
    if(gap<13){
      cat.swipe=.25;
      this.reward(events,'swat',f.x,f.y);
      this.flyAway(FLY.rest*2);
    }else if(cat.distract<=0)f.calm=FLY.rest;
    return true;
  },

  rugGoal(rug=this.cat.plat){
    if(rug?.kind!=='zoom')return null;
    const far=q=>Math.max(q.x-rug.x-rug.w,rug.x-q.x-q.w)>JUMP_X;
    return this.plats.find(q=>q.y<rug.y&&far(q)&&this.canReach(rug,q,{zoom:true}))??null;
  },

  needsZoom(){
    const P=this.cat.plat,T=this.target;
    return !!(this.laser.on&&T&&P.kind==='zoom'&&this.canReach(P,T,{zoom:true}));
  },

  runUp(){
    const cat=this.cat,P=cat.plat,left=P.x+3,right=P.x+P.w-3;
    if(cat.x<=left+2)cat.goal=right;
    else if(cat.x>=right-2)cat.goal=left;
    else cat.goal=cat.face>0?right:left;
  },

  dashStep(dt,events){
    const cat=this.cat;
    if(cat.plat.kind!=='zoom'){cat.dash=0;return;}
    if(Math.abs(cat.vx)<20){cat.dash=Math.max(0,cat.dash-25*dt);return;}
    cat.dash+=Math.abs(cat.vx)*dt;
    if(cat.dash<ZOOM.run)return;
    const fresh=cat.zoomT<=0;
    cat.zoomT=ZOOM.time;cat.dash=0;
    if(fresh)events.push({type:'zoomies',x:cat.x,y:cat.y-20});
  },

  cozy(){
    const P=this.cat.plat;
    return P?.kind==='blanket'&&(!this.laser.on||this.target===P);
  },

  knead(dt,events){
    const cat=this.cat,P=cat.plat;
    const ready=this.cozy()&&(P.reserve>0||hidesLoot(P))&&Math.abs(cat.vx)<20;
    if(this.cozy()&&P.reserve<=0)this.offT=0;
    cat.kneadT=ready?cat.kneadT+dt:0;
    const on=cat.kneadT>KNEAD.delay;
    if(on&&!cat.kneading)events.push({type:'knead',x:cat.x,y:cat.y-20});
    cat.kneading=on;
    if(!on){cat.healed=0;return;}
    if(hidesLoot(P)&&cat.kneadT>=LOOT.at)this.burstLoot(P,events);
    const gain=Math.min(P.reserve,KNEAD.rate*dt);
    P.reserve-=gain;this.stillT=0;this.offT=0;
    if(!this.demo)this.heal(gain,events);
  },

  heal(gain,events){
    const cat=this.cat,from=cat.healed,won=Math.min(gain,MAX_HP-this.hp);
    if(won<=0)return;
    this.hp+=won;cat.healed+=won;
    if(from===0||Math.floor(from/KNEAD.beat)<Math.floor(cat.healed/KNEAD.beat))events.push({type:'heal',x:cat.x-cat.face*14,y:cat.y-14,first:from===0});
  },

  burstLoot(p,events){
    p.treasureTaken=true;
    const x0=p.x+p.w/2,y0=p.y-5;
    this.loot={x0,y0,x:x0,y:y0,t:0,side:x0<W/2?1:-1};
    events.push({type:'loot_burst',x:x0,y:y0});
  },

  lootStep(dt,events){
    const o=this.loot,cat=this.cat;
    o.t+=dt;
    const k=Math.min(1,o.t/LOOT.time),arc=Math.sin(Math.PI*k);
    o.x=lerp(o.x0,cat.x,k)+o.side*LOOT.side*arc;
    o.y=lerp(o.y0,cat.y-12,k)-LOOT.rise*arc;
    if(k<1)return;
    this.loot=null;
    this.reward(events,'loot',cat.x,cat.y-22);
  },

  bedHop(){
    const cat=this.cat,P=cat.plat,L=this.laser;
    if(P.kind!=='bed'||cat.crouch>0||cat.land>0)return;
    if(this.reach&&this.target&&this.target!==P)return;
    const flight=2*BED.hop/G,to=L.on?clamp(L.x,P.x+6,P.x+P.w-6):cat.x;
    cat.vx=clamp((to-cat.x)/flight,-60,60);cat.vy=-BED.hop;
    cat.air=true;cat.plat=null;cat.goal=null;cat.plan=null;cat.run=false;
    cat.jump={to:P,from:P,hop:true};
    P.hitT=this.time;
  },

  nightAct(dt,events){
    const cat=this.cat;
    if(cat.air){cat.kneading=false;cat.kneadT=0;cat.healed=0;return;}
    this.dashStep(dt,events);
    this.knead(dt,events);
    this.bedHop();
  },

  unroll(it,events){
    it.state='used';
    it.unrolls.forEach((id,i)=>{this.plats.find(p=>p.id===id).timer=.25*(i+1);});
    events.push({type:'unroll',x:it.x,y:it.y-14});
  },

  racket(it,events){
    if(!this.level.noise||it.kind==='yarn')return;
    const p=this.muffler(it);
    if(p)p.humT=this.time;
    this.louder(NOISE.per*(p?VAC.muffle:1));
    events.push({type:'noise',x:it.x,y:-24,level:this.noise,muffled:!!p,amount:NOISE.per*(p?VAC.muffle:1)});
  },

  louder(amount){
    if(this.level.noise)this.noise=Math.min(NOISE.max,this.noise+amount);
  },

  wakeHuman(events){
    if(this.level.noise!=='lose'||this.noise<NOISE.max)return;
    this.status='lost';this.reason='noise';
    events.push({type:'lose',reason:this.reason});
  },
};
