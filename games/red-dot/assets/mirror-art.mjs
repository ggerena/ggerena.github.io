// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';
import {MEMORY,shutterOpen} from './mirror.mjs';
import {clamp} from './util.mjs';

const INK='#2b1d2e',RED='#ff3b4e';
const ZED=[[0,0,5],[3,1,1],[2,2,1],[1,3,1],[0,4,5]];

function looking(g,m){
  const {x,y,w,h,skew}=m;
  for(let i=-3;i<h+3;i++){
    const left=Math.round(x+skew*(1-i/h));
    const edge=i<0||i>=h;
    rect(g,left-3,y+i,w+6,1,INK);
    rect(g,left-2,y+i,w+4,1,'#ffc63f');
    if(!edge)rect(g,left,y+i,w,1,i<h/2?'#cdeef7':'#a9dcea');
  }
  for(let i=4;i<h-4;i++){
    const left=Math.round(x+skew*(1-i/h));
    rect(g,left+w*.2+(h-i)*.3,y+i,3,1,'#ffffff');
    rect(g,left+w*.32+(h-i)*.3,y+i,1,1,'#ffffff');
  }
}

function reflection(g,m,shelf){
  g.globalAlpha=.3;
  rect(g,m.x+m.skew+10,m.y+m.h-9,shelf.w-4,3,'#8f5a32');
  g.globalAlpha=.18;
  const to={x:shelf.x+shelf.w/2,y:shelf.y-6},from={x:m.x+m.skew/2+m.w,y:m.y+m.h/2};
  for(let k=0;k<=1;k+=.08)rect(g,from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*k,2,1,RED);
  g.globalAlpha=1;
}

function stripe(g,r,t){
  g.globalAlpha=.3+.1*Math.sin(t*3+r.y);
  rect(g,r.x,r.y,r.w,r.h,'#b6ff9e');
  g.globalAlpha=.85;
  rect(g,r.x,r.y,r.w,2,'#5fd38a');rect(g,r.x,r.y+r.h-2,r.w,2,'#5fd38a');
  for(let i=r.x+4;i<r.x+r.w-3;i+=9)rect(g,i,r.y+r.h/2-1,3,2,'#f4ffd8');
  g.globalAlpha=1;
}

function zed(g,x,y){
  for(const [dx,dy,w] of ZED)rect(g,x+dx-1,y+dy-1,w+2,3,INK);
  for(const [dx,dy,w] of ZED)rect(g,x+dx,y+dy,w,1,'#ffffff');
}

function shutterEye(g,x,y,asleep,L){
  oval(g,x,y,9,6,INK);oval(g,x,y,8,5,'#fff6e2');
  if(asleep){rect(g,x-5,y,10,1,INK);rect(g,x-3,y+1,6,1,INK);zed(g,x+11,y-9);return;}
  const live=L.on&&!L.memory,dx=live?clamp((L.x-x)/6,-4,4):0,dy=live?clamp((L.y-y)/10,-1,1):0;
  oval(g,x+dx,y+dy,3,3,INK);rect(g,x+dx-1,y+dy-2,1,1,'#ffffff');
}

function shutter(g,world,shelf,t,calm){
  const x=shelf.x,w=shelf.w,top=shelf.y-28,h=26,open=shutterOpen(world);
  const armed=!open&&!!world.mark,beat=armed&&(calm||t%.4<.2),grow=beat&&!calm?1:0;
  rect(g,x-2-grow,top-2-grow,w+4+2*grow,h+4+2*grow,INK);
  rect(g,x-1-grow,top-1-grow,w+2+2*grow,h+2+2*grow,beat?'#b6ff9e':'#f2c48a');
  if(open){
    g.globalAlpha=.55;rect(g,x,top,w,h,'#bdeaf7');g.globalAlpha=1;
    rect(g,x,top,w,7,'#c98b4f');rect(g,x,top+1,w,1,'#f2c48a');
    for(let i=x+3;i<x+w-3;i+=7)rect(g,i,top+3,3,2,'#8f5a32');
    rect(g,x,top+7,w,1,INK);
  }else{
    rect(g,x,top,w,h,'#4a3a48');
    for(let i=top+1;i<top+h-1;i+=4){rect(g,x+1,i,w-2,2,'#2b2330');rect(g,x+1,i,w-2,1,beat?'#5fd38a':'#6b5a68');}
  }
  shutterEye(g,x+w/2,top-3,open,world.laser);
}

export function drawMirrorBack(g,world,t,calm){
  const m=world.level.mirror;
  if(m){looking(g,m);reflection(g,m,world.plats.find(p=>p.id===m.to));}
  for(const r of world.level.stripes??[])stripe(g,r,t);
  const sh=world.level.shutter&&world.plats.find(p=>p.id===world.level.shutter);
  if(sh)shutter(g,world,sh,t,calm);
}

function pane(g,r){
  g.globalAlpha=.22;rect(g,r.x,r.y,r.w,r.h,'#bfe6f5');
  g.globalAlpha=.8;
  rect(g,r.x,r.y,r.w,1,'#ffffff');rect(g,r.x,r.y+r.h-1,r.w,1,'#5b93a8');
  rect(g,r.x,r.y,1,r.h,'#ffffff');rect(g,r.x+r.w-1,r.y,1,r.h,'#5b93a8');
  for(let i=4;i<r.h-4;i++)rect(g,r.x+r.w-8-i*.6,r.y+i,2,1,'#ffffff');
  g.globalAlpha=1;
}

function beam(g,from,to){
  g.save();
  g.globalAlpha=.5;g.strokeStyle=RED;g.lineWidth=1;g.setLineDash([3,2]);
  g.beginPath();g.moveTo(from.x,from.y);g.lineTo(to.x,to.y);g.stroke();
  g.restore();
  g.globalAlpha=.7;oval(g,from.x,from.y,2,2,RED);g.globalAlpha=1;
}

function residue(g,mark,now){
  const left=Math.max(0,(mark.until-now)/MEMORY),x=Math.round(mark.x),y=Math.round(mark.y);
  g.globalAlpha=.25+.25*left;oval(g,x,y,3+6*left,3+6*left,'#b6ff9e');
  g.globalAlpha=1;oval(g,x,y,2,2,'#f4ffd8');
  for(let i=0;i<Math.ceil(12*left);i++){const a=i*Math.PI/6-Math.PI/2;rect(g,x+Math.cos(a)*8,y+Math.sin(a)*8,1,1,'#ffffff');}
}

export function drawMirrorFront(g,world){
  const m=world.level.mirror,L=world.laser;
  if(m)pane(g,m.glass);
  if(L.on&&L.raw)beam(g,L.raw,L);
  if(world.mark)residue(g,world.mark,world.time);
}
