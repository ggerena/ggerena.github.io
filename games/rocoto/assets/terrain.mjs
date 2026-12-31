import {surface,noise,oval} from './pixel.mjs?v=36';

const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const hash=(x,y=0)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const rgb=text=>(0xff000000|parseInt(text.slice(5,7),16)<<16|parseInt(text.slice(3,5),16)<<8|parseInt(text.slice(1,3),16))>>>0;
const GRID=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);

export const THEMES=[
  {sky:['#9fd8f4','#b9e5f7','#d3f0f8','#eaf8f0'],cloud:['#ffffff','#e6f5fb'],far:[['#c3e8dc','#cdeee0'],['#b0dfc2','#bce6ca']],trees:.3,
    grass:['#b5ec85','#83d46c','#62bd62'],edge:'#3f9a58',rim:'#d9b079',soil:['#f4dcab','#eccf98','#e5c389','#e0bc82'],mark:'#efd49f',blade:'#6cc765',
    decor:[['bush0',3],['bush1',2],['tree0',2],['bloom',3]]},
  {sky:['#ffd9b0','#ffe6c0','#fdf0d0','#f2f6dc'],cloud:['#fffaf0','#fdebd2'],far:[['#e6e6c0','#ecebc8'],['#cfe0bc','#d8e6c4']],trees:.9,
    grass:['#a6ecc8','#6fcfaa','#4fb497'],edge:'#2f8d7c',rim:'#c592ae',soil:['#f0cfdc','#e6c0d1','#ddb3c7','#d7abc0'],mark:'#ebc8d7',blade:'#5cc0a0',
    decor:[['bush2',3],['tree1',4],['bloom',2]]},
  {sky:['#d9cbf5','#e4d9f9','#eee6fb','#f6effb'],cloud:['#f4ecfd','#e6daf7'],far:[['#d6c8f0','#dccff3'],['#c8b7e8','#cfbfec']],trees:0,cave:true,
    grass:['#ffd3e2','#f7a9c6','#e58bb2'],edge:'#7b5aa8',rim:'#bba6e6',soil:['#a894dc','#9a85d0','#8d78c5','#8570bd'],mark:'#a08bd6',blade:'#ee9cbf',
    decor:[['crystal',5],['bloom',1]]},
  {sky:['#9ddedc','#bceee2','#dff5df','#fff5d3'],cloud:['#fffef3','#e0f4e9'],far:[['#c2e5cc','#d2efd6'],['#9fd5be','#b3e1c5']],trees:.8,
    grass:['#f3ef91','#cde574','#94ce65'],edge:'#448d69',rim:'#bc836d',soil:['#f1c398','#e9af86','#dc9979','#ce896e'],mark:'#edb78f',blade:'#80bd68',
    decor:[['bush2',3],['tree1',3],['bloom',4]]},
  {sky:['#8272bc','#ab90d9','#e1aed1','#ffcfaf'],cloud:['#ffe4d7','#edc5dd'],far:[['#c6a0ce','#d5aed5'],['#a483bb','#ba90c5']],trees:0,cave:true,
    grass:['#ffde91','#ffb878','#ed8972'],edge:'#764875',rim:'#a17ab0',soil:['#9577ac','#86669e','#78588f','#684b80'],mark:'#9070a4',blade:'#ef956e',
    decor:[['crystal',4],['bloom',2]]},
].map(theme=>({...theme,ink:Object.fromEntries(['edge','rim','mark','blade'].map(k=>[k,rgb(theme[k])])),tones:{grass:theme.grass.map(rgb),soil:theme.soil.map(rgb)}}));

export function drawCloud(theme){
  const c=surface(70,28),g=c.getContext('2d');
  for(const [color,down] of [[theme.cloud[1],2],[theme.cloud[0],0]])
    for(const [x,y,rx,ry] of [[15,18,11,7],[30,12,12,11],[45,15,11,9],[56,19,9,6]])oval(g,x,y+down,rx,ry,color);
  return c;
}
export function drawStrip(theme,colors,index){
  const wide=640,tall=300,c=surface(wide,tall),g=c.getContext('2d'),random=noise(7+index);
  const wave=x=>{const a=x/wide*TAU;return 92+26*Math.sin(a*2+index*2)+15*Math.sin(a*5+index)+6*Math.sin(a*9+2*index);};
  if(theme.trees)for(let i=0;i<26*theme.trees;i++){
    const x=20+random()*(wide-40),y=wave(x),r=9+random()*9;
    g.fillStyle=colors[0];g.fillRect(Math.round(x)-1,Math.round(y-r*1.6),3,40);
    oval(g,x,y-r*2,r,r*1.25,colors[0]);oval(g,x-r*.25,y-r*2.3,r*.55,r*.6,colors[1]);
  }
  if(theme.cave)for(let i=0;i<9;i++){
    const x=30+i*68+random()*20,y=wave(x),half=8+random()*9,high=30+random()*50;
    for(let k=0;k<high;k++){const s=Math.round(half*(1-k/high));g.fillStyle=colors[0];g.fillRect(Math.round(x)-s,Math.round(y-k+8),s*2+1,1);}
  }
  for(let x=0;x<wide;x++){
    const y=Math.round(wave(x));
    g.fillStyle=colors[1];g.fillRect(x,y,1,tall-y);
    g.fillStyle=colors[0];g.fillRect(x,y+5+Math.round(3*Math.sin(x*.11)),1,tall-y);
  }
  c.base=colors[0];
  return c;
}
export function paintSky(sky,theme,w,h){
  const g=sky.getContext('2d'),bands=theme.sky;
  sky.width=w;sky.height=h;
  for(let y=0;y<h;y++){
    const k=y/h*(bands.length-1),i=Math.min(bands.length-2,Math.floor(k)),part=k-i;
    for(let x=0;x<w;x++){
      g.fillStyle=bands[part>.36+GRID[x%4+y%4*4]*.28?i+1:i];g.fillRect(x,y,1,1);
    }
  }
  if(!theme.cave){
    const cx=Math.round(w*.8),cy=Math.round(h*.24);
    oval(g,cx,cy,26,26,'#ffffff2e');oval(g,cx,cy,20,20,'#fff3c466');oval(g,cx,cy,15,15,'#fff0b0');
  }
}
export function groundColor(theme,field,x,y){
  const d=field.at(x+.5,y+.5);
  if(d>0)return bladeColor(field,theme.ink,d,x,y);
  const deep=-d;
  if(deep<15){
    const edge=edgeColor(theme,deep,field.normal(x+.5,y+.5)[1],x,y);
    if(edge)return edge;
  }
  return soilColor(theme,deep,x,y);
}
function bladeColor(field,ink,d,x,y){
  if(d>6)return 0;
  const high=hash(x,11)>.5?hash(x,17)*5.5:0;
  return d<high&&field.at(x+.5,y+.5+high+1)<0&&field.at(x+.5,y-3)>d?ink.blade:0;
}
function edgeColor(theme,deep,ny,x,y){
  const {ink,tones}=theme;
  if(ny<-.42){
    const wave=8+1.6*Math.sin(x*.21)+1.2*Math.sin(x*.47+y*.02);
    if(deep<1)return ink.edge;
    if(deep<3.2)return tones.grass[0];
    if(deep<wave)return tones.grass[1];
    if(deep<wave+2)return tones.grass[2];
    return 0;
  }
  if(deep<1)return ink.edge;
  return deep<3.4?ink.rim:0;
}
function soilColor(theme,deep,x,y){
  const {ink,tones}=theme;
  if(deep>20&&pebbleMark(x,y))return ink.mark;
  const band=(deep+3*Math.sin(x*.045+y*.03)+2*Math.sin(y*.06))/17,i=clamp(Math.floor(band),0,3),part=band-i;
  return tones.soil[i<3&&part>.8&&GRID[(x&3)+(y&3)*4]<(part-.8)*5?i+1:i];
}
function pebbleMark(x,y){
  const cx=Math.floor(x/44),cy=Math.floor(y/40),pick=hash(cx,cy);
  if(pick<=.45)return false;
  const mx=cx*44+12+hash(cx,cy+50)*20,my=cy*40+12+hash(cx+50,cy)*16,r=Math.hypot(x-mx,y-my),size=4+pick*5;
  return Math.abs(r-size)<1.1||r<1.6;
}
