export const TAU=Math.PI*2;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const C={
  ink:'#2b1420',wine:'#4d1a2a',
  pine:'#1d6650',pineD:'#0f3b31',pineL:'#46a17f',
  red:'#c52c36',redD:'#821d32',redL:'#fc5849',
  gold:'#ffb12c',goldD:'#c0661b',goldL:'#fff189',
  cream:'#fff6d8',creamD:'#eec68a',paper:'#ffe9bd',
  lime:'#7fdc4c',limeD:'#3a9440',limeL:'#d2ff9a',
  orange:'#ff8a1c',orangeD:'#c24f12',orangeL:'#ffd07a',
  hot:'#ff3040',hotD:'#a80f2c',hotL:'#ff9a8c',
  kraft:'#dcb683'
};
export const SKIN={
  pine:[C.pine,C.pineL,C.pineD],red:[C.red,C.redL,C.redD],gold:[C.gold,C.goldL,C.goldD],
  cream:[C.cream,'#ffffff',C.creamD],dark:[C.pineD,'#0b2c25','#0b2c25'],wine:[C.wine,'#35101e','#35101e']
};
const INKS={o:C.ink,W:'#fffdf2',C:C.creamD,R:C.red,L:C.redL,D:C.redD,G:C.gold,Y:C.goldL,B:C.goldD,
  F:'#e5a75e',P:C.pine,Q:C.pineL,T:'#8a4a2c',S:'#dfe6ea'};

export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function bitmap(text,swap={}){
  const rows=text.trim().split(/\s+/),c=mkCanvas(rows[0].length,rows.length),g=c.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k==='.')return;
    g.fillStyle=swap[k]||INKS[k];g.fillRect(x,y,1,1);
  }));
  return c;
}
export function plot(w,h,color){
  const c=mkCanvas(w,h),g=c.getContext('2d');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const fill=color(x-(w-1)/2,y-(h-1)/2,x,y);
    if(fill){g.fillStyle=fill;g.fillRect(x,y,1,1);}
  }
  return c;
}
export function tint(source,color){
  const c=mkCanvas(source.width,source.height),g=c.getContext('2d');
  g.drawImage(source,0,0);
  g.globalCompositeOperation='source-in';
  g.fillStyle=color;g.fillRect(0,0,c.width,c.height);
  return c;
}
export function outlined(source,color=C.ink){
  const c=mkCanvas(source.width+2,source.height+2),g=c.getContext('2d'),edge=tint(source,color);
  for(const [x,y] of [[0,1],[2,1],[1,0],[1,2]])g.drawImage(edge,x,y);
  g.drawImage(source,1,1);
  return c;
}
export function noise(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
