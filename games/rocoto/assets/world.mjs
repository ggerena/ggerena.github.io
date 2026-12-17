import {Field,hills,rounded,path} from './field.mjs?v=2';
import {LEVELS} from './levels.mjs?v=2';

export {LEVELS};
export const GRAVITY=640, LEAN=.42, SOLID=.88, MOST=12, NEED=8;
export const radius=n=>10*n**.47;
const STEP=1/120, JUMP=335, TOP=560;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fields=new Map();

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
    Object.assign(this,{index,level,...land(index),time:0,status:'play',touched:false,spare:0,lean:0,events:[]});
    this.was={jump:false,merge:false};
    const at=([x,lift,from])=>[x,this.field.floor(x,from)-lift];
    this.fruits=level.fruits.map((spot,i)=>{const [x,y]=at(spot);return {id:i,x,y,kind:i%2,got:false};});
    this.notes=level.notes.flatMap(({x,to,step=26,lift=26,arc=0,from})=>{
      const count=Math.max(1,Math.round((to-x)/step)),base=k=>this.field.floor(x+(to-x)*k,from);
      return Array.from({length:count+1},(_,i)=>{
        const k=i/count,y=arc?base(0)*(1-k)+base(1)*k-lift-arc*4*k*(1-k):base(k)-lift;
        return {x:x+(to-x)*k,y,got:false};
      });
    });
    this.notes.push(...(level.sky??[]).map(([x,y])=>({x,y,got:false})));
    this.pals=level.pals.map(([x,from],i)=>({x,y:this.field.floor(x,from)-12,kind:i+(level.hue??0),got:false}));
    this.mojas=level.mojas.map(m=>({r:12.5,dir:1,dead:0,phase:m.x*.01,...m,home:m.x,y:m.y??this.field.floor(m.x,m.from)-12.5,high:m.y,far:m.far??70}));
    this.pads=level.pads.map(([x,power,angle=0,from])=>({x,y:this.field.floor(x,from),power,angle,hit:0}));
    this.gates=(level.gates??[]).map(([x,from])=>({x,y:this.field.floor(x,from),tall:92,open:0,opening:false,near:false}));
    this.flags=level.flags.map(([x,from])=>({x,y:this.field.floor(x,from),on:false}));
    this.winds=level.winds??[];
    this.goal={x:level.goal[0],y:this.field.floor(...level.goal)};
    const [x,from]=level.start;
    this.home={x,y:this.field.floor(x,from)-12,count:1};
    this.ids=0;
    this.gather=null;
    this.grip=0;
    this.bodies=[this.body(this.home.x,this.home.y,1)];
    this.lead=this.bodies[0];
    this.keep();
  }
  body(x,y,n){return {id:this.ids++,x,y,vx:0,vy:0,n,r:radius(n),turn:0,spin:0,ground:9,nx:0,ny:-1,safe:0,fly:0,lost:0};}
  get count(){return this.bodies.reduce((sum,b)=>sum+b.n,0);}
  get notesGot(){return this.notes.filter(n=>n.got).length;}
  get palsGot(){return this.pals.filter(p=>p.got).length;}
  keep(){
    this.saved={count:this.count,got:[this.fruits,this.notes,this.pals].map(list=>list.map(item=>item.got)),dead:this.mojas.map(m=>m.dead)};
  }
  respawn(){
    [this.fruits,this.notes,this.pals].forEach((list,i)=>list.forEach((item,k)=>{item.got=this.saved.got[i][k];}));
    this.mojas.forEach((m,i)=>{m.dead=this.saved.dead[i];});
    const n=Math.min(MOST,Math.max(this.saved.count,this.index?3:1)),b=this.body(this.home.x,this.home.y-radius(n),n);
    b.safe=1.5;
    this.bodies=[b];this.lead=b;this.gather=null;this.lean=0;this.status='play';
  }
  say(type,data={}){this.events.push({type,...data});}

  advance(dt,{tilt=0,jump=false,merge=false}={}){
    this.events=[];
    if(this.status==='won')return this.party(dt);
    if(this.status!=='play')return this.events;
    if(tilt||jump||merge)this.touched=true;
    if(jump&&!this.was.jump)this.grip=.14;
    if(merge&&!this.was.merge)this.toggle();
    this.was={jump,merge};
    this.spare=Math.min(.1,this.spare+dt);
    while(this.spare>=STEP&&this.status==='play'){this.spare-=STEP;this.step(STEP,clamp(tilt,-1,1),merge);}
    return this.events;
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
    this.say('join',{x:lead.x,y:lead.y,count:lead.n,whole:this.bodies.length===1});
  }
  gathering(dt,held){
    const g=this.gather,{lead}=g;
    g.time+=dt;g.rest=held?0:g.rest+dt;
    if(!this.bodies.includes(lead)||this.bodies.length<2||g.rest>.7){this.gather=null;return;}
    const slow=Math.exp(-3*dt);
    lead.vx*=slow;
    for(const b of [...this.bodies]){
      if(b===lead)continue;
      const dx=lead.x-b.x,dy=lead.y-b.y,far=Math.hypot(dx,dy)||1;
      if(far<lead.r+b.r+7){
        if(!this.room(lead.x,lead.y,radius(lead.n+b.n)*SOLID)){
          if(!g.tight)this.say('tight');
          this.gather=null;
          return;
        }
        this.absorb(lead,b);
      }else if(held&&g.time>.45&&far<900||far<150&&g.time>.35)b.fly=1;
      else if(far<150){b.vx+=dx/far*1500*dt;b.vy+=dy/far*1500*dt;}
    }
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
    this.say('fruit',{x:fruit.x,y:fruit.y,count:this.count,full,body:b});
  }
  hurt(b,moja){
    const side=Math.sign(b.x-moja.x)||1;
    b.n--;
    for(const other of this.bodies)other.safe=1.5;
    b.vx=side*200;b.vy=-190;
    this.say('hurt',{x:b.x,y:b.y,count:this.count});
    if(b.n)return;
    this.bodies.splice(this.bodies.indexOf(b),1);
    if(!this.bodies.length){this.status='down';this.reason='Un Moja se llevó a tu última bolita';this.say('down');}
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
    for(let i=0;i<3;i++){
      const size=b.r*SOLID,gap=size-this.field.at(b.x,b.y);
      if(gap<=0)break;
      const [nx,ny]=this.field.normal(b.x,b.y);
      this.push(b,nx,ny,gap,.16);
    }
    for(const gate of this.gates){
      const top=gate.y-gate.tall*(1-gate.open),py=clamp(b.y,Math.min(top+14,gate.y),gate.y),dx=b.x-gate.x,dy=b.y-py,far=Math.hypot(dx,dy)||1;
      const gap=b.r*SOLID+14-far;
      if(gate.open<.9&&gap>0)this.push(b,dx/far,dy/far,gap,0);
    }
    for(const pad of this.pads){
      const ux=Math.sin(pad.angle),uy=-Math.cos(pad.angle),cx=pad.x+ux*9,cy=pad.y+uy*9;
      const along=clamp((b.x-cx)*-uy+(b.y-cy)*ux,-17,17),dx=b.x-(cx-uy*along),dy=b.y-(cy+ux*along),far=Math.hypot(dx,dy)||1,gap=b.r*SOLID+9-far;
      if(gap<=0)continue;
      const nx=dx/far,ny=dy/far,rise=b.vx*ux+b.vy*uy;
      if(nx*ux+ny*uy>0&&rise<60){
        const side=(b.vx*-uy+b.vy*ux)*.8,power=pad.power*(this.grip>0?1.08:1);
        b.x+=nx*gap;b.y+=ny*gap;
        b.vx=ux*power-uy*side;b.vy=uy*power+ux*side;
        b.ground=9;pad.hit=.5;
        this.say('boing',{pad,body:b});
      }else this.push(b,nx,ny,gap,0);
    }
  }
  step(dt,tilt,held){
    const {bodies,field}=this;
    this.time+=dt;
    this.lean+=(tilt-this.lean)*(1-Math.exp(-7*dt));
    const angle=this.lean*LEAN,gx=Math.sin(angle)*GRAVITY,gy=Math.cos(angle)*GRAVITY;
    if(this.gather)this.gathering(dt,held);
    for(const b of [...this.bodies]){
      b.safe=Math.max(0,b.safe-dt);
      const want=radius(b.n);
      if(b.r!==want){
        const next=b.r<want?Math.min(want,b.r+26*dt):Math.max(want,b.r-40*dt);
        if(next<b.r||field.at(b.x,b.y)>next*SOLID-2)b.r=next;
      }
      if(b.fly){
        const dx=this.lead.x-b.x,dy=this.lead.y-this.lead.r-b.y,far=Math.hypot(dx,dy)||1,speed=Math.min(620,320+far);
        b.vx=dx/far*speed;b.vy=dy/far*speed;b.x+=b.vx*dt;b.y+=b.vy*dt;
        if(b===this.lead||(far<30&&!this.gather)){b.fly=0;b.vx=this.lead.vx;b.vy=-80;}
        continue;
      }
      b.ground+=dt;
      b.vx+=gx*dt;b.vy+=gy*dt;
      for(const wind of this.winds)if(b.x>wind.x&&b.x<wind.x+wind.w&&b.y>wind.y&&b.y<wind.y+wind.h){
        if(b.vy>-250)b.vy-=1500*dt*Math.min(1,(b.y-wind.y)/50+.2);
        if(wind.push)b.vx+=wind.push*dt;
        b.vx*=Math.exp(-1.2*dt);
        if(!b.windy||this.time-b.windy>1)this.say('wind',{body:b});
        b.windy=this.time;
      }
      if(b.ground<.05){
        const tx=-b.ny,ty=b.nx,speed=b.vx*tx+b.vy*ty,kept=speed*Math.exp(-(Math.abs(tilt)>.1?1.5:1.9)*dt)+tilt*150*dt;
        b.vx+=tx*(kept-speed);b.vy+=ty*(kept-speed);
        b.spin=kept/b.r;
      }else{
        b.vx*=Math.exp(-.75*dt);
        b.spin*=Math.exp(-.8*dt);
      }
      b.turn+=b.spin*dt;
      if(this.grip>0&&b.ground<.11){
        const nx=b.nx*.45,ny=b.ny*.45-.55,size=Math.hypot(nx,ny),rise=b.vx*nx/size+b.vy*ny/size;
        const add=Math.max(0,JUMP-Math.max(0,rise)*.6);
        b.vx+=nx/size*add;b.vy+=ny/size*add;b.ground=9;
        this.say('jump',{body:b,nx:nx/size,ny:ny/size});
      }
      const speed=Math.hypot(b.vx,b.vy);
      if(speed>TOP){b.vx*=TOP/speed;b.vy*=TOP/speed;}
      b.x+=b.vx*dt;b.y+=b.vy*dt;
    }
    this.grip=Math.max(0,this.grip-dt);
    this.crowd();
    for(const b of this.bodies)if(!b.fly)this.solids(b);
    this.follow(dt);
    if(this.status==='play')this.things(dt);
  }
  crowd(){
    const {bodies}=this;
    for(let i=0;i<bodies.length;i++)for(let k=i+1;k<bodies.length;k++){
      const a=bodies[i],b=bodies[k];
      if(a.fly||b.fly)continue;
      const dx=b.x-a.x,dy=b.y-a.y,far=Math.hypot(dx,dy)||.01,gap=(a.r+b.r)*.9-far;
      if(gap<=0)continue;
      const nx=far>.02?dx/far:Math.cos(b.id),ny=far>.02?dy/far:Math.sin(b.id),share=b.n/(a.n+b.n),move=Math.min(gap,1.2);
      a.x-=nx*move*share;a.y-=ny*move*share;b.x+=nx*move*(1-share);b.y+=ny*move*(1-share);
      const into=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(into<0){
        a.vx+=nx*into*share;a.vy+=ny*into*share;b.vx-=nx*into*(1-share);b.vy-=ny*into*(1-share);
      }
      if(ny>.4&&b.ground<.1)a.ground=Math.min(a.ground,.06);
      if(ny<-.4&&a.ground<.1)b.ground=Math.min(b.ground,.06);
    }
  }
  follow(dt){
    const {bodies}=this;
    if(!this.gather&&bodies.length>1){
      const mx=bodies.reduce((s,b)=>s+b.x,0)/bodies.length,my=bodies.reduce((s,b)=>s+b.y,0)/bodies.length;
      const score=b=>Math.hypot(b.x-mx,b.y-my)+(b.fly?1e4:0);
      const best=bodies.reduce((a,b)=>score(b)<score(a)?b:a);
      if(this.lead.fly||!bodies.includes(this.lead)||score(best)<score(this.lead)-30)this.lead=best;
      for(const b of bodies){
        b.lost=Math.hypot(b.x-this.lead.x,b.y-this.lead.y)>380?b.lost+dt:0;
        if(b.lost>1.2&&b!==this.lead){b.fly=1;b.lost=0;}
      }
    }else if(!bodies.includes(this.lead))this.lead=bodies[0];
    for(const b of bodies)if(!b.fly&&(b.y>this.level.size[1]+60||buried(this,b)))Object.assign(b,{x:this.lead===b?this.home.x:this.lead.x,y:this.lead===b?this.home.y:this.lead.y-20,vx:0,vy:0});
  }
  things(dt){
    const near=(b,item,r)=>Math.hypot(b.x-item.x,b.y-item.y)<b.r+r;
    for(const m of this.mojas){
      if(m.dead){m.dead+=dt;continue;}
      if(m.high!==undefined){
        m.phase+=dt;
        m.x=m.home+Math.sin(m.phase*.9)*m.far;m.y=m.high+Math.sin(m.phase*1.7)*16;
      }else{
        m.x+=m.dir*30*dt;
        if(Math.abs(m.x-m.home)>m.far)m.dir=Math.sign(m.home-m.x);
        for(let i=0;i<3;i++)m.y+=this.field.at(m.x,m.y)-m.r;
      }
    }
    for(const b of [...this.bodies]){
      for(const note of this.notes)if(!note.got&&near(b,note,9)){note.got=true;this.say('note',{x:note.x,y:note.y});}
      if(b.fly)continue;
      for(const fruit of this.fruits)if(!fruit.got&&near(b,fruit,8))this.eat(b,fruit);
      for(const pal of this.pals)if(!pal.got&&near(b,pal,10)){pal.got=true;this.say('pal',{x:pal.x,y:pal.y,kind:pal.kind,count:this.palsGot});}
      for(const flag of this.flags)if(!flag.on&&Math.abs(b.x-flag.x)<16&&Math.abs(b.y-flag.y+20)<70){
        flag.on=true;
        this.home={x:flag.x,y:flag.y-14};
        this.keep();
        this.say('flag',{flag});
      }
      for(const m of this.mojas){
        if(m.dead||!near(b,m,m.r*.8))continue;
        const dx=m.x-b.x,dy=m.y-b.y,far=Math.hypot(dx,dy)||1,drive=(b.vx*dx+b.vy*dy)/far;
        const above=dy>.42*far&&(b.vy>20||b.ground>.12&&b.vy>-40);
        if(above||drive>185&&b.n>1){
          m.dead=.001;
          if(above)b.vy=-Math.max(230,Math.min(330,Math.abs(b.vy)*.8));
          this.say('squash',{x:m.x,y:m.y,body:b,above});
        }else if(!b.safe){this.hurt(b,m);break;}
      }
      if(this.status!=='play')return;
    }
    for(const pad of this.pads)pad.hit=Math.max(0,pad.hit-dt);
    for(const gate of this.gates){
      const close=this.bodies.filter(b=>Math.hypot(b.x-gate.x,b.y-gate.y+40)<130);
      gate.near=close.length>0&&!gate.opening;
      if(gate.near&&this.bodies.length===1){gate.opening=true;this.say('gate',{gate});}
      if(gate.opening)gate.open=Math.min(1,gate.open+dt*1.6);
    }
    if(this.bodies.some(b=>!b.fly&&Math.abs(b.x-this.goal.x)<30&&b.y>this.goal.y-95&&b.y<this.goal.y+10)){
      this.status='won';
      this.say('goal');
    }
  }
  result(){
    const total=this.count,notes=this.notesGot,pals=this.palsGot,need=Math.ceil(this.notes.length*.6);
    const goals=[
      {ok:true,text:'Llegaste a la meta'},
      {ok:total>=NEED,text:`${total} de ${MOST} rocotos (pide ${NEED})`},
      {ok:pals===this.pals.length&&notes>=need,text:`${pals} de ${this.pals.length} ${this.pals.length>1?'amiguitos':'amiguito'} y ${notes} de ${this.notes.length} notas (pide ${need})`},
    ];
    return {total,notes,pals,goals,stars:goals.filter(g=>g.ok).length};
  }
}
function buried({field},b){return field.at(b.x,b.y)<-b.r*1.5;}
