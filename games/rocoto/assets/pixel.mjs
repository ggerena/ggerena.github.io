export const C={
  ink:'#43213f',inkL:'#7a4a72',
  cream:'#fff6e2',creamD:'#f0cf9f',white:'#ffffff',
  red:'#ee4b4f',redL:'#ff8f7d',redD:'#a92742',
  sun:'#ffc63f',sunL:'#fff09a',sunD:'#d2801f',
  leaf:'#4fb56a',leafL:'#9be084',leafD:'#2c7a50',
  lilac:'#a77be6',lilacL:'#dcc2ff',lilacD:'#6b45ad',
  orange:'#ff9432',orangeL:'#ffd58a',orangeD:'#c8571b',
  hot:'#ff3f55',hotL:'#ffa79a',hotD:'#a9183c',
  well:'#64385f',wellD:'#4d284a',
};
export const SKIN={
  cream:[C.cream,C.white,C.creamD],red:[C.red,C.redL,C.redD],sun:[C.sun,C.sunL,C.sunD],
  leaf:[C.leaf,C.leafL,C.leafD],lilac:[C.lilac,C.lilacL,C.lilacD],well:[C.well,C.wellD,C.wellD],
  off:['#d9c6bd','#eadcd2','#b79d9a'],
};
const INKS={o:C.ink,W:'#ffffff',C:C.creamD,R:C.red,L:C.redL,D:C.redD,Y:C.sunL,G:C.sun,B:C.sunD,
  P:C.leaf,Q:C.leafL,S:'#e6d8de',N:'#352849',M:'#8a74a8',K:'#1b142c',H:'#ff9db0',E:'#6e1832',V:C.lilac,U:C.lilacL};

export function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function bitmap(text,swap={}){
  const rows=text.trim().split(/\s+/),c=surface(rows[0].length,rows.length),g=c.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k!=='.'){g.fillStyle=swap[k]||INKS[k];g.fillRect(x,y,1,1);}
  }));
  return c;
}
export function noise(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}

const STAR=`
......o......
.....oYo.....
....oYYGo....
....oYGGo....
ooooYYGGGoooo
oYYYYGGGGGGBo
.oYYGGGGGGBo.
..oYGGGGGBo..
..oGGGGGGBo..
.oGGGGBGGGBo.
.oGGBBooBGBo.
.oBBoo..ooBo.
.ooo.....ooo.`;
export const ICON={
  star:bitmap(STAR),
  starOff:bitmap(STAR,{Y:'#e8d6c6',G:'#dcc5b8',B:'#c7aaa4',o:'#a78393'}),
  starMini:bitmap(`
..G..
GGGGG
.GGG.
.G.G.`),
  starMiniOff:bitmap(`
..C..
CCCCC
.CCC.
.C.C.`,{C:'#c9aa95'}),
  sound:bitmap(`
....o....o..
...oo..o..o.
ooooo...o.o.
ooooo...o.o.
ooooo...o.o.
ooooo...o.o.
...oo..o..o.
....o....o..`),
  silent:bitmap(`
....W.......
...WW.W...W.
WWWWW..W.W..
WWWWW...W...
WWWWW...W...
WWWWW..W.W..
...WW.W...W.
....W.......`),
  pause:bitmap(`
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo
ooo..ooo`),
  lock:bitmap(`
..ooooo..
.oo...oo.
.o.....o.
.o.....o.
ooooooooo
ooooooooo
oooo.oooo
oooo.oooo
ooooooooo`,{o:'#8f7080'}),
  hand:bitmap(`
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
...oooooooo..
..oPQQPPPPPo.
..oPQPPPPPPo.
...oooooooo..`),
  ball:bitmap(`
.....oooo..
...oooQPo..
..oLRooRRo.
.oLLRRRRRDo
.oLWWRWWRDo
.oRWKRWKRDo
.oRRRRRRRDo
.oRRRRRRDDo
..oRRRRDDo.
...oooooo..`),
  note:bitmap(`
..oooo
..oWWo
..oooo
..o..o
.oo.oo
ooooo.
.o..o.`),
  heart:bitmap(`
.oo.oo.
oLLoRRo
oLRRRRo
.oRRRo.
..oRo..
...o...`),
  zed:bitmap(`
WWWWW
...W.
..W..
.W...
WWWWW`),
  pal:bitmap(`
G.......G
.Z.....Z.
..Z...Z..
..ooooo..
.oZZZZZo.
oZKZZZKZo
oZKZZZKZo
oZZZKZZZo
.oZCCCZo.
..ooooo..`,{Z:'#6ccbea',C:'#fff0cf'}),
  dot:bitmap(`
...P..
.oooo.
oLRRRo
oRKRKo
oRRRRo
.oooo.`),
  turn:bitmap(`
......ooo
....ooooo
..ooooooo
ooooooooo
ooooooooo
ooooooooo
..ooooooo
....ooooo
......ooo`),
  gold:bitmap(`
...oooooo
...oYGGGo
...oGoooo
...oGo...
...oGo...
.oooGo...
oYGGGo...
oGGGBo...
.oooo....`),
  jump:bitmap(`
....oo....
...oWWo...
..oWWWWo..
.oWWWWWWo.
oWWWWWWWWo
ooooWWoooo
...oWWo...
...oWWo...
...oWWo...
...oooo...`),
  left:bitmap(`
......ooo
....ooWWo
..ooWWWWo
ooWWWWWWo
oWWWWWWWo
ooWWWWWWo
..ooWWWWo
....ooWWo
......ooo`),
  leaf:bitmap(`
.QQ.
QQPP
QPP.`),
};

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
  if(drop)slab(g,x,y+drop,w,h,r,'#43213f4d');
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
export function label(g,text,x,y,size,color,{align='center',edge,drop=0,max=0,line=3}={}){
  g.font=fontOf(size,text);
  if(max){
    const width=g.measureText(text).width;
    if(width>max)g.font=fontOf(size*max/width,text);
  }
  g.textAlign=align;g.textBaseline='alphabetic';
  if(edge){
    g.strokeStyle=edge;g.lineWidth=line;g.lineJoin='round';
    if(drop)g.strokeText(text,x,y+drop);
    g.strokeText(text,x,y);
  }
  g.fillStyle=color;g.fillText(text,x,y);
}
export function wrap(g,text,size,max){
  g.font=fontOf(size,text);
  const lines=[];
  const solid=KANA.test(text)&&!text.includes(' '),join=solid?'':' ';
  for(const word of solid?[...text]:text.split(' ')){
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
export function keycap(g,x,y,w,text,on,turn){
  box(g,x,y+(on?1:0),w,15-(on?1:0),on?SKIN.sun:SKIN.cream,{r:2,lip:on?1:2});
  if(text){label(g,text,x+w/2,y+10+(on?1:0),9,C.ink);return;}
  g.save();
  g.translate(Math.round(x+w/2),y+6+(on?1:0));g.scale(turn,1);
  g.fillStyle=C.ink;g.fillRect(-3,-1,4,2);
  for(let k=0;k<3;k++)g.fillRect(k,k-2.5,1,5-2*k);
  g.restore();
}
export const HINT={w:104,h:36};
export function gesture(g,kind,x,y,t){
  const swing=Math.sin(t*2.4),right=swing>0;
  x=Math.round(x);y=Math.round(y);
  g.save();
  g.save();
  g.translate(x+78,y+20);g.rotate(swing*.28);
  box(g,-23,4,46,8,SKIN.leaf,{r:2,lip:3});
  blit(g,'ball',swing*13-5,-6);
  g.restore();
  if(kind==='gyro'){
    g.translate(x+26,y+18);g.rotate(swing*.38);
    box(g,-10,-16,20,32,SKIN.well,{r:3,lip:0});
    g.fillStyle='#d6efbf';g.fillRect(-7,-12,14,22);
    g.fillStyle=C.cream;g.fillRect(-2,12,4,2);
  }else if(kind==='keys'){
    keycap(g,x+6,y+10,18,'',!right,-1);keycap(g,x+28,y+10,18,'',right,1);
  }else{
    for(const side of [-1,1]){
      const on=right===side>0,bx=x+(side<0?4:27);
      box(g,bx,y+4+(on?1:0),20,20-(on?1:0),on?SKIN.sun:SKIN.cream,{r:3,lip:on?1:3});
      blit(g,'left',bx+10,y+13,{flip:side>0,center:true});
    }
    blit(g,'hand',x+(right?32:9),y+14);
  }
  g.restore();
}
