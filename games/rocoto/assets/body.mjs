import {oval} from './pixel.mjs?v=36';
import {drawSpiral,drawDizzyStars} from './stage.mjs?v=32';

export const RAYS=28;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function warpBall(source,field,s,size,half,x0,y0){
  const {frame,half:core,size:row}=source,wide=half*2+1,out=new Uint32Array(wide*wide);
  for(let y=-half+1;y<half;y++)for(let x=-half+1;x<half;x++){
    const color=sampleBall(frame,row,core,s.len,size,x,y);
    if(color&&(Math.hypot(x,y)<=rayLen(s.len,x,y)||field.at(x0+x,y0+y)>0))out[(y+half)*wide+x+half]=color;
  }
  return out;
}
export function drawFace(g,b,s,t,show,calm){
  const r=b.r,mood=t<s.until?s.mood:show.mood||'',sing=show.singing||mood==='sing';
  const up=s.len[Math.round(RAYS*.75)],low=s.len[Math.round(RAYS*.25)],side=(s.len[0]+s.len[RAYS/2])/2;
  const cx=b.x+s.look[0]*r*.3,cy=b.y+(low-up)*.4+s.look[1]*r*.2+r*.04;
  const gap=Math.max(3,side*.36),rx=Math.max(1.6,r*.19),ry=Math.max(2.2,r*.25*clamp((low+up)/(2*r),.75,1.15));
  const blink=(t+s.blink)%3.7<.12,ink='#4a1028',thick=Math.max(1,Math.round(r*.07));
  const ctx={g,r,s,mood,blink,rx,ry,ink,thick,turn:calm?0:t*9},puffy=mood==='puff'||mood==='squish';
  for(const way of [-1,1]){
    drawEye(ctx,cx+way*gap,cy-r*.1,way);
    if(r>13||puffy)oval(g,cx+way*gap*1.62,cy+r*.24,r*(puffy?.2:.13),r*(puffy?.15:.085),'#ff9fae');
  }
  drawMouth(g,cx,cy+r*.3,b,r,mood,sing,t,ink,thick);
  if(mood==='dizzy')drawDizzyStars(g,b.x,b.y-r*1.05,r*.9,t,calm);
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
