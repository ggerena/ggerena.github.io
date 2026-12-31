// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {quakes} from './world.mjs';
import {surface,oval,rect,ICON} from './pixel.mjs';
import {FUR,FINE,paintShapes,eyeShapes} from './shapes.mjs';
import {pawArt} from './medals.mjs';
import {THEMES,backdrop,wallStrip,floorStrip} from './backdrop.mjs';
import {itemBob,itemArt,itemScale,drawItem,tubeArt} from './items.mjs';
import {goalCueArt,goalCueInfo} from './goal-cue.mjs';
import {drawShelf,drawSlip,drawRoomba,drawDog,drawPlat,lampArt,drawTray,drawCushion,drawBox} from './props.mjs';
import {drawSecretBox} from './secret-art.mjs';
import {withBox} from './things.mjs';
import {drawHum} from './vacuum-art.mjs';
import {dashed,drawRugGoal,NIGHT_KINDS,drawNightPlat,drawNightFront,makeWave,stepWaves,drawWaves} from './night-art.mjs';
import {drawMirrorBack,drawMirrorFront} from './mirror-art.mjs';
import {drawFish,drawHeart,PINK_BANG} from './fish-art.mjs';
import {magicDot,drawMarks,LASER_STYLE} from './laser-art.mjs';
import {wearBack,wearNeck,wearTop,WEAR_COLORS} from './outfit.mjs';
import {drawPillow,drawSkyFish,bigBoxBack,bigBoxFront} from './dream-art.mjs';
import {drawSecretHint} from './bonus-scene.mjs';
import {AirFX} from './air-fx.mjs';
import {LivingWorld,tubePose} from './living-world.mjs';
import {drawDark} from './dark-art.mjs';
import {HopCue} from './hop-cue.mjs';
import {drawHopCue,drawEcho} from './hop-art.mjs';
import {drawRoofSky,drawPawStars} from './roof-art.mjs';
import {endTime,staying} from './celebrate.mjs';

export {drawShelf,drawSlip,drawRoomba,drawDog,drawPlat,drawTray,drawCushion,drawBox,drawSecretBox,itemBob,drawItem,wallStrip,floorStrip};

const TAU=Math.PI*2,PI=Math.PI,G_FALL=720,R=FINE,SW=60,SH=50,OX=30,OY=38,TRAIL=.18,SHAKE=.24,MAX_BITS=160;
const PAW_MARK=pawArt('#fffbd0');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const ease=(k,dt)=>1-Math.exp(-k*dt);
export const CAT={...FUR,fur:'#646c90',dark:'#4a5072',lite:'#8b94bb',...WEAR_COLORS};

const LEGS=list=>Object.fromEntries(list.flatMap(([hx,hy,fx,fy],i)=>[['l'+i+'x',hx],['l'+i+'y',hy],['f'+i+'x',fx],['f'+i+'y',fy]]));
const BASE={hux:-4,huy:-3,hurx:0,hury:0,cx:4,cy:-6,crx:0,cry:0,fluff:0,ear:0,hump:0,spike:0,tamp:.1,tf:2,tc:0};
const SIT=LEGS([[-5,-3,-4,-1],[4,-5,4,-1],[-3,-3,-2,-1],[2,-5,2,-1]]);
const POSE={
  sit:c=>({...BASE,bx:-2,by:-6-c.br*.15,brx:5.5,bry:5.5+c.br*.25,hx:3,hy:-14-c.br*.2,hurx:5,hury:3,cx:1,cy:-6,crx:2,cry:2.5,
    trx:-6,try:-2,ta:PI-.05,tc:.3,tamp:.12,tf:2.2,...SIT}),
  happy:c=>({...BASE,bx:-2,by:-6-c.hop,brx:5.5,bry:5.5,hx:3,hy:-14-c.hop,hurx:5,hury:3,cx:1,cy:-6-c.hop,crx:2,cry:2.5,
    trx:-7,try:-7-c.hop,ta:PI+1.45,tc:.16,tamp:.22,tf:5,...SIT}),
  run:c=>{
    const g=c.gait,ph=c.ph,bob=-(.5-.5*Math.cos(ph))*1.2*g,reach=Math.sin(ph)*.7*g;
    const foot=(hx,off)=>{const a=ph+off;return [hx,-4+bob,hx+4*Math.cos(a)*g,-1-2.4*Math.max(0,-Math.sin(a))*g];};
    return {...BASE,bx:0,by:-7+bob,brx:7+reach,bry:4.2,hx:8+reach*.5,hy:-11+bob*.7,huy:-6+bob,cx:5,cy:-6+bob,crx:2,cry:1.5,
      trx:-7,try:-8+bob,ta:PI+.2,tc:.06,tamp:.18+.17*g,tf:3+7*g,...LEGS([foot(-4,0),foot(6,PI),foot(-2,.55),foot(4,PI+.55)])};
  },
  crouch:c=>{const w=c.wig*(c.amague>0?2.2:1);return {...BASE,bx:w*.5,by:-5.2,brx:8,bry:4,hx:9,hy:-8,hux:-4+w*.5,huy:-4,cx:6,cy:-4,crx:1.5,cry:1.2,
    trx:-8+w,try:-5,ta:PI-.1,tc:.14,tamp:.3,tf:12,...LEGS([[-5+w,-3,-6+w,-1],[8,-3,8,-1],[-2+w,-3,-3+w,-1],[5,-3,5,-1]])};},
  air:c=>{
    const u=(c.rise+1)/2,m=(a,b)=>lerp(b,a,u);
    return {...BASE,bx:m(1,0),by:m(-9,-8),brx:m(9,7.5),bry:m(4.2,4.6),hx:m(10,8),hy:m(-13,-12),huy:-8,cx:m(6,5),cy:-7,crx:1.6,cry:1.3,
      trx:m(-8,-7),try:m(-10,-9),ta:m(PI+.3,PI+1.2),tc:m(.05,.1),tamp:.1,tf:3,
      ...LEGS([[m(-7,-5),m(-6,-5),m(-11,-5),m(-6,-1)],[m(7,8),m(-8,-5),m(11,8),m(-8,-1)],[m(-6,-2),m(-4,-5),m(-10,-2),m(-4,-1)],[m(8,5),m(-6,-5),m(12,5),m(-6,-1)]])};
  },
  swipe:()=>({...BASE,bx:0,by:-7,brx:7,bry:4.6,hx:4.5,hy:-12.5,huy:-6,cx:4,cy:-7,crx:2,cry:2,
    trx:-7,try:-8,ta:PI+1.1,tc:.2,tamp:.3,tf:8,...LEGS([[-5,-4,-5,-1],[4,-4,4,-1],[-2,-4,-2,-1],[7,-6,13.5,-9.5]])}),
  angry:c=>({...BASE,bx:c.vib,by:-10,brx:7,bry:5,hx:8,hy:-11,huy:-8,cx:5,cy:-9,
    trx:-8,try:-12,ta:PI+1.4,tc:.03,tamp:.06,tf:32,fluff:1,ear:1,hump:1,spike:1,...LEGS([[-5,-7,-5,-1],[7,-7,7,-1],[-2,-7,-2,-1],[4,-7,4,-1]])}),
  knead:c=>{const a=Math.sin(c.t*9),l=Math.max(0,a)*3,r=Math.max(0,-a)*3;return {...BASE,bx:-1,by:-6,brx:6.5,bry:4.8,hx:5,hy:-12+Math.abs(a),huy:-4,hurx:4,hury:3,cx:3,cy:-6,crx:2,cry:2,
    trx:-7,try:-7,ta:PI+1.3,tc:.18,tamp:.2,tf:4,...LEGS([[-5,-3,-4,-1],[4,-5,5,-1-l],[-3,-3,-2,-1],[6,-5,9,-1-r]])};},
  sleep:c=>({...BASE,bx:0,by:-4.4-c.br*.15,brx:8,bry:4.4+c.br*.3,hx:7,hy:-6.6,hux:-1,huy:-1,hurx:6.5,hury:1,cx:4,cy:-3,
    trx:-7,try:-2,ta:PI-.25,tc:.2,tamp:.05,tf:1,...LEGS([[-4,-2,-4,-1],[4,-2,4,-1],[-2,-2,-2,-1],[2,-2,2,-1]])}),
};
const POSES=Object.keys(POSE);
const KEYS=Object.keys(POSE.run({gait:0,ph:0}));
const RATE={sit:7,happy:9,run:16,crouch:24,air:20,swipe:28,angry:12,knead:14,sleep:3.5};
const EYES={sit:'open',happy:'happy',run:'open',crouch:'wide',air:'wide',swipe:'wide',angry:'mad',knead:'happy',sleep:'closed'};
const ALIAS={stand:'sit',look:'sit',jump:'air',fall:'air'};

function blend(w,c){
  const out=Object.fromEntries(KEYS.map(k=>[k,0]));
  let sum=0;
  for(const name of POSES){
    const a=w[name];
    if(a<1e-3)continue;
    const p=POSE[name](c);sum+=a;
    for(const k of KEYS)out[k]+=p[k]*a;
  }
  for(const k of KEYS)out[k]/=sum||1;
  return out;
}

function tailAim(P,phase){
  return Array.from({length:6},(_,i)=>P.ta+P.tc*i+P.tamp*Math.sin(phase-i*.8)*(.4+.12*i));
}

function catEars(add,hx,hy,ear,turn){
  const tip=(x,y,fx,fy)=>[lerp(x,fx,ear)+turn*2.6,lerp(y,fy,ear)];
  const pairs=[
    [hx-6.4,hy-.8,hx-1.2,hy-5.2,tip(hx-5.8,hy-9.6,hx-9,hy-4.4)],
    [hx+1.6,hy-5.3,hx+6.6,hy-1,tip(hx+5.4,hy-10,hx+9.4,hy-4.2)],
  ];
  for(const [ax,ay,bx,by,[tx,ty]] of pairs){
    const cx=tx+((ax+bx)/2-tx)*.3,cy=ty+((ay+by)/2-ty)*.3;
    add(['t',ax,ay,bx,by,cx,cy,'fur']);add(['o',cx,cy,1.05,1.05,'fur']);
    const mx=(ax+bx+tx)/3,my=(ay+by+ty)/3+.5,in_=(x,y)=>[mx+(x-mx)*.55,my+(y-my)*.55];
    add(['t',...in_(ax,ay),...in_(bx,by),...in_(tx,ty),'ear'],false);
  }
}

function head(add,det,hx,hy,{eyes='open',lx=0,ly=0,ear=0,turn=0}={}){
  catEars(add,hx,hy,ear,turn);
  add(['o',hx,hy,7,5.9,'dark']);
  add(['o',hx-4.6,hy+2.6,2.6,2.3,'dark']);
  add(['o',hx+4.9,hy+2.6,2.6,2.3,'fur']);
  add(['o',hx+.4,hy-.4,6.5,5.4,'fur'],false);
  add(['o',hx+.7,hy-2.4,4.6,2.7,'lite'],false);
  add(['o',hx+.9,hy+3.1,3.8,2.3,'white'],false);
  det.push(['r',hx-1.2,hy-5.6,.9,1.8,'dark'],['r',hx+.6,hy-5.8,.9,2,'dark'],['r',hx+2.4,hy-5.6,.9,1.8,'dark']);
  for(const [ex,s] of [[hx-2,.9],[hx+3.6,1]])eyeShapes(det,ex,hy+.4,s,eyes,lx,ly);
  det.push(['o',hx-4.3,hy+3,1.3,.75,'blush'],['o',hx+5.8,hy+3,1.3,.75,'blush'],['r',hx+.4,hy+1.7,1.4,.8,'nose']);
  if(eyes==='mad')det.push(['o',hx+1,hy+3.4,1.1,.9,'o'],['r',hx+.4,hy+3,.5,.6,'shine']);
  else det.push(['r',hx-.5,hy+2.8,.6,.5,'o'],['r',hx+.1,hy+3.2,.6,.5,'o'],['r',hx+.7,hy+2.7,.6,.5,'o'],['r',hx+1.3,hy+3.2,.6,.5,'o'],['r',hx+1.9,hy+2.8,.6,.5,'o']);
}

function catTail(add,P,angles){
  const r=1.55+P.fluff*.9;
  let x=P.trx,y=P.try;
  add(['o',x,y,r,r,'fur']);
  angles.forEach((a,i)=>{
    const nx=x+Math.cos(a)*1.8,ny=Math.min(-1,y+Math.sin(a)*1.8);
    add(['o',(x+nx)/2,(y+ny)/2,r,r,'fur']);add(['o',nx,ny,r*(i===5?1.1:1),r*(i===5?1.1:1),'fur']);
    x=nx;y=ny;
  });
  add(['o',x,y,r*.85,r*.85,'dark'],false);
}

function catTorso(add,P){
  const {bx,by,brx,bry}=P;
  add(['o',bx,by,brx,bry,'dark']);
  add(['o',bx+.3,by-.6,brx-.5,bry-.6,'fur'],false);
  add(['o',bx+.6,by-bry*.45,brx*.6,bry*.32,'lite'],false);
  for(const [sx,sy] of [[-3,.6],[-1,.3],[1,.6]])add(['r',bx+sx,by-bry+sy,1,1.8,'dark'],false);
  if(P.crx>.4)add(['o',P.cx,P.cy,P.crx,P.cry,'white'],false);
  if(P.hurx>.4)add(['o',P.hux,P.huy,P.hurx,P.hury,'fur']);
  if(P.hump>.05)add(['o',bx-1,by-3,4*P.hump,2.5*P.hump,'fur']);
  if(P.spike>.5)for(let i=-4;i<=3;i+=2)add(['r',bx+i,by-bry-1.5,1,1.5,'fur']);
}

function collar(add,P){
  add(['o',P.hx+.5,P.hy+5.4,3.9,1.6,'collar']);
  add(['o',P.hx+.5,P.hy+6.1,3.5,.8,'collarD'],false);
}

function catShapes(P,{eyes,lx=0,ly=0,blink=false,angles,claw=false,wear=null}){
  const edge=[],fill=[],det=[];
  const add=(s,out=true)=>{if(out)edge.push(s);fill.push(s);};
  const leg=(i,color,paw)=>{
    const fx=P['f'+i+'x'],fy=P['f'+i+'y'];
    add(['s',P['l'+i+'x'],P['l'+i+'y'],fx,fy,2.8,color]);
    add(['o',fx+.3,fy-.1,1.6,1.15,paw]);
  };
  leg(0,'dark','creamD');leg(1,'dark','creamD');
  catTail(add,P,angles);
  wearBack(add,P,wear);
  catTorso(add,P);
  leg(2,'fur','white');leg(3,'fur','white');
  if(!wearNeck(add,det,P,wear))collar(add,P);
  const shut=blink&&(eyes==='open'||eyes==='wide'),hx=P.hx+lx*.6,hy=P.hy+ly*.7;
  head(add,det,hx,hy,{eyes:shut?'closed':eyes,lx,ly,ear:P.ear,turn:P.turn});
  wearTop(add,det,hx,hy,wear);
  const bx2=P.hx+1,by2=P.hy+7.1;
  det.push(['o',bx2,by2,1.4,1.4,'o'],['o',bx2,by2,1,1,'bell'],['r',bx2-.6,by2+.3,1.2,.5,'bellD'],['r',bx2-.6,by2-.7,.5,.5,'shine']);
  if(claw)det.push(['r',P.f3x+1.8,P.f3y-.8,.6,.5,'shine'],['r',P.f3x+1.8,P.f3y+.2,.6,.5,'shine']);
  return {edge,fill,det};
}

export const paint=(g,shapes,k)=>paintShapes(g,shapes,k,CAT);

export function drawCat(g,x,y,face,name,t,k=1,wear=null){
  const pose=ALIAS[name]??name,w=Object.fromEntries(POSES.map(p=>[p,p===pose?1:0]));
  const P=blend(w,{t,br:0,hop:Math.abs(Math.sin(t*8)),gait:1,ph:t*34,rise:name==='fall'?-1:1,wig:Math.sin(t*36),vib:Math.sin(t*40)*.6});
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(face<0)g.scale(-1,1);
  paint(g,catShapes(P,{eyes:EYES[pose],lx:1,ly:name==='look'?-1:0,angles:tailAim(P,t*P.tf),claw:pose==='swipe',wear}),k);
  g.restore();
}

function dotArt(g,t,k,size=1){
  const p=.5+.5*Math.sin(t*14);
  g.globalAlpha=.22+.16*p;oval(g,0,0,(4.5+p)*size*k,(4.5+p)*size*k,'#ff3b4e');
  g.globalAlpha=.5;oval(g,0,0,3*size*k,3*size*k,'#ff5a68');
  g.globalAlpha=1;oval(g,0,0,2*size*k,2*size*k,'#ff1f3a');
  rect(g,-k,-k,k,k,'#ffe3e6');
}

export function drawDot(g,x,y,t,size=1){
  g.save();
  g.translate(Math.round(x),Math.round(y));
  dotArt(g,t,1,size);
  g.restore();
}

export class Scene{
  constructor(){
    this.buf=surface(8,8);this.g=this.buf.getContext('2d');
    this.s=1;this.vw=W;this.vh=200;this.camX=0;this.camY=-200;
    this.bg=null;this.bgKey='';this.trail=[];this.bits=[];this.pops=[];this.puffs=[];
    this.calm=false;this.mood='';this.rig=null;this.pool=[];this.at=0;this.air=new AirFX();this.living=new LivingWorld();
    this.catBuf=surface(SW*R,SH*R);this.hop=new HopCue();
    this.shakeT=0;this.shakeF=0;
    this.look={cat:'',laser:''};this.hearts=[];this.waves=[];this.fishOwned=false;this.shooting=false;this.bitPool=[];this.prev={x:0,y:0,camX:0,camY:0};this.catPos=[0,0];
  }
  mark(world){const c=world.cat,prev=this.prev;prev.x=c.x;prev.y=c.y;prev.camX=this.camX;prev.camY=this.camY;}
  cheer(x,y){
    if(this.calm)return;
    for(let i=0;i<3;i++)this.hearts.push({x:x+(i-1)*7,y:y-i*2,vx:(i-1)*6,life:1.1+i*.15});
    if(this.rig)this.rig.vsy+=3;
  }
  heal(x,y){this.hearts.push({x,y,vx:0,life:1.2});}
  wave(x,y,amount){this.waves.push(makeWave(x,y,amount));}
  jolt(force){
    if(this.calm)return;
    this.shakeT=SHAKE;this.shakeF=force;
  }
  shakeShift(){
    if(this.calm||this.shakeT<=0)return [0,0];
    const a=this.shakeF*this.shakeT/SHAKE;
    return [Math.sin(this.shakeT*95)*a,Math.cos(this.shakeT*73)*a*.7];
  }
  stepHearts(dt){
    for(const h of this.hearts){h.x+=h.vx*dt;h.y-=16*dt;h.life-=dt;}
    this.hearts=this.hearts.filter(h=>h.life>0);
  }
  resize(cw,ch){
    const exact=Math.min(cw/150,ch/230),whole=Math.floor(exact);
    this.s=whole>=2&&whole/exact>.88?whole:exact;
    this.cw=cw;this.ch=ch;this.vw=cw/this.s;this.vh=ch/this.s;
    this.buf.width=Math.ceil(this.vw)+2;this.buf.height=Math.ceil(this.vh)+2;
    this.g=this.buf.getContext('2d');
    this.bgKey='';
  }
  span(world){return {top:world.level.top-52,bottom:34};}
  follow(world,dt,snap=false){
    const {top,bottom}=this.span(world);
    const wantY=this.vh>=bottom-top?(top+bottom)/2-this.vh/2:Math.max(top,Math.min(bottom-this.vh,world.cat.y-8-this.vh*.6));
    const wantX=this.vw>=W+16?W/2-this.vw/2:Math.max(-8,Math.min(W+8-this.vw,world.cat.x-this.vw/2));
    this.camY+=(wantY-this.camY)*(snap?1:ease(5.5,dt));
    this.camX+=(wantX-this.camX)*(snap?1:ease(4.5,dt));
    this.air.view(this.camY,this.vh);
  }
  toWorld(px,py){return {x:this.camX+px/this.s,y:this.camY+py/this.s};}
  toScreen(x,y){return [(x-this.camX)*this.s,(y-this.camY)*this.s];}
  addBit(x,y,vx,vy,life,color){
    if(this.bits.length>=MAX_BITS)return;
    const b=this.bitPool.pop()??{};Object.assign(b,{x,y,vx,vy,life,color});this.bits.push(b);
  }
  spark(x,y,colors,n=8,force=1){
    if(this.calm)return;
    for(let i=0;i<n;i++){const a=Math.random()*TAU,v=(30+Math.random()*60)*force;this.addBit(x,y,Math.cos(a)*v,Math.sin(a)*v-40*force,.5+Math.random()*.4,colors[i%colors.length]);}
  }
  pop(x,y,text,color){this.pops.push({x,y,text,color,life:1.1});}
  dust(x,y,force){
    if(this.calm)return;
    const n=Math.round(2+force*4);
    for(let i=0;i<n;i++){
      const side=i%2?1:-1,v=(18+Math.random()*26)*(.5+force*.6);
      this.puffs.push({x:x+side*(2+Math.random()*3),y:y-1,vx:side*v,vy:-6-Math.random()*10,r:1.4+Math.random()*1.2,life:.35+Math.random()*.2,max:.55});
    }
  }
  stepTrail(dt,L){
    for(const p of this.trail)p.life-=dt;
    if(L.on&&!L.memory){
      const last=this.trail[this.trail.length-1];
      if(last){
        const d=Math.hypot(L.x-last.x,L.y-last.y),n=Math.min(10,Math.floor(d/2.5));
        for(let i=1;i<n;i++)this.trail.push({x:lerp(last.x,L.x,i/n),y:lerp(last.y,L.y,i/n),life:TRAIL-(n-i)/n*dt});
      }
      this.trail.push({x:L.x,y:L.y,life:TRAIL});
    }
    this.trail=this.trail.filter(p=>p.life>0).slice(-48);
  }
  stepFrameSparks(dt,items){
    if(this.calm)return;
    for(const it of items){
      if(it.kind!=='frame'||it.state!=='fall'||Math.random()>=dt*24)continue;
      this.addBit(it.x+(Math.random()*2-1)*5,it.y-6+(Math.random()*2-1)*5,(Math.random()*2-1)*20,-20-Math.random()*20,.35+Math.random()*.2,Math.random()<.5?'#ffffff':'#fff09a');
    }
  }
  update(dt,world){
    this.shakeT=Math.max(0,this.shakeT-dt);
    for(const b of this.bits){b.vy+=260*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;}
    this.bitPool.push(...this.bits.filter(b=>b.life<=0));this.bits=this.bits.filter(b=>b.life>0);
    for(const p of this.puffs){const k=ease(5,dt);p.vx-=p.vx*k;p.vy-=p.vy*k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
    this.puffs=this.puffs.filter(p=>p.life>0);
    for(const p of this.pops){p.life-=dt;p.y-=18*dt;}
    this.pops=this.pops.filter(p=>p.life>0);
    this.stepTrail(dt,world.laser);
    this.stepFrameSparks(dt,world.items);
    this.stepHearts(dt);
    this.waves=stepWaves(this.waves,dt);
    this.stepBird(dt,world);
    this.animate(dt,world);
    this.air.update(dt,world,this.calm);
    this.living.step(dt,world);
    this.hop.step(dt,world);
  }
  stepBird(dt,world){
    const bird=world.goal;
    if(world.status==='won'&&typeof bird.endT==='number')this.stepFarewell(dt,world,bird);
    if(bird.state==='fly')this.flyBird(dt,bird);
  }
  stepFarewell(dt,world,bird){
    const prev=bird.endT;
    bird.endT=Math.min(endTime(world.level),prev+dt);
    if(prev>=.22||bird.endT<.22||bird.look==='bigbox'||staying(world))return;
    bird.state='fly';
    bird.flyT=0;
    if(!this.calm)this.sparkTakeoff(world.cat,bird);
  }
  sparkTakeoff(cat,bird){
    this.spark(bird.x,bird.y-5,['#6fb0f2','#d9eefc','#ffffff'],6,.55);
    this.spark(cat.x,cat.y-20,['#ffc63f','#fff09a','#ff3b4e','#ffffff'],8,1.2);
    if(bird.look==='trophy')this.spark(bird.x+(bird.flyDir<0?-4:4),bird.y-21,['#ffc63f','#fff09a','#ffffff'],3,.6);
  }
  flyBird(dt,bird){
    const prev=bird.flyT,t=prev+dt;
    bird.flyT=t;
    if(this.calm){
      if(t>.3)bird.state='gone';
      return;
    }
    bird.x=bird.flyX+bird.flyDir*36*(1-Math.exp(-3*t));
    bird.y=bird.flyY-40*t-Math.max(64,bird.flyY-this.camY)*t*t;
    if(Math.floor(t*16)>Math.floor(prev*16))this.spark(bird.x,bird.y-5,['#6fb0f2','#d9eefc','#ffffff'],2,.35);
    if(bird.y<this.camY-4)bird.state='gone';
  }
  rigPose(world,idle){
    const name=this.catPose(world,0,{mood:this.mood});
    return name==='stand'?(idle<.45?'run':'sit'):ALIAS[name]??name;
  }
  rigFor(world){
    if(this.rig?.world===world)return this.rig;
    const c=world.cat,pose=this.rigPose(world,1);
    this.rig={world,pose,w:Object.fromEntries(POSES.map(p=>[p,p===pose?1:0])),clock:0,idle:1,ph:0,gait:0,rise:1,tph:0,wph:0,vph:0,
      sx:1,sy:1,vsx:0,vsy:0,tilt:0,lx:.6,ly:0,air:c.air,face:c.face,land:0,skid:-9,vy:0,ang:null,P:null,emote:'',pop:1,vpop:0};
    return this.rig;
  }
  aimEyes(r,c,L,P,dt,world){
    let lx=r.pose==='sleep'?0:.5,ly=0;
    if(world?.status==='won'&&typeof world.goal?.endT==='number'){
      const b=world.goal;
      if(b.state==='gone'){lx=.7;ly=-1;}
      else{
        const dx=(b.x-(c.x+c.face*P.hx))*c.face,dy=(b.y-8)-(c.y+P.hy);
        lx=clamp(dx/22,-1,1);ly=clamp(dy/22,-1,1);
      }
    }else if(L.on){
      const dx=(L.x-(c.x+c.face*P.hx))*c.face,dy=L.y-(c.y+P.hy);
      lx=clamp(dx/22,-1,1);ly=clamp(dy/22,-1,1);
    }
    r.lx+=(lx-r.lx)*ease(12,dt);r.ly+=(ly-r.ly)*ease(12,dt);
  }
  triggerImpulses(r,c){
    if(this.calm)return;
    if(c.land>r.land+1e-6){const hit=clamp(r.vy/380,.35,1);r.vsy-=3.2*hit;r.vsx+=2.4*hit;this.dust(c.x,c.y,hit);}
    if(!r.air&&c.air){const boing=c.jump?.from?.kind==='cushion'&&!c.jump.pounce;r.vsy+=boing?4.4:2.6;r.vsx-=boing?2.6:1.4;this.dust(c.x,c.y,boing?.6:.3);}
    if(r.face!==c.face&&!c.air){
      r.vsx-=3.5;
      if(r.clock-r.skid>=.18){r.skid=r.clock;this.dust(c.x,c.y,.2);}
    }
  }
  stepSprings(r,tx,ty,dt){
    const n=Math.max(1,Math.ceil(dt*240)),h=dt/n,K=this.calm?300:420,D=this.calm?2*Math.sqrt(300):13;
    for(let i=0;i<n;i++){
      r.vsx+=((tx-r.sx)*K-r.vsx*D)*h;r.sx+=r.vsx*h;
      r.vsy+=((ty-r.sy)*K-r.vsy*D)*h;r.sy+=r.vsy*h;
      r.vpop+=((1-r.pop)*260-r.vpop*(this.calm?32:11))*h;r.pop+=r.vpop*h;
    }
  }
  animate(dt,world){
    const r=this.rigFor(world),c=world.cat,calm=this.calm;
    r.clock+=dt;
    r.idle=c.air||c.run?0:r.idle+dt;
    r.pose=this.rigPose(world,r.idle);
    const k=ease(RATE[r.pose],dt);
    for(const p of POSES)r.w[p]+=((p===r.pose?1:0)-r.w[p])*k;
    const speed=c.air?0:Math.abs(c.vx);
    if(!calm){r.ph+=speed*dt*TAU/16;r.wph+=(c.amague>0?74:36)*dt;r.vph+=40*dt;}
    r.gait+=(clamp(speed/50,0,1)-r.gait)*ease(10,dt);
    if(c.air){r.rise=clamp(-c.vy/260,-1,1);r.vy=c.vy;}
    const P=r.P=blend(r.w,{t:r.clock,br:calm?0:Math.sin(r.clock*1.8),hop:calm?0:Math.abs(Math.sin(r.clock*8)),gait:r.gait,ph:r.ph,rise:r.rise,wig:calm?0:Math.sin(r.wph),vib:calm?0:Math.sin(r.vph)*.6});
    const endSeq=world.status==='won'&&typeof world.goal?.endT==='number';
    if(!calm)r.tph+=(endSeq?Math.max(P.tf,5):P.tf)*dt;
    const aim=tailAim(calm?{...P,tamp:0}:endSeq?{...P,tamp:Math.max(P.tamp,.24)}:P,r.tph);
    r.ang=r.ang?r.ang.map((a,i)=>a+(aim[i]-a)*ease(20-i*2.4,dt)):aim;
    this.aimEyes(r,c,world.laser,P,dt,world);
    const tilt=calm?0:c.air?clamp(c.vy/560,-.42,.42):.04*r.gait;
    r.tilt+=(tilt-r.tilt)*ease(c.air?9:12,dt);
    const st=c.air?clamp(Math.abs(c.vy)/420,0,1)*.14:0;
    this.triggerImpulses(r,c);
    r.land=c.land;r.air=c.air;r.face=c.face;
    this.stepSprings(r,1-st*.7+.1*r.w.crouch,1+st-.12*r.w.crouch,dt);
    const emote=this.emoteOf(world);
    if(emote!==r.emote){r.emote=emote;if(emote&&!calm){r.pop=.2;r.vpop=0;}}
  }
  background(world){
    const ext=Math.ceil(Math.max(0,(this.vw-W)/2))+8;
    const {top,bottom}=this.span(world),mid=(top+bottom)/2;
    const y0=Math.floor(Math.min(top-20,mid-this.vh/2-4)),y1=Math.ceil(Math.max(bottom+6,mid+this.vh/2+4));
    const key=world.level.code+'|'+ext+'|'+y0+'|'+y1;
    if(key!==this.bgKey){this.bg=backdrop(world.level,ext,y0,y1-y0);this.bgKey=key;this.bgAt=[-ext,y0];}
    return this.bg;
  }
  catPose(world,t,{mood}={}){
    const c=world.cat;
    if(world.status==='won'&&typeof world.goal?.endT==='number'){
      const et=world.goal.endT;
      return staying(world)?'happy':world.goal.look==='bigbox'?(et<.3?'crouch':'sleep'):et<.18?'crouch':et<.38?'swipe':'look';
    }
    const m=world.mood;
    return c.air?(c.vy<0?'jump':'fall'):c.amague>0||c.crouch>0?'crouch':c.swipe>0?'swipe':c.run?'run':c.kneading?'knead':
      world.status==='won'||c.happy>0||mood==='happy'?'happy':world.status==='lost'||m==='far'||m==='angry'?'angry':
      m==='bored'?'sleep':m==='confused'?'look':m==='wait'?(world.touched?'look':'sleep'):'stand';
  }
  emoteOf(world){
    if(staying(world))return 'heart';
    if(world.status==='won'&&typeof world.goal?.endT==='number')return world.goal.look==='bigbox'&&world.goal.endT>.5?'zz':'';
    const name=this.catPose(world,0,{mood:this.mood}),c=world.cat;
    if(world.status==='won'||c.happy>0||c.kneading)return 'heart';
    if(name==='angry')return 'anger';
    if(world.tempt)return 'tempt';
    if(name==='sleep'&&(world.touched||world.mood==='bored'))return 'zz';
    if(name==='look'&&world.mood==='confused')return 'ask';
    return '';
  }
  stamp(ctx,art,x,y,{w,h,ox,oy,k=1,rot=0,scale=1,pivot=0,alpha=1}){
    let c=this.pool[this.at++];
    if(!c){c=surface(8,8);this.pool.push(c);}
    const cw=w*k,ch=h*k;
    if(c.width<cw||c.height<ch){c.width=Math.max(c.width,cw);c.height=Math.max(c.height,ch);}
    const g=c.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=false;
    g.clearRect(0,0,cw,ch);
    g.translate(ox*k,oy*k);
    art(g);
    ctx.save();
    ctx.translate(x,y+pivot);
    if(rot)ctx.rotate(rot);
    if(scale!==1)ctx.scale(scale,scale);
    ctx.globalAlpha=alpha;
    ctx.drawImage(c,0,0,cw,ch,-ox,-oy-pivot,w,h);
    ctx.restore();
  }
  lamp(ctx,p,top){
    const cx=p.base+p.w/2,lx=p.x+p.w/2,art=lampArt(p.w);
    ctx.globalAlpha=.8;ctx.strokeStyle='#6f5a6c';ctx.lineWidth=1;ctx.setLineDash([1,1]);
    ctx.beginPath();ctx.moveTo(cx+.5,top);ctx.lineTo(lx+.5,p.y-1);ctx.stroke();
    ctx.setLineDash([]);ctx.globalAlpha=1;
    ctx.fillStyle='#6f5a6c';ctx.fillRect(Math.round(cx-3),top,7,3);
    ctx.drawImage(art,lx-art.width/2,p.y-2);
  }
  box(ctx,p,now,calm,t=0,onBox=false,demo=false){
    const age=now-p.changed,art=p.kind==='box'?(p.secret?(g,x,y,w)=>drawSecretBox(g,x,y,w,t):drawBox):p.kind==='slip'?(g,x,y,w)=>drawSlip(g,x,y,w,p.dir??1,t):drawShelf;
    if(p.state==='rest'){
      const pop=calm||age>.3?1:clamp(age/.3,0,1);
      if(pop<1)this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),p.x+p.w/2,p.y+11,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,scale:.4+.6*pop+Math.sin(pop*PI)*.15});
      else if(demo&&!calm){
        ctx.save();ctx.translate(Math.sin(now*45)*1.4,0);art(ctx,p.x,p.y,p.w);ctx.restore();
      }else art(ctx,p.x,p.y,p.w);
    }else if(p.state==='shake'){
      const k=clamp(age/p.shakeFor,0,1),j=calm?0:Math.round(Math.sin(age*(30+40*k))*(.6+1.4*k));
      this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),p.x+p.w/2+j,p.y+11,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,rot:calm?0:Math.sin(age*25)*.05*k});
    }else if(!calm&&age<.6){
      this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),p.x+p.w/2,p.y+11+.5*G_FALL*age*age,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,rot:age*3,alpha:1-age/.6,pivot:-5});
    }
    if(p.secret)drawSecretHint(ctx,p,now,onBox,calm);
  }
  drawCatRig(ctx,world){
    const r=this.rigFor(world),c=world.cat;
    if(!r.P)this.animate(0,world);
    let eyes='open',most=-1;
    for(const p of POSES)if(r.w[p]>most){most=r.w[p];eyes=EYES[p];}
    const g=this.catBuf.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
    g.clearRect(0,0,this.catBuf.width,this.catBuf.height);
    g.translate(OX*R,OY*R);
    const heed=this.hop.ears(c),perk=world.tempt?.4:(heed?.perk??0)*.3;
    const P=perk?{...r.P,ear:Math.min(r.P.ear,-perk),turn:heed?.turn??0}:r.P;
    paint(g,catShapes(P,{eyes,lx:r.lx,ly:r.ly,blink:!this.calm&&r.clock%3.6<.11,angles:r.ang,claw:r.w.swipe>.5,wear:this.wearOf(r,c)}),R);
    const [px,py]=this.catPos,[dx,dy]=this.endShift(world,c,px);
    const into=c.air?0:c.plat?.openK??0;
    ctx.save();
    if(into){ctx.beginPath();ctx.rect(px-60,py-90,120,91);ctx.clip();}
    ctx.translate(px+dx,py+dy-6+into*30);
    ctx.rotate(c.face*r.tilt);
    ctx.translate(0,6);
    ctx.scale(c.face*r.sx,r.sy);
    ctx.drawImage(this.catBuf,-OX,-OY,SW,SH);
    ctx.restore();
  }
  wearOf(r,c){
    const kind=this.look.cat;
    if(!kind)return null;
    const calm=this.calm,fast=c.air?1:0;
    return {kind,flap:calm?0:Math.sin(r.clock*(5+9*fast))*(.8+1.7*fast),bob:calm?0:Math.abs(Math.sin(r.clock*(4+6*fast)))*(1+fast)};
  }
  endShift(world,c,x0=c.x){
    const goal=world.goal;
    if(world.status!=='won'||typeof goal?.endT!=='number')return [0,0];
    if(goal.look==='bigbox'){
      const u=this.calm?1:clamp((goal.endT-.05)/.25,0,1);
      return [(goal.x-x0)*u,4*u-8*Math.sin(PI*u)];
    }
    if(staying(world)){
      const u=this.calm?1:clamp(goal.endT/.3,0,1);
      return [(goal.x-c.face*17-x0)*u,-5*Math.sin(PI*u)];
    }
    if(this.calm)return [0,0];
    const u=clamp((goal.endT-.18)/.20,0,1),arc=Math.sin(PI*u);
    return [clamp(x0+c.face*3*arc,c.plat.x+1,c.plat.x+c.plat.w-1)-x0,-4*arc];
  }
  drawWorldPlats(ctx,world,ft,calm,top){
    for(const p of world.plats){
      if(NIGHT_KINDS.has(p.kind))drawNightPlat(ctx,p,world,ft,calm);
      else if(p.kind==='pillow')drawPillow(ctx,p,world.level.theme);
      else if(p.kind==='lamp')this.lamp(ctx,p,top);
      else if(p.kind==='slide')drawTray(ctx,p.x,p.y,p.w);
      else if(p.kind==='cushion')drawCushion(ctx,p.x,p.y,p.w,ft,calm?9:world.time-p.hitT);
      else if(p.kind==='box'||p.kind==='slip'||quakes(world.level,p))this.box(ctx,p,world.time,calm,ft,!world.cat.air&&world.cat.plat===p,!!world.dog&&world.dog.state==='demo'&&quakes(world.level,p));
    }
  }
  drawTarget(ctx,world){
    const q=world.target;
    if(!q||q===world.cat.plat||q.kind==='floor')return;
    if(world.reach&&!world.short){
      rect(ctx,q.x,q.y-2,q.w,2,'#fffbd0');
      for(const x of [q.x-9,q.x+q.w+2])ctx.drawImage(PAW_MARK,Math.round(x),Math.round(q.y-6));
      return;
    }
    const am=world.amague;
    ctx.globalAlpha=am?.55+.3*Math.sin(world.time*14):.6;
    dashed(ctx,q,am?'#ffc63f':'#ee3b48',am?[2,2]:[3,3]);
  }
  drawHints(ctx,world,t,calm){
    ctx.globalAlpha=calm?.3:.24+.1*Math.sin(t*5);
    ctx.fillStyle='#fffbd0';
    const shift=calm?0:(t*10)%6;
    for(const q of world.reachableFrom(world.cat.plat)){
      if(q===world.target||q.kind==='floor'||q.y>=world.cat.plat.y)continue;
      const end=q.x+q.w-1;
      for(let x=q.x+shift-6;x<end;x+=6){
        const a=Math.max(x,q.x),b=Math.min(x+3,end);
        if(b>a)ctx.fillRect(a,q.y-2,b-a,1);
      }
    }
    ctx.globalAlpha=1;
    drawRugGoal(ctx,world);
    this.drawTarget(ctx,world);
  }
  drawEmote(ctx,cat,t,calm){
    const r=this.rig;
    if(!r.emote)return;
    const [px,py]=this.catPos,icon=r.emote==='tempt'?PINK_BANG:ICON[r.emote];
    this.stamp(ctx,g=>{
      rect(g,-7,-6,14,12,CAT.o);rect(g,-6,-5,12,10,'#ffffff');rect(g,-1,6,3,2,CAT.o);rect(g,0,5,1,2,'#ffffff');
      g.drawImage(icon,Math.round(-icon.width/2),Math.round(-icon.height/2));
    },px+cat.face*2,py-34+(calm?0:Math.sin(t*6)),{w:20,h:20,ox:10,oy:9,scale:Math.max(0,r.pop),pivot:8});
  }
  drawLaser(ctx,world,ft,touchOrigin){
    const L=world.laser;
    if(!L.on||L.memory)return;
    const end=L.raw??L,from=touchOrigin??{x:this.camX+this.vw+16,y:this.camY+this.vh+16};
    ctx.globalAlpha=touchOrigin?.22:.13;ctx.strokeStyle='#ff3b4e';ctx.lineWidth=1;ctx.setLineDash([1,1]);
    ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(end.x,end.y);ctx.stroke();
    ctx.setLineDash([]);
    if(touchOrigin){
      ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(from.x,from.y,9,0,TAU);ctx.stroke();
      ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(from.x,from.y,11,0,TAU);ctx.stroke();
    }
    const style=LASER_STYLE[this.look.laser]?this.look.laser:'';
    if(style)return this.drawMagic(ctx,world,ft,style);
    ctx.fillStyle='#ff3b4e';
    for(const p of this.trail){
      const q=Math.max(0,p.life/TRAIL),z=.6+q*1.6;
      ctx.globalAlpha=.45*q;ctx.fillRect(p.x-z/2,p.y-z/2,z,z);
    }
    ctx.globalAlpha=1;
    this.air.drawBloom(ctx,L.x,L.y,ft,this.calm);
    this.stamp(ctx,g=>dotArt(g,ft,R),L.x,L.y,{w:26,h:26,ox:13,oy:13,k:R});
  }
  drawMagic(ctx,world,ft,style){
    const L=world.laser,still=world.stillT>.4;
    drawMarks(ctx,this.trail,style,TRAIL);
    this.stamp(ctx,g=>magicDot(g,ft,R,style,still),L.x,L.y,{w:30,h:30,ox:15,oy:15,k:R});
  }
  drawGoalBox(ctx,world,front){
    const goal=world.goal;
    if(goal?.look!=='bigbox')return;
    (front?bigBoxFront:bigBoxBack)(ctx,goal.x,goal.y);
  }
  drawTubes(ctx,world,calm){
    for(const it of world.items){
      const pose=it.state==='used'&&tubePose(it,calm);
      if(pose)this.stamp(ctx,tubeArt,it.x+pose.dx,it.y+pose.dy,{w:18,h:18,ox:9,oy:14,pivot:-5,...pose});
    }
  }
  drawGoalCue(ctx,world,t,calm){
    const cue=goalCueInfo(world,this.camX,this.camY,this.vw,this.vh);
    if(!cue)return;
    const y=cue.y+(calm?0:Math.sin(t*TAU/1.2));
    this.stamp(ctx,g=>goalCueArt(g,cue.above,cue.dark),cue.x,y,{w:14,h:18,ox:7,oy:9,alpha:cue.dark?.65:1});
  }
  draw(ctx,world,t,{calm=false,hints=true,mood,touchOrigin=null,alpha=1}={}){
    this.calm=calm;this.mood=mood;this.at=0;
    const cat=world.cat,camX=this.camX,camY=this.camY,[dx,dy]=this.shakeShift(),p=this.prev,a=clamp(alpha,0,1);
    this.catPos=[lerp(p.x,cat.x,a),lerp(p.y,cat.y,a)];this.camX=lerp(p.camX,camX,a)+dx;this.camY=lerp(p.camY,camY,a)+dy;
    this.paintWorld(ctx,world,t,{calm,hints,touchOrigin});
    this.camX=camX;this.camY=camY;
  }
  paintWorld(ctx,world,t,{calm,hints,touchOrigin}){
    const g=this.g,ox=Math.floor(this.camX),oy=Math.floor(this.camY),s=this.s;
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
    const bg=this.background(world);
    g.fillStyle=THEMES[world.level.theme].ceil;g.fillRect(0,0,this.buf.width,this.buf.height);
    g.drawImage(bg,this.bgAt[0]-ox,this.bgAt[1]-oy);
    g.translate(-ox,-oy);
    this.living.draw(g,world,calm);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(this.buf,-(this.camX-ox)*s,-(this.camY-oy)*s,this.buf.width*s,this.buf.height*s);
    ctx.setTransform(s,0,0,s,-this.camX*s,-this.camY*s);
    const cat=world.cat,ft=calm?0:t;
    if(world.level.dream!==undefined)drawSkyFish(ctx,world.level,ft,calm);
    if(world.level.theme==='moonroof')drawRoofSky(ctx,world.level,ft,calm,this);
    drawHum(ctx,world,ft,calm);
    this.drawWorldPlats(ctx,world,ft,calm,world.level.top-34);
    drawMirrorBack(ctx,world,ft,calm);
    if(world.roomba)drawRoomba(ctx,world.roomba,ft,calm,world.time);
    if(world.dog)drawDog(ctx,world.dog,ft,calm,world.time);
    this.air.drawMotes(ctx,ft);
    if(hints&&!cat.air&&world.status==='play')this.drawHints(ctx,world,t,calm);
    const endSeq=world.status==='won'&&typeof world.goal?.endT==='number';
    if(world.fish?.state==='rest')drawFish(ctx,world.fish,ft,{calm,owned:this.fishOwned});
    this.drawGoalBox(ctx,world,false);
    for(const it of world.items)if(it.state!=='gone'&&!withBox(it)&&!(endSeq&&it.kind==='goal')&&it.look!=='bigbox'&&it.tubeT===undefined)
      this.stamp(ctx,g=>itemArt(g,it,ft,itemScale(it)),it.x,it.y+itemBob(it,ft),{w:36,h:36,ox:18,oy:28,k:itemScale(it),rot:it.state==='fall'||it.state==='roll'?it.angle:0,pivot:-5});
    for(const p of this.puffs){
      const q=p.life/p.max,rad=p.r*(1.8-q*.8);
      this.stamp(ctx,g=>oval(g,0,0,rad*R,rad*R*.75,'#fff4e2'),p.x,p.y,{w:12,h:10,ox:6,oy:5,k:R,alpha:Math.min(1,q*1.6)*.7});
    }
    this.drawCatRig(ctx,world);
    this.drawTubes(ctx,world,calm);
    drawNightFront(ctx,world,ft,calm);
    drawMirrorFront(ctx,world);
    this.drawGoalBox(ctx,world,true);
    if(endSeq&&world.goal.state!=='gone'&&world.goal.look!=='bigbox')
      this.stamp(ctx,g=>itemArt(g,world.goal,ft,itemScale(world.goal)),world.goal.x,world.goal.y+itemBob(world.goal,ft),{w:36,h:36,ox:18,oy:28,k:itemScale(world.goal),pivot:-5});
    drawDark(ctx,world,this);
    drawPawStars(ctx,world,calm);
    if(hints&&world.status==='play'){
      drawEcho(ctx,this.hop,world,this);
      drawHopCue(ctx,this.hop,ft);
    }
    drawWaves(ctx,this.waves,calm);
    this.drawEmote(ctx,cat,t,calm);
    for(const h of this.hearts){ctx.globalAlpha=Math.min(1,h.life*2);drawHeart(ctx,h.x,h.y);}
    for(const b of this.bits){ctx.globalAlpha=Math.min(1,b.life*2);ctx.fillStyle=b.color;ctx.fillRect(b.x,b.y,2,2);}
    ctx.globalAlpha=1;
    this.drawLaser(ctx,world,ft,touchOrigin);
    this.drawGoalCue(ctx,world,ft,calm);
    ctx.globalAlpha=1;
    ctx.setTransform(1,0,0,1,0,0);
  }
}
