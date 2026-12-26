// © Gery Gerena — https://ggerena.cl
import {G,RUN,ACCEL,SLIP,BOX,FALL} from './rules.mjs';
import {clamp} from './util.mjs';
import {ZOOM} from './night.mjs';

export const feet={
  ground(dt,events){
    const cat=this.cat,P=cat.plat;
    if(cat.goal!==null)this.walk(dt);
    else this.brake(dt);
    if(P.kind==='slip'&&this.slide(P,dt,events))return;
    const x=clamp(cat.x,P.x+1,P.x+P.w-1);
    if(x!==cat.x){cat.x=x;cat.vx=0;}
    cat.y=P.y;cat.run=cat.goal!==null||Math.abs(cat.vx)>10;
  },

  walk(dt){
    const cat=this.cat,d=cat.goal-cat.x,fast=cat.zoomT>0,accel=fast?ACCEL*2:ACCEL;
    const want=Math.sign(d)*Math.min(fast?ZOOM.speed:RUN,Math.sqrt(2*accel*Math.abs(d))+4);
    cat.vx+=clamp(want-cat.vx,-accel*dt,accel*dt);
    cat.face=d>0?1:-1;
    const step=cat.vx*dt;
    cat.x=step*d>0&&Math.abs(step)>=Math.abs(d)?cat.goal:cat.x+step;
  },

  brake(dt){
    const cat=this.cat,L=this.laser;
    cat.vx-=Math.sign(cat.vx)*Math.min(Math.abs(cat.vx),ACCEL*dt);
    cat.x+=cat.vx*dt;
    if(L.on&&cat.crouch<=0&&Math.abs(cat.vx)<20&&Math.abs(L.x-cat.x)>3)cat.face=L.x>cat.x?1:-1;
  },

  catches(p,y0){
    const cat=this.cat,J=cat.jump;
    if(p.state==='gone'||J.slip&&p===J.from||J.sneeze&&!this.shutterAllows(p))return false;
    if(!(p.y>=y0-.01&&p.y<=cat.y&&cat.x>=p.x-2&&cat.x<=p.x+p.w+2))return false;
    return J.drop||J.to.state==='gone'||p===J.to||p.kind==='floor'||p.kind==='roomba'||y0>J.to.y+2;
  },

  landingPlat(y0){
    const R=this.roomba?.plat,hits=this.plats.filter(p=>this.catches(p,y0));
    if(R&&this.catches(R,y0))hits.push(R);
    return hits.sort((a,b)=>a.y-b.y)[0]??(this.cat.y>0?this.floor:null);
  },

  noteMiss(p,events){
    const cat=this.cat,J=cat.jump;
    if(!this.level.risky||p===J.to||p?.kind==='roomba'||J.drop||J.pounce||J.missed||cat.y<=J.to.y+2)return;
    J.missed=true;events.push({type:'drop',x:cat.x,y:cat.y,miss:true,short:J.short});
  },

  landOn(p,events){
    const cat=this.cat,jump=cat.jump,sneezed=jump?.sneeze;
    cat.air=false;cat.plat=p;cat.y=p.y;cat.hit=cat.vy;cat.land=.18;cat.vx=clamp(cat.vx*.25,-25,25);cat.vy=0;cat.jump=null;
    cat.slip=0;cat.slipT=0;cat.slid=false;cat.ambushT=0;
    events.push({type:'land',x:cat.x,y:p.y,vy:cat.hit,kind:p.kind});
    this.press(p,events);
    if(!p.visited){p.visited=true;this.catchCount=0;this.stats.shelves++;this.reward(events,'shelf',cat.x,p.y-12);}
    this.dareStep(p,jump,events);
    if(!sneezed)this.fallDamage(p,events);
    if(p.load&&this.status==='play')this.sneeze(p,events);
  },

  fallDamage(p,events){
    const cat=this.cat,dmg=FALL.soft[p.kind]??FALL.dmg;
    if(this.demo||!dmg||cat.hit*cat.hit<2*G*FALL.height)return;
    this.hp-=dmg;
    events.push({type:'fall_hit',x:cat.x,y:p.y-16,dmg});
    if(this.hp>0)return;
    this.hp=0;this.reason='fall';this.status='lost';events.push({type:'lose',reason:'fall'});
  },

  press(p,events){
    if(p.kind==='cushion'||p.kind==='bed')p.hitT=this.time;
    if(p.kind==='box'&&p.state==='rest'){p.state='shake';p.timer=BOX.shake;p.changed=this.time;events.push({type:'creak',x:this.cat.x,y:p.y});}
  },

  slide(P,dt,events){
    const cat=this.cat,d=P.dir??(cat.x<P.x+P.w/2?-1:1);
    cat.slipT+=dt;
    if(cat.slipT<SLIP.delay)return false;
    cat.slip+=clamp((cat.goal===null?SLIP.max:SLIP.walk)-cat.slip,-SLIP.acc*3*dt,SLIP.acc*dt);
    cat.x+=d*cat.slip*dt;
    if(!cat.slid){cat.slid=true;events.push({type:'slip',x:cat.x,y:P.y});}
    if(cat.x>=P.x+1&&cat.x<=P.x+P.w-1)return false;
    this.slipOff(P,d,events);
    return true;
  },

  slipOff(P,d,events){
    const cat=this.cat;
    cat.x+=d*3;cat.air=true;cat.plat=null;cat.vy=0;cat.vx=d*Math.max(20,cat.slip);cat.crouch=0;cat.plan=null;cat.goal=null;cat.run=false;
    cat.jump={to:P,from:P,drop:true,slip:true};
    cat.slip=0;cat.slipT=0;cat.slid=false;
    this.stats.slips++;
    events.push({type:'slip_fall',x:cat.x,y:P.y},{type:'drop',x:cat.x,y:P.y});
  },
};
