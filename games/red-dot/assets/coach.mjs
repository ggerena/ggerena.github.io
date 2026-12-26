// © Gery Gerena — https://ggerena.cl
import {t,pick} from './i18n.mjs';
import {C,SKIN,box,label,wrap,blit,rect} from './pixel.mjs';

export const BANNER=3;
const HINT={keys:'hintKeys',touch:'hintTouch',mouse:'hintMouse'};
const ICON_W=44;

export function drawBanner(ctx,level,{uw,y,left,calm}){
  const w=Math.min(uw-16,210),lines=wrap(ctx,pick(level.goal),8,w-14),h=22+lines.length*10;
  const x=(uw-w)/2,title=level.dream===undefined?`${level.code} · ${pick(level.name)}`:pick(level.name);
  ctx.save();
  ctx.globalAlpha=calm?1:Math.min(1,left/.35);
  box(ctx,x,y,w,h,SKIN.cream,{r:3,line:1,drop:2,lip:2});
  label(ctx,title,uw/2,y+12,11,C.redD,{max:w-14});
  lines.forEach((line,i)=>label(ctx,line,uw/2,y+23+i*10,8,C.ink));
  ctx.restore();
}

export function drawFarewell(ctx,level,{uw,uh}){
  const lines=wrap(ctx,pick(level.win),13,Math.min(uw-24,230));
  lines.forEach((line,i)=>label(ctx,line,uw/2,uh*.78+i*17,13,C.sunL,{edge:C.ink,line:4,max:uw-16}));
}

function dot(ctx,x,y){
  ctx.globalAlpha=.3;rect(ctx,x-3,y-3,7,7,C.laser);
  ctx.globalAlpha=1;rect(ctx,x-1,y-1,3,3,C.laser);rect(ctx,x,y,1,1,C.laserL);
}

const GESTURES={
  keys(ctx,x,y,k){
    const lit=Math.min(2,Math.floor(k*3));
    dot(ctx,x-14+k*28,y+5);
    ['◀','▲','▶'].forEach((arrow,i)=>{
      const on=i===lit?1:0,dx=(i-1)*14;
      box(ctx,x+dx-6,y+13+on,13,13-on,on?SKIN.sun:SKIN.cream,{r:2,line:1,lip:2-on});
      label(ctx,arrow,x+dx,y+22+on,6,C.ink);
    });
  },
  touch(ctx,x,y,k){
    const cx=x-12+k*24;
    dot(ctx,cx,y+5);
    ctx.globalAlpha=.25;rect(ctx,cx,y+8,1,8,C.laser);ctx.globalAlpha=1;
    blit(ctx,'hand',cx-5,y+15);
  },
  mouse(ctx,x,y,k){
    const cx=x-12+k*24;
    dot(ctx,cx,y+9);
    blit(ctx,'cursor',cx+2,y+12);
  },
};

const GHOST={touch:['hand',-5,10],mouse:['cursor',2,3]};
export const demoLifting=(path,k)=>path.lift&&k>=.6;

function ghost(ctx,[x,y],mode,k,lifting){
  const art=GHOST[mode];
  if(!lifting)dot(ctx,x,y);
  if(!art)return;
  const [name,dx,dy]=art;
  ctx.globalAlpha=lifting?.35:Math.min(1,.3+k*4);
  blit(ctx,name,x+dx,y+dy+(lifting?12:0));
  ctx.globalAlpha=1;
}

function bounceLine(ctx,[x0,y0],[x1,y1],p){
  ctx.save();
  ctx.globalAlpha=.75;ctx.strokeStyle=C.laser;ctx.lineWidth=1.5;ctx.setLineDash([4,3]);
  ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+(x1-x0)*p,y0+(y1-y0)*p);ctx.stroke();
  ctx.restore();
}

function glow(ctx,[x,y],color,r){
  ctx.save();
  ctx.globalAlpha=.8;ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();
  ctx.restore();
}

export function drawMirrorDemo(ctx,{view,scene,path,k,mode,calm}){
  const at=p=>scene.toScreen(p.x,p.y).map(v=>v/view.u);
  const from=at(path.from),to=at(path.to),lifting=demoLifting(path,k),ray=calm?1:Math.max(0,Math.min(1,(k-.2)/.2));
  if(path.bounce&&!lifting)bounceLine(ctx,from,to,ray);
  if(ray===1||lifting){
    glow(ctx,to,lifting?'#b6ff9e':C.laser,calm?7:7+Math.sin(k*30)*1.5);
    dot(ctx,...to);
  }
  ghost(ctx,from,mode,calm?1:k,lifting);
}

function layout(ctx,text,w){
  const lines=wrap(ctx,text,9,w-ICON_W-6);
  return {w,lines,h:Math.max(34,12+lines.length*11)};
}

function place(ctx,text,view,scene,cat){
  const unit=v=>v/view.u,feet=unit(scene.toScreen(cat.x,cat.y)[1])+3,edge=unit(scene.toScreen(202,0)[0])+4;
  const bottom=view.uh-view.inset[2]/view.k-2,room=view.uw-edge-4;
  const low=layout(ctx,text,Math.min(152,view.uw-60));
  if(feet+low.h<=bottom)return {...low,x:Math.max((view.uw-low.w)/2,Math.min(56,view.uw-low.w-4)),y:feet};
  if(room>=90){
    const side=layout(ctx,text,Math.min(152,room));
    return {...side,x:edge,y:bottom-side.h-12};
  }
  return {...low,x:(view.uw-low.w)/2,y:feet-low.h-42};
}

export function drawGesture(ctx,{view,scene,cat,mode,time,calm}){
  const {x,y,w,h,lines}=place(ctx,t(HINT[mode]),view,scene,cat),k=calm?.5:(Math.sin(time*2.2)+1)/2;
  box(ctx,x,y,w,h,SKIN.cream,{r:3,line:1,drop:2,lip:2});
  GESTURES[mode](ctx,x+ICON_W/2,y+(h-34)/2,k);
  const top=y+(h-lines.length*11)/2+8;
  lines.forEach((line,i)=>label(ctx,line,x+ICON_W+(w-ICON_W-4)/2,top+i*11,9,C.ink,{max:w-ICON_W-4}));
}
