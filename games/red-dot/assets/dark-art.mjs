// © Gery Gerena — https://ggerena.cl
import {surface,oval,rect} from './pixel.mjs';
import {DARK,darkness} from './night.mjs';

const EYE='#c8ef5a',RINGS=[[1,.35],[.82,.55],[.62,1]];
let veil=null;

function light(g,x,y,r,power=1){
  for(const [size,cut] of RINGS){g.globalAlpha=cut*power;oval(g,x,y,r*size,r*size,'#000');}
}

function lights(g,world){
  const L=world.laser,cat=world.cat,goal=world.goal;
  if(L.on)light(g,L.x,L.y,DARK.beam);
  light(g,cat.x,cat.y-9,18,.6);
  light(g,goal.x,goal.y-10,15,.6);
  for(const it of world.items)if(it.glow&&it.state==='rest')light(g,it.x,it.y-5,15,.75);
  g.globalAlpha=.6;
  for(const r of world.level.stripes??[])rect(g,r.x,r.y,r.w,r.h,'#000');
}

function eyes(ctx,cat,P){
  for(const dx of [-2,3.6]){
    const x=cat.x+cat.face*(P.hx+dx)-1,y=cat.y+P.hy-.5;
    ctx.globalAlpha=.3;rect(ctx,x-1,y-1,4,4,EYE);
    ctx.globalAlpha=1;rect(ctx,x,y,2,2,EYE);
  }
}

export function drawDark(ctx,world,{camX,camY,vw,vh,rig}){
  const depth=darkness(world);
  if(depth<=0)return;
  const w=Math.ceil(vw)+2,h=Math.ceil(vh)+2,ox=Math.floor(camX),oy=Math.floor(camY);
  if(veil?.width!==w||veil.height!==h)veil=surface(w,h);
  const g=veil.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  g.clearRect(0,0,w,h);rect(g,0,0,w,h,'#0b0820');
  g.translate(-ox,-oy);g.globalCompositeOperation='destination-out';
  lights(g,world);
  ctx.globalAlpha=depth;ctx.drawImage(veil,ox,oy);
  if(world.status!=='won')eyes(ctx,world.cat,rig.P);
  ctx.globalAlpha=1;
}
