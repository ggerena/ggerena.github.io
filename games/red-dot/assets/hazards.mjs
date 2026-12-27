// © Gery Gerena — https://ggerena.cl
import {BOX,ROOMBA,DOG,quakes} from './rules.mjs';
import {clamp} from './util.mjs';
import {NOISE} from './night.mjs';

function bounce(body,dt){
  body.x+=body.dir*body.speed*dt;
  if(body.x<body.min||body.x>body.max){body.x=clamp(body.x,body.min,body.max);body.dir=-body.dir;}
}

export function roombaAt({x,min,max,speed,dir},t){
  const span=max-min,u=((dir>0?x-min:2*span-x+min)+speed*t)%(2*span);
  return min+Math.min(u,2*span-u);
}

export const hazards={
  boxes(dt,events){
    for(const p of this.plats){
      if(p.state==='rest')continue;
      p.timer-=dt;
      if(p.timer>0)continue;
      if(p.state==='shake')this.collapse(p,events);
      else{p.state='rest';p.timer=0;p.changed=this.time;events.push({type:'respawn',x:p.x+p.w/2,y:p.y});}
    }
  },

  collapse(p,events){
    p.state='gone';p.timer=BOX.gone;p.changed=this.time;
    events.push({type:'collapse',x:p.x+p.w/2,y:p.y,kind:p.kind});
    const cat=this.cat;
    if(cat.air||cat.plat!==p)return;
    cat.air=true;cat.plat=null;cat.vy=0;cat.vx=0;cat.crouch=0;cat.plan=null;cat.goal=null;
    cat.jump={to:p,from:p,drop:true};
    events.push({type:'drop',x:cat.x,y:cat.y});
  },

  pets(dt,events){
    const R=this.roomba;
    if(R){
      const x0=R.x;
      bounce(R,dt);
      if(R.plat){R.plat.x=R.x-ROOMBA.w/2;R.plat.dx=R.x-x0;}
    }
    if(this.dog)this.dogStep(dt,events);
  },

  dogStep(dt,events){
    const D=this.dog;
    D.timer-=dt;
    if(D.state==='walk')this.dogWalk(dt,events);
    else if(D.timer<=0){
      if(D.state==='warn')this.bark(events);
      else{D.state='walk';D.timer=D.every;D.changed=this.time;}
    }
  },

  dogWalk(dt,events){
    const D=this.dog;
    bounce(D,dt);
    if(D.timer<=0){
      if(D.intro&&!D.introDone){
        D.introDone=true;D.state='demo';D.timer=DOG.bark;D.changed=this.time;
        events.push({type:'dog_demo',x:D.x,y:-18});
      }else{
        D.state='warn';D.timer=DOG.warn;D.changed=this.time;events.push({type:'dog_warn',x:D.x,y:-18});
      }
    }
  },

  bark(events){
    const D=this.dog;
    D.state='bark';D.timer=DOG.bark;D.changed=this.time;
    let n=0;
    for(const p of this.plats)if(p.state==='rest'&&quakes(this.level,p)){
      p.state='shake';p.shakeFor=p.timer=DOG.shake-p.y*DOG.wave;p.changed=this.time;n++;
    }
    this.louder(NOISE.bark);
    events.push({type:'dog_bark',x:D.x,y:-18,n,amount:NOISE.bark});
  },

  distract(it,events){
    const D=this.dog;
    if(!D||it.dog||Math.abs(it.x-D.x)>DOG.near)return;
    it.dog=true;
    D.state='stun';D.timer=DOG.stun;D.changed=this.time;
    this.stats.stuns++;
    events.push({type:'dog_stun',x:D.x,y:-20,kind:it.kind});
  },

  touchesRoomba(){
    const R=this.roomba,cat=this.cat;
    return !(!R||cat.air||cat.plat!==this.floor||cat.plan?.to===R.plat||this.time<this.safeUntil||Math.abs(cat.x-R.x)>ROOMBA.w/2+3);
  },

  touchesDog(){
    const D=this.dog,cat=this.cat;
    return !!D&&D.state!=='stun'&&D.state!=='demo'&&!cat.air&&cat.plat===this.floor&&this.time>=this.safeUntil&&Math.abs(cat.x-D.x)<=DOG.w/2+3;
  },

  bump(events){
    if(this.touchesRoomba())this.startle(this.roomba,ROOMBA,'roomba_hit',events);
    else if(this.touchesDog())this.startle(this.dog,DOG,'dog_hit',events);
  },

  startle(body,rule,type,events){
    const cat=this.cat,away=cat.x<body.x?-1:1;
    this.safeUntil=this.time+rule.safe;body.hitT=this.time;body.dir=-away;
    if(!this.demo)this.hp=Math.max(1,this.hp-rule.hit);
    cat.air=true;cat.plat=null;cat.vy=-rule.hop;cat.vx=away*50;cat.face=away;cat.crouch=0;cat.plan=null;cat.goal=null;
    cat.jump={to:this.floor,from:this.floor,drop:true,scare:true};
    this.stats.scares++;
    events.push({type,x:cat.x,y:cat.y-16,dmg:rule.hit});
  },
};
