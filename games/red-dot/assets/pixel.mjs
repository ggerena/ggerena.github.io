// © Gery Gerena — https://ggerena.cl
export const C={
  ink:'#2b1d2e',inkL:'#6f5a6c',
  cream:'#fff6e2',creamD:'#e9c99a',white:'#ffffff',
  red:'#ee3b48',redL:'#ff8f8a',redD:'#a3203a',
  sun:'#ffc63f',sunL:'#fff09a',sunD:'#d2801f',
  leaf:'#4fb56a',leafL:'#9be084',leafD:'#2c7a50',
  lilac:'#a77be6',lilacL:'#dcc2ff',lilacD:'#6b45ad',
  sky:'#5cc4e6',skyL:'#bdeaf7',skyD:'#2f86a8',
  laser:'#ff1f3a',laserL:'#ffd0d5',
};
export const SKIN={
  cream:[C.cream,C.white,C.creamD],red:[C.red,C.redL,C.redD],sun:[C.sun,C.sunL,C.sunD],
  leaf:[C.leaf,C.leafL,C.leafD],lilac:[C.lilac,C.lilacL,C.lilacD],sky:[C.sky,C.skyL,C.skyD],
  off:['#d9c6bd','#eadcd2','#b79d9a'],
};
const INKS={o:C.ink,W:'#ffffff',R:C.red,L:C.redL,D:C.redD,Y:C.sunL,G:C.sun,B:C.sunD,P:C.leaf,Q:C.leafL,
  S:'#e6d8de',K:'#1b142c',H:'#ff9db0',V:C.lilac,U:C.lilacL,Z:'#5b84c9',X:C.laser,N:'#fff6e2',F:'#5d6382',f:'#454a63'};

export function surface(w,h){
  if(typeof OffscreenCanvas!=='undefined'&&typeof document==='undefined')return new OffscreenCanvas(w,h);
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
export function bitmap(text,swap={}){
  const rows=text.trim().split(/\s+/),c=surface(rows[0].length,rows.length),g=c.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k!=='.'){g.fillStyle=swap[k]||INKS[k];g.fillRect(x,y,1,1);}
  }));
  return c;
}

const ART={
  sound:`
....o....o..
...oo..o..o.
ooooo...o.o.
ooooo...o.o.
ooooo...o.o.
ooooo...o.o.
...oo..o..o.
....o....o..`,
  silent:`
....o.......
...oo.o...o.
ooooo..o.o..
ooooo...o...
ooooo...o...
ooooo..o.o..
...oo.o...o.
....o.......`,
  pause:`
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo`,
  lock:`
..ooooo..
.oo...oo.
.o.....o.
.o.....o.
ooooooooo
ooooooooo
oooo.oooo
oooo.oooo
ooooooooo`,
  check:`
.......oo
......ooo
.....ooo.
oo..ooo..
ooooooo..
.ooooo...
..ooo....`,
  hand:`
....oo.......
...oWWo......
...oWWo......
...oWWo......
...oWWooo....
...oWWoWWoo..
...oWWoWWoWo.
.oooWWoWWoWWo
oWWoWWWWWWoWo
oWWWWWWWWWWSo
.oWWWWWWWWWSo
..oWWWWWWWSSo
..oSWWWWWSSo.
...oooooooo..`,
  cursor:`
o.........
oo........
oWo.......
oWWo......
oWWWo.....
oWWWWo....
oWWWWWo...
oWWWWWWo..
oWWWWWWWo.
oWWWWoooo.
oWWoWo....
oWo.oWo...
oo..oWo...
o....oWo..
.....oo...`,
  heart:`
.oo.oo.
oLRoRRo
oRRRRRo
.oRRRo.
..oRo..
...o...`,
  zz:`
ZZZZ.....
..Z......
.Z..ZZZ..
ZZZZ..Z..
.....Z...
....ZZZ..`,
  anger:`
.RR...RR.
RR.....RR
R.......R
.........
R.......R
RR.....RR
.RR...RR.`,
  ask:`
.ooooo.
oo...oo
.....oo
...ooo.
...oo..
.......
...oo..`,
  bang:`
oo
oo
oo
oo
..
oo`,
  paw:`
.o.o.
o.o.o
.....
.ooo.
ooooo
.ooo.`,
  mirror:`
..GGGGG.
.GWWWQG.
GWWWQQG.
GWWQQWG.
GWQQWWG.
GQQWWG..
GGGGG...`,
  moon:`
..ooo...
.oYGo...
oYGo....
oGGo....
oGGGo.oo
.oGGGGGo
..oGGGo.
...ooo..`,
  cookie:`
..oooo..
.oGBGGo.
oGBGGBGo
oGGGBGGo
oBGGGGBo
.oGBGGo.
..oooo..`,
};
export const ICON=Object.fromEntries(Object.entries(ART).map(([k,v])=>[k,bitmap(v)]));

export function blit(g,image,x,y,{scale=1,flip=false,center=false}={}){
  const source=typeof image==='string'?ICON[image]:image;
  const w=source.width*scale,h=source.height*scale;
  if(center){x-=w/2;y-=h/2;}
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(flip)g.scale(-1,1);
  g.drawImage(source,flip?-w:0,0,w,h);
  g.restore();
}
function slab(g,x,y,w,h,r,color){
  g.fillStyle=color;
  g.fillRect(x+r,y,w-2*r,h);
  for(let i=1;i<=r;i++){
    const cut=r-Math.round(Math.sqrt(r*r-(r-i+.5)**2));
    g.fillRect(x+i-1,y+Math.max(1,cut),1,h-2*Math.max(1,cut));
    g.fillRect(x+w-i,y+Math.max(1,cut),1,h-2*Math.max(1,cut));
  }
}
export function box(g,x,y,w,h,[fill,light,dark],{r=3,line=1,drop=0,lip=2}={}){
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  if(drop)slab(g,x,y+drop,w,h,r,'#2b1d2e4d');
  slab(g,x,y,w,h,r,C.ink);
  x+=line;y+=line;w-=2*line;h-=2*line;
  slab(g,x,y,w,h,r,dark);
  slab(g,x,y,w,h-lip,r,light);
  slab(g,x,y+1,w,h-lip-1,r,fill);
}

const KANA=/[\u3040-\u30ff\u4e00-\u9fff]/;
const JA='"Hiragino Maru Gothic ProN","Yu Gothic UI","Meiryo",sans-serif';
const HANGUL=/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;
const KO='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const ZH='"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
const isZh=()=>typeof document!=='undefined'&&document.documentElement?.lang==='zh';
const fontOf=(size,text)=>HANGUL.test(text)?'700 '+size*1.05+'px '+KO:isZh()&&KANA.test(text)?'700 '+size*1.05+'px '+ZH:KANA.test(text)?'400 '+size*1.05+'px "DotGothic16",'+JA:'400 '+size*1.34+'px "Jersey 10",'+JA;
export function measure(g,text,size){g.font=fontOf(size,text);return g.measureText(text).width;}
export function label(g,text,x,y,size,color,{align='center',edge,max=0,line=3}={}){
  g.font=fontOf(size,text);
  if(max){
    const width=g.measureText(text).width;
    if(width>max)g.font=fontOf(size*max/width,text);
  }
  g.textAlign=align;g.textBaseline='alphabetic';
  if(edge){g.strokeStyle=edge;g.lineWidth=line;g.lineJoin='round';g.strokeText(text,x,y);}
  g.fillStyle=color;g.fillText(text,x,y);
}
export function wrap(g,text,size,max){
  g.font=fontOf(size,text);
  const words=KANA.test(text)&&!text.includes(' ')?[...text]:text.split(' ');
  const join=KANA.test(text)&&!text.includes(' ')?'':' ';
  const lines=[];
  for(const word of words){
    const last=lines[lines.length-1];
    if(last!==undefined&&g.measureText(last+join+word).width<=max)lines[lines.length-1]=last+join+word;
    else lines.push(word);
  }
  return lines;
}
export function oval(g,cx,cy,rx,ry,color){
  g.fillStyle=color;
  const top=Math.round(cy-ry),rows=Math.max(1,Math.round(ry*2));
  for(let i=0;i<rows;i++){
    const k=(i+.5)/rows*2-1,half=Math.max(.5,rx*Math.sqrt(1-k*k)),x0=Math.round(cx-half);
    g.fillRect(x0,top+i,Math.max(1,Math.round(cx+half)-x0),1);
  }
}
export function tri(g,ax,ay,bx,by,cx,cy,color){
  g.fillStyle=color;
  const edges=[[ax,ay,bx,by],[bx,by,cx,cy],[cx,cy,ax,ay]];
  for(let y=Math.round(Math.min(ay,by,cy));y<Math.round(Math.max(ay,by,cy));y++){
    const yc=y+.5;let lo=Infinity,hi=-Infinity;
    for(const [x0,y0,x1,y1] of edges){
      if(y0===y1||(yc-y0)*(yc-y1)>0)continue;
      const x=x0+(x1-x0)*(yc-y0)/(y1-y0);lo=Math.min(lo,x);hi=Math.max(hi,x);
    }
    if(hi>=lo){const a=Math.round(lo);g.fillRect(a,y,Math.max(1,Math.round(hi)-a),1);}
  }
}
export function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
export function line(g,x0,y0,x1,y1,color,step=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))/step));
  g.fillStyle=color;
  for(let i=0;i<=n;i++)g.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),1,1);
}
export function iconCanvas(name,scale=3){
  const src=ICON[name],c=surface(src.width*scale,src.height*scale),g=c.getContext('2d');
  g.imageSmoothingEnabled=false;g.drawImage(src,0,0,c.width,c.height);
  return c;
}
