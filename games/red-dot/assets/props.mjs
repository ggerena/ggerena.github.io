import {surface,oval,rect,tri} from './pixel.mjs';
import {drawInflated} from './vacuum-art.mjs';

const TAU=Math.PI*2;
export const WOOD={o:'#3a2418',top:'#f2c48a',mid:'#c98b4f',low:'#8f5a32'};
export const LIVE=new Set(['floor','lamp','slide','cushion','box','slip']);
const WAX={top:'#ffffff',mid:'#9fd8ec',low:'#4f9fc0',mark:'#2f86a8'};
const DOGC={o:'#302039',fur:'#e69a56',lite:'#ffc785',dark:'#ac573d',cream:'#fff0d3',nose:'#302039',tongue:'#ff8298',collar:'#ed394b',tag:'#ffd052',shine:'#ffffff',blush:'#f47e70',shade:'#c67543'};
const PILLOW={fill:'#f58fae',lite:'#ffc4d6',dark:'#c95f86',button:'#fff2c8'};
const CARD={fill:'#d9a560',lite:'#f1c98a',dark:'#a8743a',tape:'#f3e3b8'};

function drawBrackets(g,x,y,w){
  for(const bx of [x+3,x+w-7])for(let i=0;i<4;i++){rect(g,bx-1+i,y+5+i,5-i,1,WOOD.o);rect(g,bx+i,y+5+i,Math.max(1,3-i),1,WOOD.low);}
}

export function drawShelf(g,x,y,w){
  rect(g,x-1,y-1,w+2,6,WOOD.o);
  rect(g,x,y,w,1,WOOD.top);rect(g,x,y+1,w,2,WOOD.mid);rect(g,x,y+3,w,1,WOOD.low);
  drawBrackets(g,x,y,w);
}

export function drawSlip(g,x,y,w,dir=1,t=0){
  rect(g,x-1,y-1,w+2,6,WOOD.o);
  rect(g,x,y,w,1,WAX.top);rect(g,x,y+1,w,2,WAX.mid);rect(g,x,y+3,w,1,WAX.low);
  drawBrackets(g,x,y,w);
  const gx=x+2+((t*18)%(w+20))-10;
  if(gx>x&&gx<x+w-4){rect(g,gx,y+1,3,1,'#ffffff');rect(g,gx+3,y+2,2,1,'#e8fbff');}
  rect(g,x+2,y+2,Math.min(6,w/5),1,'#d8f4fb');
  drawSlipChevrons(g,x,y,w,dir,t);
}

function drawSlipChevrons(g,x,y,w,dir,t){
  g.globalAlpha=.55;
  const step=7,shift=Math.floor((t*8)%step)*dir;
  for(let cx=x+11;cx<x+w-13;cx+=step){
    const ax=cx+shift;
    if(ax<x+10||ax>x+w-12)continue;
    rect(g,ax-dir,y+5,1,1,WAX.mark);rect(g,ax,y+6,1,1,WAX.mark);rect(g,ax-dir,y+7,1,1,WAX.mark);
  }
  g.globalAlpha=1;
}

export function drawRoomba(g,R,t,calm,now){
  const x=Math.round(R.x),d=R.dir;
  if(!calm)for(let i=1;i<=4;i++){g.globalAlpha=.5-i*.1;rect(g,x-d*(9+i*5)+((i*7)%3)-1,-2-(i&1),2,1,'#cdb9a2');rect(g,x-d*(11+i*5),-1,1,1,'#e9dccb');}
  g.globalAlpha=.2;rect(g,x-9,-1,18,1,'#2b1d2e');g.globalAlpha=1;
  drawInflated(g,R.plat,{base:0,lightY:-4,t,now,calm},()=>roombaBody(g,x,d,t,calm));
  if(!calm&&now-R.hitT<.5)for(const [dx,dy] of [[-11,-9],[10,-10],[0,-12]])rect(g,x+dx,dy,1,2,'#ff6f95');
}

function roombaBody(g,x,d,t,calm){
  rect(g,x-8,-7,16,7,'#2b1d2e');rect(g,x-9,-6,18,5,'#2b1d2e');
  rect(g,x-7,-6,14,5,'#5b6378');rect(g,x-8,-5,16,3,'#5b6378');
  rect(g,x-6,-6,12,1,'#8f97ad');rect(g,x-7,-5,4,1,'#8f97ad');
  rect(g,x-8,-3,16,1,'#3f4559');
  rect(g,x+(d>0?6:-8),-5,2,3,'#c9ccd8');
  const on=calm||Math.sin(t*7)>-.2;
  rect(g,x-1,-7,3,1,on?'#ff1f3a':'#7a2030');
  if(on){g.globalAlpha=.35;rect(g,x-2,-8,5,1,'#ff6b7a');g.globalAlpha=1;}
}

function dogLegs(add,sit,step){
  if(sit){add(-5,-4,5,3,'fur');add(-3,-2.5,3,1.5,'cream');add(4,-5,2,4,'fur');add(5,-2.5,2.5,1.5,'cream');return;}
  for(const [x,d,c] of [[-5,-1,'shade'],[5,1,'shade'],[-6,1,'fur'],[4,-1,'fur']]){
    const dx=Math.round(step*d*2),up=Math.max(0,Math.round(step*d));
    add(x+dx*.5,-5-up,1.8,3.5,c);add(x+dx+.5,-2.5-up,2.2,1.5,'cream');
  }
}

function dogTail(add,by,wag,sit){
  const rise=sit?3:6;
  for(let i=0;i<=7;i++){const u=i/7;add(-6-6*u+2*u*u+wag*u*u,by+1-rise*u*u,1.6,1.6,i>=6?'cream':'fur');}
}

function dogEyes(g,x,y,state){
  const {o,shine,blush}=DOGC;
  if(state==='stun'){rect(g,x-1,y,1,1,o);rect(g,x,y-1,2,1,o);rect(g,x+2,y,1,1,o);}
  else if(state==='warn'){rect(g,x-1,y-2,2,1,o);rect(g,x+1,y-1,2,1,o);rect(g,x+1,y,1,1,o);}
  else{oval(g,x+1,y,1.7,2,o);rect(g,x,y-1,1,1,shine);}
  rect(g,x-2,y+2,2,1,blush);
}

function dogMouth(g,x,y,state){
  const {o,tongue,shine}=DOGC;
  if(state==='bark'||state==='demo'){oval(g,x+4,y+3,3,2.5,o);oval(g,x+4,y+4,1.8,1,tongue);}
  else if(state==='stun'){oval(g,x+3,y+3,2.5,1.5,o);oval(g,x+4,y+4.5,1.5,2,tongue);}
  else if(state==='warn'){rect(g,x+2,y+3,4,1,o);rect(g,x+4,y+4,1,1,shine);}
  else{rect(g,x+2,y+2,1,1,o);rect(g,x+3,y+3,2,1,o);}
}

function dogHead(add,x,y,state,flop){
  const back=state==='warn'?-1:0;
  add(x,y,6,5.5,'fur');add(x-1,y-3,3.5,1.5,'lite');add(x+3,y+1.5,4.5,3,'cream');
  add(x-4+back,y-1,2.8,3.5,'dark');add(x-4+back-flop,y+1.5,2.6,3.5,'dark');
}

function dogFace(g,x,y,state){
  const {nose,shine,collar,tag}=DOGC;
  oval(g,x-1,y+5,4,1.3,collar);oval(g,x+1,y+6,1.4,1.4,tag);rect(g,x,y+5,1,1,shine);
  dogEyes(g,x,y-1,state);dogMouth(g,x,y,state);
  oval(g,x+6,y+.5,1.8,1.4,nose);rect(g,x+5,y,1,1,shine);
}

function dogPaint(g,parts){
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])for(const [x,y,rx,ry] of parts)oval(g,x+dx,y+dy,rx,ry,DOGC.o);
  for(const [x,y,rx,ry,c] of parts)oval(g,x,y,rx,ry,DOGC[c]);
}

function dogPose(state,step){
  if(state==='stun')return {by:-6,hx:5,hy:-14};
  if(state==='warn')return {by:-7,hx:9,hy:-10};
  return {by:-8,hx:8,hy:state==='bark'||state==='demo'?-16:-14+Math.round(Math.abs(step))};
}

function dogBody(g,state,t,calm){
  const sit=state==='stun',step=state==='walk'&&!calm?Math.sin(t*12):0,wag=calm?0:Math.round(Math.sin(t*(sit?5:13))*1.5);
  const {by,hx,hy}=dogPose(state,step),parts=[],add=(...part)=>parts.push(part);
  dogTail(add,by,wag,sit);dogLegs(add,sit,step);
  add(-1,by,sit?7:8,sit?5:4.5,'fur');add(-1,by+2,5.5,2,'cream');add(-4,by-1,3,2.5,'dark');add(-2,by-3,2,1,'lite');add(4,by-1,3.5,4,'fur');
  dogHead(add,hx,hy,state,Math.round(step));dogPaint(g,parts);dogFace(g,hx,hy,state);
}

function drawBarkWaves(g,calm,age){
  g.strokeStyle='#ff6f95';g.lineWidth=1;
  for(let i=0;i<3;i++){
    const r=5+i*5+(calm?0:age*24);
    g.globalAlpha=Math.max(0,.8-i*.2-(calm?0:age*1.2));
    g.beginPath();g.arc(17,-14,r,-1,.7);g.stroke();
  }
  g.globalAlpha=1;
}

function drawDogWarn(g,x,calm,age){
  if(!calm&&Math.sin(age*18)<=-.6)return;
  const pop=calm?1:Math.min(1,age*6),bob=calm?0:Math.round(Math.sin(age*14)),by=-34+bob;
  const w=Math.round(9*pop),h=Math.round(11*pop);
  rect(g,x-w/2-1,by-1,w+2,h+2,'#2b1d2e');rect(g,x-w/2,by,w,h,'#ffc63f');
  rect(g,x-1,by+2,2,4,'#2b1d2e');rect(g,x-1,by+7,2,2,'#2b1d2e');
  rect(g,x-1,by+h+1,3,2,'#2b1d2e');
}

function drawDogStun(g,x,dir,t,calm){
  for(let i=0;i<3;i++){
    const a=(calm?0:t*4)+i*TAU/3,sx=x+dir*7+Math.cos(a)*8,sy=-25+Math.sin(a)*2.5;
    rect(g,sx-1,sy,3,1,'#ffc63f');rect(g,sx,sy-1,1,3,'#ffc63f');rect(g,sx,sy,1,1,'#ffffff');
  }
}

export function drawDog(g,D,t,calm,now){
  const x=Math.round(D.x),age=now-D.changed,dir=D.dir;
  g.globalAlpha=.2;oval(g,x,0,12,1,'#2b1d2e');g.globalAlpha=1;
  g.save();g.translate(x,0);if(dir<0)g.scale(-1,1);
  const jit=D.state==='warn'&&!calm?Math.round(Math.sin(age*40)*.6):0;
  g.translate(jit,0);
  dogBody(g,D.state,t,calm);
  if(D.state==='bark'||D.state==='demo')drawBarkWaves(g,calm,age);
  g.restore();
  if(D.state==='warn')drawDogWarn(g,x,calm,age);
  else if(D.state==='stun')drawDogStun(g,x,dir,t,calm);
}

function couch(g,p,color,dark,light){
  const {x,w,y}=p;
  rect(g,x-1,y-15,w+2,16,'#5a3340');rect(g,x,y-14,w,14,dark);rect(g,x+2,y-12,w-4,1,color);
  for(const ax of [x-6,x+w])rect(g,ax-1,y-9,8,10-y,'#5a3340'),rect(g,ax,y-8,6,9-y-1,dark),rect(g,ax,y-8,6,1,color);
  rect(g,x-1,y-1,w+2,8,'#5a3340');rect(g,x,y,w,6,color);rect(g,x,y,w,1,light);
  for(let i=1;i<3;i++)rect(g,x+Math.round(w*i/3),y+1,1,5,dark);
  rect(g,x-6,y+6,w+12,-y-8,'#5a3340');rect(g,x-5,y+7,w+10,-y-10,dark);
  for(const lx of [x-4,x+w+2])rect(g,lx,-2,2,2,'#3a2418');
}

function drawCounter(g,p){
  const {x,w,y}=p;
  rect(g,x-2,y-1,w+4,5,'#3a2418');rect(g,x-1,y,w+2,1,'#ffffff');rect(g,x-1,y+1,w+2,2,'#e7e3dc');
  rect(g,x,y+4,w,-y-4,'#3a2418');rect(g,x+1,y+4,w-2,-y-5,'#9fd0c8');
  for(let dx=x+Math.floor(w/2);dx<x+w;dx+=w)rect(g,dx,y+4,1,-y-5,'#3a2418');
  for(const hx of [x+Math.floor(w/4)-3,x+Math.floor(w*3/4)-3])rect(g,hx,y+8,6,1,'#3a2418');
}

function drawTable(g,p){
  rect(g,p.x-1,p.y-1,p.w+2,5,WOOD.o);rect(g,p.x,p.y,p.w,1,WOOD.top);rect(g,p.x,p.y+1,p.w,2,'#a86b3c');
  for(const lx of [p.x+3,p.x+p.w-6]){rect(g,lx-1,p.y+4,4,-p.y-4,WOOD.o);rect(g,lx,p.y+4,2,-p.y-4,WOOD.low);}
}

const PLAT_DRAW={
  shelf:(g,p)=>drawShelf(g,p.x,p.y,p.w),
  sofa:(g,p)=>couch(g,p,'#ef8a74','#c8604f','#ffc0ac'),
  armchair:(g,p)=>couch(g,p,'#f0c050','#c8902c','#ffe49a'),
  counter:drawCounter,
  table:drawTable,
};

export function drawPlat(g,p,t){
  PLAT_DRAW[p.kind]?.(g,p,t);
}

const LAMPS=new Map();
export function lampArt(w){
  let c=LAMPS.get(w);
  if(c)return c;
  const half=Math.ceil(Math.max(w*.7,w/2+6))+2;
  c=surface(half*2,28);
  const g=c.getContext('2d');
  g.translate(half,2);
  g.globalAlpha=.28;oval(g,0,16,w*.7,8,'#fff3b0');g.globalAlpha=1;
  for(let i=0;i<10;i++){const h=w/2+i*.5;rect(g,-h-1,i-1,h*2+2,2,'#3a2418');}
  for(let i=0;i<9;i++){const h=w/2+i*.5-1;rect(g,-h,i,h*2,1,i<2?'#ffe9a8':i>6?'#e39a3a':'#ffc85a');}
  oval(g,0,11,3,2,'#fff7d0');
  LAMPS.set(w,c);
  return c;
}

export function rail(g,p){
  const x0=p.x-p.slide-2,x1=p.x+p.slide+p.w+2,y=p.y+6;
  rect(g,x0,y-1,x1-x0,3,'#6f5a6c');rect(g,x0,y,x1-x0,1,'#b7a3b5');
  for(const [ex,d] of [[x0,-1],[x1,1]]){
    rect(g,ex-1,y-3,3,7,'#6f5a6c');
    for(let i=0;i<3;i++)rect(g,ex+d*(3+i),y-2+i,1,5-2*i,'#6f5a6c');
  }
}

export function drawTray(g,x,y,w){
  rect(g,x-1,y-1,w+2,6,'#3a2418');
  rect(g,x,y,w,1,'#f6f1e7');rect(g,x,y+1,w,2,'#c9ccd8');rect(g,x,y+3,w,1,'#8f93a8');
  for(const hx of [x-3,x+w])rect(g,hx,y,3,3,'#3a2418'),rect(g,hx+(hx<x?1:0),y+1,2,1,'#c9ccd8');
  rect(g,x+w/2-4,y+5,8,3,'#3a2418');rect(g,x+w/2-3,y+5,6,2,'#8f93a8');
}

function drawCushionSprings(g,x,y,w,top,h){
  rect(g,x+3,y+12,w-6,4,WOOD.o);rect(g,x+4,y+12,w-8,1,WOOD.top);rect(g,x+4,y+13,w-8,2,WOOD.mid);
  for(const sx of [x+7,x+w-11])for(let i=0;i<3;i++){
    rect(g,sx+(i&1)*2,top+h+i*2-1,3,1,'#6f5a6c');
    rect(g,sx+(i&1?0:2),top+h+i*2,3,1,'#b7a3b5');
  }
}

function drawCushionArrows(g,cx,y,t){
  const bob=Math.round((Math.sin(t*5)+1)*1.5),ay=y-12-bob;
  for(const [dy,a] of [[0,1],[4,.6]]){
    g.globalAlpha=a;
    for(let i=0;i<4;i++)rect(g,cx-i-1,ay+dy+i,2+i*2,2,'#3a2418');
    for(let i=0;i<3;i++)rect(g,cx-i,ay+dy+i+1,i*2+1,1,'#ff6f95');
  }
  g.globalAlpha=1;
}

export function drawCushion(g,x,y,w,t,hit=9){
  const k=Math.max(0,1-hit/.45),sq=Math.sin(hit*22)*k*2.4,floor=y>-16,base=floor?-y:8;
  const top=y-2+sq,h=base+2-sq,cx=x+w/2,st=Math.max(0,sq)*.7;
  if(!floor)drawCushionSprings(g,x,y,w,top,h);
  const L=x-st,R2=w+st*2;
  rect(g,L-1,top+1,R2+2,h-2,'#3a2418');rect(g,L+1,top-1,R2-2,h+2,'#3a2418');rect(g,L,top,R2,h,'#3a2418');
  rect(g,L,top+1,R2,h-2,PILLOW.fill);rect(g,L+1,top,R2-2,h,PILLOW.fill);
  rect(g,L+2,top+1,R2-4,1,PILLOW.lite);rect(g,L+1,top+2,2,1,PILLOW.lite);
  rect(g,L+1,top+h-2,R2-2,1,PILLOW.dark);rect(g,L+2,top+h-1,R2-4,1,PILLOW.dark);
  for(const [tx,ty] of [[L-2,top-1],[L+R2,top-1],[L-2,top+h-1],[L+R2,top+h-1]])rect(g,tx,ty,2,2,'#3a2418'),rect(g,tx+(tx<L?1:0),ty+(ty<top?1:0),1,1,PILLOW.fill);
  for(const bx of [cx-w/4,cx+w/4]){const by=top+Math.floor(h/2);rect(g,bx-1,by,2,2,PILLOW.dark);rect(g,bx-3,by-1,1,1,PILLOW.dark);rect(g,bx+2,by-1,1,1,PILLOW.dark);rect(g,bx-1,by,1,1,PILLOW.button);}
  drawCushionArrows(g,cx,y,t);
}

export function drawBox(g,x,y,w){
  const h=11;
  rect(g,x-1,y-1,w+2,h+2,'#3a2418');
  rect(g,x,y,w,h,CARD.fill);rect(g,x,y,w,1,CARD.lite);rect(g,x,y+h-2,w,2,CARD.dark);
  rect(g,x+w/2-1,y,3,h,CARD.tape);rect(g,x+w/2-1,y,1,h,'#fff8e0');
  rect(g,x+3,y+4,5,1,CARD.dark);rect(g,x+w-8,y+4,5,1,CARD.dark);
  for(const fx of [x-3,x+w])tri(g,fx+(fx<x?3:0),y,fx+(fx<x?3:0),y+3,fx+(fx<x?0:3),y-2,'#3a2418');
  rect(g,x+3,y+7,3,1,CARD.dark);rect(g,x+3,y+8,1,1,CARD.dark);
}

