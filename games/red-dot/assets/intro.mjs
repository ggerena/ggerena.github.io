// © Gery Gerena — https://ggerena.cl
import {drawCat,drawDot,drawShelf,drawItem,wallStrip,floorStrip,CAT} from './scene.mjs';
import {rect,oval,ICON} from './pixel.mjs';

export const PANELS=4,PW=112,PH=70;
const STEP=.4,POP=.3,FLOOR=58;
export const REVEAL=STEP*(PANELS-1)+POP;
const SKIN='#ffcfa8',SKIND='#e49a72',INK='#2b1d2e';

function room(g,theme='living'){
  wallStrip(g,0,0,PW,FLOOR,theme);
  rect(g,0,FLOOR-14,PW,11,'#ecd7b8');rect(g,0,FLOOR-3,PW,3,'#d9b48a');
  floorStrip(g,0,FLOOR,PW,PH-FLOOR);
}
function ring(g,x,y,r,color){
  const n=Math.max(8,Math.round(r*6));
  g.fillStyle=color;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),1,1);}
}
function hand(g,x,y,press,t){
  rect(g,x-1,y-4,30,8,INK);rect(g,x,y-3,28,6,'#6f6a86');rect(g,x,y-3,28,1,'#9a93b6');
  rect(g,x-3,y-2,3,4,INK);rect(g,x-2,y-1,2,2,press?'#ff1f3a':'#5a5470');
  oval(g,x+24,y+2,9,7,INK);oval(g,x+24,y+2,8,6,SKIN);rect(g,x+18,y+6,10,1,SKIND);
  rect(g,x+13,y-7+(press?2:0),8,4,INK);rect(g,x+14,y-6+(press?2:0),6,2,SKIN);
  if(press){
    g.globalAlpha=.7;oval(g,x-4,y,4,4,'#ff3b4e');g.globalAlpha=1;
    for(const [dx,dy] of [[-9,-5],[-10,0],[-9,5]])rect(g,x+dx,y+dy,3,1,INK);
  }
}
function bigHead(g,x,y,t,calm){
  const p=calm?1:.6+.4*Math.min(1,(t%2.4)/.5);
  for(const [ex,dir] of [[-12,-1],[12,1]]){
    for(let i=0;i<9;i++)rect(g,x+ex-5+(dir<0?i*.3:-i*.3)+(dir>0?1:0),y-24+i,11-i,1,INK);
    for(let i=1;i<8;i++)rect(g,x+ex-4+(dir<0?i*.3:-i*.3)+(dir>0?1:0),y-23+i,9-i,1,CAT.fur);
    for(let i=3;i<7;i++)rect(g,x+ex-2+(dir>0?1:0),y-21+i,5-i+2,1,CAT.ear);
  }
  oval(g,x,y,25,19,INK);oval(g,x,y,24,18,CAT.fur);
  for(const sx of [-6,-2,2])rect(g,x+sx,y-17,2,5,CAT.dark);
  oval(g,x,y+9,11,7,CAT.white);
  for(const ex of [-10,10]){
    oval(g,x+ex,y-3,8,9,INK);oval(g,x+ex,y-3,7,8,CAT.eye);
    oval(g,x+ex-2,y-3,5*p+1,6*p+1,CAT.pupil);
    rect(g,x+ex-4,y-8,2,2,'#ffffff');rect(g,x+ex+1,y-6,1,1,'#ffffff');
  }
  rect(g,x-2,y+4,4,2,CAT.nose);rect(g,x-1,y+6,2,2,INK);
  for(const side of [-1,1])for(const dy of [5,8])rect(g,x+side*14+(side<0?-10:0),y+dy,10,1,INK);
}

function koma1(g,t,calm){
  room(g);
  drawCat(g,40,FLOOR,1,'sleep',calm?0:t);
  const k=calm?.6:(t*.6)%1;
  g.globalAlpha=calm?1:Math.sin(k*Math.PI);g.drawImage(ICON.zz,Math.round(48+k*6),Math.round(36-k*14));g.globalAlpha=1;
  const slide=calm?1:Math.min(1,t*.9),press=calm||t%2.2>1.1;
  hand(g,Math.round(PW-slide*36),22,press&&slide>=1,t);
}
function koma2(g,t,calm){
  room(g,'night');
  g.globalAlpha=.35;rect(g,0,0,PW,PH,'#2b1d2e');g.globalAlpha=1;
  const dx=30,dy=26;
  for(let k=0;k<3;k++){
    const r=calm?6+k*8:((t*.7+k/3)%1)*26+3;
    g.globalAlpha=calm?.6-k*.15:Math.max(0,1-r/29);ring(g,dx,dy,r,'#ff3b4e');
  }
  g.globalAlpha=1;
  drawDot(g,dx,dy,calm?0:t,1.4);
  bigHead(g,82,44,t,calm);
  const bang=ICON.bang;
  if(calm||t%1.2<.8){rect(g,100,4,6,9,'#ffffff');g.drawImage(bang,102,5);}
}
function koma3(g,t,calm){
  room(g);
  drawShelf(g,54,34,48);
  const k=calm?.75:(t*.4)%1;
  if(k<.45){
    const s=k/.45,x=18+s*58,y=FLOOR+(34-FLOOR)*s-Math.sin(s*Math.PI)*22;
    drawCat(g,x,y,1,s<.5?'jump':'fall',t);
  }else drawCat(g,80,34,1,k<.6?'swipe':'stand',t);
  const tip=Math.max(0,(k-.5)/.5),mug={kind:'mug',state:tip>.12?'fall':'rest',x:94+tip*16,y:34+Math.max(0,tip-.12)**2*90,angle:tip*5};
  if(mug.y<FLOOR)drawItem(g,mug,t);
  else drawItem(g,{kind:'mug',state:'broken',x:108,y:FLOOR},t);
  if(tip>0&&tip<.4)for(const [lx,ly] of [[100,26],[103,30],[99,22]])rect(g,lx,ly,3,1,INK);
  drawDot(g,104,calm?30:30+Math.sin(t*6)*2,calm?0:t);
}
function koma4(g,t,calm){
  room(g);
  drawShelf(g,56,22,50);
  drawShelf(g,8,46,48);
  drawItem(g,{kind:'goal',look:'cookie',state:'rest',x:94,y:22},calm?0:t);
  drawDot(g,calm?76:76+Math.round(Math.sin(t*3)*3),16,calm?0:t,1.3);
  drawCat(g,40,46,1,'crouch',calm?0:t);
  if(calm||Math.sin(t*4)>0)for(const [sx,sy] of [[66,8],[86,6],[104,12]])rect(g,sx,sy,1,1,'#ffffff');
}
const PAINT=[koma1,koma2,koma3,koma4];

export class Intro{
  constructor(strip){
    this.canvases=PAINT.map((_,i)=>{
      const c=document.createElement('canvas');
      c.width=PW;c.height=PH;c.className='koma';
      const wrap=document.createElement('div'),badge=document.createElement('span');
      wrap.className='kwrap';wrap.setAttribute('aria-hidden','true');badge.textContent=String(i+1);
      wrap.append(c,badge);strip.appendChild(wrap);
      return c;
    });
  }
  draw(since,t,calm){
    this.canvases.forEach((c,i)=>{
      const s=calm?1:Math.max(0,Math.min(1,(since-i*STEP)/POP));
      const q=s-1,pop=1+2.7*q*q*q+1.7*q*q;
      const box=c.parentElement;
      box.style.opacity=String(Math.min(1,s*2.5));
      box.style.transform=s<1?`scale(${(.55+.45*pop).toFixed(3)})`:'';
      if(s<=0)return;
      const g=c.getContext('2d');
      g.imageSmoothingEnabled=false;
      g.setTransform(1,0,0,1,0,0);
      g.clearRect(0,0,PW,PH);
      PAINT[i](g,t+i*.37,calm);
    });
  }
}
