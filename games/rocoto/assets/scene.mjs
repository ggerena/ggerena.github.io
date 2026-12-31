import {multiply,rotation,picture,cast,outlineFrame,IDENTITY} from './voxel.mjs?v=41';
import {surface,blit} from './pixel.mjs?v=36';
import {drawRestaurant,drawAwning} from './kitchen.mjs?v=32';
import {drawFans,drawSplitSign,Butterfly} from './stage.mjs?v=32';
import {drawPollen} from './valley.mjs?v=32';
import {THEMES,hash,groundColor,drawCloud,drawStrip,paintSky} from './terrain.mjs?v=31';
import {drawWind,drawPad,drawGate,drawFruit,drawPal,drawUrchin} from './things.mjs?v=31';
import {RAYS,warpBall,drawFace} from './body.mjs?v=31';

const CHUNK=128, SPINS=40, KEEP=110, VIEW=.28;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export class Scene{
  constructor(sprites){
    this.sprites=sprites;
    this.shots=new Map();
    this.balls=new Map();
    this.stage=surface(1,1);
    this.sky=surface(1,1);
    this.backs=THEMES.map(theme=>theme.far.map((colors,i)=>drawStrip(theme,colors,i)));
    this.clouds=THEMES.map(theme=>drawCloud(theme));
    this.paper=surface(1,1);
    this.angle=0;this.x=0;this.y=0;this.shake=0;
    this.load(null);
  }
  load(world){
    this.world=world;
    this.level=null;
    this.theme=THEMES[world?.level.theme??0];
    this.chunks=new Map();
    this.states=new Map();
    this.sparks=[];
    this.signs=[];
    this.flutter=new Butterfly();
    this.reveal=0;
    this.foes=new Map();
    this.decor=world?this.plant(world):[];
    if(this.w)paintSky(this.sky,this.theme,this.w,this.h);
    if(world)this.snap(world);
  }
  snap(world){
    const at=this.aim(world);
    this.x=at.x;this.y=at.y;this.angle=0;
    this.level??=at.y;
  }
  resize(w,h,fx,fy,calm){
    Object.assign(this,{w,h,fx,fy,calm});
    const far=Math.hypot(Math.max(fx,1-fx)*w,Math.max(fy,1-fy)*h);
    this.side=Math.ceil(far)*2+6;
    this.stage.width=this.stage.height=this.side;
    paintSky(this.sky,this.theme,this.w,this.h);
  }
  get(key,{yaw=0,roll=0,tall=1,wide=1}={}){
    const id=`${key}|${yaw.toFixed(2)}|${roll.toFixed(2)}|${tall.toFixed(2)}|${wide.toFixed(2)}`;
    let shot=this.shots.get(id);
    if(!shot){
      let m=yaw?rotation(0,0,1,yaw):IDENTITY;
      if(roll)m=multiply(rotation(0,1,0,roll),m);
      shot=picture(this.sprites[key],m,[wide,wide,tall]);
      this.shots.set(id,shot);
    }
    return shot;
  }
  ball(size,step){
    const id=size+'|'+step;
    if(!this.balls.has(id))this.balls.set(id,cast(this.sprites['rocoto'+size],rotation(0,1,0,step/SPINS*TAU),undefined,false));
    return this.balls.get(id);
  }
  warm(){
    for(const size of [10,18,30])for(let step=0;step<SPINS;step++)if(!this.balls.has(size+'|'+step)){this.ball(size,step);return;}
  }

  plant(world){
    const {field,level}=world,[w]=level.size,out=[],bag=this.theme.decor.flatMap(([key,n])=>Array(n).fill(key));
    const busy=[...world.pads,...world.gates,...world.flags,world.goal,...world.pals,...world.winds.filter(w=>w.sleeping).map(w=>w.nose),...world.fans?.spots??[]],{kitchen}=level;
    for(let x=kitchen?kitchen.x+kitchen.w+30:90;x<w-60;x+=46){
      const px=x+hash(x,3)*34;
      let from=0;
      for(let k=0;k<4;k++){
        const y=field.floor(px,from);
        if(y>=field.h-8)break;
        from=y+14;
        const item=this.pickDecor(field,world,busy,bag,x,px,y,k);
        if(item)out.push(item);
      }
    }
    return out.sort((a,b)=>b.key.startsWith('tree')-a.key.startsWith('tree'));
  }
  pickDecor(field,world,busy,bag,x,px,y,k){
    if(y<40||hash(x,k+9)>.72)return null;
    const key=bag[Math.floor(hash(x,k+5)*bag.length)],half=key.startsWith('tree')?16:12,high=key.startsWith('tree')?96:44;
    const a=field.floor(px-half,y-30),b=field.floor(px+half,y-30);
    if(Math.abs(a-y)>9||Math.abs(b-y)>9||field.at(px,y-high*.5)<half||field.at(px,y-high)<6)return null;
    if(busy.some(item=>Math.abs(item.x-px)<(item===world.goal?90:48)&&Math.abs(item.y-y)<90))return null;
    return {key,x:px,y:Math.max(a,b,y)+2,yaw:Math.round(hash(x,k)*3)*.3-.45};
  }

  chunk(cx,cy){
    const id=cx+','+cy;
    let piece=this.chunks.get(id);
    if(piece){piece.used=this.tick;return piece;}
    const {field,outer}=this.world,x0=cx*CHUNK,y0=cy*CHUNK,reach=CHUNK*.71+8;
    piece={used:this.tick,base:null,cover:null};
    if(!this.chunkEmpty(field,x0,y0)||field.at(x0+CHUNK/2,y0+CHUNK/2)<reach-40)piece.base=this.paintChunk(field,x0,y0);
    if(this.chunkSecret(outer,field,x0,y0))piece.cover=this.paintChunk(outer,x0,y0,(x,y)=>field.at(x+.5,y+.5)>-1.4&&outer.at(x+.5,y+.5)<.5);
    this.chunks.set(id,piece);
    this.evictChunk();
    return piece;
  }
  paintChunk(source,x0,y0,test){
    const data=new Uint32Array(CHUNK*CHUNK);
    let any=false;
    for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
      if(test&&!test(x0+x,y0+y))continue;
      const color=groundColor(this.theme,source,x0+x,y0+y);
      if(color){data[y*CHUNK+x]=color;any=true;}
    }
    if(!any)return null;
    const c=surface(CHUNK,CHUNK);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer),CHUNK,CHUNK),0,0);
    return c;
  }
  chunkEmpty(field,x0,y0){
    for(let y=0;y<=4;y++)for(let x=0;x<=4;x++)if(field.at(x0+x*CHUNK/4,y0+y*CHUNK/4)<24)return false;
    return true;
  }
  chunkSecret(outer,field,x0,y0){
    for(let y=0;y<=16;y++)for(let x=0;x<=16;x++){
      const px=x0+x*8,py=y0+y*8;
      if(outer.at(px,py)<-1&&field.at(px,py)>1)return true;
    }
    return false;
  }
  evictChunk(){
    if(this.chunks.size<=KEEP)return;
    let old=null;
    for(const [key,value] of this.chunks)if(value.used<(old?.[1].used??this.tick))old=[key,value];
    if(old)this.chunks.delete(old[0]);
  }

  aim(world){
    const {lead}=world;
    if(!lead)return {x:this.x,y:this.y};
    let x=0,y=0,n=0;
    for(const b of world.bodies)if(!b.fly&&Math.hypot(b.x-lead.x,b.y-lead.y)<190){x+=b.x*b.n;y+=b.y*b.n;n+=b.n;}
    if(!n)return {x:lead.x,y:lead.y};
    return {x:x/n+clamp(lead.vx*.24,-44,44),y:y/n-10+clamp(lead.vy*.1,-26,34)};
  }
  project(x,y){
    const dx=x-this.x,dy=y-this.y,c=Math.cos(this.angle),s=Math.sin(this.angle);
    return [this.w*this.fx+dx*c-dy*s,this.h*this.fy+dx*s+dy*c];
  }
  spark(x,y,kind,count,color,power=1){
    for(let i=0;i<count;i++){
      const a=Math.random()*TAU,v=(30+Math.random()*110)*power;
      this.sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-50*power,life:.5+Math.random()*.5,kind,size:2+(i%3?0:1),color:Array.isArray(color)?color[i%color.length]:color});
    }
    if(this.sparks.length>180)this.sparks.splice(0,this.sparks.length-180);
  }
  state(b){
    let s=this.states.get(b.id);
    if(!s){
      s={len:new Float64Array(RAYS).fill(b.r),vel:new Float64Array(RAYS),look:[0,0],mood:'',until:0,blink:hash(b.id,4)*4,paper:surface(1,1)};
      this.states.set(b.id,s);
    }
    return s;
  }
  mood(b,name,seconds,t){const s=this.state(b);s.mood=name;s.until=t+seconds;}
  moodAll(world,name,seconds,t){for(const b of world.bodies)this.mood(b,name,seconds,t);}
  dent(b,nx,ny,force){
    const s=this.state(b);
    for(let i=0;i<RAYS;i++){
      const a=i/RAYS*TAU,k=-(Math.cos(a)*nx+Math.sin(a)*ny);
      s.vel[i]+=force*b.r*(k>0?-6*k*k:2.6*(1-k*k));
    }
  }
  sign(x,y,reach=0){this.signs.push({x,y,reach,life:1});}
  pulse(b,force){const s=this.state(b);for(let i=0;i<RAYS;i++)s.vel[i]+=force*b.r*(5+2*Math.cos(i/RAYS*TAU*2));}
  soften(b,dt,t,singing){
    const s=this.state(b),{field}=this.world,speed=Math.hypot(b.vx,b.vy),air=b.ground>.08,dir=Math.atan2(b.vy,b.vx);
    const pull=air?Math.min(.17,speed/2400):Math.min(.05,speed/6000),want=new Float64Array(RAYS),most=new Float64Array(RAYS);
    let sum=0;
    for(let i=0;i<RAYS;i++){
      const a=i/RAYS*TAU,far=b.r*1.36;
      most[i]=b.fly?far:this.rayLimit(field,b,Math.cos(a),Math.sin(a),far);
      const hum=singing?1+.07*Math.sin(t*16+b.id)*Math.cos(a*2):1+.012*Math.sin(t*2.6+b.id);
      want[i]=Math.min(most[i],b.r*(1+pull*Math.cos(2*(a-dir)))*hum);
      sum+=want[i]**2;
    }
    this.springRays(s,b,want,most,Math.min(1.16,Math.sqrt(b.r**2*RAYS/sum)),dt);
    this.whirl(b,s,speed,dt,t);
    const ease=1-Math.exp(-8*dt);
    s.look[0]+=(clamp(b.vx/150,-1,1)-s.look[0])*ease;
    s.look[1]+=(clamp(b.vy/260,-.8,.8)-s.look[1])*ease;
  }
  whirl(b,s,speed,dt,t){
    s.whirl=Math.abs(b.spin*b.r)>330&&!b.fly?(s.whirl??0)+dt:Math.max(0,(s.whirl??0)-dt*.5);
    if(speed<60&&s.whirl>1.4){s.whirl=0;this.mood(b,'dizzy',1.6,t);}
  }
  rayLimit(field,b,cx,cy,far){
    let d=0;
    for(let k=0;k<9&&d<far;k++){
      const gap=field.at(b.x+cx*d,b.y+cy*d);
      if(gap<.4)break;
      d+=gap;
    }
    return Math.max(b.r*.5,Math.min(far,d+.6));
  }
  springRays(s,b,want,most,bulge,dt){
    const h=dt/2;
    for(let n=0;n<2;n++)for(let i=0;i<RAYS;i++){
      const aim=Math.min(most[i],want[i]*bulge),side=(s.len[(i+1)%RAYS]+s.len[(i+RAYS-1)%RAYS])/2;
      s.vel[i]+=((aim-s.len[i])*430+(side-s.len[i])*160-s.vel[i]*13)*h;
      s.len[i]=clamp(s.len[i]+s.vel[i]*h,b.r*.5,most[i]);
    }
  }
  update(dt,world,t,{singing=false,follow=true}={}){
    this.tick=(this.tick??0)+1;
    if(follow){
      const at=this.aim(world),ease=1-Math.exp(-5*dt);
      this.x+=(at.x-this.x)*ease;this.y+=(at.y-this.y)*(1-Math.exp(-6*dt));
    }
    this.angle+=(world.lean*(this.calm?.07:VIEW)-this.angle)*(1-Math.exp(-12*dt));
    this.shake=Math.max(0,this.shake-dt*3);
    for(const b of world.bodies)this.soften(b,dt,t,singing);
    this.flutter.update(dt,world.lead);
    if(this.flutter.sitting&&world.lead){const {look}=this.state(world.lead);look[0]*=.5;look[1]=-.9;}
    for(const sign of this.signs)sign.life-=dt;
    this.signs=this.signs.filter(sign=>sign.life>0);
    for(const id of this.states.keys())if(!world.bodies.some(b=>b.id===id))this.states.delete(id);
    const inside=world.bodies.some(b=>world.outer.at(b.x,b.y)<-2);
    this.reveal+=((inside?1:0)-this.reveal)*(1-Math.exp(-7*dt));
    this.stepSparks(dt);
    this.warm();
  }
  stepSparks(dt){
    for(const s of this.sparks){
      s.life-=dt;
      if(s.kind==='bit'||s.kind==='leaf')s.vy+=260*dt;
      else{s.vx*=1-2*dt;s.vy=s.vy*(1-2*dt)-30*dt;}
      s.x+=s.vx*dt;s.y+=s.vy*dt;
    }
    this.sparks=this.sparks.filter(s=>s.life>0);
  }

  backdrop(g,t){
    const {side,theme}=this,index=THEMES.indexOf(theme),wide=640,x0=this.x-side/2,mid=this.level;
    this.backs[index].forEach((strip,i)=>{
      const k=i?.34:.18,off=((-x0*k)%wide+wide)%wide,y=Math.round(side/2-60+i*46-(this.y-mid)*k*.55);
      for(let x=Math.round(off)-wide;x<side;x+=wide)g.drawImage(strip,x,y);
      if(y+300<side){g.fillStyle=strip.base;g.fillRect(0,y+298,side,side-y-298);}
    });
  }
  draw(ctx,world,t,zoom,show){
    const {stage,side,w,h}=this,g=stage.getContext('2d');
    g.imageSmoothingEnabled=false;
    ctx.imageSmoothingEnabled=false;
    ctx.setTransform(zoom,0,0,zoom,0,0);
    ctx.drawImage(this.sky,0,0);
    this.drawClouds(ctx,t);
    const left=this.x-side/2,top=this.y-side/2,ox=Math.floor(left),oy=Math.floor(top);
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,side,side);
    this.backdrop(g,t);
    g.setTransform(1,0,0,1,-ox,-oy);
    const seen=(x,y,m)=>x>ox-m&&x<ox+side+m&&y>oy-m&&y<oy+side+m;
    this.stand(g,world,t,seen);
    const covers=this.drawChunks(g,ox,oy,world);
    this.things(g,world,t,seen);
    this.drawBodies(g,world,t,show,seen);
    this.flutter.draw(g,t,this.calm);
    for(const sign of this.signs)if(sign.reach)drawPollen(g,sign,this.calm);else drawSplitSign(g,sign.x,sign.y,1-sign.life,this.calm);
    g.globalAlpha=.88-.66*this.reveal;
    for(const [image,x,y] of covers)g.drawImage(image,x,y);
    g.globalAlpha=1;
    this.drawSparks(g);
    const jolt=this.calm?0:this.shake*5;
    ctx.setTransform(zoom,0,0,zoom,(w*this.fx+Math.sin(t*70)*jolt)*zoom,(h*this.fy+Math.cos(t*83)*jolt)*zoom);
    ctx.rotate(this.angle);
    ctx.drawImage(stage,-side/2-(left-ox),-side/2-(top-oy));
    ctx.setTransform(1,0,0,1,0,0);
  }
  drawClouds(ctx,t){
    const {w,h}=this,cloud=this.clouds[THEMES.indexOf(this.theme)];
    [[.1,.1,5,.10],[.55,.2,3.4,.07],[.85,.05,2.4,.05],[.35,.34,4,.09]].forEach(([x,y,pace,k])=>{
      const span=w+90,at=((x*span+t*pace-this.x*k)%span+span)%span-80;
      ctx.drawImage(cloud,Math.round(at),Math.round(h*y+14));
    });
  }
  drawChunks(g,ox,oy,world){
    const {side}=this,c0=Math.floor(ox/CHUNK),c1=Math.floor((ox+side)/CHUNK),r0=Math.floor(oy/CHUNK),r1=Math.floor((oy+side)/CHUNK),covers=[];
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const piece=this.chunk(c,r);
      if(piece.base)g.drawImage(piece.base,c*CHUNK,r*CHUNK);
      if(piece.cover)covers.push([piece.cover,c*CHUNK,r*CHUNK]);
    }
    this.ahead(c0,c1,r0,r1,world);
    return covers;
  }
  drawBodies(g,world,t,show,seen){
    const bodies=[...world.bodies].filter(b=>seen(b.x,b.y,60)&&!this.hidden(b,t)).sort((a,b)=>a.n-b.n);
    for(const b of bodies)this.rocoto(g,b);
    for(const b of bodies)drawFace(g,b,this.state(b),t,show,this.calm);
  }
  drawSparks(g){
    for(const s of this.sparks){
      g.globalAlpha=Math.min(1,s.life*4);
      if(s.kind==='bit'){g.fillStyle=s.color;g.fillRect(Math.round(s.x)-1,Math.round(s.y)-1,s.size,s.size);}
      else blit(g,s.kind,s.x,s.y,{center:true});
    }
    g.globalAlpha=1;
  }
  ahead(c0,c1,r0,r1,world){
    const way=Math.sign(world.lead?.vx??1)||1,c=way>0?c1+1:c0-1;
    for(let r=r0;r<=r1;r++)if(!this.chunks.has(c+','+r)){this.chunk(c,r);return;}
    const down=(world.lead?.vy??0)>0?r1+1:r0-1;
    for(let k=c0;k<=c1;k++)if(!this.chunks.has(k+','+down)){this.chunk(k,down);return;}
  }
  stand(g,world,t,seen){
    const {kitchen}=world.level;
    if(kitchen&&seen(kitchen.x+kitchen.w/2,kitchen.base-80,kitchen.w+40))drawRestaurant(g,kitchen,world.chef,world.time,t,this.calm);
    for(const aw of world.awnings)if(seen(aw.x0,aw.y0,80))drawAwning(g,aw,this.calm);
    if(world.fans)drawFans(g,world.fans,world.lead,world.time,t,this.calm);
    for(const d of this.decor)if(seen(d.x,d.y,90))blit(g,this.get(d.key,{yaw:d.yaw}),d.x,d.y,{center:true});
    const {goal}=world;
    if(seen(goal.x,goal.y,130)){
      blit(g,this.get('arch'),goal.x,goal.y+2,{center:true});
      for(let i=0;i<3;i++){
        const k=(t*.35+i/3)%1,a=t*.8+i*2.1;
        g.globalAlpha=Math.sin(k*Math.PI)*.9;
        blit(g,i%2?'starMini':'note',goal.x+Math.sin(a)*30,goal.y-12-k*52,{center:true});
        g.globalAlpha=1;
      }
    }
  }
  things(g,world,t,seen){
    for(const wind of world.winds)if(seen(wind.x+wind.w/2,wind.y+wind.h/2,wind.h/2+60))drawWind(this,g,wind,t);
    for(const f of world.flags)if(seen(f.x,f.y,80))blit(g,this.get(f.on?'flagOn':'flagOff',{yaw:f.on?Math.round(Math.sin(t*3)*4)*.07:.5}),f.x,f.y+1,{center:true});
    for(const p of world.pads)if(seen(p.x,p.y,60))drawPad(this,g,p,t);
    for(const gate of world.gates)if(seen(gate.x,gate.y,120))drawGate(this,g,gate,t,world.bodies.length>1);
    world.notes.forEach((n,i)=>{
      if(n.got||!seen(n.x,n.y,16))return;
      blit(g,this.get('note',{yaw:Math.round(((t*1.6+i*.35)%TAU)/TAU*16)/16*TAU}),n.x,n.y+Math.sin(t*3+i*.6)*2,{center:true});
    });
    for(const f of world.fruits)if(!f.got&&seen(f.x,f.y,24))drawFruit(this,g,f,t);
    for(const p of world.pals)if(!p.got&&seen(p.x,p.y,30))drawPal(this,g,p,t);
    for(const m of world.urchins)if(seen(m.x,m.y,30)&&m.dead<.5)drawUrchin(this,g,m,t,world);
  }
  hidden(b,t){return b.safe>0&&b.safe<1.45&&t*9%1<.4;}
  rocoto(g,b){
    const s=this.state(b),size=b.r<=13.5?10:b.r<=22?18:30;
    const source=this.ball(size,((Math.round(b.turn/TAU*SPINS)%SPINS)+SPINS)%SPINS);
    const half=Math.ceil(Math.max(...s.len)*1.62)+2,wide=half*2+1,x0=Math.round(b.x),y0=Math.round(b.y);
    const out=warpBall(source,this.world.field,s,size,half,x0,y0),lined=outlineFrame(out,wide,this.sprites.rocoto30.edge);
    const {paper}=s;
    if(paper.width!==wide){paper.width=wide;paper.height=wide;}
    paper.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(lined.buffer),wide,wide),0,0);
    g.drawImage(paper,x0-half,y0-half);
  }
}
