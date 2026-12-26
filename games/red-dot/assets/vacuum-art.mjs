// © Gery Gerena — https://ggerena.cl
import {rect} from './pixel.mjs';
import {VAC} from './vacuum.mjs';

const INK='#2b1d2e';

function lights(g,x,y,load,t,calm){
  const full=load===VAC.max,lit=full?(calm||Math.sin(t*18)>-.3?'#ff6f95':'#fff09a'):'#ffc63f';
  rect(g,x-5,y-1,10,4,INK);
  for(let i=0;i<VAC.max;i++)rect(g,x-4+i*3,y,2,2,i<load?lit:'#5b6378');
}

export function drawInflated(g,p,{base,lightY,t,now,calm},body){
  const load=p.load??0,x=p.x+p.w/2,gulp=now-(p.gulpT??-9),pop=now-(p.sneezeT??-9);
  let sx=1+load*.05,sy=1+load*.09,dx=0;
  if(!calm){
    if(gulp<.22){const k=Math.sin(gulp/.22*Math.PI);sx+=k*.14;sy+=k*.18;}
    if(pop<.18){const k=1-pop/.18;sx+=k*.2;sy-=k*.3;}
    if(load===VAC.max)dx=Math.sin(t*46)*.7;
  }
  g.save();
  g.translate(x+dx,base);g.scale(sx,sy);g.translate(-x,-base);
  body();
  lights(g,Math.round(x),lightY,load,t,calm);
  g.restore();
}

export function drawHum(g,world,t,calm){
  if(!world.humming)return;
  for(const p of world.vacuums){
    const x=p.x+p.w/2,flash=Math.max(0,1-(world.time-p.humT)/.6);
    for(let ring=0;ring<3;ring++){
      const k=calm?(ring+1)/3:(t*.7+ring/3)%1,r=p.w/2+4+(VAC.hum-p.w/2-4)*k;
      g.globalAlpha=(calm?.35:.6*(1-k*.6))+flash*.45;
      for(let i=0;i<=16;i++){
        const a=Math.PI*i/16,wob=calm?0:Math.sin(t*30+i*2)*.8;
        rect(g,x+Math.cos(a)*(r+wob),Math.min(-1,p.y-Math.sin(a)*(r+wob)),i%2?1:2,1,flash?'#9be084':'#b79cf0');
      }
    }
  }
  g.globalAlpha=1;
}
