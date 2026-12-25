// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';

export const LASER_STYLE={
  mint:{halo:'#2de0d0',edge:'#3a1f5c',mark:'paw'},
  magenta:{halo:'#ff4fd8',edge:'#2e1f6b',mark:'star'},
  moon:{halo:'#9fe3ff',edge:'#14214f',mark:'moon'},
  rainbow:{halo:'#ffc63f',edge:'#2b1d2e',mark:'fish',hues:['#ff5d73','#ffc63f','#5fe08a','#5cc4ff']},
  comet:{halo:'#ffd84a',edge:'#6b2a12',mark:'comet'},
};

const hue=(S,k)=>S.hues?S.hues[Math.floor(k)%S.hues.length]:S.halo;

const HEART=['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...'];

const MARKS={
  paw:(g,x,y,c)=>{rect(g,x-1,y,3,2,c);rect(g,x-2,y-2,1,1,c);rect(g,x,y-3,1,1,c);rect(g,x+2,y-2,1,1,c);},
  star:(g,x,y,c)=>{rect(g,x-2,y,5,1,c);rect(g,x,y-2,1,5,c);},
  moon:(g,x,y,c)=>{rect(g,x-1,y-2,2,1,c);rect(g,x-2,y-1,1,3,c);rect(g,x-1,y+2,2,1,c);},
  fish:(g,x,y,c)=>{rect(g,x-1,y-1,4,3,c);rect(g,x-3,y-2,1,5,c);rect(g,x-2,y,1,1,c);},
  comet:(g,x,y,c)=>{rect(g,x-1,y-1,3,3,c);rect(g,x-3,y+1,2,1,c);rect(g,x-4,y+2,1,1,c);rect(g,x-2,y-3,1,1,c);},
};

export function drawMarks(g,trail,style,life){
  const S=LASER_STYLE[style],mark=MARKS[S.mark];
  trail.forEach((p,i)=>{
    if(i%4)return;
    const q=Math.max(0,p.life/life);
    g.globalAlpha=q;
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])mark(g,p.x+dx,p.y+dy,S.edge);
    mark(g,p.x,p.y,S.hues?hue(S,i/4):i%8?S.halo:'#ffffff');
  });
  g.globalAlpha=1;
}

const CELLS=HEART.flatMap((row,y)=>[...row].flatMap((ch,x)=>ch==='x'?[[x-3.5,y-3]]:[]));

function heartArt(g,k,S,pulse){
  const s=k*(1+pulse*.25);
  for(const [x,y] of CELLS)rect(g,x*s-s,y*s-s,s*3,s*3,S.edge);
  for(const [x,y] of CELLS)rect(g,x*s,y*s,s,s,S.halo);
  rect(g,-1.5*s,-2*s,s,s,'#ffffff');
}

export function magicDot(g,t,k,style,still){
  const base=LASER_STYLE[style],S={...base,halo:hue(base,t*2)},pulse=.5+.5*Math.sin(t*10);
  if(still)return heartArt(g,k*.8,S,pulse);
  g.globalAlpha=.25+.2*pulse;oval(g,0,0,(5+pulse)*k,(5+pulse)*k,S.halo);
  g.globalAlpha=1;
  oval(g,0,0,3.4*k,3.4*k,S.edge);
  oval(g,0,0,2.5*k,2.5*k,S.halo);
  oval(g,0,0,1.3*k,1.3*k,'#ffffff');
}
