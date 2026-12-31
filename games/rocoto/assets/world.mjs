import {Field,hills,rounded,path} from './field.mjs?v=36';
import {LEVELS} from './levels.mjs?v=40';
import {makeProps,watchProps} from './props.mjs?v=32';
import {makeQuirks,padPower,pollinate,tickleVents} from './quirks.mjs?v=32';

export {LEVELS};
export const GRAVITY=640, LEAN=.42, SOLID=.88, MOST=12, NEED=8, CHORUS=4;
export const radius=n=>10*n**.47;
const STEP=1/120, JUMP=335, TOP=560, BOOST=6, FAST=1.6, OPENING=[.2,.9,3];
export const chorusTier=n=>n>=NEED?2:n>=CHORUS?1:0;
export const within=({x,to,top=-Infinity,low=Infinity},b)=>b.x>=x&&b.x<=to&&b.y>=top&&b.y<=low;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fields=new Map();

const near=(b,item,r)=>Math.hypot(b.x-item.x,b.y-item.y)<b.r+r;

function buildNotes(level,field){
  const list=level.notes.flatMap(({x,to,step=26,lift=26,arc=0,from},group)=>{
    const count=Math.max(1,Math.round((to-x)/step)),base=k=>field.floor(x+(to-x)*k,from);
    return Array.from({length:count+1},(_,i)=>{
      const k=i/count,y=arc?base(0)*(1-k)+base(1)*k-lift-arc*4*k*(1-k):base(k)-lift;
      return {x:x+(to-x)*k,y,got:false,group,arc:arc>0};
    });
  });
  list.push(...(level.sky??[]).map(([x,y])=>({x,y,got:false})));
  return list;
}

function land(index){
  if(!fields.has(index)){
    const {size:[w,h],ground,solids=[],roofs=[],tubes=[],secrets=[]}=LEVELS[index],outer=new Field(w,h);
    outer.fill([...hills(ground),[w+300,h+300],[-300,h+300]]);
    for(const roof of roofs)outer.fill([...hills(roof),[roof.at(-1)[0],-300],[roof[0][0],-300]]);
    for(const solid of solids)outer.fill(rounded(solid));
    for(const tube of tubes)outer.carve(path(tube));
    const field=new Field(w,h,outer);
    for(const secret of secrets)field.carve(path(secret));
    fields.set(index,{outer,field});
  }
  return fields.get(index);
}

export class World{
  constructor(index){
    const level=LEVELS[index];
    Object.assign(this,{index,level,...land(index),time:0,status:'play',touched:false,spare:0,lean:0,boost:0,stall:0,events:[]});
    this.was={jump:false,merge:false};
    const at=([x,lift,from])=>[x,this.field.floor(x,from)-lift];
    this.fruits=level.fruits.map((spot,i)=>{const [x,y]=at(spot);return {id:i,x,y,kind:i%2,got:false};});
    this.notes=buildNotes(level,this.field);
    this.pals=level.pals.map(([x,from],i)=>({x,y:this.field.floor(x,from)-12,kind:i+(level.hue??0),got:false}));
    this.urchins=level.urchins.map(m=>({r:12.5,dir:1,dead:0,sneeze:0,phase:m.x*.01,...m,home:m.x,y:m.y??this.field.floor(m.x,m.from)-12.5,high:m.y,far:m.far??70}));
    this.pads=level.pads.map(([x,power,angle=0,from])=>({x,y:this.field.floor(x,from),power,angle,hit:0}));
    this.gates=(level.gates??[]).map(([x,from])=>({x,y:this.field.floor(x,from),tall:92,open:0,opening:false,near:false,chorus:0}));
    this.flags=level.flags.map(([x,from])=>({x,y:this.field.floor(x,from),on:false}));
    const {mushrooms,winds}=makeQuirks(level,this.field);
    this.pads.push(...mushrooms);
    this.winds=winds;
    this.goal={x:level.goal[0],y:this.field.floor(...level.goal)};
    Object.assign(this,makeProps(level,this.field));
    const [x,from]=level.start;
    this.home={x,y:this.field.floor(x,from)-12,count:1};
    this.ids=0;
    this.gather=null;
    this.grip=0;
    this.bodies=[this.body(this.home.x,this.home.y,1)];
    this.lead=this.bodies[0];
    if(level.escape)this.leap(level.escape);
    this.keep();
  }
  leap([x,y,vx,vy]){
    Object.assign(this.lead,{x,y,vx,vy,spin:vx/8});
    this.escaping=true;
  }
  body(x,y,n){return {id:this.ids++,x,y,vx:0,vy:0,n,r:radius(n),turn:0,spin:0,ground:9,nx:0,ny:-1,safe:0,fly:0,lost:0};}
  get count(){return this.bodies.reduce((sum,b)=>sum+b.n,0);}
  get notesGot(){return this.notes.filter(n=>n.got).length;}
  get palsGot(){return this.pals.filter(p=>p.got).length;}
  keep(){
    this.saved={count:this.count,got:[this.fruits,this.notes,this.pals].map(list=>list.map(item=>item.got)),dead:this.urchins.map(m=>m.dead)};
  }
  respawn(){
    [this.fruits,this.notes,this.pals].forEach((list,i)=>list.forEach((item,k)=>{item.got=this.saved.got[i][k];}));
    this.urchins.forEach((m,i)=>{m.dead=this.saved.dead[i];m.sneeze=0;});
    const n=Math.min(MOST,Math.max(this.saved.count,this.index?3:1)),b=this.body(this.home.x,this.home.y-radius(n),n);
    b.safe=1.5;
    this.bodies=[b];this.lead=b;this.gather=null;this.lean=0;this.boost=0;this.stall=0;this.status='play';
  }
  say(type,data={}){this.events.push({type,...data});}

  advance(dt,{tilt=0,jump=false,merge=false}={}){
    this.events=[];
    if(this.status==='won')return this.party(dt);
    if(this.status!=='play')return this.events;
    if(Math.abs(tilt)>.2)this.touched=true;
    if(jump&&!this.was.jump)this.grip=.14;
    if(merge&&!this.was.merge)this.toggle();
    this.was={jump,merge};
    this.spare=Math.min(.1,this.spare+dt);
    while(this.spare>=STEP&&this.status==='play'){this.spare-=STEP;this.step(STEP,clamp(tilt,-1,1),merge);}
    this.watchStall(dt);
    return this.events;
  }
  watchStall(dt){
    const hint=this.level.hints.find(h=>h.stall);
    if(hint)this.stall=clamp(this.stall+(within(hint,this.lead)?dt:-dt),0,hint.stall+1);
  }
  party(dt){
    this.cheer=(this.cheer??0)+dt;
    if(this.cheer>.5&&!this.danced&&this.count>1){
      this.danced=true;
      if(this.bodies.length===1)this.split();
    }
    for(const b of this.bodies){
      b.fly=0;
      if(b.ground<.1&&Math.sin(this.cheer*5+b.id*1.7)>.6){b.vy=-170-b.id%4*25;b.vx+=(this.goal.x-b.x)*.6;b.ground=9;}
    }
    this.gather=null;
    this.spare=Math.min(.1,this.spare+dt);
    while(this.spare>=STEP){this.spare-=STEP;this.step(STEP,0,false);}
    return this.events;
  }
  toggle(){
    if(this.bodies.length>1){
      if(this.gather)return;
      this.gather={time:0,rest:0,lead:this.lead,tight:false};
      this.say('sing',{count:this.bodies.length});
    }else this.split();
  }
  split(){
    const whole=this.bodies[0];
    if(whole.n<2){this.say('alone');return;}
    this.bodies=Array.from({length:whole.n},(_,i)=>{
      const far=Math.sqrt((i+.5)/whole.n)*Math.max(0,whole.r-8),a=i*2.4,b=this.body(whole.x+Math.cos(a)*far,whole.y+Math.sin(a)*far,1);
      Object.assign(b,{vx:whole.vx+Math.cos(a)*36,vy:whole.vy+Math.sin(a)*36-30,turn:whole.turn,safe:whole.safe});
      return b;
    });
    this.lead=this.bodies[0];
    this.say('split',{x:whole.x,y:whole.y,count:whole.n});
  }
  room(x,y,need){
    let best=this.field.at(x,y);
    for(let i=0;i<24&&best<need;i++){
      const [nx,ny]=this.field.normal(x,y);
      x+=nx*2;y+=ny*2;
      best=Math.max(best,this.field.at(x,y));
    }
    return best>=need;
  }
  absorb(lead,other){
    lead.n+=other.n;
    const mass=other.n/lead.n;
    lead.vx+=(other.vx-lead.vx)*mass*.6;lead.vy+=(other.vy-lead.vy)*mass*.6;
    lead.safe=Math.max(lead.safe,other.safe);
    this.bodies.splice(this.bodies.indexOf(other),1);
    const whole=this.bodies.length===1;
    this.say('join',{x:lead.x,y:lead.y,count:lead.n,whole});
    if(whole)pollinate(this,lead);
  }
  gathering(dt,held){
    const g=this.gather,{lead}=g;
    g.time+=dt;g.rest=held?0:g.rest+dt;
    if(!this.bodies.includes(lead)||this.bodies.length<2||g.rest>.7){this.gather=null;return;}
    lead.vx*=Math.exp(-3*dt);
    for(const b of [...this.bodies]){
      if(b===lead)continue;
      if(!this.pullBody(lead,b,g,dt,held))return;
    }
  }
  pullBody(lead,b,g,dt,held){
    const dx=lead.x-b.x,dy=lead.y-b.y,far=Math.hypot(dx,dy)||1;
    if(far<lead.r+b.r+7){
      if(!this.room(lead.x,lead.y,radius(lead.n+b.n)*SOLID)){
        if(!g.tight)this.say('tight');
        this.gather=null;
        return false;
      }
      this.absorb(lead,b);
      return true;
    }
    if(held&&g.time>.45&&far<900||far<150&&g.time>.35)b.fly=1;
    else if(far<150){b.vx+=dx/far*1500*dt;b.vy+=dy/far*1500*dt;}
    return true;
  }
  eat(b,fruit){
    fruit.got=true;
    const full=this.count>=MOST;
    if(!full){
      if(this.bodies.length===1&&this.room(b.x,b.y,radius(b.n+1)*SOLID))b.n++;
      else{
        const extra=this.body(b.x,b.y,1);
        Object.assign(extra,{vx:b.vx*.5,vy:b.vy-60});
        this.bodies.push(extra);
      }
    }
    this.say('fruit',{x:fruit.x,y:fruit.y,count:this.count,full,body:b,first:this.fruits.filter(f=>f.got).length===1});
  }
  hurt(b,urchin){
    const side=Math.sign(b.x-urchin.x)||1;
    b.n--;
    for(const other of this.bodies)other.safe=1.5;
    b.vx=side*200;b.vy=-190;
    this.say('hurt',{x:b.x,y:b.y,count:this.count});
    if(b.n)return;
    this.bodies.splice(this.bodies.indexOf(b),1);
    if(!this.bodies.length){this.status='down';this.reason='urchinTook';this.say('down');}
    else if(this.lead===b)this.lead=this.bodies[0];
  }
  push(b,nx,ny,gap,bounce){
    b.x+=nx*gap;b.y+=ny*gap;
    const into=b.vx*nx+b.vy*ny;
    if(into<0){
      const back=into<-130?bounce:0;
      b.vx-=nx*into*(1+back);b.vy-=ny*into*(1+back);
      if(into<-110)this.say('bump',{body:b,nx,ny,speed:-into});
    }
    if(ny<-.3){b.ground=0;b.nx=nx;b.ny=ny;}
  }
  solids(b){
    this.pushField(b);
    if(this.escaping&&!b.ground)this.landed(b);
    for(const gate of this.gates)this.pushGate(b,gate);
    for(const pad of this.pads)this.pushPad(b,pad);
    for(const aw of this.awnings)this.pushAwning(b,aw);
  }
  landed(b){
    this.escaping=false;
    this.say('landed',{body:b,x:b.x,y:b.y+b.r});
  }
  pushField(b){
    for(let i=0;i<3;i++){
      const gap=b.r*SOLID-this.field.at(b.x,b.y);
      if(gap<=0)break;
      const [nx,ny]=this.field.normal(b.x,b.y);
      this.push(b,nx,ny,gap,.16);
    }
  }
  pushGate(b,gate){
    if(gate.open>=.9)return;
    const top=gate.y-gate.tall*(1-gate.open),py=clamp(b.y,Math.min(top+14,gate.y),gate.y);
    const dx=b.x-gate.x,dy=b.y-py,far=Math.hypot(dx,dy)||1,gap=b.r*SOLID+14-far;
    if(gap>0)this.push(b,dx/far,dy/far,gap,0);
  }
  pushPad(b,pad){
    const ux=Math.sin(pad.angle),uy=-Math.cos(pad.angle),cx=pad.x+ux*9,cy=pad.y+uy*9;
    const along=clamp((b.x-cx)*-uy+(b.y-cy)*ux,-17,17),dx=b.x-(cx-uy*along),dy=b.y-(cy+ux*along);
    const far=Math.hypot(dx,dy)||1,gap=b.r*SOLID+9-far;
    if(gap<=0)return;
    const nx=dx/far,ny=dy/far,rise=b.vx*ux+b.vy*uy;
    if(nx*ux+ny*uy>0&&rise<60){
      const side=(b.vx*-uy+b.vy*ux)*.8,power=padPower(pad,b.n)*(this.grip>0?1.08:1);
      b.x+=nx*gap;b.y+=ny*gap;
      b.vx=ux*power-uy*side;b.vy=uy*power+ux*side;
      b.ground=9;pad.hit=.5;pad.light=b.n===1;
      this.say('boing',{pad,body:b});
    }else this.push(b,nx,ny,gap,0);
  }
  pushAwning(b,aw){
    const rx=b.x-aw.x0,ry=b.y-aw.y0,along=(rx*aw.dx+ry*aw.dy)/aw.len**2,d=rx*aw.nx+ry*aw.ny,gap=b.r*SOLID-d;
    if(along<0||along>1||d<0||gap<=0)return;
    b.x+=aw.nx*gap;b.y+=aw.ny*gap;
    const into=b.vx*aw.nx+b.vy*aw.ny;
    if(into<-110)return this.bounceAwning(b,aw,into);
    if(into<0){b.vx-=aw.nx*into;b.vy-=aw.ny*into;}
    b.ground=0;b.nx=aw.nx;b.ny=aw.ny;
  }
  bounceAwning(b,aw,into){
    const add=20-into*1.72;
    b.vx+=aw.nx*add;b.vy+=aw.ny*add;b.ground=9;
    aw.hit=.6;aw.kick=Math.min(1,-into/320);
    this.say('awning',{aw,body:b,speed:-into});
  }
  step(dt,tilt,held){
    this.time+=dt;
    this.boost=this.lead.x>this.goal.x-500?0:Math.max(0,this.boost-dt);
    this.lean+=(tilt-this.lean)*(1-Math.exp(-7*dt));
    const angle=this.lean*LEAN,gx=Math.sin(angle)*GRAVITY,gy=Math.cos(angle)*GRAVITY;
    if(this.gather)this.gathering(dt,held);
    for(const b of [...this.bodies])this.moveBody(b,dt,tilt,gx,gy);
    this.grip=Math.max(0,this.grip-dt);
    this.crowd();
    for(const b of this.bodies)if(!b.fly)this.solids(b);
    this.follow(dt);
    if(this.status==='play')this.things(dt);
  }
  moveBody(b,dt,tilt,gx,gy){
    b.safe=Math.max(0,b.safe-dt);
    const want=radius(b.n);
    if(b.r!==want){
      const next=b.r<want?Math.min(want,b.r+26*dt):Math.max(want,b.r-40*dt);
      if(next<b.r||this.field.at(b.x,b.y)>next*SOLID-2)b.r=next;
    }
    if(b.fly){this.flyBody(b,dt);return;}
    b.ground+=dt;
    b.vx+=gx*dt;b.vy+=gy*dt;
    this.applyWinds(b,dt);
    this.applyRoll(b,dt,tilt);
    b.turn+=b.spin*dt;
    this.tryJump(b);
    const speed=Math.hypot(b.vx,b.vy),top=this.boost?TOP*FAST:TOP;
    if(speed>top){b.vx*=top/speed;b.vy*=top/speed;}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
  }
  flyBody(b,dt){
    const dx=this.lead.x-b.x,dy=this.lead.y-this.lead.r-b.y,far=Math.hypot(dx,dy)||1,speed=Math.min(620,320+far);
    b.vx=dx/far*speed;b.vy=dy/far*speed;b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b===this.lead||(far<30&&!this.gather)){b.fly=0;b.vx=this.lead.vx;b.vy=-80;}
  }
  applyWinds(b,dt){
    for(const wind of this.winds){
      if(!wind.awake||b.x<=wind.x||b.x>=wind.x+wind.w||b.y<=wind.y||b.y>=wind.y+wind.h)continue;
      if(b.vy>-250)b.vy-=1500*dt*Math.min(1,(b.y-wind.y)/50+.2);
      if(wind.push)b.vx+=wind.push*dt;
      b.vx*=Math.exp(-1.2*dt);
      if(!b.windy||this.time-b.windy>1)this.say('wind',{body:b});
      b.windy=this.time;
    }
  }
  applyRoll(b,dt,tilt){
    if(b.ground<.05){
      const tx=-b.ny,ty=b.nx,speed=b.vx*tx+b.vy*ty,kept=speed*Math.exp(-(Math.abs(tilt)>.1?1.5:1.9)*dt)+tilt*(this.boost?800:150)*dt;
      b.vx+=tx*(kept-speed);b.vy+=ty*(kept-speed);
      b.spin=kept/b.r;
      return;
    }
    b.vx*=Math.exp(-.75*dt);
    b.spin*=Math.exp(-.8*dt);
  }
  tryJump(b){
    if(this.grip<=0||b.ground>=.11)return;
    const nx=b.nx*.45,ny=b.ny*.45-.55,size=Math.hypot(nx,ny),rise=b.vx*nx/size+b.vy*ny/size;
    const add=Math.max(0,JUMP-Math.max(0,rise)*.6);
    b.vx+=nx/size*add;b.vy+=ny/size*add;b.ground=9;
    this.say('jump',{body:b,nx:nx/size,ny:ny/size});
  }
  crowd(){
    const {bodies}=this;
    for(let i=0;i<bodies.length;i++)for(let k=i+1;k<bodies.length;k++)this.separate(bodies[i],bodies[k]);
  }
  separate(a,b){
    if(a.fly||b.fly)return;
    const dx=b.x-a.x,dy=b.y-a.y,far=Math.hypot(dx,dy)||.01,gap=(a.r+b.r)*.9-far;
    if(gap<=0)return;
    const nx=far>.02?dx/far:Math.cos(b.id),ny=far>.02?dy/far:Math.sin(b.id),share=b.n/(a.n+b.n),move=Math.min(gap,1.2);
    a.x-=nx*move*share;a.y-=ny*move*share;b.x+=nx*move*(1-share);b.y+=ny*move*(1-share);
    const into=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(into<0){
      a.vx+=nx*into*share;a.vy+=ny*into*share;b.vx-=nx*into*(1-share);b.vy-=ny*into*(1-share);
    }
    if(ny>.4&&b.ground<.1)a.ground=Math.min(a.ground,.06);
    if(ny<-.4&&a.ground<.1)b.ground=Math.min(b.ground,.06);
  }
  follow(dt){
    const {bodies}=this;
    if(!this.gather&&bodies.length>1)this.updateLead(bodies,dt);
    else if(!bodies.includes(this.lead))this.lead=bodies[0];
    for(const b of bodies)if(!b.fly&&(b.y>this.level.size[1]+60||buried(this,b)))this.rescue(b);
  }
  updateLead(bodies,dt){
    const mx=bodies.reduce((s,b)=>s+b.x,0)/bodies.length,my=bodies.reduce((s,b)=>s+b.y,0)/bodies.length;
    const score=b=>Math.hypot(b.x-mx,b.y-my)+(b.fly?1e4:0);
    const best=bodies.reduce((a,b)=>score(b)<score(a)?b:a);
    if(this.lead.fly||!bodies.includes(this.lead)||score(best)<score(this.lead)-30)this.lead=best;
    for(const b of bodies){
      b.lost=Math.hypot(b.x-this.lead.x,b.y-this.lead.y)>380?b.lost+dt:0;
      if(b.lost>1.2&&b!==this.lead){b.fly=1;b.lost=0;}
    }
  }
  rescue(b){
    const home=this.lead===b;
    Object.assign(b,{x:home?this.home.x:this.lead.x,y:home?this.home.y:this.lead.y-20,vx:0,vy:0});
  }
  things(dt){
    this.moveUrchins(dt);
    for(const b of [...this.bodies]){
      this.collectFor(b);
      if(this.status!=='play')return;
    }
    for(const pad of this.pads)pad.hit=Math.max(0,pad.hit-dt);
    this.updateGates(dt);
    tickleVents(this);
    watchProps(this,dt);
    this.checkGoal();
  }
  moveUrchins(dt){
    for(const m of this.urchins){
      if(m.dead){m.dead+=dt;continue;}
      if(m.sneeze>0){m.sneeze=Math.max(0,m.sneeze-dt);continue;}
      if(m.high!==undefined){
        m.phase+=dt;
        m.x=m.home+Math.sin(m.phase*.9)*m.far;m.y=m.high+Math.sin(m.phase*1.7)*16;
        continue;
      }
      m.x+=m.dir*30*dt;
      if(Math.abs(m.x-m.home)>m.far)m.dir=Math.sign(m.home-m.x);
      for(let i=0;i<3;i++)m.y+=this.field.at(m.x,m.y)-m.r;
    }
  }
  collectFor(b){
    for(const note of this.notes)if(!note.got&&near(b,note,9))this.takeNote(note);
    if(b.fly)return;
    for(const fruit of this.fruits)if(!fruit.got&&near(b,fruit,8))this.eat(b,fruit);
    for(const pal of this.pals)if(!pal.got&&near(b,pal,10)){pal.got=true;this.say('pal',{x:pal.x,y:pal.y,kind:pal.kind,count:this.palsGot});}
    for(const flag of this.flags)this.touchFlag(b,flag);
    for(const m of this.urchins)if(this.touchUrchin(b,m))break;
  }
  takeNote(note){
    note.got=true;
    this.say('note',{x:note.x,y:note.y});
    if(note.arc&&this.notes.every(n=>n.group!==note.group||n.got))this.say('arc',{x:note.x,y:note.y});
  }
  touchFlag(b,flag){
    if(flag.on||Math.abs(b.x-flag.x)>=16||Math.abs(b.y-flag.y+20)>=70)return;
    flag.on=true;
    this.home={x:flag.x,y:flag.y-14};
    this.keep();
    this.say('flag',{flag});
  }
  touchUrchin(b,m){
    if(m.dead||!near(b,m,m.r*.8))return false;
    const dx=m.x-b.x,dy=m.y-b.y,far=Math.hypot(dx,dy)||1,drive=(b.vx*dx+b.vy*dy)/far;
    const above=dy>.42*far&&(b.vy>20||b.ground>.12&&b.vy>-40);
    if(above||m.sneeze>0||drive>185&&b.n>1){
      m.dead=.001;
      if(above)b.vy=-Math.max(230,Math.min(330,Math.abs(b.vy)*.8));
      this.say('squash',{x:m.x,y:m.y,body:b,above});
      return false;
    }
    if(!b.safe){this.hurt(b,m);return true;}
    return false;
  }
  updateGates(dt){
    for(const gate of this.gates){
      const close=this.bodies.filter(b=>Math.hypot(b.x-gate.x,b.y-gate.y+40)<130);
      gate.near=close.length>0&&!gate.opening;
      if(gate.near&&this.bodies.length===1){gate.opening=true;gate.chorus=this.count;this.boost=chorusTier(this.count)*BOOST;this.say('gate',{gate,count:this.count});}
      if(gate.opening)gate.open=Math.min(1,gate.open+dt*OPENING[chorusTier(gate.chorus)]);
    }
  }
  checkGoal(){
    if(this.bodies.some(b=>!b.fly&&Math.abs(b.x-this.goal.x)<30&&b.y>this.goal.y-95&&b.y<this.goal.y+10)){
      this.status='won';
      this.say('goal');
    }
  }
  result(){
    const total=this.count,notes=this.notesGot,pals=this.palsGot,need=Math.ceil(this.notes.length*.6);
    const goals=[
      {ok:true,key:'goalReach'},
      {ok:total>=NEED,key:'goalCount',vars:{total,most:MOST,need:NEED}},
      {ok:pals===this.pals.length&&notes>=need,key:this.pals.length>1?'goalPals':'goalPal',vars:{pals,all:this.pals.length,notes,allNotes:this.notes.length,need}},
    ];
    return {total,notes,pals,goals,stars:goals.filter(g=>g.ok).length};
  }
}
function buried({field},b){return field.at(b.x,b.y)<-b.r*1.5;}
