import {C,oval} from './pixel.mjs?v=36';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rect=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const WALL='#ffe3b8',TRIM='#efc48e',WOOD='#c98b4f',DARK='#9a6038',ROOF='#d9574f',ROOF_D='#b8403d',SHUTTER='#5cc4e6',SLAT='#3b98bb',SKIN='#ffb08a',LIGHT='#ffe9a0';
const rise=(s,at)=>clamp((s-at)/.15,0,1);
const hop=s=>s>0&&s<.4?s*60-s*s*150:0;

function walls(g,x,top,w,base){
  rect(g,x-1,top-1,w+2,base-top+1,C.ink);
  rect(g,x,top,w,base-top,WALL);
  rect(g,x,top,w,3,TRIM);
  rect(g,x,top+80,w,3,WOOD);rect(g,x,top+83,w,1,C.ink);
  rect(g,x,base-10,w,10,TRIM);
  for(const bx of [x+2,x+w-5])rect(g,bx,top+3,3,base-top-3,WOOD);
}
function smoke(g,x,y,t,calm){
  for(let i=0;i<3;i++){
    const k=calm?i/3+.2:(t*.35+i/3)%1;
    g.globalAlpha=(1-k)*.7;
    oval(g,x+Math.sin(k*5+i)*4+k*8,y-k*30,3+k*4,2.5+k*3,'#ffffff');
  }
  g.globalAlpha=1;
}
function roof(g,x,top,w,t,calm){
  const cx=x+w-30;
  rect(g,cx-1,top-36,12,30,C.ink);rect(g,cx,top-35,10,29,ROOF_D);rect(g,cx-2,top-38,14,4,C.ink);
  for(let i=0;i<22;i++){
    const left=x-8+i*1.6,wide=w+16-i*3.2;
    rect(g,left,top-i,wide,1,i===21?C.ink:i%5===4?ROOF_D:ROOF);
    rect(g,left-1,top-i,1,1,C.ink);rect(g,left+wide,top-i,1,1,C.ink);
  }
  rect(g,x-9,top+1,w+18,2,C.ink);
  smoke(g,cx+5,top-42,t,calm);
}
function door(g,x,base){
  rect(g,x-1,base-43,24,43,C.ink);rect(g,x,base-42,22,42,DARK);
  rect(g,x+3,base-38,16,14,'#b4743f');rect(g,x+3,base-20,16,14,'#b4743f');
  oval(g,x+11,base-31,4,4,C.ink);oval(g,x+11,base-31,3,3,LIGHT);
  rect(g,x+17,base-22,2,2,C.sun);
}
function dining(g,x,y,t,calm){
  rect(g,x-1,y-1,32,24,C.ink);rect(g,x,y,30,22,WOOD);rect(g,x+2,y+2,26,18,LIGHT);
  rect(g,x+5,y+15,20,2,DARK);rect(g,x+14,y+17,2,3,DARK);
  rect(g,x+14,y+10,2,5,C.cream);oval(g,x+15,y+8+(calm?0:Math.round(Math.sin(t*13))*.5),1.5,2,C.sun);
}
function sign(g,x,y,t,calm){
  const sway=calm?0:Math.round(Math.sin(t*1.7));
  rect(g,x-2,y-6,28,2,C.ink);rect(g,x+4,y-4,1,4,C.ink);rect(g,x+20,y-4,1,4,C.ink);
  rect(g,x-1+sway,y-1,26,18,C.ink);rect(g,x+sway,y,24,16,C.cream);
  oval(g,x+12+sway,y+12,8,2.5,'#ffffff');
  oval(g,x+12+sway,y+8,4.5,4.5,C.red);rect(g,x+11+sway,y+2,2,2,C.leaf);
  rect(g,x+3+sway,y+3,1,10,'#b8bccb');rect(g,x+21+sway,y+3,1,10,'#b8bccb');
}

function chefPose(chef,time,calm){
  const s=time-chef.at;
  if(chef.mode==='late')return {up:rise(s,.55)*(1-rise(s,4.2)),slam:s>.8&&s<1.05,hat:calm?0:hop(s-.8),mad:true,swing:calm?0:Math.max(0,1-s/.7)*Math.sin(s*30)};
  if(chef.mode==='angry')return {up:rise(s,0),mad:true,ladle:true,hat:0,swing:0};
  if(chef.mode==='scared')return {up:s<.4?rise(s,0):0,shock:s<.4,shut:clamp((s-.35)/.1,0,1),hat:0,swing:calm?0:Math.max(0,1-(s-.45)/.5)*Math.sin(s*50)};
  return {up:0,hat:0,swing:0};
}
function chefFace(g,cx,hy,pose){
  for(const side of [-1,1]){
    const ex=cx+side*3;
    if(pose.shock){oval(g,ex,hy-1,2,2.4,'#ffffff');rect(g,ex,hy-1,1,1,C.ink);continue;}
    rect(g,ex-1,hy-1,2,2,C.ink);rect(g,ex-1,hy-4,3,1,C.ink);rect(g,cx+side,hy-3,1,1,C.ink);
  }
  rect(g,cx-5,hy+2,4,2,C.ink);rect(g,cx+1,hy+2,4,2,C.ink);
  if(pose.shock)oval(g,cx,hy+5,1.6,2,'#4a1028');else rect(g,cx-2,hy+5,4,1,'#4a1028');
}
function hat(g,cx,y){
  rect(g,cx-7,y-1,14,5,C.ink);rect(g,cx-6,y,12,3,'#ffffff');
  for(const [dx,r] of [[-4,4],[4,4],[0,5]])oval(g,cx+dx,y-4,r+1,r,C.ink);
  for(const [dx,r] of [[-4,3],[4,3],[0,4]])oval(g,cx+dx,y-4,r,r-.6,'#ffffff');
}
function ladle(g,cx,hy,t,calm){
  const swing=calm?0:Math.round(Math.sin(t*9)*3);
  for(let k=0;k<12;k++)rect(g,cx+9+k*.3+swing*k/12,hy+8-k,1,1,'#7a7f90');
  oval(g,cx+13+swing,hy-6,3,2.4,C.ink);oval(g,cx+13+swing,hy-6,2,1.6,'#b8bccb');
}
function anger(g,x,y,t,calm){
  const beat=calm?0:Math.round(Math.abs(Math.sin(t*6)));
  for(const [dx,dy] of [[0,1],[2,1],[1,0],[1,2],[4,1],[6,1],[5,0],[5,2]])rect(g,x+dx,y+dy-beat,1,1,C.red);
}
function drawChef(g,cx,y,pose,t,calm){
  if(pose.up<=0)return;
  const hy=y+16+(1-pose.up)*24;
  g.save();
  g.beginPath();g.rect(cx-17,y-24,34,53);g.clip();
  oval(g,cx,hy+14,10,7,C.ink);oval(g,cx,hy+14,9,6,'#ffffff');rect(g,cx-1,hy+11,2,1,C.ink);rect(g,cx-1,hy+15,2,1,C.ink);
  oval(g,cx,hy,7,7,C.ink);oval(g,cx,hy,6,6,SKIN);
  chefFace(g,cx,hy,pose);
  hat(g,cx,hy-8-pose.hat);
  if(pose.ladle)ladle(g,cx,hy,t,calm);
  g.restore();
  if(pose.mad&&pose.up>.9)anger(g,cx+9,hy-12,t,calm);
  if(pose.shock){rect(g,cx-2,y-18,4,9,C.ink);rect(g,cx-1,y-17,2,7,'#ffffff');rect(g,cx-2,y-8,4,4,C.ink);rect(g,cx-1,y-7,2,2,'#ffffff');}
}
function panel(g,x,y,w,h){
  rect(g,x-1,y-1,w+2,h+2,C.ink);rect(g,x,y,w,h,SHUTTER);
  for(let k=4;k<h;k+=6)rect(g,x+1,y+k,Math.max(1,w-2),1,SLAT);
}
function shutters(g,x,y,shut,swing){
  for(const side of [-1,1]){
    const hinge=side<0?x-2:x+38;
    if(shut<.5){
      const wide=Math.max(1,13*(1-shut*2)*(1-Math.abs(swing)*.5));
      panel(g,side<0?hinge-wide:hinge,y-2,wide,34);
    }else{
      const wide=19*(shut*2-1);
      panel(g,side<0?hinge:hinge-wide,y-2,wide,34);
    }
  }
}
function kitchenWindow(g,cx,cy,chef,time,t,calm){
  const x=cx-18,y=cy-15,pose=chefPose(chef,time,calm),jolt=pose.slam&&!calm?1:0;
  rect(g,x-3,y-3+jolt,42,36,C.ink);rect(g,x-2,y-2+jolt,40,34,WOOD);
  rect(g,x+1,y+1,34,28,'#f7d58f');
  rect(g,x+3,y+9,30,2,DARK);
  for(const [jx,color] of [[6,C.red],[12,C.sun],[18,C.leaf]]){rect(g,x+jx-1,y+3,5,6,C.ink);rect(g,x+jx,y+4,3,5,color);}
  oval(g,x+28,y+6,3,3,'#5d5468');
  drawChef(g,cx,y,pose,t,calm);
  rect(g,x-4,y+29,44,4,C.ink);rect(g,x-3,y+30,42,2,'#e9b06c');
  if(pose.slam)for(const side of [-1,1]){oval(g,cx+side*9,y+29,3.4,2.6,C.ink);oval(g,cx+side*9,y+29,2.6,1.8,SKIN);}
  shutters(g,x,y,pose.shut??0,pose.swing);
}

export function drawRestaurant(g,spec,chef,time,t,calm){
  const {x,w,base}=spec,top=base-148;
  walls(g,x,top,w,base);
  roof(g,x,top,w,t,calm);
  door(g,x+w-30,base);
  dining(g,x+12,base-50,t,calm);
  sign(g,x+w-38,top+20,t,calm);
  kitchenWindow(g,x+52,base-114,chef,time,t,calm);
}
export function drawAwning(g,aw,calm){
  const k=aw.hit/.6,sag=calm?0:aw.kick*7*k*Math.cos((1-k)*16),span=aw.x1-aw.x0;
  for(let x=0;x<=span;x++){
    const s=x/span,y=aw.y0+aw.dy*s+sag*Math.sin(Math.PI*s),band=Math.floor(x/7)%2?C.red:C.cream,lip=Math.round(Math.sin((x%7+.5)/7*Math.PI)*3);
    rect(g,aw.x0+x,y-1,1,1,C.ink);rect(g,aw.x0+x,y,1,8+lip,band);rect(g,aw.x0+x,y+8+lip,1,1,C.ink);
  }
  rect(g,aw.x0-1,aw.y0-1,1,10,C.ink);rect(g,aw.x1+1,aw.y1-1,1,10,C.ink);
}
