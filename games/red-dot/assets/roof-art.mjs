// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {oval,rect} from './pixel.mjs';
import {moonSpot,PHASES} from './roof-levels.mjs';
import {PAW_STARS,staying} from './celebrate.mjs';
import {clamp} from './util.mjs';

const SKY='#202044',HOUSE='#34345c',GLOW='#ffce80',TILE='#714a68',TILE_L='#8d6283',TILE_D='#4c2f49',MOON='#fff1bb',CRATER='#efd99a',INK='#2b1d2e',SPREAD=1.25;
export const ROOF_THEME={moonroof:{wall:SKY,stripe:'#23234a',low:HOUSE,panel:'#4a4a78',side:SKY,ceil:SKY}};

function drawStars(g,level,ext,y0){
  const wide=W+2*ext;
  for(let i=0,y=y0+6;y<-70;i++,y+=11){
    const x=(i*67)%wide-ext;
    rect(g,x,y,1,1,i%3?'#8f8fc4':'#fff1bb');
    if(i%7===0){rect(g,x-1,y,3,1,'#fff1bb');rect(g,x,y-1,1,3,'#fff1bb');}
  }
}

function drawMoon(g,level){
  const {x,y,r,step}=moonSpot(level);
  g.globalAlpha=.12;oval(g,x,y,r+7,r+7,MOON);
  g.globalAlpha=1;oval(g,x,y,r,r,MOON);
  for(const [dx,dy,k] of [[.35,-.4,.16],[.5,.25,.2],[.05,.5,.12],[-.45,-.1,.18]])oval(g,x+dx*r,y+dy*r,k*r,k*r,CRATER);
  if(step<PHASES)oval(g,x-r*(.55+step*.24),y,r,r,SKY);
}

function drawHouse(g,x,i){
  const h=46+(i*37)%70,w=30+(i*13)%14;
  rect(g,x,-h,w,h,HOUSE);
  rect(g,x+w-9,-h-8,5,8,HOUSE);
  for(let y=8;y<h-6;y+=14)for(let dx=5;dx<w-5;dx+=9)if((i*5+y+dx)%4===0)rect(g,x+dx,y-h,3,4,GLOW);
}

function drawTiles(g,ext,w,depth){
  rect(g,-ext,0,w,depth,TILE);
  for(let row=0;row*6<depth;row++){
    rect(g,-ext,row*6,w,1,row?TILE_D:TILE_L);
    for(let x=Math.floor(-ext/12)*12+(row%2)*6;x<W+ext;x+=12){rect(g,x,row*6,1,5,TILE_D);rect(g,x+2,row*6+4,8,1,TILE_L);}
  }
}

export function roofBackdrop(g,{level,ext,y0,w,height}){
  rect(g,-ext,y0,w,-y0,SKY);
  drawStars(g,level,ext,y0);
  drawMoon(g,level);
  for(let i=0,x=-ext-6;x<W+ext;i++,x+=36)drawHouse(g,x,i);
  drawTiles(g,ext,w,height+y0);
}

function drawWind(g,level,t){
  const span=W+100;
  g.globalAlpha=.2;
  for(let i=0,y=level.top;y<-20;i++,y+=31)rect(g,(t*(16+i%4*5)+i*53)%span-50,y+Math.sin(t*.8+i)*3,5+i%3*2,1,'#d9d9ff');
}

function drawShooting(g,t,calm,{camY,vh}){
  for(let i=0;i<3;i++){
    const time=t+i*2.6,every=6+i*1.7,k=calm?.5:time%every/.9;
    if(k>1)continue;
    const x=20+(Math.floor(time/every)*59+i*61)%130+k*46,y=camY+vh*(.16+i*.13)+k*20;
    g.globalAlpha=Math.sin(Math.PI*k);
    for(let n=0;n<12;n++)rect(g,x-n*2,y-n*.9,2,1,n<3?'#ffffff':GLOW);
  }
}

export function drawRoofSky(g,level,t,calm,view){
  drawWind(g,level,t);
  if(view.shooting)drawShooting(g,t,calm,view);
  g.globalAlpha=1;
}

function star(g,x,y,color){
  rect(g,x-3,y-1,7,3,INK);rect(g,x-1,y-3,3,7,INK);
  rect(g,x-2,y,5,1,color);rect(g,x,y-2,1,5,color);rect(g,x-1,y-1,3,3,color);
}

export function drawPawStars(g,world,calm){
  if(!staying(world))return;
  const {x,y,endT}=world.goal;
  PAW_STARS.forEach(([dx,dy],i)=>{
    const k=calm?1:clamp((endT-i*.025)/.45,0,1),e=1-(1-k)**3;
    if(k>0)star(g,x+dx*SPREAD*e,y-12+(dy*SPREAD-58)*e,i%2?'#fff1bb':'#ffc63f');
  });
}
