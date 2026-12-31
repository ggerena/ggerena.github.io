import {C,oval,blit} from './pixel.mjs?v=36';
import {SNEEZE,WAKING} from './quirks.mjs?v=32';

const TAU=Math.PI*2;
const SPOTS=[[-13,0],[0,-5],[13,0]];
const dot=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);};

function shutEye(g,x,y,color){dot(g,x-2,y,1,1,color);dot(g,x-1,y+1,3,1,color);dot(g,x+2,y,1,1,color);}
function openEye(g,x,y,rx,ry,look=0){oval(g,x,y,rx,ry,'#ffffff');oval(g,x+look,y+.5,rx*.5,ry*.6,C.ink);}

export function drawMushroom(g,p,t,calm){
  const k=p.hit/.5,laugh=p.hit&&p.light,squash=p.hit?(p.light?.25*Math.cos((1-k)*16)*k:-.4*k):0,tall=1+squash,wide=1-squash*.5;
  g.save();
  g.translate(Math.round(p.x),Math.round(p.y)+2);g.rotate(p.angle);
  oval(g,0,-3,11,7,C.ink);oval(g,0,-3,10,6,'#fff3dc');
  const top=-13*tall,rx=27*wide,ry=12*tall,face=top+4*tall;
  oval(g,0,top,rx+1,ry+1,C.ink);oval(g,0,top,rx,ry,'#e58a3c');oval(g,0,top-2*tall,rx-3,ry*.72,'#ffb45e');
  for(const [x,y] of SPOTS)oval(g,x*wide,top+(y-4)*tall,3.6,2.6*tall,'#fff3dc');
  for(const side of [-1,1]){
    if(p.hit)shutEye(g,side*7,face-1,C.ink);else openEye(g,side*7,face-1,3.4,4);
  }
  if(laugh)oval(g,0,face+3,3.4,2.6,'#c0244a');else dot(g,-2,face+3,4,1,C.ink);
  g.restore();
  if(!p.hit)drawDemo(g,p,calm?.4:t%2.2/.7);
}
function drawDemo(g,p,k){
  if(k>1)return;
  const high=Math.sin(k*Math.PI)*26;
  g.globalAlpha=.85;
  for(const way of [-1,0,1]){
    const x=p.x+way*11+high*p.angle,y=p.y-34-high*(way?.8:1);
    oval(g,x,y,3.6,3.6,C.ink);oval(g,x,y,2.6,2.6,C.redL);
  }
  g.globalAlpha=1;
}

export function drawVent(g,wind,t,calm){
  const {x,y}=wind.nose,snore=calm?0:Math.sin(t*2.2);
  oval(g,x,y+3,46,13+(wind.awake?1:snore),C.ink);oval(g,x,y+3,45,12+(wind.awake?1:snore),'#c77a9c');oval(g,x,y,37,7,'#e59ab4');
  for(const side of [-1,1]){
    oval(g,x+side*13,y+1,8+(wind.awake?1:snore*.7),4.5,'#5b2a55');
    if(wind.awake)openEye(g,x+side*32,y-9,6,7,calm?0:Math.sin(t*1.4)*2);
    else{oval(g,x+side*32,y-6,6,4,'#e59ab4');shutEye(g,x+side*32,y-6,C.ink);}
  }
  if(!wind.awake)drawSnore(g,wind,t,calm);
}
function drawSnore(g,{x,y,w,h,nose},t,calm){
  for(let i=0;i<9;i++){
    const k=((calm?0:t*.16)+i/9)%1;
    g.globalAlpha=.5*(1-k);
    oval(g,x+w/2+Math.sin(i*2.4)*w*.3*(.3+k),y+h-30-k*(h-40),2.5+i%3,2.5+i%3,'#ffffff');
  }
  g.globalAlpha=.9;
  for(let i=0;i<2;i++){
    const k=((calm?.3:t*.45)+i*.5)%1;
    blit(g,'zed',nose.x+44+k*10,nose.y-20-k*22);
  }
  for(let i=0;i<3;i++){
    const k=((calm?.4:t*.8)+i/3)%1;
    oval(g,nose.x+(i-1)*24*(1-k)+(i-1)*4,nose.y-34*(1-k),2.4,2.4,C.redL);
  }
  g.globalAlpha=1;
}

export function drawPollen(g,{x,y,reach,life},calm){
  const k=1-life,r=calm?reach:reach*(1-(1-k)**3);
  g.globalAlpha=life*.22;oval(g,x,y,r,r,C.sunL);
  g.globalAlpha=Math.min(1,life*1.6);
  for(let i=0;i<34;i++){
    const a=i/34*TAU+i%3*.05,far=r*(.82+i%4*.06);
    dot(g,x+Math.cos(a)*far,y+Math.sin(a)*far,i%3?2:3,i%3?2:3,i%2?C.sun:C.sunL);
  }
  g.globalAlpha=1;
}

export function drawSneezer(g,m,shot,t,calm){
  const early=SNEEZE-m.sneeze,late=m.sneeze<WAKING,shiver=calm?0:Math.sin(t*50)*(early<.35||late?1.5:0);
  const x=m.x+shiver,y=m.y+3;
  blit(g,shot,x,y,{center:true});
  for(const side of [-1,1]){
    if(late)openEye(g,x+side*5,y+2,3.4,3.8);else{oval(g,x+side*5,y+2,3.6,3.6,'#fff6e2');shutEye(g,x+side*5,y+2,'#c0244a');}
    const kick=calm?0:Math.sin(t*(late?24:9)+side)*2;
    oval(g,x+side*6+kick,y-13,2.6,2,C.sun);
  }
  oval(g,x,y-3,early<.35?4.5:3,early<.35?4:2.6,'#ff8ba0');
}
