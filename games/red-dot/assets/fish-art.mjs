// © Gery Gerena — https://ggerena.cl
import {C,SKIN,box,label,measure,oval,rect,tri,bitmap} from './pixel.mjs';

const INK='#2b1d2e',GOLD='#ffc63f',GOLD_L='#fff09a',GOLD_D='#d2801f',PINK='#ff6f95';

export const PINK_BANG=bitmap(`
oo
oo
oo
oo
..
oo`,{o:PINK});

export function fishShape(g,x,y,t,calm){
  const wag=calm?0:Math.round(Math.sin(t*9)*1.4);
  tri(g,x-4,y,x-8,y-3+wag,x-8,y+3+wag,INK);
  tri(g,x-4,y,x-7,y-2+wag,x-7,y+2+wag,GOLD_D);
  oval(g,x,y,5,3.4,INK);
  oval(g,x,y,4,2.4,GOLD);
  rect(g,x-2,y-2,4,1,GOLD_L);
  rect(g,x+2,y-1,1,1,INK);
  rect(g,x-1,y+1,3,1,GOLD_D);
}

export function drawPartyCount(ctx,x,y,text,t,calm){
  const w=measure(ctx,text,11)+27;
  box(ctx,x,y,w,14,SKIN.cream,{r:2,line:1,lip:2});
  fishShape(ctx,x+12,y+6.5,t,calm);
  label(ctx,text,x+20,y+10.5,11,C.ink,{align:'left'});
}

function twinkle(g,x,y,t){
  const k=(t%2)/2;
  if(k>.25)return;
  const r=Math.round(1+Math.sin(k/.25*Math.PI)*3);
  rect(g,x-r,y,r*2+1,1,'#ffffff');rect(g,x,y-r,1,r*2+1,'#ffffff');
  rect(g,x,y,1,1,GOLD_L);
}

export function drawFish(g,f,t,{calm=false,owned=false}={}){
  const bob=calm?0:Math.round(Math.sin(t*2.6)*2),x=Math.round(f.x),y=Math.round(f.y)-6+bob;
  g.globalAlpha=owned?.5:1;
  fishShape(g,x,y,t,calm);
  if(!calm)twinkle(g,x+3,y-4,t);
  g.globalAlpha=1;
}

export function drawHeart(g,x,y,color=PINK){
  for(const [dx,dy,w] of [[-3,-2,3],[1,-2,3],[-3,-1,7],[-2,1,5],[-1,2,3],[0,3,1]])rect(g,x+dx-1,y+dy-1,w+2,3,INK);
  for(const [dx,dy,w] of [[-3,-1,7],[-3,0,7],[-2,1,5],[-1,2,3],[0,3,1]])rect(g,x+dx,y+dy,w,1,color);
  rect(g,x-2,y-2,2,1,color);rect(g,x+1,y-2,2,1,color);
  rect(g,x-2,y-1,1,1,'#ffffff');
}
