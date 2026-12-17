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
function disc(size,color){
  const c=surface(size,size),g=c.getContext('2d'),m=(size-1)/2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const fill=color(Math.hypot(x-m,y-m),x-m,y-m);
    if(fill){g.fillStyle=fill;g.fillRect(x,y,1,1);}
  }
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
const SEED=`
...HoH...
..ooooo..
.oNNNNNo.
oNWWNWWNo
oNWKNWKNo
oNNNNNNNo
.oNNNNNo.
..ooooo..`;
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
  seed:bitmap(SEED),
  seedOff:bitmap(SEED,{o:'#c9a98f',N:'#ecd3b2',W:'#ecd3b2',K:'#ecd3b2',H:'#c9a98f'}),
  clock:bitmap(`
...ooooo...
..oWWWWWo..
.oWWWoWWWo.
oWWWWoWWWSo
oWWWWoWWWSo
oWWWWoooWSo
oWWWWWWWWSo
oWWWWWWWWSo
.oWWWWWWSo.
..oSSSSSo..
...ooooo...`),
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
  flip:bitmap(`
...oo.......
..oVVo.oooo.
.oVVVVooVVo.
oVVVVVVoVVo.
.ooVVooUVVo.
..oVVooUVVo.
..oVVooUVVoo
..oVVooVVVVo
..oVVoVVVVVV
..oooooVVVVo
.......oVVo.
........oo..`),
  eye:bitmap(`
...EEE...
.EEWWWEE.
.EWWWWWE.
EWWWWWWWE
EWWWWWWWE
EWWWWWWWE
EWWWWWWWE
EWWWWWWWE
.EWWWWWE.
.EESWSEE.
...EEE...`),
  pupil:bitmap(`
.KKK.
KWWKK
KWWKK
KKKKK
KKKMK
.KKK.`),
  eyeShut:bitmap(`
.........
.........
E.......E
EE.....EE
.EEEEEEE.
...EEE...`),
  eyeHappy:bitmap(`
...EEE...
.EEEEEEE.
EEE...EEE
EE.....EE
E.......E`),
  eyeOuch:bitmap(`
EE.....
.EEE...
...EEE.
.....EE
...EEE.
.EEE...
EE.....`),
  eyeDizzy:bitmap(`
..EEEE..
.EWWWWE.
EWEEEWWE
EWEWWEWE
EWEWEEWE
EWWEWWWE
.EWWWWE.
..EEEE..`),
  brow:bitmap(`
EE....
EEEE..
..EEEE
....EE`),
  smile:bitmap(`
E.....E
EE...EE
.EEEEE.`),
  grin:bitmap(`
EEEEEEEEE
EKKKKKKKE
.EKHHHKE.
..EHHHE..
...EEE...`),
  oh:bitmap(`
.EEE.
EKKKE
EKHKE
.EEE.`),
  sad:bitmap(`
.EEEEE.
EE...EE
E.....E`),
  cheek:bitmap(`
.HHHH.
HHHHHH
.HHHH.`),
  miniEye:bitmap(`
.WWW.
WWWWW
WWWWW
WWWWW
WWWWW
.WWW.`),
  miniShut:bitmap(`
U...U
.UUU.`),
  miniHappy:bitmap(`
.WWW.
WW.WW
W...W`),
  miniMouth:bitmap(`
HHH
.H.`),
  nap:bitmap(`
E....E
.EEEE.`),
  awake:bitmap(`
.EEE.
EEWEE
EEEEE
.EEE.`),
  zed:bitmap(`
WWWWW
...W.
..W..
.W...
WWWWW`),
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
};
export const PAD={
  base:disc(53,r=>r>26.4?null:r>24.6?'#43213fcc':r>22.6?'#fffffff0':'#ffffff59'),
  knob:disc(25,(r,x,y)=>r>12.4?null:r>10.8?C.ink:r>9&&x+y>3?C.sunD:x+y<-7?C.sunL:C.sun),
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

const fontOf=size=>'400 '+size*1.34+'px "Jersey 10",system-ui,sans-serif';
export function measure(g,text,size){g.font=fontOf(size);return g.measureText(text).width;}
export function label(g,text,x,y,size,color,{align='center',edge,drop=0,max=0,line=3}={}){
  g.font=fontOf(size);
  if(max){
    const width=g.measureText(text).width;
    if(width>max)g.font=fontOf(size*max/width);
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
  g.font=fontOf(size);
  const lines=[];
  for(const word of text.split(' ')){
    const last=lines[lines.length-1];
    if(last!==undefined&&g.measureText(last+' '+word).width<=max)lines[lines.length-1]=last+' '+word;
    else lines.push(word);
  }
  return lines;
}

export function fuse(g,x,y,w,fraction,seconds,t,calm){
  const urgent=fraction<=.25,flash=urgent&&!calm&&t*2.6%1<.5;
  const [fill,light,dark]=fraction>.6?SKIN.leaf:fraction>.42?SKIN.sun:
    !urgent?[C.orange,C.orangeL,C.orangeD]:flash?['#fff3c4','#ffffff',C.hot]:[C.hot,C.hotL,C.hotD];
  blit(g,'clock',x,y+2);
  const left=x+13,wide=w-35;
  box(g,left,y,wide,15,SKIN.well,{r:2,line:2,lip:0});
  const inner=wide-4,size=Math.round(inner*fraction);
  g.fillStyle=fill;g.fillRect(left+2,y+2,size,11);
  g.fillStyle=light;g.fillRect(left+2,y+3,size,2);
  g.fillStyle=dark;g.fillRect(left+2,y+10,size,3);
  g.fillStyle='#43213f33';
  for(let i=10;i<inner;i+=11)g.fillRect(left+2+i,y+2,1,11);
  box(g,x+w-20,y-1,20,17,urgent?SKIN.red:SKIN.cream,{r:2});
  label(g,String(seconds),x+w-10,y+11.5,12,urgent?C.white:C.ink);
}

function keycap(g,x,y,turn,on){
  box(g,x,y+on,14,14-on,on?SKIN.sun:SKIN.cream,{r:2,lip:on?1:2});
  g.save();
  g.translate(x+7,y+6+on);g.rotate(turn);
  g.fillStyle=C.ink;g.fillRect(-3,-1,4,2);
  for(let k=0;k<3;k++)g.fillRect(k,k-2.5,1,5-2*k);
  g.restore();
}
export const HINT={w:104,h:40};
export function gesture(g,kind,x,y,t,flipped){
  const swing=Math.sin(t*2.6),way=flipped?-1:1;
  x=Math.round(x);y=Math.round(y);
  g.save();
  g.beginPath();g.rect(x,y-6,HINT.w,HINT.h+10);g.clip();
  const ballAt=(cx,span)=>{
    g.fillStyle='#43213f33';g.fillRect(x+cx-span-6,y+16,span*2+12,2);
    blit(g,'ball',x+cx+swing*span*way-5,y+6);
  };
  if(kind==='gyro'){
    ballAt(78,13);
    g.translate(x+28,y+20);g.rotate(swing*.38);
    box(g,-11,-17,22,34,SKIN.well,{r:3,lip:0});
    g.fillStyle='#d6efbf';g.fillRect(-8,-13,16,24);
    g.fillStyle=C.cream;g.fillRect(-2,12,4,2);
  }else if(kind==='keys'){
    const right=swing>0;
    keycap(g,x+19,y+3,-Math.PI/2,0);
    keycap(g,x+4,y+19,Math.PI,right?0:1);
    keycap(g,x+19,y+19,Math.PI/2,0);
    keycap(g,x+34,y+19,0,right?1:0);
    ballAt(78,13);
  }else{
    ballAt(78,13);
    g.globalAlpha=.9;
    g.drawImage(PAD.base,x+11,y+3,35,35);
    g.globalAlpha=1;
    g.drawImage(PAD.knob,Math.round(x+20+swing*11),y+12,17,17);
    blit(g,'hand',x+24+swing*11,y+17);
  }
  g.restore();
}
