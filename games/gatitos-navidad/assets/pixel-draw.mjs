import {C,SKIN} from './pixel-base.mjs?v=1';
import {ICON} from './pixel-icons.mjs?v=1';

export function blit(g,key,x,y,scale=1,flip=false){
  const image=ICON[key];
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(flip)g.scale(-1,1);
  g.drawImage(image,flip?-image.width*scale:0,0,image.width*scale,image.height*scale);
  g.restore();
}
function slab(g,x,y,w,h,r,color){
  g.fillStyle=color;
  g.fillRect(x+r,y,w-2*r,h);
  for(let i=1;i<=r;i++)g.fillRect(x+r-i,y+i,i,h-2*i);
  for(let i=1;i<=r;i++)g.fillRect(x+w-r+i-1,y+i,1,h-2*i);
}
export function box(g,x,y,w,h,[fill,light,dark],{edge=C.ink,r=2,line=1,drop=0,lip=2}={}){
  if(drop)slab(g,x,y+drop,w,h,r,'#2b142066');
  slab(g,x,y,w,h,r,edge);
  x+=line;y+=line;w-=2*line;h-=2*line;
  slab(g,x,y,w,h,r,dark);
  slab(g,x,y,w,h-lip,r,light);
  slab(g,x,y+1,w,h-lip-1,r,fill);
}
let fontLang='es';
export function setFontLang(lang){fontLang=lang;}
const fontOf=size=>fontLang==='ja'?'400 '+size+'px "DotGothic16","Hiragino Maru Gothic ProN","Yu Gothic UI","Meiryo",sans-serif':fontLang==='zh'?'400 '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans SC","Hiragino Sans GB",sans-serif':fontLang==='ko'?'400 '+size+'px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif':'400 '+size*1.34+'px "Jersey 10",system-ui,sans-serif';
export function measure(g,text,size){g.font=fontOf(size);return g.measureText(text).width;}
export function label(g,text,x,y,size,color,{align='center',edge,drop=0,max=0,line=3}={}){
  g.font=fontOf(size);
  if(max){
    const width=g.measureText(text).width;
    if(width>max)g.font=fontOf(size*max/width);
  }
  g.textAlign=align;g.textBaseline='alphabetic';
  if(edge){
    g.strokeStyle=edge;g.lineWidth=line;g.lineJoin='miter';g.miterLimit=3;
    if(drop)g.strokeText(text,x,y+drop);
    g.strokeText(text,x,y);
  }
  g.fillStyle=color;g.fillText(text,x,y);
}
export function wrap(g,text,size,max){
  g.font=fontOf(size);
  const lines=[];
  for(const word of text.split(' ')){
    const last=lines[lines.length-1];
    if(last!==undefined&&g.measureText(last+' '+word).width<=max)lines[lines.length-1]=last+' '+word;
    else lines.push(word);
  }
  return lines;
}

export function hand(g,x,y,scale=1,down=true,rays=down){
  const lift=down?0:3*scale;
  if(rays){
    for(const [dx,dy,w,h] of [[-1,-7,2,4],[-8,-1,4,2],[4,-1,4,2],[-6,-5,2,2],[4,-5,2,2]]){
      g.fillStyle=C.ink;g.fillRect(Math.round(x)+(dx-.5)*scale,Math.round(y)+(dy-.5)*scale,(w+1)*scale,(h+1)*scale);
      g.fillStyle=C.goldL;g.fillRect(Math.round(x)+dx*scale,Math.round(y)+dy*scale,w*scale,h*scale);
    }
  }
  blit(g,'hand',x-5*scale,y+lift-scale,scale);
}
export function trail(g,x0,y0,x1,y1,t,color=C.goldL,bow=0){
  const length=Math.hypot(x1-x0,y1-y0),count=Math.max(2,Math.floor(length/9));
  for(let i=0;i<count;i++){
    const k=((i+t*2.4)%count)/count;
    const x=Math.round(x0+(x1-x0)*k),y=Math.round(y0+(y1-y0)*k-Math.sin(k*Math.PI)*bow);
    g.fillStyle=C.ink;g.fillRect(x-3,y-2,6,4);g.fillRect(x-2,y-3,4,6);
    g.fillStyle=color;g.fillRect(x-2,y-1,4,2);g.fillRect(x-1,y-2,2,4);
  }
}

export function meterBar(g,x,y,fraction,icon){
  const w=96,left=Math.round(x-w/2),top=Math.round(y-6),size=Math.round((w-4)*fraction);
  box(g,left,top,w,13,SKIN.wine,{drop:2,line:2,lip:0});
  g.fillStyle=C.gold;g.fillRect(left+2,top+2,size,9);
  g.fillStyle=C.goldL;g.fillRect(left+2,top+3,size,2);
  blit(g,icon,left-6,top+1);
}
export const fuseTip=(x,w,fraction)=>x+15+Math.round((w-36)*fraction);
export function fuse(g,x,y,w,fraction,seconds,t,calm,cold=false){
  const urgent=fraction<=.25,flash=urgent&&!calm&&t*2.6%1<.5;
  const [fill,light,dark]=fraction>.6?[C.lime,C.limeL,C.limeD]:fraction>.42?[C.gold,C.goldL,C.goldD]:
    !urgent?[C.orange,C.orangeL,C.orangeD]:flash?['#fff3c4','#ffffff',C.hot]:[C.hot,C.hotL,C.hotD];
  blit(g,'clock',x,y+2);
  const bx=x+13,bw=w-32;
  box(g,bx,y,bw,15,SKIN.wine,{edge:C.ink,line:2,r:1,lip:0});
  const inner=bw-4,size=Math.round(inner*fraction);
  g.fillStyle=fill;g.fillRect(bx+2,y+2,size,11);
  g.fillStyle=light;g.fillRect(bx+2,y+3,size,2);
  g.fillStyle=dark;g.fillRect(bx+2,y+10,size,3);
  g.fillStyle='#2b14204d';
  for(let i=10;i<inner;i+=11)g.fillRect(bx+2+i,y+2,1,11);
  if(cold)blit(g,'flake',bx+size-4,y+1);
  else if(size>0)blit(g,!calm&&t*9%1<.5?'flame':'flame2',bx+size-3,y+3);
  box(g,x+w-17,y-1,17,17,urgent?SKIN.red:SKIN.cream,{r:1});
  label(g,String(seconds),x+w-8.5,y+11.5,13,urgent?C.cream:C.ink);
}
