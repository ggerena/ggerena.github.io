// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {G,MAX_HP,POINTS,ORNAMENTS} from './rules.mjs';
import {clamp,lerp} from './util.mjs';

const FLIT=.9;
export const withBox=it=>it.state==='rest'&&it.plat?.kind==='box'&&it.plat.state==='gone';

export const things={
  overlaps(it){
    const cat=this.cat;
    if(it.kind==='goal')return !cat.air&&cat.plat===it.plat&&it.state==='rest';
    return !(it.state!=='rest'||Math.abs(cat.x-it.x)>7||cat.y-it.y<-16||cat.y-it.y>2);
  },

  touch(events){
    for(const it of this.items){
      if(withBox(it)||!this.overlaps(it))continue;
      if(ORNAMENTS.has(it.kind))this.knock(it,events);
      else if(it.kind==='treat')this.eat(it,events);
      else if(it.kind==='roll')this.unroll(it,events);
      else if(it.kind==='goal'&&!this.demo)return this.flee(it,events)||this.win(it,events);
    }
  },

  knock(it,events){
    const face=this.cat.face||1;
    it.state='fall';it.vx=face*48;it.vy=-80;it.spin=face*(it.kind==='frame'?15:9);
    this.stats.knocks++;this.catchCount=0;
    events.push({type:'tip',x:it.x,y:it.y,kind:it.kind});
    this.reward(events,'knock',it.x,it.y-10);
    this.chaos(events,it);
  },

  dareStep(p,jump,events){
    const path=this.level.dare;
    if(!path||this.dare==='done')return;
    if(p===this.floor)this.dare='run';
    else if(!path.includes(p.id)||jump?.drop||jump?.missed)this.dare='off';
    else if(this.dare==='run'&&p.id===path.at(-1)){
      this.dare='done';
      this.reward(events,'dare',this.cat.x,p.y-26);
    }
  },

  eat(it,events){
    it.state='gone';this.stats.treats++;this.catchCount=0;
    this.reward(events,'treat',it.x,it.y-10);
  },

  flee(it,events){
    const next=this.level.flee?.[this.flights];
    if(!next)return false;
    this.flights++;
    Object.assign(it,{plat:this.plats.find(p=>p.id===next.on),x0:next.x,state:'flit',flyT:0,flyX:it.x,flyY:it.y});
    it.flyDir=Math.sign(it.plat.x+it.x0-it.x)||1;
    events.push({type:'flit',x:it.x,y:it.y-16});
    return true;
  },

  flit(it,dt){
    it.flyT+=dt;
    const k=Math.min(1,it.flyT/FLIT);
    it.x=lerp(it.flyX,it.plat.x+it.x0,k);
    it.y=lerp(it.flyY,it.plat.y,k)-22*Math.sin(Math.PI*k);
    if(k===1)it.state='rest';
  },

  win(it,events){
    const cat=this.cat;
    it.state='rest';it.endT=0;it.flyT=0;
    it.flyDir=Math.sign(it.x-cat.x)||cat.face||1;
    it.flyX=it.x;it.flyY=it.y;
    cat.face=it.flyDir;
    cat.vx=0;cat.vy=0;cat.run=false;cat.crouch=0;cat.swipe=0;cat.plan=null;cat.goal=null;cat.jump=null;cat.slip=0;cat.slipT=0;
    this.laser.on=false;
    this.reward(events,'goal',it.x,it.y-12);
    cat.happy=0;
    this.score+=Math.round(this.hp)*5;
    if(this.ornaments.length>0&&this.stats.knocks===0){
      this.stats.stealth=true;
      this.score+=POINTS.stealth;
      events.push({type:'stealth',x:it.x,y:it.y-20,pts:POINTS.stealth});
    }
    this.status='won';this.reason='win';
    events.push({type:'win'});
  },

  chaos(events,it){
    const list=this.ornaments;
    if(this.stats.chaos||list.length<3||list.some(o=>o.state==='rest'))return;
    this.stats.chaos=true;
    if(!this.demo){this.score+=POINTS.chaos;this.hp=Math.min(MAX_HP,this.hp+10);}
    events.push({type:'chaos',x:it.x,y:it.y-16,pts:POINTS.chaos,count:list.length});
  },

  fall(dt,events){
    for(const it of this.items){
      if(it.state==='roll')this.roll(it,dt,events);
      else if(it.state==='fall')this.tumble(it,dt,events);
      else if(it.state==='flit')this.flit(it,dt);
    }
  },

  roll(it,dt,events){
    it.vx-=Math.sign(it.vx)*Math.min(Math.abs(it.vx),40*dt);
    it.x+=it.vx*dt;it.angle+=it.vx/4*dt;
    if(it.x<3||it.x>W-3){it.x=clamp(it.x,3,W-3);it.vx*=-.6;}
    this.distract(it,events);
    if(Math.abs(it.vx)<3)this.shatter(it,events);
  },

  tumble(it,dt,events){
    it.vy+=G*dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.angle+=it.spin*dt;
    if(it.x<3||it.x>W-3){it.x=clamp(it.x,3,W-3);it.vx*=-.4;}
    if(it.y<0)return;
    it.y=0;
    this.distract(it,events);
    if(it.kind==='yarn')this.bounceYarn(it,events);
    else this.shatter(it,events);
  },

  bounceYarn(it,events){
    if(it.bounces<2&&it.vy>60){
      it.bounces++;it.vy=-it.vy*.45;it.vx=(it.vx||1)*1.1;it.spin*=-.8;
      events.push({type:'bounce',x:it.x,y:0,kind:it.kind,n:it.bounces});
    }else{
      it.state='roll';it.vy=0;it.vx=Math.sign(it.vx||1)*Math.max(26,Math.abs(it.vx));
      events.push({type:'bounce',x:it.x,y:0,kind:it.kind,n:it.bounces+1});
    }
  },

  shatter(it,events){
    it.state='broken';events.push({type:'crash',x:it.x,y:0,kind:it.kind});
    this.racket(it,events);
  },
};
