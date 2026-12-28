// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';
import {drawShelf} from './props.mjs';
import {drawInflated} from './vacuum-art.mjs';
import {boxReady,rugCharge} from './night.mjs';
import {lootBump,drawLoot} from './loot-art.mjs';

const INK='#2b1d2e';
const CARD={fill:'#d9a560',lite:'#f1c98a',dark:'#a8743a'};
export const NIGHT_KINDS=new Set(['ambush','robot','bed','blanket','zoom','paper']);

function ambushBack(g,p,ready){
  const {x,y,w}=p;
  rect(g,x-1,y-9,w+2,11,INK);rect(g,x,y-8,w,10,CARD.dark);
  for(const fx of ready?[x-3,x+w-1]:[x-6,x+w-2]){
    if(ready){rect(g,fx,y-19,4,12,INK);rect(g,fx+1,y-18,2,10,CARD.lite);}
    else{rect(g,fx,y-11,8,4,INK);rect(g,fx+1,y-10,6,2,CARD.lite);}
  }
  rect(g,x+1,y-7,w-2,8,'#3a2418');
}

export function ambushFront(g,p,ready=false){
  const sink=ready?4:0,bulge=ready?2:0,x=p.x-bulge,y=p.y+sink,w=p.w+2*bulge,h=18-sink;
  rect(g,x-1,y-5,w+2,h,INK);rect(g,x,y-4,w,h-2,CARD.fill);rect(g,x,y-4,w,2,CARD.lite);rect(g,x,y+h-8,w,2,CARD.dark);
  const cx=Math.round(x+w/2);
  rect(g,cx-5,y,10,7,INK);rect(g,cx-4,y+1,8,5,'#fff6e2');
  rect(g,cx-1,y+1,2,3,'#ee3b48');rect(g,cx-1,y+5,2,1,'#ee3b48');
}

function robot(g,p,t,calm){
  const x=Math.round(p.x),y=Math.round(p.y),w=p.w;
  rect(g,x+1,y-1,w-2,10,INK);rect(g,x-1,y+1,w+2,7,INK);
  rect(g,x+1,y,w-2,8,'#5b6378');rect(g,x,y+2,w,5,'#5b6378');
  rect(g,x+2,y,w-4,2,'#c9ccd8');rect(g,x+1,y+5,w-2,1,'#3f4559');
  const on=calm||Math.sin(t*7)>-.2,cx=x+Math.round(w/2);
  rect(g,cx-7,y+3,3,2,on?'#9be084':'#2c7a50');rect(g,cx+4,y+3,3,2,on?'#9be084':'#2c7a50');
  if(p.dx&&!calm){
    const back=p.dx>0?x-5:x+w+2;
    rect(g,back,y+5,3,1,'#c9ccd8');rect(g,back-(p.dx>0?3:-3),y+7,2,1,'#c9ccd8');
  }
}

function bed(g,p,now,calm){
  const {x,y,w}=p,age=now-(p.hitT??-9),sq=!calm&&age<.35?Math.round(Math.sin(age*20)*2*(1-age/.35)):0;
  const top=y+sq,low=y+14;
  rect(g,x-4,top-13,6,low-top+15,INK);rect(g,x-3,top-12,4,low-top+13,'#a8743a');
  rect(g,x+w-2,top-4,6,low-top+6,INK);rect(g,x+w-1,top-3,4,low-top+4,'#a8743a');
  rect(g,x-1,top-1,w+2,low-top+2,INK);rect(g,x,top,w,low-top,'#fff6e2');
  rect(g,x+2,top-4,14,5,INK);rect(g,x+3,top-3,12,3,'#ffffff');
  rect(g,x+18,top,w-18,7,'#5cc4e6');rect(g,x+18,top,w-18,1,'#bdeaf7');
  for(let i=x+24;i<x+w-4;i+=10)rect(g,i,top+3,3,2,'#ffffff');
  rect(g,x,low-3,w,3,'#a8743a');
}

function blanket(g,p){
  const {x,y,w}=p;
  drawShelf(g,x,y+3,w);
  rect(g,x-2,y-2,w+4,7,INK);rect(g,x-1,y-1,w+2,5,'#f58fae');
  for(let i=x+2,n=0;i<x+w-3;i+=6,n++){
    rect(g,i,y-1,3,2,n%2?'#ffc63f':'#fff6e2');rect(g,i+3,y+1,3,2,n%2?'#9be084':'#dcc2ff');
  }
  for(let i=x;i<x+w;i+=4)rect(g,i,y+5,1,2,'#c95f86');
  const left=Math.ceil((p.reserve??0)/12);
  for(let i=0;i<left;i++){const hx=x+w-6-i*6;rect(g,hx,y+9,1,2,'#ff6f95');rect(g,hx+2,y+9,1,2,'#ff6f95');rect(g,hx+1,y+10,1,2,'#ff6f95');}
}

function chevron(g,x,y,dir,color){
  for(let i=0;i<5;i++)rect(g,x+dir*(2-Math.abs(i-2)),y+i,3,1,color);
}

function zoomRug(g,p,t,calm,charge,dir){
  const {x,y,w}=p,edge=x+w*charge;
  drawShelf(g,x,y+2,w);
  for(let i=x+5;i<x+w;i+=16){
    rect(g,i,y+3,1,3,'#a8743a');
    rect(g,i,y+7,2,6,INK);
    rect(g,i+1,y+7,1,5,'#a8743a');
  }
  rect(g,x,y+13,w,2,INK);
  rect(g,x-1,y-1,w+2,10,INK);rect(g,x,y,w,8,'#ee3b48');rect(g,x,y,w,1,'#ff8f8a');
  const shift=calm?0:Math.floor(t*10)%12,start=dir>0?x+3:x+w-6;
  for(let i=0;i<w-23;i+=12)chevron(g,start+dir*(i+shift),y+2,dir,'#fff6e2');
  if(charge>0){rect(g,x-1,y+8,w+2,5,INK);rect(g,x,y+9,Math.round(edge-x),3,'#ffc63f');}
  for(let i=1;i<5;i+=2){rect(g,x-2-i,y,1,2,'#fff09a');rect(g,x+w+1+i,y,1,2,'#fff09a');}
}

export function dashed(g,q,color,dash){
  g.strokeStyle=color;g.lineWidth=1;g.setLineDash(dash);
  g.strokeRect(Math.round(q.x)-1.5,Math.round(q.y)-2.5,Math.round(q.w)+3,12);
  g.setLineDash([]);g.globalAlpha=1;
}

export function drawRugGoal(g,world){
  const q=world.rugGoal();
  if(q&&!q.visited)dashed(g,q,'#ffc63f',[4,2]);
}

function paper(g,p){
  const {x,y,w}=p;
  if(p.state==='gone'){
    g.globalAlpha=.45;
    for(let i=x;i<x+w-2;i+=6)rect(g,i,y,3,1,'#ffffff');
    g.globalAlpha=1;
    return;
  }
  drawShelf(g,x,y+4,w);
  rect(g,x-1,y-1,w+2,6,INK);rect(g,x,y,w,4,'#ffffff');rect(g,x,y+3,w,1,'#c9ccd8');
  for(let i=x+8;i<x+w-2;i+=8)rect(g,i,y,1,3,'#c9ccd8');
  rect(g,x+w-3,y+5,3,4,INK);rect(g,x+w-2,y+4,1,4,'#ffffff');
}

export function drawNightPlat(g,p,world,t,calm){
  if(p.kind==='ambush')ambushBack(g,p,boxReady(world.cat,p));
  else if(p.kind==='robot')drawInflated(g,p,{base:p.y+9,lightY:Math.round(p.y)+5,t,now:world.time,calm},()=>robot(g,p,t,calm));
  else if(p.kind==='bed')bed(g,p,world.time,calm);
  else if(p.kind==='blanket'){blanket(g,p);lootBump(g,p,world,t,calm);}
  else if(p.kind==='zoom'){
    const goal=world.rugGoal(p);
    zoomRug(g,p,t,calm,rugCharge(world.cat,p),goal&&goal.x<p.x?-1:1);
  }
  else paper(g,p);
}

function zoomFx(g,cat,t){
  for(let i=0;i<3;i++){
    const len=5+((t*30+i*4)%7),back=cat.x-cat.face*(12+i*2);
    rect(g,cat.face>0?back-len:back,cat.y-5-i*5,len,1,i%2?'#ffc63f':'#fff09a');
  }
}

const WAVE={time:.8,gap:.18};
export const makeWave=(x,y,amount)=>({x,y,reach:8+amount,t:0});
export const stepWaves=(waves,dt)=>waves.filter(w=>(w.t+=dt)<WAVE.time+WAVE.gap);
export function drawWaves(g,waves,calm){
  for(const w of waves)for(let n=0;n<2;n++){
    const k=(w.t-n*WAVE.gap)/WAVE.time;
    if(k<=0||k>=1)continue;
    const r=calm?w.reach*(1-n*.4):w.reach*(1-(1-k)**2),dots=Math.max(12,Math.round(r*2.4));
    g.globalAlpha=1-k;
    for(let i=0;i<dots;i++){
      const a=i/dots*Math.PI*2,x=w.x+Math.cos(a)*r,y=w.y+Math.sin(a)*r;
      rect(g,x-1,y-1,3,3,INK);rect(g,x,y,2,2,'#ff6f95');
    }
  }
  g.globalAlpha=1;
}

export function drawFly(g,f,t,calm){
  const x=Math.round(f.x),y=Math.round(f.y),up=calm||Math.floor(t*24)%2;
  g.globalAlpha=.35;
  for(let i=0;i<10;i++){const a=i*.63;rect(g,x+Math.cos(a)*9,y+Math.sin(a)*7,1,1,'#fff09a');}
  g.globalAlpha=1;
  rect(g,x-5,y-(up?6:2),4,3,INK);rect(g,x-4,y-(up?5:1),2,1,'#e8fbff');
  rect(g,x+1,y-(up?6:2),4,3,INK);rect(g,x+2,y-(up?5:1),2,1,'#e8fbff');
  oval(g,x,y,4,3,INK);oval(g,x,y,3,2,'#4fb56a');
  rect(g,x-2,y-2,2,2,'#ee3b48');rect(g,x+1,y-2,2,2,'#ee3b48');
}

export function drawNightFront(g,world,t,calm){
  const cat=world.cat;
  if(!cat.air&&cat.plat?.kind==='ambush')ambushFront(g,cat.plat,boxReady(cat,cat.plat));
  for(const p of world.plats)if(p.kind==='ambush'&&p!==cat.plat)ambushFront(g,p);
  if(cat.zoomT>0&&!calm)zoomFx(g,cat,t);
  if(cat.distract>0){rect(g,cat.x-1,cat.y-34,2,5,'#fff09a');rect(g,cat.x-1,cat.y-27,2,2,'#fff09a');}
  if(world.loot)drawLoot(g,world.loot,calm);
  if(world.fly)drawFly(g,world.fly,t,calm);
}
