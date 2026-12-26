// © Gery Gerena — https://ggerena.cl
import {G,ROOMBA} from './rules.mjs';
import {clamp,lerp} from './util.mjs';

export const VAC={max:3,reach:10,suck:.16,heights:[0,52,80,112],steer:120,accel:520,hum:46,muffle:.4,floor:-12};
const midOf=p=>p.x+p.w/2;

export const vacuum={
  vacuumInit(){
    this.vacuums=this.plats.filter(p=>p.kind==='robot');
    if(this.roomba)this.vacuums.push(this.roomba.plat);
    for(const p of this.vacuums)Object.assign(p,{load:0,gulpT:-9,sneezeT:-9,humT:-9});
    this.humming=!!(this.level.night&&this.level.noise);
  },

  vacuumStep(dt,events){
    for(const it of this.items){
      if(it.state==='suck')this.inhale(it,dt,events);
      else{
        const p=this.vacuums.find(q=>this.swallows(q,it));
        if(p)Object.assign(it,{state:'suck',vac:p,suckT:0,fromX:it.x,fromY:it.y,vx:0,vy:0});
      }
    }
  },

  incoming(p){return this.items.filter(it=>it.state==='suck'&&it.vac===p).length;},

  swallows(p,it){
    const far=Math.abs(it.x-midOf(p));
    if(p.y>=VAC.floor){
      if(it.y<0||it.state!=='broken'&&it.state!=='roll'||far>p.w/2+VAC.reach)return false;
    }else if(it.state!=='fall'||it.vy<=0||it.y<p.y-4||it.y>p.y+12||far>p.w/2)return false;
    return p.load+this.incoming(p)<VAC.max;
  },

  inhale(it,dt,events){
    const p=it.vac;
    it.suckT+=dt;
    const k=Math.min(1,it.suckT/VAC.suck);
    it.x=lerp(it.fromX,midOf(p),k*k);it.y=lerp(it.fromY,p.y+4,k*k);
    if(k<1)return;
    it.state='gone';p.load++;p.gulpT=this.time;
    events.push({type:'gulp',x:midOf(p),y:p.y,load:p.load,full:p.load===VAC.max});
  },

  sneeze(p,events){
    const cat=this.cat,n=p.load,vy=Math.sqrt(2*G*VAC.heights[n]);
    p.load=0;p.sneezeT=this.time;
    this.safeUntil=Math.max(this.safeUntil,this.time+2*vy/G+ROOMBA.safe/2);
    Object.assign(cat,{air:true,plat:null,vy:-vy,land:0,crouch:0,plan:null,goal:null,run:false});
    cat.jump={to:p,from:p,drop:true,sneeze:true};
    this.reward(events,'sneeze',cat.x,p.y-26,n);
    events.push({type:'achoo',x:midOf(p),y:p.y,load:n});
  },

  steer(dt){
    const cat=this.cat,L=this.laser;
    if(!cat.jump?.sneeze||!L.on)return;
    const want=clamp((L.x-cat.x)*6,-VAC.steer,VAC.steer);
    cat.vx+=clamp(want-cat.vx,-VAC.accel*dt,VAC.accel*dt);
    if(Math.abs(cat.vx)>8)cat.face=cat.vx>0?1:-1;
  },

  muffler(it){
    if(!this.humming)return null;
    return this.vacuums.find(p=>Math.hypot(it.x-midOf(p),it.y-p.y)<=VAC.hum)??null;
  },
};
