// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';
import {hidesLoot} from './night.mjs';

const INK='#2b1d2e';
const CLOTH=[[-4,-6,6,1,'#ffc4d6'],[-9,1,18,3,'#f58fae'],[-6,0,2,2,'#c95f86'],[4,1,2,2,'#c95f86'],[2,-10,3,5,INK],[3,-9,1,5,'#ffc63f']];
const STRAND=[[3,-13,4,4,INK],[4,-12,2,2,'#fff09a'],[3,-10,2,1,'#ffc63f']];
const WOOL=[
  [[0,-4,1,8,'#d2801f'],[2,-3,1,6,'#fff09a']],
  [[-4,0,8,1,'#d2801f'],[-3,2,6,1,'#fff09a']],
];

function glint(g,x,y,t,calm){
  const beat=t%2;
  if(!calm&&beat>.35)return;
  const r=calm||beat>.1&&beat<.25?4:2;
  rect(g,x-r,y,r*2+1,1,'#fff09a');rect(g,x,y-r,1,r*2+1,'#fff09a');rect(g,x-1,y-1,3,3,'#ffffff');
}

export function lootBump(g,p,world,t,calm){
  if(!hidesLoot(p))return;
  const busy=!calm&&world.cat.plat===p&&world.cat.kneading,x=Math.round(p.x+p.w/2)+(busy?Math.round(Math.sin(t*40)):0),y=p.y;
  const sway=calm?0:Math.round(Math.sin(t*3));
  oval(g,x,y-2,9,6,INK);oval(g,x,y-2,8,5,'#f58fae');
  for(const [dx,dy,w,h,color] of CLOTH)rect(g,x+dx,y+dy,w,h,color);
  for(const [dx,dy,w,h,color] of STRAND)rect(g,x+dx+sway,y+dy,w,h,color);
  glint(g,x+5+sway,y-12,t,calm);
}

export function drawLoot(g,o,calm){
  const x=Math.round(o.x),y=Math.round(o.y),turn=calm?0:Math.floor(o.t*14)%2;
  g.globalAlpha=.35;oval(g,x,y,9,9,'#fff09a');g.globalAlpha=1;
  for(let i=1;i<6;i++)rect(g,x-o.side*(4+i*2),y+4+(i+turn&1),2,1,'#ffc63f');
  oval(g,x,y,6,6,INK);oval(g,x,y,5,5,'#ffc63f');
  rect(g,x-3,y-3,5,1,'#fff09a');
  for(const [dx,dy,w,h,color] of WOOL[turn])rect(g,x+dx,y+dy,w,h,color);
}
