import {C,blit,oval} from './pixel.mjs?v=36';
import {chorusTier} from './world.mjs?v=41';
import {drawConductor} from './stage.mjs?v=32';
import {drawMushroom,drawVent,drawSneezer} from './valley.mjs?v=32';
import {hash} from './terrain.mjs?v=31';

const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function drawWind(scene,g,wind,t){
  if(wind.awake)drawBreeze(scene,g,wind,t);
  if(wind.sleeping)drawVent(g,wind,t,scene.calm);
}
export function drawPad(scene,g,p,t){
  if(p.ticklish){drawMushroom(g,p,t,scene.calm);return;}
  const k=p.hit/.5,tall=p.hit?1+.5*k*Math.cos((1-k)*14):1+.03*Math.round(Math.sin(t*3+p.x)*2)/2;
  blit(g,scene.get('bouncer',{roll:p.angle,tall:Math.round(tall*20)/20}),p.x,p.y+2,{center:true});
}
export function drawGate(scene,g,gate,t,apart){
  const tall=Math.max(.14,1-gate.open*.86),quake=gate.near&&!gate.opening?Math.round(Math.sin(t*9)):0;
  const tier=gate.chorus>=2?chorusTier(gate.chorus)+1:0;
  if(gate.opening&&tier>0){
    const fade=Math.max(0,1-gate.open*.9),rad=18+tier*10+gate.open*22;
    g.globalAlpha=fade*(.22+tier*.08);
    oval(g,gate.x,gate.y-28*tall,rad,rad*.8,tier>=3?'#ffe27a':tier>=2?'#9be084':'#fff09a');
    g.globalAlpha=1;
  }
  blit(g,scene.get('bud',{tall:Math.round(tall*14)/14,wide:1+Math.round(gate.open*4)*.06}),gate.x+quake,gate.y+2,{center:true});
  if(gate.open<.6)drawGateFace(scene,g,gate,tall,t);
  drawConductor(g,gate,tall,t,scene.calm,apart);
}
function drawGateFace(scene,g,gate,tall,t){
  const y=gate.y-52*tall;
  for(const side of [-1,1]){
    if(gate.near){oval(g,gate.x+side*6,y,3.2,4,'#ffffff');oval(g,gate.x+side*6-1,y+1,1.5,2,C.ink);}
    else{g.fillStyle='#1d5a3a';g.fillRect(gate.x+side*6-3,Math.round(y)+1,6,2);}
  }
  oval(g,gate.x,y+9,gate.near?3:2,gate.near?3:1.2,'#1d5a3a');
  if(!gate.near)for(let i=0;i<2;i++){const k=(t*.5+i*.5)%1;g.globalAlpha=1-k;blit(g,'zed',gate.x-20-k*8,y-10-k*18);g.globalAlpha=1;}
}
export function drawFruit(scene,g,f,t){
  const y=f.y+Math.sin(t*2.6+f.id)*2,glow=13+Math.sin(t*3+f.id);
  oval(g,f.x,y,glow,glow,'#ffffff4d');
  blit(g,scene.get('fruit'+f.kind,{yaw:Math.round(Math.sin(t*1.5+f.id)*4)*.16}),f.x,y,{center:true});
}
export function drawPal(scene,g,p,t){
  const hop=Math.abs(Math.sin(t*3.4+p.x))*4;
  blit(g,scene.get('pal'+p.kind%3,{yaw:Math.round(Math.sin(t*2)*3)*.1}),p.x,p.y-hop+1,{center:true});
  for(const side of [-1,1]){g.fillStyle=C.ink;g.fillRect(Math.round(p.x+side*4-1),Math.round(p.y-hop-4),2,4);}
  oval(g,p.x,p.y-hop+3,1.6,1.6,'#8a3d14');
}
function drawBreeze(scene,g,wind,t){
  g.fillStyle='#8fd3f238';
  g.fillRect(wind.x,wind.y+14,wind.w,wind.h-14);
  g.fillRect(wind.x+10,wind.y+4,wind.w-20,wind.h-4);
  for(let i=0;i<12;i++)windStreak(scene,g,wind,i,t);
  for(let i=0;i<4;i++){
    const span=wind.h,y=wind.y+wind.h-((t*(110+i*17)+i*span*.27)%span);
    blit(g,'leaf',wind.x+wind.w/2+Math.sin(t*2.4+i*1.9)*wind.w*.36,y,{center:true,scale:2,flip:Math.sin(t*5+i)>0});
  }
}
function windStreak(scene,g,wind,i,t){
  const x=wind.x+10+hash(i,2)*(wind.w-20),pace=150+hash(i,3)*90,long=26+hash(i,4)*34,span=wind.h+long;
  const y=wind.y+wind.h-((t*pace+hash(i,5)*span)%span);
  g.fillStyle=i%3?'#ffffff':'#6fc0ea';
  for(let k=0;k<long;k+=2){
    const py=y+k;
    if(py>wind.y&&py<wind.y+wind.h)g.fillRect(Math.round(x+Math.sin((py+i*30)*.05)*5),Math.round(py),k<long*.5?2:1,2);
  }
}
export function drawUrchin(scene,g,m,t,world){
  if(m.sneeze>0&&!m.dead){drawSneezer(g,m,scene.get('urchin',{roll:Math.PI}),t,scene.calm);return;}
  const fade=m.dead?1-m.dead/.5:1,turn=m.high===undefined?m.x/m.r:Math.sin(t*1.4)*.5;
  const roll=Math.round(Math.sin(turn)*3)/24*TAU/2,tall=m.dead?.3:1;
  g.globalAlpha=fade;
  const y=m.y+(m.dead?9:0);
  blit(g,m.dead?scene.get('urchin',{tall,wide:1.25}):scene.get('urchin',{roll}),m.x,y,{center:true});
  if(m.dead){
    for(const side of [-1,1]){g.fillStyle='#fff6e2';g.fillRect(Math.round(m.x+side*5-2),Math.round(y),5,1);}
    g.globalAlpha=1;
    return;
  }
  const b=world.lead,look=b?clamp((b.x-m.x)/70,-1,1):0,lift=b?clamp((b.y-m.y)/70,-1,1):0;
  for(const side of [-1,1]){
    const ex=m.x+side*5+look*2,ey=y-2+lift*1.5;
    oval(g,ex,ey,3.6,4.2,'#fff6e2');
    oval(g,ex+look*1.4,ey+.6+lift,1.5,2,'#c0244a');
    g.fillStyle='#171026';
    for(let k=0;k<6;k++)g.fillRect(Math.round(ex+side*(k-2.5)),Math.round(ey-5+(5-k)*.5),1,2);
  }
  g.fillStyle='#fff6e2';
  for(let k=-2;k<=2;k++)g.fillRect(Math.round(m.x+look*2+k*2),Math.round(y+6+(k&1)),1,2);
  g.globalAlpha=1;
}
