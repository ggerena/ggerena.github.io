import {TAU,C,SKIN,mkCanvas,bitmap,plot,tint,outlined,noise} from './pixel-base.mjs?v=1';
import {FLAKE,ICON} from './pixel-icons.mjs?v=1';
import {blit,box,label} from './pixel-draw.mjs?v=1';

function kraft(){
  const T=256,c=mkCanvas(T,T),g=c.getContext('2d'),R=noise(7);
  g.fillStyle=C.kraft;g.fillRect(0,0,T,T);
  for(let i=0;i<900;i++){
    g.fillStyle=R()<.5?'#e2bf8f':'#d5ad79';
    g.fillRect(Math.floor(R()*T),Math.floor(R()*T),R()<.3?3:1,1);
  }
  const flake=bitmap(FLAKE,{X:'#e9cb9f'});
  for(const [x,y,s] of [[22,30,1],[112,14,1],[196,52,2],[64,96,2],[150,120,1],[232,142,1],[18,176,1],[112,190,2],[196,214,1]])g.drawImage(flake,x,y,11*s,11*s);
  g.fillStyle='#e9cb9f';
  for(const [x,y] of [[70,40],[160,78],[30,120],[214,108],[84,164],[168,180],[60,222],[150,240],[236,20]]){
    g.fillRect(x,y-2,1,5);g.fillRect(x-2,y,5,1);
  }
  return c;
}
function button(skin){
  const c=mkCanvas(32,32),g=c.getContext('2d');
  box(g,0,0,32,32,skin,{r:3,line:2,lip:4});
  g.drawImage(tint(ICON.chevron,C.redD),12,10);
  g.drawImage(ICON.chevron,12,8);
  return c;
}
function plate(skin){
  const c=mkCanvas(48,48),g=c.getContext('2d');
  box(g,0,0,48,48,skin,{r:3,line:2,lip:4});
  return c;
}
function dashes(on,off,w){
  return plot(w,128,(dx,dy,x,y)=>{
    const k=y%16;
    if(k>=11)return off;
    return x===0||x===w-1||k===0||k===10?C.ink:on;
  });
}
function badge(n,skin,ink){
  const c=mkCanvas(17,17),g=c.getContext('2d');
  box(g,0,0,17,17,skin,{r:3,lip:2});
  g.drawImage(tint(ICON['d'+n],ink),6,4);
  return c;
}
function stitched(w,h,skin,thread){
  const c=mkCanvas(w,h),g=c.getContext('2d');
  box(g,0,0,w,h,skin,{r:3,line:2,lip:3});
  g.fillStyle=thread;
  for(let x=8;x<w-9;x+=7){g.fillRect(x,5,4,1);g.fillRect(x,h-8,4,1);}
  for(let y=9;y<h-11;y+=7){g.fillRect(5,y,1,4);g.fillRect(w-6,y,1,4);}
  return c;
}
export function greetingCard(top,bottom,k){
  const c=mkCanvas(120*k,88*k),g=c.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.drawImage(stitched(120,88,SKIN.red,C.creamD),0,0,c.width,c.height);
  g.scale(k,k);
  box(g,8,8,104,70,SKIN.cream,{r:2,lip:3});
  blit(g,'flake',13,33);blit(g,'flake',94,33);
  g.fillStyle='#ffdf9c';g.fillRect(40,25,40,36);
  g.fillStyle=C.red;
  for(let i=0;i<40;i+=6){g.fillRect(40+i,24,4,1);g.fillRect(40+i,61,4,1);}
  for(let i=0;i<36;i+=6){g.fillRect(39,25+i,1,4);g.fillRect(80,25+i,1,4);}
  label(g,top,60,20.5,11,C.red,{max:94});
  label(g,bottom,60,73,11,C.pine,{max:94});
  return c;
}
const digits=(name,skin,ink)=>Object.fromEntries([1,2,3,4].map(n=>[name+n,()=>badge(n,skin,ink)]));
const pawPrint=ink=>plot(26,24,(dx,dy)=>{
  const toe=[[-9,-3],[-3.4,-8],[3.4,-8],[9,-3]].some(([x,y])=>((dx-x)/2.9)**2+((dy-y)/3.6)**2<=1);
  const pad=(dx/7.4)**2+((dy-4.6)/5.6)**2<=1;
  return toe||pad?ink:null;
});

export const ART={
  ...digits('badge',SKIN.cream,C.ink),
  ...digits('badgeOn',SKIN.gold,C.ink),
  ...digits('badgeOk',SKIN.pine,C.cream),
  card:()=>stitched(120,88,SKIN.red,C.creamD),
  sheet:()=>{
    const c=stitched(172,52,SKIN.cream,'#e58f74'),g=c.getContext('2d');
    g.fillStyle=C.creamD;
    for(let i=-2;i<=2;i++)g.fillRect(85+i*33,24,3,3);
    return c;
  },
  slot:()=>{
    const c=plot(34,34,(dx,dy)=>{
      const r=Math.hypot(dx,dy);
      if(r>16.6)return null;
      if(r>15.2||r<12.4&&r>11.2)return C.ink;
      if(r>12)return Math.floor((Math.atan2(dy,dx)+Math.PI)/TAU*16)%2?C.goldL:C.red;
      return C.goldL;
    });
    c.getContext('2d').drawImage(pawPrint('#d98a3f'),7,8,20,18);
    return c;
  },
  print:()=>{
    const c=mkCanvas(34,34);
    c.getContext('2d').drawImage(pawPrint(C.red),4,5);
    return c;
  },
  photo:()=>{
    const c=mkCanvas(128,78),g=c.getContext('2d');
    box(g,0,0,128,78,SKIN.cream,{r:2,line:2,lip:3});
    g.fillStyle=C.ink;g.fillRect(6,6,116,56);
    g.fillStyle=C.pine;g.fillRect(7,7,114,54);
    g.fillStyle=C.pineL;
    for(const [x,y] of [[14,12],[42,10],[84,11],[112,14],[62,8],[26,24],[102,26]])g.fillRect(x,y,2,2);
    g.fillStyle='#fffbef';g.fillRect(7,50,114,11);
    g.fillStyle='#e3cfae';g.fillRect(7,58,114,3);
    return c;
  },
  bg:kraft,
  arrow:()=>button(SKIN.red),
  pointer:()=>ICON.arrow,
  plate:()=>plate(SKIN.cream),
  plateOn:()=>plate(SKIN.gold),
  flake:()=>ICON.flake,
  twine:()=>plot(6,48,(dx,dy,x,y)=>x===0||x===5?C.ink:(x+y)%6<2?'#a9793f':'#ecca8e'),
  limit:()=>dashes('#e58f74',null,5),
  limitHot:()=>dashes(C.hot,C.goldL,7),
  ground:()=>plot(192,12,(dx,dy,x,y)=>{
    const top=2+Math.round(1.1*Math.sin(x*.16)+.8*Math.sin(x*.37)),side=Math.max(0,Math.abs(dx)-88);
    const end=11-side;
    if(y<top+side||y>end)return null;
    return y===top+side||y>=end?C.ink:y>7?'#e3cfae':'#fffbef';
  }),
  zone:()=>plot(52,16,(dx,dy)=>{
    const r=Math.hypot(dx/26,dy/8),a=Math.atan2(dy*3,dx);
    if(r>1)return null;
    if(r>.86)return C.ink;
    if(r>.56)return Math.floor((a+Math.PI)/TAU*14)%2?C.goldL:C.gold;
    return r>.46?C.ink:'#ffb12c66';
  }),
  zzz(){
    const c=mkCanvas(26,26),g=c.getContext('2d');
    g.fillStyle='#ffffff';
    for(const [x,y,s] of [[1,16,8],[10,8,7],[18,1,6]]){
      g.fillRect(x,y,s,2);g.fillRect(x,y+s-1,s,2);
      for(let i=0;i<s-2;i++)g.fillRect(x+s-2-i,y+1+i,2,1);
    }
    return outlined(c,C.wine);
  },
  soot:()=>plot(20,20,(dx,dy)=>{
    const r=Math.hypot(dx,dy)+1.3*Math.cos(Math.atan2(dy,dx)*5);
    return r>9?null:r>7.6?'#1d1620':dx+dy<-5?'#6d5f6b':'#3c323d';
  }),
  spark:()=>bitmap(`
....W....
....W....
...WWW...
..WWWWW..
WWWWWWWWW
..WWWWW..
...WWW...
....W....
....W....`),
  mark:()=>plot(44,44,(dx,dy)=>{
    const r=Math.hypot(dx,dy),u=Math.min(Math.abs(dx),Math.abs(dy)),v=Math.max(Math.abs(dx),Math.abs(dy));
    if(u<2.6&&v>10&&v<21.6)return u<1.6&&v>11&&v<20.6?C.goldL:C.ink;
    if(r>19.6||r<12.6)return null;
    return r>18.2||r<13.8?C.ink:C.hot;
  }),
  swirl:()=>plot(96,96,(dx,dy)=>{
    const r=Math.hypot(dx,dy);
    if(r>47.5)return null;
    if(r>45)return C.ink;
    if(r>40.5)return Math.floor((Math.atan2(dy,dx)+Math.PI)/TAU*24)%2?C.goldL:C.red;
    if(r>38.5)return C.ink;
    const arm=((r/34*2.5-Math.atan2(dy,dx)/TAU)%1+1)%1;
    return r<35&&arm<.26?C.cream:r<36&&arm<.36?C.pineD:C.pine;
  })
};
