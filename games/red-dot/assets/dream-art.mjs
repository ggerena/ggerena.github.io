// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {oval,rect,tri} from './pixel.mjs';
import {fishShape} from './fish-art.mjs';

const INK='#2b1d2e',CARD='#d9a560',CARD_D='#a8743a',CARD_L='#f1c98a',TAPE='#f3e3b8';

export const DREAM_THEMES={
  dream1:{wall:'#fbe3e8',stripe:'#f8d8e0',low:'#f2cbd6',panel:'#e0a9ba',side:'#f5d6de',ceil:'#fff1f4',pillow:['#fff6fb','#f19bb8']},
  dream2:{wall:'#d9ecff',stripe:'#cde4fb',low:'#bcd8f5',panel:'#8fb5e3',side:'#c9e0f8',ceil:'#eef7ff',pillow:['#fff6e2','#f5a96f']},
  dream3:{wall:'#3d4378',stripe:'#383e70',low:'#30366a',panel:'#262b57',side:'#373d72',ceil:'#232850',pillow:['#e4e8ff','#8f9be0']},
  dream4:{wall:'#ffeccb',stripe:'#ffe4b8',low:'#ffd79a',panel:'#eda85e',side:'#ffdfae',ceil:'#fff7e6',pillow:['#fff6fb','#ee6f7f']},
};

function cloud(g,x,y,color){oval(g,x,y,12,5,color);oval(g,x-8,y+1,7,4,color);oval(g,x+9,y+1,8,4,color);}

function stars(g,level,color){
  for(let y=-60;y>level.top;y-=46)for(const x of [18,70,128,182])rect(g,x+(y%3)*4,y+(x%5)*3,1,1,color);
}

const TWO=['xxx','..x','xxx','x..','xxx'],SLASH=['..x','..x','.x.','x..','x..'];

function digits(g,x,y,k,color){
  [TWO,SLASH,TWO,TWO].forEach((art,n)=>art.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch==='x')rect(g,x+(n*4+i)*k,y+j*k,k,k,color);})));
}

function lantern(g,x,y,color){
  rect(g,x,y-14,1,6,INK);oval(g,x,y,8,9,INK);oval(g,x,y,7,8,color);
  rect(g,x-4,y-9,9,2,INK);rect(g,x-4,y+7,9,2,INK);
  for(const dy of [-4,0,4])rect(g,x-6,y+dy,13,1,'#ffffff55');
  rect(g,x-2,y,5,3,'#fff6e2');rect(g,x-3,y-3,2,2,'#fff6e2');rect(g,x,y-4,2,2,'#fff6e2');rect(g,x+3,y-3,2,2,'#fff6e2');
}

export const DREAM_ART={
  dream1({g,level}){for(let y=-80;y>level.top;y-=90){cloud(g,40,y,'#ffffff');cloud(g,160,y-44,'#fff6fa');}},
  dream2({g,level}){
    for(let y=-90;y>level.top;y-=100){cloud(g,150,y,'#ffffff');cloud(g,36,y-52,'#f6fbff');}
    stars(g,level,'#ffc63f');
  },
  dream4({g,level}){
    for(let y=-128;y>level.top+20;y-=136){digits(g,70,y,4,'#fbc987');lantern(g,20,y-52,'#ee3b48');lantern(g,180,y-20,'#f5a93f');}
  },
  dream3({g,level}){
    stars(g,level,'#fff3b0');
    oval(g,160,level.top+60,10,10,'#fff3b0');oval(g,165,level.top+57,9,9,'#3d4378');
  },
};

export function drawPillow(g,p,theme){
  const [fill,shade]=DREAM_THEMES[theme]?.pillow??DREAM_THEMES.dream1.pillow,x=Math.round(p.x),y=Math.round(p.y),w=p.w;
  for(const [c,r] of [[INK,5],[fill,4]]){oval(g,x+4,y+4,r,r,c);oval(g,x+w-4,y+4,r,r,c);rect(g,x+3,y+5-r*1.2,w-6,r*2+1,c);}
  rect(g,x+4,y+6,w-8,2,shade);rect(g,x+5,y+1,w-12,1,'#ffffff');
  rect(g,x+w/2,y+3,1,2,shade);
}

export function drawSkyFish(g,level,t,calm){
  const span=W+60;
  g.globalAlpha=.35;
  for(let i=0;i<6;i++){
    const x=calm?20+i*30:((t*(10+i*3)+i*47)%span)-30,y=level.top+40+i*((-level.top-60)/6)+Math.sin(t*1.5+i)*4;
    fishShape(g,x,y,t+i,calm);
  }
  g.globalAlpha=1;
}

export function bigBoxBack(g,x,y){
  x=Math.round(x);y=Math.round(y);
  tri(g,x-17,y-20,x-26,y-27,x-12,y-22,INK);tri(g,x-16,y-20,x-24,y-26,x-12,y-21,CARD_L);
  tri(g,x+17,y-20,x+26,y-27,x+12,y-22,INK);tri(g,x+16,y-20,x+24,y-26,x+12,y-21,CARD_L);
  rect(g,x-18,y-21,36,22,INK);rect(g,x-17,y-20,34,20,CARD);rect(g,x-16,y-19,32,7,CARD_D);
}

export function bigBoxFront(g,x,y){
  x=Math.round(x);y=Math.round(y);
  rect(g,x-18,y-12,36,13,INK);rect(g,x-17,y-11,34,11,CARD);
  rect(g,x-2,y-11,4,11,TAPE);rect(g,x-17,y-11,34,1,CARD_L);
  for(const [dx,dy] of [[-10,-6],[-12,-8],[-8,-8],[-10,-9]])rect(g,x+dx,y+dy,1,1,CARD_D);
}
