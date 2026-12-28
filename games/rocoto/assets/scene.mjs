import {multiply,rotation,picture,cast,IDENTITY} from './voxel.mjs?v=10';
import {C,surface,noise,blit,oval} from './pixel.mjs?v=6';
import {chorusTier} from './world.mjs?v=11';
import {drawRestaurant,drawAwning} from './kitchen.mjs?v=2';
import {drawFans,drawConductor,drawSplitSign,drawSpiral,drawDizzyStars,Butterfly} from './stage.mjs?v=2';
import {drawMushroom,drawVent,drawPollen,drawSneezer} from './valley.mjs?v=2';

const CHUNK=128, RAYS=28, SPINS=40, KEEP=110, VIEW=.28;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,y=0)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const rgb=text=>(0xff000000|parseInt(text.slice(5,7),16)<<16|parseInt(text.slice(3,5),16)<<8|parseInt(text.slice(1,3),16))>>>0;
const GRID=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);

const THEMES=[
  {sky:['#9fd8f4','#b9e5f7','#d3f0f8','#eaf8f0'],cloud:['#ffffff','#e6f5fb'],far:[['#c3e8dc','#cdeee0'],['#b0dfc2','#bce6ca']],trees:.3,
    grass:['#b5ec85','#83d46c','#62bd62'],edge:'#3f9a58',rim:'#d9b079',soil:['#f4dcab','#eccf98','#e5c389','#e0bc82'],mark:'#efd49f',blade:'#6cc765',
    decor:[['bush0',3],['bush1',2],['tree0',2],['bloom',3]]},
  {sky:['#ffd9b0','#ffe6c0','#fdf0d0','#f2f6dc'],cloud:['#fffaf0','#fdebd2'],far:[['#e6e6c0','#ecebc8'],['#cfe0bc','#d8e6c4']],trees:.9,
    grass:['#a6ecc8','#6fcfaa','#4fb497'],edge:'#2f8d7c',rim:'#c592ae',soil:['#f0cfdc','#e6c0d1','#ddb3c7','#d7abc0'],mark:'#ebc8d7',blade:'#5cc0a0',
    decor:[['bush2',3],['tree1',4],['bloom',2]]},
  {sky:['#d9cbf5','#e4d9f9','#eee6fb','#f6effb'],cloud:['#f4ecfd','#e6daf7'],far:[['#d6c8f0','#dccff3'],['#c8b7e8','#cfbfec']],trees:0,cave:true,
    grass:['#ffd3e2','#f7a9c6','#e58bb2'],edge:'#7b5aa8',rim:'#bba6e6',soil:['#a894dc','#9a85d0','#8d78c5','#8570bd'],mark:'#a08bd6',blade:'#ee9cbf',
    decor:[['crystal',5],['bloom',1]]},
  {sky:['#9ddedc','#bceee2','#dff5df','#fff5d3'],cloud:['#fffef3','#e0f4e9'],far:[['#c2e5cc','#d2efd6'],['#9fd5be','#b3e1c5']],trees:.8,
    grass:['#f3ef91','#cde574','#94ce65'],edge:'#448d69',rim:'#bc836d',soil:['#f1c398','#e9af86','#dc9979','#ce896e'],mark:'#edb78f',blade:'#80bd68',
    decor:[['bush2',3],['tree1',3],['bloom',4]]},
  {sky:['#8272bc','#ab90d9','#e1aed1','#ffcfaf'],cloud:['#ffe4d7','#edc5dd'],far:[['#c6a0ce','#d5aed5'],['#a483bb','#ba90c5']],trees:0,cave:true,
    grass:['#ffde91','#ffb878','#ed8972'],edge:'#764875',rim:'#a17ab0',soil:['#9577ac','#86669e','#78588f','#684b80'],mark:'#9070a4',blade:'#ef956e',
    decor:[['crystal',4],['bloom',2]]},
].map(theme=>({...theme,ink:Object.fromEntries(['edge','rim','mark','blade'].map(k=>[k,rgb(theme[k])])),tones:{grass:theme.grass.map(rgb),soil:theme.soil.map(rgb)}}));

export class Scene{
  constructor(sprites){
    this.sprites=sprites;
    this.shots=new Map();
    this.balls=new Map();
    this.stage=surface(1,1);
    this.sky=surface(1,1);
    this.backs=THEMES.map(theme=>theme.far.map((colors,i)=>this.strip(theme,colors,i)));
    this.clouds=THEMES.map(theme=>this.cloud(theme));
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
    if(this.w)this.paintSky();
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
    this.paintSky();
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

  paintSky(){
    const {w,h,theme}=this,g=this.sky.getContext('2d'),bands=theme.sky;
    this.sky.width=w;this.sky.height=h;
    for(let y=0;y<h;y++){
      const k=y/h*(bands.length-1),i=Math.min(bands.length-2,Math.floor(k)),part=k-i;
      for(let x=0;x<w;x++){
        g.fillStyle=bands[part>.36+GRID[x%4+y%4*4]*.28?i+1:i];g.fillRect(x,y,1,1);
      }
    }
    if(!theme.cave){
      const cx=Math.round(w*.8),cy=Math.round(h*.24);
      oval(g,cx,cy,26,26,'#ffffff2e');oval(g,cx,cy,20,20,'#fff3c466');oval(g,cx,cy,15,15,'#fff0b0');
    }
  }
  cloud(theme){
    const c=surface(70,28),g=c.getContext('2d');
    for(const [color,down] of [[theme.cloud[1],2],[theme.cloud[0],0]])
      for(const [x,y,rx,ry] of [[15,18,11,7],[30,12,12,11],[45,15,11,9],[56,19,9,6]])oval(g,x,y+down,rx,ry,color);
    return c;
  }
  strip(theme,colors,index){
    const wide=640,tall=300,c=surface(wide,tall),g=c.getContext('2d'),random=noise(7+index);
    const wave=x=>{const a=x/wide*TAU;return 92+26*Math.sin(a*2+index*2)+15*Math.sin(a*5+index)+6*Math.sin(a*9+2*index);};
    if(theme.trees)for(let i=0;i<26*theme.trees;i++){
      const x=20+random()*(wide-40),y=wave(x),r=9+random()*9;
      g.fillStyle=colors[0];g.fillRect(Math.round(x)-1,Math.round(y-r*1.6),3,40);
      oval(g,x,y-r*2,r,r*1.25,colors[0]);oval(g,x-r*.25,y-r*2.3,r*.55,r*.6,colors[1]);
    }
    if(theme.cave)for(let i=0;i<9;i++){
      const x=30+i*68+random()*20,y=wave(x),half=8+random()*9,high=30+random()*50;
      for(let k=0;k<high;k++){const s=Math.round(half*(1-k/high));g.fillStyle=colors[0];g.fillRect(Math.round(x)-s,Math.round(y-k+8),s*2+1,1);}
    }
    for(let x=0;x<wide;x++){
      const y=Math.round(wave(x));
      g.fillStyle=colors[1];g.fillRect(x,y,1,tall-y);
      g.fillStyle=colors[0];g.fillRect(x,y+5+Math.round(3*Math.sin(x*.11)),1,tall-y);
    }
    c.base=colors[0];
    return c;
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

  ground(field,x,y){
    const {theme}=this,d=field.at(x+.5,y+.5);
    if(d>0)return this.bladeColor(field,theme.ink,d,x,y);
    const deep=-d;
    if(deep<15){
      const edge=this.edgeColor(theme,deep,field.normal(x+.5,y+.5)[1],x,y);
      if(edge)return edge;
    }
    return this.soilColor(theme,deep,x,y);
  }
  bladeColor(field,ink,d,x,y){
    if(d>6)return 0;
    const high=hash(x,11)>.5?hash(x,17)*5.5:0;
    return d<high&&field.at(x+.5,y+.5+high+1)<0&&field.at(x+.5,y-3)>d?ink.blade:0;
  }
  edgeColor(theme,deep,ny,x,y){
    const {ink,tones}=theme;
    if(ny<-.42){
      const wave=8+1.6*Math.sin(x*.21)+1.2*Math.sin(x*.47+y*.02);
      if(deep<1)return ink.edge;
      if(deep<3.2)return tones.grass[0];
      if(deep<wave)return tones.grass[1];
      if(deep<wave+2)return tones.grass[2];
      return 0;
    }
    if(deep<1)return ink.edge;
    return deep<3.4?ink.rim:0;
  }
  soilColor(theme,deep,x,y){
    const {ink,tones}=theme;
    if(deep>20&&this.pebbleMark(x,y))return ink.mark;
    const band=(deep+3*Math.sin(x*.045+y*.03)+2*Math.sin(y*.06))/17,i=clamp(Math.floor(band),0,3),part=band-i;
    return tones.soil[i<3&&part>.8&&GRID[(x&3)+(y&3)*4]<(part-.8)*5?i+1:i];
  }
  pebbleMark(x,y){
    const cx=Math.floor(x/44),cy=Math.floor(y/40),pick=hash(cx,cy);
    if(pick<=.45)return false;
    const mx=cx*44+12+hash(cx,cy+50)*20,my=cy*40+12+hash(cx+50,cy)*16,r=Math.hypot(x-mx,y-my),size=4+pick*5;
    return Math.abs(r-size)<1.1||r<1.6;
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
      const color=this.ground(source,x0+x,y0+y);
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
    for(const b of bodies)this.face(g,b,this.state(b),t,show);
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
    for(const wind of world.winds)if(seen(wind.x+wind.w/2,wind.y+wind.h/2,wind.h/2+60))this.drawWind(g,wind,t);
    for(const f of world.flags)if(seen(f.x,f.y,80))blit(g,this.get(f.on?'flagOn':'flagOff',{yaw:f.on?Math.round(Math.sin(t*3)*4)*.07:.5}),f.x,f.y+1,{center:true});
    for(const p of world.pads)if(seen(p.x,p.y,60))this.drawPad(g,p,t);
    for(const gate of world.gates)if(seen(gate.x,gate.y,120))this.drawGate(g,gate,t,world.bodies.length>1);
    world.notes.forEach((n,i)=>{
      if(n.got||!seen(n.x,n.y,16))return;
      blit(g,this.get('note',{yaw:Math.round(((t*1.6+i*.35)%TAU)/TAU*16)/16*TAU}),n.x,n.y+Math.sin(t*3+i*.6)*2,{center:true});
    });
    for(const f of world.fruits)if(!f.got&&seen(f.x,f.y,24))this.drawFruit(g,f,t);
    for(const p of world.pals)if(!p.got&&seen(p.x,p.y,30))this.drawPal(g,p,t);
    for(const m of world.urchins)if(seen(m.x,m.y,30)&&m.dead<.5)this.urchin(g,m,t,world);
  }
  drawWind(g,wind,t){
    if(wind.awake)this.wind(g,wind,t);
    if(wind.sleeping)drawVent(g,wind,t,this.calm);
  }
  drawPad(g,p,t){
    if(p.ticklish){drawMushroom(g,p,t,this.calm);return;}
    const k=p.hit/.5,tall=p.hit?1+.5*k*Math.cos((1-k)*14):1+.03*Math.round(Math.sin(t*3+p.x)*2)/2;
    blit(g,this.get('bouncer',{roll:p.angle,tall:Math.round(tall*20)/20}),p.x,p.y+2,{center:true});
  }
  drawGate(g,gate,t,apart){
    const tall=Math.max(.14,1-gate.open*.86),quake=gate.near&&!gate.opening?Math.round(Math.sin(t*9)):0;
    const tier=gate.chorus>=2?chorusTier(gate.chorus)+1:0;
    if(gate.opening&&tier>0){
      const fade=Math.max(0,1-gate.open*.9),rad=18+tier*10+gate.open*22;
      g.globalAlpha=fade*(.22+tier*.08);
      oval(g,gate.x,gate.y-28*tall,rad,rad*.8,tier>=3?'#ffe27a':tier>=2?'#9be084':'#fff09a');
      g.globalAlpha=1;
    }
    blit(g,this.get('bud',{tall:Math.round(tall*14)/14,wide:1+Math.round(gate.open*4)*.06}),gate.x+quake,gate.y+2,{center:true});
    if(gate.open<.6)this.drawGateFace(g,gate,tall,t);
    drawConductor(g,gate,tall,t,this.calm,apart);
  }
  drawGateFace(g,gate,tall,t){
    const y=gate.y-52*tall;
    for(const side of [-1,1]){
      if(gate.near){oval(g,gate.x+side*6,y,3.2,4,'#ffffff');oval(g,gate.x+side*6-1,y+1,1.5,2,C.ink);}
      else{g.fillStyle='#1d5a3a';g.fillRect(gate.x+side*6-3,Math.round(y)+1,6,2);}
    }
    oval(g,gate.x,y+9,gate.near?3:2,gate.near?3:1.2,'#1d5a3a');
    if(!gate.near)for(let i=0;i<2;i++){const k=(t*.5+i*.5)%1;g.globalAlpha=1-k;blit(g,'zed',gate.x-20-k*8,y-10-k*18);g.globalAlpha=1;}
  }
  drawFruit(g,f,t){
    const y=f.y+Math.sin(t*2.6+f.id)*2,glow=13+Math.sin(t*3+f.id);
    oval(g,f.x,y,glow,glow,'#ffffff4d');
    blit(g,this.get('fruit'+f.kind,{yaw:Math.round(Math.sin(t*1.5+f.id)*4)*.16}),f.x,y,{center:true});
  }
  drawPal(g,p,t){
    const hop=Math.abs(Math.sin(t*3.4+p.x))*4;
    blit(g,this.get('pal'+p.kind%3,{yaw:Math.round(Math.sin(t*2)*3)*.1}),p.x,p.y-hop+1,{center:true});
    for(const side of [-1,1]){g.fillStyle=C.ink;g.fillRect(Math.round(p.x+side*4-1),Math.round(p.y-hop-4),2,4);}
    oval(g,p.x,p.y-hop+3,1.6,1.6,'#8a3d14');
  }
  wind(g,wind,t){
    g.fillStyle='#8fd3f238';
    g.fillRect(wind.x,wind.y+14,wind.w,wind.h-14);
    g.fillRect(wind.x+10,wind.y+4,wind.w-20,wind.h-4);
    for(let i=0;i<12;i++)this.windStreak(g,wind,i,t);
    for(let i=0;i<4;i++){
      const span=wind.h,y=wind.y+wind.h-((t*(110+i*17)+i*span*.27)%span);
      blit(g,'leaf',wind.x+wind.w/2+Math.sin(t*2.4+i*1.9)*wind.w*.36,y,{center:true,scale:2,flip:Math.sin(t*5+i)>0});
    }
  }
  windStreak(g,wind,i,t){
    const x=wind.x+10+hash(i,2)*(wind.w-20),pace=150+hash(i,3)*90,long=26+hash(i,4)*34,span=wind.h+long;
    const y=wind.y+wind.h-((t*pace+hash(i,5)*span)%span);
    g.fillStyle=i%3?'#ffffff':'#6fc0ea';
    for(let k=0;k<long;k+=2){
      const py=y+k;
      if(py>wind.y&&py<wind.y+wind.h)g.fillRect(Math.round(x+Math.sin((py+i*30)*.05)*5),Math.round(py),k<long*.5?2:1,2);
    }
  }
  urchin(g,m,t,world){
    if(m.sneeze>0&&!m.dead){drawSneezer(g,m,this.get('urchin',{roll:Math.PI}),t,this.calm);return;}
    const fade=m.dead?1-m.dead/.5:1,turn=m.high===undefined?m.x/m.r:Math.sin(t*1.4)*.5;
    const roll=Math.round(Math.sin(turn)*3)/24*TAU/2,tall=m.dead?.3:1;
    g.globalAlpha=fade;
    const y=m.y+(m.dead?9:0);
    blit(g,m.dead?this.get('urchin',{tall,wide:1.25}):this.get('urchin',{roll}),m.x,y,{center:true});
    if(m.dead){
      for(const side of [-1,1]){g.fillStyle='#fff6e2';g.fillRect(Math.round(m.x+side*5-2),Math.round(y),5,1);}
      g.globalAlpha=1;
      return;
    }
    const b=world.lead,look=b?clamp((b.x-m.x)/70,-1,1):0,lift=b?clamp((b.y-m.y)/70,-1,1):0;
    for(const side of [-1,1]){
      const ex=m.x+side*5+look*2,ey=y-2+lift*1.5;
      oval(g,ex,ey,3.6,4.2,'#fff6e2');
      oval(g,ex+look*1.4,ey+.6+lift,1.5,2,'#c0244a');
      g.fillStyle='#171026';
      for(let k=0;k<6;k++)g.fillRect(Math.round(ex+side*(k-2.5)),Math.round(ey-5+(5-k)*.5),1,2);
    }
    g.fillStyle='#fff6e2';
    for(let k=-2;k<=2;k++)g.fillRect(Math.round(m.x+look*2+k*2),Math.round(y+6+(k&1)),1,2);
    g.globalAlpha=1;
  }
  hidden(b,t){return b.safe>0&&b.safe<1.45&&t*9%1<.4;}
  rocoto(g,b){
    const s=this.state(b),size=b.r<=13.5?10:b.r<=22?18:30;
    const source=this.ball(size,((Math.round(b.turn/TAU*SPINS)%SPINS)+SPINS)%SPINS);
    const half=Math.ceil(Math.max(...s.len)*1.62)+2,wide=half*2+1,x0=Math.round(b.x),y0=Math.round(b.y);
    const out=this.warpBall(source,s,size,half,x0,y0),lined=outlineFrame(out,wide,this.sprites.rocoto30.edge);
    const {paper}=s;
    if(paper.width!==wide){paper.width=wide;paper.height=wide;}
    paper.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(lined.buffer),wide,wide),0,0);
    g.drawImage(paper,x0-half,y0-half);
  }
  warpBall(source,s,size,half,x0,y0){
    const {frame,half:core,size:row}=source,{field}=this.world,wide=half*2+1,out=new Uint32Array(wide*wide);
    for(let y=-half+1;y<half;y++)for(let x=-half+1;x<half;x++){
      const color=sampleBall(frame,row,core,s.len,size,x,y);
      if(color&&(Math.hypot(x,y)<=rayLen(s.len,x,y)||field.at(x0+x,y0+y)>0))out[(y+half)*wide+x+half]=color;
    }
    return out;
  }
  face(g,b,s,t,show){
    const r=b.r,mood=t<s.until?s.mood:show.mood||'',sing=show.singing||mood==='sing';
    const up=s.len[Math.round(RAYS*.75)],low=s.len[Math.round(RAYS*.25)],side=(s.len[0]+s.len[RAYS/2])/2;
    const cx=b.x+s.look[0]*r*.3,cy=b.y+(low-up)*.4+s.look[1]*r*.2+r*.04;
    const gap=Math.max(3,side*.36),rx=Math.max(1.6,r*.19),ry=Math.max(2.2,r*.25*clamp((low+up)/(2*r),.75,1.15));
    const blink=(t+s.blink)%3.7<.12,ink='#4a1028',thick=Math.max(1,Math.round(r*.07));
    const ctx={g,r,s,mood,blink,rx,ry,ink,thick,turn:this.calm?0:t*9},puffy=mood==='puff'||mood==='squish';
    for(const way of [-1,1]){
      drawEye(ctx,cx+way*gap,cy-r*.1,way);
      if(r>13||puffy)oval(g,cx+way*gap*1.62,cy+r*.24,r*(puffy?.2:.13),r*(puffy?.15:.085),'#ff9fae');
    }
    drawMouth(g,cx,cy+r*.3,b,r,mood,sing,t,ink,thick);
    if(mood==='dizzy')drawDizzyStars(g,b.x,b.y-r*1.05,r*.9,t,this.calm);
  }
}
function rayLen(len,x,y){
  const spot=(Math.atan2(y,x)/TAU*RAYS+RAYS)%RAYS,i=spot|0,part=spot-i;
  return len[i]*(1-part)+len[(i+1)%RAYS]*part;
}
function sampleBall(frame,row,core,len,size,x,y){
  const k=size/rayLen(len,x,y);
  if(Math.hypot(x,y)*k>size*1.7)return 0;
  const sx=Math.round(x*k)+core,sy=Math.round(y*k)+core;
  return sx>=0&&sy>=0&&sx<row&&sy<row?frame[sy*row+sx]:0;
}
function outlineFrame(out,wide,edge){
  const lined=out.slice();
  for(let k=wide;k<out.length-wide;k++)if(!out[k]&&(out[k-1]||out[k+1]||out[k-wide]||out[k+wide]))lined[k]=edge;
  return lined;
}
function drawBow(g,x,y,half,high,color,thick){
  g.fillStyle=color;
  for(let k=-half;k<=half;k++)g.fillRect(Math.round(x+k),Math.round(y+high*(1-(k/half)**2)),1,thick);
}
function drawEye({g,r,s,mood,blink,rx,ry,ink,thick,turn},x,y,way){
  if(mood==='dizzy'){drawSpiral(g,x,y,rx+1,ry+1,ink,turn*way);return;}
  if(mood==='happy'){drawBow(g,x,y+ry*.3,Math.max(2,Math.round(rx*1.15)),-ry*.8,ink,thick);return;}
  if(blink){drawBow(g,x,y,Math.max(2,Math.round(rx)),ry*.4,ink,thick);return;}
  if(mood==='ouch'||mood==='squish'){
    g.fillStyle=ink;
    const n=Math.max(2,Math.round(rx));
    for(let k=-n;k<=n;k++)g.fillRect(Math.round(x-way*(n-Math.abs(k))*.9),Math.round(y+k*.8),thick+1,thick);
    return;
  }
  oval(g,x,y,rx+(r>14?1:.6),ry+(r>14?1:.6),'#7d1f38');
  oval(g,x,y,rx,ry,'#ffffff');
  const px=x+s.look[0]*rx*.42,py=y+s.look[1]*ry*.4+ry*.1,wide=mood==='worry'?.42:.62;
  oval(g,px,py,Math.max(1,rx*wide),Math.max(1.4,ry*wide),'#2a0f1e');
  if(r>12){g.fillStyle='#ffffff';const dot=Math.max(1,Math.round(r*.06));g.fillRect(Math.round(px-rx*.4),Math.round(py-ry*.42),dot,dot);}
}
function drawMouth(g,cx,my,b,r,mood,sing,t,ink,thick){
  if(sing){
    const open=.6+.4*Math.abs(Math.sin(t*11+b.id));
    oval(g,cx,my+r*.06,Math.max(1.5,r*.17),Math.max(1.5,r*.2*open),ink);
    if(r>13)oval(g,cx,my+r*.13,r*.1,r*.08*open,'#ff8ba0');
  }else if(mood==='happy'){
    const wide=Math.max(2,Math.round(r*.24));
    g.fillStyle=ink;
    for(let k=-wide;k<=wide;k++)g.fillRect(Math.round(cx+k),Math.round(my-r*.04),1,Math.max(1,Math.round(r*.24*Math.sqrt(1-(k/(wide+.5))**2))));
    if(r>13)oval(g,cx,my+r*.1,r*.12,r*.06,'#ff8ba0');
  }else if(mood==='ouch'||mood==='worry'||mood==='puff'||mood==='squish')oval(g,cx,my+r*.05,Math.max(1,r*.1),Math.max(1.2,r*.12),ink);
  else drawBow(g,cx,my,Math.max(2,Math.round(r*.2)),r*.1,ink,thick);
}
