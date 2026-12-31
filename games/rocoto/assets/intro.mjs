// © Gery Gerena — https://ggerena.cl
import {C,SKIN,surface,blit,box,label,oval} from './pixel.mjs?v=36';

export const PANELS=4;
const STEP=.22,POP=.24;
export const REVEAL=STEP*(PANELS-1)+POP;
const W=160,FLOOR=106,NEED=90,TAU=Math.PI*2;
const GRID=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const SKY=['#9fd8f4','#b9e5f7','#d3f0f8','#eaf8f0'];
const RAINBOW=['#ff6b6b','#ff9d5c','#ffc845','#8fdc7a','#5cc4e6','#b48cf0'];
const art=[],skies=new Map();

const rect=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};

function bands(g,colors,x0,y0,w,h){
  w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
  const id=colors.join()+w+'x'+h;
  let sky=skies.get(id);
  if(!sky){
    sky=surface(w,h);
    const s=sky.getContext('2d');
    for(let y=0;y<h;y++){
      const k=y/h*(colors.length-1),i=Math.min(colors.length-2,Math.floor(k)),part=k-i;
      for(let x=0;x<w;x++)rect(s,x,y,1,1,colors[part>.36+GRID[(x&3)+(y&3)*4]*.28?i+1:i]);
    }
    if(skies.size>24)skies.clear();
    skies.set(id,sky);
  }
  g.drawImage(sky,Math.round(x0),Math.round(y0));
}
function cloud(g,x,y){
  for(const [color,down] of [['#e6f5fb',1],['#ffffff',0]])
    for(const [dx,dy,rx,ry] of [[0,4,6,4],[7,1,7,6],[15,3,6,5]])oval(g,x+dx,y+dy+down,rx,ry,color);
}
function tiles(g,e){
  rect(g,e.x0,e.y0,e.x1-e.x0,FLOOR-e.y0,'#ffe3b8');
  const sx=Math.floor(e.x0/12)*12-12,sy=Math.floor(e.y0/12)*12;
  for(let y=sy;y<86;y+=12)for(let x=sx+((y/12)&1)*6;x<e.x1;x+=12){
    rect(g,x,y,12,12,((x+y)/12|0)&1?'#ffdcaa':'#ffe8c6');
    rect(g,x,y+11,12,1,'#efc48e');rect(g,x+11,y,1,12,'#efc48e');
    rect(g,x+2,y+2,2,1,'#fff4e0');
  }
}
function shelf(g){
  rect(g,8,22,34,3,'#c98b4f');rect(g,8,25,34,1,C.ink);
  for(const [x,color] of [[12,C.red],[20,C.sun],[28,C.leaf],[35,C.lilac]]){rect(g,x-1,13,6,9,C.ink);rect(g,x,14,4,8,color);rect(g,x,14,1,8,'#ffffff66');}
}
function counter(g,e){
  const x0=e.x0,w=e.x1-e.x0;
  rect(g,x0,84,w,3,'#e9b06c');rect(g,x0,87,w,4,'#c98b4f');rect(g,x0,91,w,1,C.ink);
  rect(g,x0,92,w,FLOOR-92,'#9a6038');
  for(let x=Math.floor((x0-2)/52)*52+2;x<e.x1;x+=52){
    rect(g,x,95,50,23,'#b4743f');rect(g,x,95,50,1,'#cf8f55');rect(g,x+49,95,1,23,'#7e4a2a');
    rect(g,x+23,104,4,2,C.sunD);
  }
}
function board(g,x0,x1){
  rect(g,x0-1,77,x1-x0+2,8,C.ink);
  rect(g,x0,78,x1-x0,6,'#f0c27a');rect(g,x0,78,x1-x0,1,'#fbdca5');rect(g,x0,83,x1-x0,1,'#cf9a55');
  rect(g,x1-9,80,5,2,'#cf9a55');
  for(let x=x0+6;x<x1-14;x+=11)rect(g,x,81,6,1,'#e3ad66');
}
function knife(g,x,tip,stuck){
  const top=tip-34;
  rect(g,x-3,top-1,7,15,C.ink);rect(g,x-2,top,5,13,'#7a4a2a');rect(g,x-1,top+2,1,9,'#a8693e');
  rect(g,x-1,top+3,2,1,C.sunL);rect(g,x-1,top+8,2,1,C.sunL);
  rect(g,x-5,top+13,11,3,C.ink);rect(g,x-4,top+14,9,1,'#b8bccb');
  for(let k=0;k<18;k++){
    const y=top+16+k,half=k<12?4:Math.max(0,4-(k-11)*.7);
    if(stuck&&y>=78)break;
    rect(g,x-half-1,y,half*2+3,1,C.ink);
    rect(g,x-half,y,half*2+1,1,'#e9edf5');
    rect(g,x+half-1,y,2,1,'#b9c0d0');
    if(k%5===2)rect(g,x-half+1,y,1,1,'#ffffff');
  }
}
function pot(g,t,calm){
  rect(g,108,82,46,3,'#5d5468');
  rect(g,111,58,40,26,C.ink);rect(g,112,59,38,24,'#6c6684');rect(g,112,59,38,3,'#9a93b6');rect(g,114,63,4,16,'#8b84a6');rect(g,146,62,3,20,'#514a68');
  rect(g,106,63,6,4,C.ink);rect(g,150,63,6,4,C.ink);
  rect(g,110,54,42,5,C.ink);rect(g,111,55,40,3,'#b7b0cf');
  for(let i=0;i<4;i++){
    const k=calm?(i*.27+.1)%1:(t*.45+i*.25)%1,x=124+i*5+Math.sin(k*TAU+i)*4,y=50-k*36,r=3+k*4;
    g.globalAlpha=Math.sin(k*Math.PI)*.85;
    oval(g,x,y,r,r*.8,'#ffffff');
    g.globalAlpha=1;
  }
}
function windowFrame(g,t,calm){
  const x=96,y=20,w=56,h=48;
  rect(g,x-3,y-3,w+6,h+6,C.ink);rect(g,x-2,y-2,w+4,h+4,'#c98b4f');
  bands(g,SKY,x+2,y+2,w-4,h-4);
  oval(g,x+42,y+11,6,6,'#fff0b0');
  cloud(g,x+4+(calm?0:Math.round(t*2)%12),y+20);
  rect(g,x-2,y+h+2,w+4,3,'#e9b06c');
  for(const side of [-1,1]){
    const sx=side<0?x-16:x+w+2;
    rect(g,sx-1,y-2,15,h+4,C.ink);rect(g,sx,y-1,13,h+2,'#5cc4e6');
    for(let k=4;k<h;k+=7)rect(g,sx+1,y+k,11,1,'#3b98bb');
  }
}
function lines(g,x,y,t,calm){
  for(let i=0;i<5;i++){
    const k=calm?.3:(t*2.2+i*.37)%1,len=10+((i*7)%9);
    g.globalAlpha=1-k*.7;
    rect(g,x-16-len-k*8,y+8-i*4-k*4,len,1,i%2?'#ffffff':C.ink);
    g.globalAlpha=1;
  }
}
function sparkles(g,cx,cy,t,calm){
  RAINBOW.forEach((color,i)=>{
    const a=i/RAINBOW.length*TAU+(calm?0:t*1.6),r=18+(calm?0:Math.sin(t*5+i)*3);
    rect(g,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.8,2,2,color);
  });
}
function bang(g,x,y,size){
  const r=Math.round(10*size);
  for(let i=0;i<8;i++){
    const a=i/8*TAU+.2,len=r+4;
    rect(g,x+Math.cos(a)*len-1,y+Math.sin(a)*len*.85-1,2,2,C.ink);
  }
  oval(g,x,y,r+1,r*.85+1,C.ink);oval(g,x,y,r,r*.85,'#ffffff');
  rect(g,x+r*.3,y+r*.5,4,4,C.ink);rect(g,x+r*.3+1,y+r*.5,2,3,'#ffffff');
  const bar=Math.max(5,Math.round(r*.9));
  rect(g,x-2,y-bar*.75,4,bar,C.ink);rect(g,x-1,y-bar*.75+1,2,bar-2,C.red);
  rect(g,x-2,y+bar*.4,4,4,C.ink);rect(g,x-1,y+bar*.4+1,2,2,C.red);
}
function drop(g,x,y,fade){
  g.globalAlpha=fade;
  rect(g,x,y-3,1,2,C.ink);oval(g,x,y,2.4,3,C.ink);oval(g,x,y,1.6,2.2,'#8fd3f2');rect(g,x-1,y-1,1,1,'#ffffff');
  g.globalAlpha=1;
}
function noteAt(g,x,y,fade,star){
  g.globalAlpha=Math.max(0,fade);
  blit(g,star?'starMini':'note',x,y);
  g.globalAlpha=1;
}

function eyes(g,x,y,mood,look,t,calm){
  const blink=!calm&&(t+.4)%3.1<.12;
  for(const side of [-1,1]){
    const ex=x+side*6;
    if(mood==='happy'||blink){
      g.fillStyle='#4a1028';
      for(let k=-3;k<=3;k++)g.fillRect(Math.round(ex+k),Math.round(y+(mood==='happy'?-1:1)*(1-(k/3)**2)*2),1,1);
    }else{
      oval(g,ex,y,4.4,5.4,'#7d1f38');oval(g,ex,y,3.6,4.6,'#ffffff');
      const small=mood==='worry'?1.3:2;
      oval(g,ex+look[0]*1.6,y+look[1]*1.8+.4,small,small*1.3,'#2a0f1e');
      g.fillStyle='#ffffff';g.fillRect(Math.round(ex+look[0]*1.6-1),Math.round(y+look[1]*1.8-1),1,1);
      if(mood==='worry'){g.fillStyle='#4a1028';g.fillRect(Math.round(ex-2-side),Math.round(y-7+side),5,1);}
    }
    oval(g,x+side*10,y+6,2.4,1.6,'#ff9fae');
  }
}
function mouth(g,x,y,mood,t,calm){
  if(mood==='happy'){
    const open=calm?1:.7+.3*Math.abs(Math.sin(t*9));
    oval(g,x,y+1,3,2.6*open,'#4a1028');oval(g,x,y+2,1.8,1.2*open,'#ff8ba0');
  }else if(mood==='worry'){
    oval(g,x,y+1,2.6,3,'#4a1028');oval(g,x,y+2,1.4,1.2,'#ff8ba0');
  }else oval(g,x,y,2,2.2,'#4a1028');
}
function rocoto(g,scene,x,y,{spin=0,mood='',look=[0,0],t=0,calm=false}){
  const steps=40,roll=(Math.round(spin/TAU*steps)%steps+steps)%steps/steps*TAU;
  const shot=scene.get('rocoto18',{roll});
  g.drawImage(shot,Math.round(x-shot.half),Math.round(y-shot.half));
  eyes(g,Math.round(x),Math.round(y-2),mood,look,t,calm);
  mouth(g,Math.round(x),Math.round(y+6),mood,t,calm);
}

function setup(g,scene,t,calm,e){
  tiles(g,e);shelf(g);counter(g,e);board(g,26,104);pot(g,t,calm);
  const sway=calm?0:Math.sin(t*2.6)*1.5,hop=calm?0:Math.max(0,Math.sin(t*5.2))*1.5;
  rocoto(g,scene,64+sway,61-hop,{mood:'happy',t,calm});
  for(let i=0;i<2;i++){
    const k=calm?.35+i*.3:(t*.42+i*.5)%1;
    noteAt(g,80+i*14+Math.sin(k*TAU+i)*3,48-k*30,Math.sin(k*Math.PI)*1.2,false);
  }
}
function danger(g,scene,t,calm,e){
  tiles(g,e);shelf(g);counter(g,e);board(g,26,104);pot(g,t,calm);
  const k=calm?1:Math.min(1,((t*.6)%1)/.28),tip=Math.round(6+36*k*k),land=k>=1;
  if(!land)for(let i=0;i<4;i++)rect(g,60+i*4,tip-50-i%2*4,1,9+i%2*4,i%2?'#ffffff':C.ink);
  const wob=land&&!calm?Math.round(Math.sin(t*30)):0;
  knife(g,66+wob,tip,false);
  const shiver=calm?0:Math.round(Math.sin(t*38));
  rocoto(g,scene,64+shiver,61,{mood:'worry',look:[0,-1],t,calm});
  for(let i=0;i<2;i++){
    const d=calm?.2:(t*1.1+i*.5)%1;
    drop(g,i?47:81,50+i*4+d*7,1-d*.7);
  }
  const pulse=calm?1:1+.12*Math.max(0,Math.sin(t*9));
  bang(g,34,40,pulse);
}
function escape(g,scene,t,calm,e){
  tiles(g,e);windowFrame(g,t,calm);counter(g,e);board(g,12,82);
  const k=calm?0:(t*.8)%1,thud=k<.18?Math.round((1-k/.18)*2)*(Math.round(t*40)%2?1:-1):0;
  knife(g,44+thud,90,true);
  if(k<.4||calm)for(const [dx,dy,w,h] of [[-12,-4,4,1],[10,-4,4,1],[-10,-9,1,3],[11,-9,1,3],[-14,1,3,1],[13,1,3,1]])rect(g,44+dx,78+dy,w,h,C.ink);
  for(let i=0;i<5;i++){
    const a=i/5,x=60+a*52,y=72-Math.sin(a*Math.PI*.9)*28;
    if(calm||(a*1.3+t*2.4)%1>.35)rect(g,x,y,2,1,'#ffffff');
  }
  const hop=calm?0:Math.sin(t*3)*3,rx=122,ry=44+hop;
  lines(g,rx,ry,t,calm);
  sparkles(g,rx,ry,t,calm);
  rocoto(g,scene,rx,ry,{spin:calm?.6:t*5,mood:'',look:[1,-.4],t,calm});
}
const hill=(x,base,amp,f,ph)=>base-amp*Math.sin(x*f+ph)-amp*.5*Math.sin(x*f*2.3+ph);
function house(g,t,calm){
  const x=10,y=hill(21,72,4,.05,1)-14;
  rect(g,x-1,y-1,24,16,C.ink);rect(g,x,y,22,14,'#ffe3b8');rect(g,x,y+12,22,2,'#efc48e');
  for(let i=0;i<6;i++)rect(g,x-2+i,y-2-i,26-i*2,1,i?'#d9574f':C.ink);
  rect(g,x+3,y-12,4,8,C.ink);rect(g,x+4,y-11,2,7,'#9a6038');
  const wx=x+6,wy=y+2;
  rect(g,wx-1,wy-1,12,11,C.ink);rect(g,wx,wy,10,9,'#ffe9a0');
  const s=wx+(calm?0:Math.round(Math.sin(t*22))*(t%1.2<.6?1:0));
  oval(g,s+5,wy+7,2.8,2.2,'#ffb08a');
  rect(g,s+3,wy+7,1,1,C.ink);rect(g,s+6,wy+7,1,1,C.ink);
  rect(g,s+2,wy+5,1,1,C.ink);rect(g,s+3,wy+6,1,1,C.ink);rect(g,s+7,wy+5,1,1,C.ink);rect(g,s+6,wy+6,1,1,C.ink);
  oval(g,s+5,wy+2.5,3.4,2.2,'#ffffff');rect(g,s+3,wy+4,5,1,'#ffffff');
  const puff=calm?.5:(t*.6)%1;
  g.globalAlpha=1-puff*.8;
  for(const [dx,r] of [[-3,3],[1,4],[5,3]])oval(g,wx+5+dx,wy-6-puff*10,r+puff*2,r*.8+puff*1.5,'#8a8296');
  g.globalAlpha=1;
  const vx=wx+12,vy=wy-11-(calm?0:Math.round(Math.abs(Math.sin(t*4))));
  for(const [dx,dy] of [[0,1],[2,1],[1,0],[1,2]])rect(g,vx+dx,vy+dy,1,1,C.red);
  for(const [dx,dy] of [[4,1],[6,1],[5,0],[5,2]])rect(g,vx+dx,vy+dy,1,1,C.red);
}
function freedom(g,scene,t,calm,e){
  bands(g,SKY,e.x0,e.y0,e.x1-e.x0,FLOOR-e.y0);
  oval(g,136,24,11,11,'#ffffff2e');oval(g,136,24,8,8,'#fff0b0');
  const span=e.x1-e.x0+30;
  for(const [x,y,pace] of [[10,20,3],[70,32,2]])cloud(g,Math.round(e.x0+((x-e.x0+(calm?0:t*pace))%span+span)%span-20),y);
  RAINBOW.forEach((color,i)=>{
    const r=34-i*3;
    for(let a=0;a<=Math.PI;a+=.02){
      const x=Math.round(118+Math.cos(a)*r),y=Math.round(82-Math.sin(a)*r*.9);
      rect(g,x,y,2,3,color);
    }
  });
  for(let x=e.x0;x<e.x1;x++){const y=Math.round(hill(x,72,4,.05,1));rect(g,x,y,1,FLOOR-y,'#c3e8dc');}
  house(g,t,calm);
  for(let x=e.x0;x<e.x1;x++){const y=Math.round(hill(x,84,5,.04,2.4));rect(g,x,y,1,FLOOR-y,'#b0dfc2');}
  for(let x=e.x0;x<e.x1;x++){
    const y=Math.round(hill(x,96,3,.03,.6));
    rect(g,x,y,1,1,'#3f9a58');rect(g,x,y+1,1,2,'#b5ec85');rect(g,x,y+3,1,5,'#83d46c');rect(g,x,y+8,1,2,'#62bd62');rect(g,x,y+10,1,FLOOR-y-10,'#f4dcab');
    if(((x%7)+7)%7===3)rect(g,x,y-2,1,2,'#6cc765');
  }
  for(const [key,x] of [['bloom',44],['bush1',150],['bloom',-20],['bush1',190]]){
    if(x<e.x0-10||x>e.x1+10)continue;
    const shot=scene.get(key),y=Math.round(hill(x,96,3,.03,.6));
    g.drawImage(shot,Math.round(x-shot.half),Math.round(y-shot.half-4));
  }
  const bounce=calm?0:Math.abs(Math.sin(t*3.4))*7,x=84+(calm?0:Math.sin(t*.7)*6);
  rocoto(g,scene,x,80-bounce,{spin:calm?0:t*3,mood:'happy',t,calm});
  for(let i=0;i<3;i++){
    const k=calm?i/3+.15:(t*.5+i/3)%1;
    noteAt(g,x+12+i*8,56-k*30,Math.sin(k*Math.PI),i%2===1);
  }
}
const PAINT=[setup,danger,escape,freedom];

function paint(scene,i,t,calm,w,h){
  let target=art[i];
  if(!target||target.width!==w||target.height!==h)target=art[i]=surface(w,h);
  const g=target.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.setTransform(1,0,0,1,0,0);
  g.clearRect(0,0,w,h);
  const ox=Math.floor((w-W)/2),oy=h-FLOOR;
  g.translate(ox,oy);
  PAINT[i](g,scene,t,calm,{x0:-ox,x1:w-ox,y0:-oy});
  return target;
}

export function plan(view,{goW=120}={}){
  const {U,css,left,top,side}=view,right=view.w-view.right,bottom=view.h-view.bottom;
  const goH=30,pill=104/css,mute=30;
  const go={w:goW,h:goH,y:bottom-6-goH};
  go.x=Math.min(right-6-goW,Math.max(left+pill,left+(right-left-goW)/2));
  const page={x:left+6,y:side?top+6:top+4+mute,w:0,h:0};
  page.w=(side?right-6-mute-6:right-6)-page.x;
  page.h=go.y-6-page.y;
  const across=side?2:1,down=side?2:4,gap=5,pad=5;
  const cw=(page.w-2*pad-gap*(across-1))/across,ch=(page.h-2*pad-gap*(down-1))/down;
  const bw=Math.floor(cw*U),bh=Math.floor(ch*U);
  const k=Math.max(1,Math.min(Math.floor(bh/NEED),Math.floor(bw/150)));
  const w=Math.floor(bw/k),h=Math.floor(bh/k);
  const panels=[];
  for(let i=0;i<PANELS;i++){
    const col=i%across,row=Math.floor(i/across);
    const x=Math.round((page.x+pad+col*(cw+gap))*U+(bw-w*k)/2),y=Math.round((page.y+pad+row*(ch+gap))*U+(bh-h*k)/2);
    panels.push({x,y,w,h,k});
  }
  return {page,panels,go,side};
}

export function draw(g,scene,view,layout,{t,since,calm}){
  g.fillStyle='#43213fc4';g.fillRect(0,0,view.w,view.h);
  const {page,panels}=layout,U=view.U;
  box(g,page.x,page.y,page.w,page.h,SKIN.cream,{r:4,line:2,drop:4,lip:3});
  const edge=Math.max(2,Math.round(U*.9));
  panels.forEach((p,i)=>{
    const s=calm?1:Math.min(1,(since-i*STEP)/POP);
    if(s<=0)return;
    const q=s-1,pop=1+2.7*q*q*q+1.7*q*q,scale=.55+.45*pop;
    const image=paint(scene,i,t+i*.37,calm,p.w,p.h),w=p.w*p.k,h=p.h*p.k;
    g.save();
    g.setTransform(1,0,0,1,0,0);
    g.globalAlpha=Math.min(1,s*2.5);
    g.translate(Math.round(p.x+w/2),Math.round(p.y+h/2));
    if(s<1)g.scale(scale,scale);
    g.fillStyle=C.ink;g.fillRect(-w/2-edge,-h/2-edge,w+2*edge,h+2*edge);
    g.imageSmoothingEnabled=false;
    g.drawImage(image,-w/2,-h/2,w,h);
    g.restore();
    g.save();
    g.globalAlpha=Math.min(1,s*2.5);
    const bx=p.x/U-3,by=p.y/U-3;
    box(g,bx,by,13,13,SKIN.sun,{r:2,line:1,lip:2});
    label(g,String(i+1),bx+6.5,by+10.5,9,C.ink);
    g.restore();
  });
}
