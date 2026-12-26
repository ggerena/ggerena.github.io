import {W} from './world.mjs';
import {BONUS,BONUS_PLATS} from './bonus.mjs';
import {C,SKIN,box,label,rect,oval} from './pixel.mjs';
import {drawCat,drawDot} from './scene.mjs';
import {clamp} from './util.mjs';
import {t} from './i18n.mjs';

export function drawSecretHint(ctx,p,now,onBox,calm){
  if(!p.secret||p.secretUsed||p.state==='gone')return;
  const cx=Math.round(p.x+p.w/2),y=Math.round(p.y);
  const peek=(now%2.5)<.75;
  if(peek){
    const wig=calm?0:Math.round(Math.sin(now*16));
    rect(ctx,cx+5,y-6+wig,2,3,'#ffffff');
    rect(ctx,cx+7,y-5+wig,2,2,'#ffffff');
    rect(ctx,cx+6,y-4+wig,1,1,'#22bfc7');
  }
  if(!onBox)return;
  const pulse=calm?.7:.45+.45*Math.sin(now*8);
  ctx.save();
  ctx.globalAlpha=pulse;
  ctx.strokeStyle='#7ff2ef';
  ctx.lineWidth=1.5;
  ctx.beginPath();
  ctx.arc(cx,y+5,8+(calm?0:Math.sin(now*6)*1.5),0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
  if(!p.openK)return;
  const k=Math.min(1,p.openK/BONUS.dip),w=p.w+6,x=Math.round(p.x-3);
  rect(ctx,x-1,y+14,w+2,5,'#0a3d44');
  rect(ctx,x,y+15,w*k,3,'#fff09a');
}

export function drawSinkMask(ctx,p,progress){
  const x=Math.round(p.x),y=Math.round(p.y),w=Math.round(p.w),teal=!!p.secret;
  rect(ctx,x,y,w,12,teal?'#22bfc7':'#c99352');
  rect(ctx,x+1,y+1,w-2,2,teal?'#7ff2ef':'#e3b574');
  rect(ctx,x+1,y+10,w-2,2,teal?'#0e8f9c':'#8f5e2c');
  if(progress>.55){
    const tx=Math.round(p.x+p.w/2+4);
    if(teal){
      oval(ctx,tx-3,y-3,1.8,1.6,'#ffffff');oval(ctx,tx+1,y-3,1.8,1.6,'#ffffff');
      oval(ctx,tx-1,y,2.6,2.2,'#ffffff');rect(ctx,tx,y-1,1,1,'#0e8f9c');
    }else rect(ctx,tx,y-4,2,4,'#f2a057');
  }
}

export function drawFlaps(ctx,uw,uh,t){
  const k=clamp(t,0,1),half=Math.ceil(uw*.52*k);
  if(half<=0)return;
  rect(ctx,0,0,half,uh,'#b88246');
  rect(ctx,half-4,0,4,uh,'#8f5e2c');
  rect(ctx,uw-half,0,half,uh,'#b88246');
  rect(ctx,uw-half,0,4,uh,'#8f5e2c');
  if(k>.75)rect(ctx,Math.round(uw/2-4),0,8,uh,'#e7c891');
}

function drawMouse(ctx,m,calm){
  const x=Math.round(m.x),y=Math.round(m.y),d=m.dir;
  const wig=calm?0:Math.round(Math.sin(m.t*14));
  rect(ctx,x-d*5,y-2+wig,4,1,'#ff8fb1');
  rect(ctx,x-3,y-4,6,4,'#c9ccd8');
  rect(ctx,x+d*2,y-3,2,2,'#e6e8f0');
  rect(ctx,x+d*1,y-5,2,2,'#ff8fb1');
  rect(ctx,x+d*3,y-3,1,1,'#1e1a26');
}

export function drawBonusRoom(ctx,bonus,view,now,calm){
  const u=view.u,uw=view.uw,uh=view.uh;
  ctx.setTransform(u,0,0,u,0,0);
  rect(ctx,0,0,uw,uh,'#4a3222');
  for(let x=0;x<uw;x+=12)rect(ctx,x,0,2,uh,'#3e281b');
  const scale=Math.min(uw/W,uh/140),ox=(uw-W*scale)/2,oy=uh*.76;
  ctx.save();
  ctx.translate(ox,oy);
  ctx.scale(scale,scale);
  rect(ctx,0,-96,W,96,'#61412b');
  rect(ctx,0,-96,W,6,'#8f5e2c');
  rect(ctx,W/2-18,-96,36,6,'#e7c891');
  rect(ctx,0,0,W,18,'#8f5e2c');
  rect(ctx,0,0,W,3,'#c99352');
  for(const p of BONUS_PLATS.slice(1)){
    rect(ctx,p.x,p.y,p.w,7,'#8f5e2c');
    rect(ctx,p.x+1,p.y,p.w-2,3,'#c99352');
  }
  for(const m of bonus.mice)if(m.alive)drawMouse(ctx,m,calm);
  drawCat(ctx,bonus.cat.x,bonus.cat.y,{face:bonus.cat.face,run:bonus.cat.run,air:bonus.cat.air,t:now});
  if(bonus.laser.on)drawDot(ctx,bonus.laser.x,bonus.laser.y,now,calm);
  ctx.restore();
  drawBonusHud(ctx,bonus,uw,uh);
  if(bonus.phase==='open')drawFlaps(ctx,uw,uh,1-bonus.phaseT/BONUS.flap);
  else if(bonus.phase==='exit')drawFlaps(ctx,uw,uh,bonus.phaseT/BONUS.flap);
}

function drawBonusHud(ctx,bonus,uw,uh){
  const y=32,left=Math.max(0,BONUS.mice-bonus.caught),pulse=bonus.pulse??0;
  box(ctx,12,y,68,20,SKIN.cream,{r:3,line:1,drop:2,lip:2});
  ctx.save();
  ctx.translate(46,y+10);ctx.scale(1+pulse*.18,1+pulse*.18);ctx.translate(-46,-(y+10));
  rect(ctx,18,y+8,6,4,'#c9ccd8');
  rect(ctx,22,y+7,2,2,'#ff8fb1');
  label(ctx,t('miceLeft',{n:left}),52,y+14,12,C.ink,{max:50});
  ctx.restore();
  const secs=Math.ceil(bonus.timeLeft),warn=secs<=3;
  box(ctx,uw-66,y,54,20,warn?SKIN.sun:SKIN.cream,{r:3,line:1,drop:2,lip:2});
  label(ctx,`${secs}s`,uw-39,y+14,12,C.ink);
  if(bonus.phase==='done'){
    const bw=136,bh=50,bx=(uw-bw)/2,by=uh*.32;
    box(ctx,bx,by,bw,bh,SKIN.cream,{r:4,line:1,drop:3,lip:3});
    label(ctx,`+${bonus.score}`,uw/2,by+22,18,C.sun,{edge:C.ink,line:4});
    label(ctx,t('miceLeft',{n:left}),uw/2,by+40,12,C.ink,{max:bw-12});
  }
}

export function hitsSecretBox(p,scene,view,fx,fy){
  const [x1,y1]=scene.toScreen(p.x,p.y),[x2,y2]=scene.toScreen(p.x+p.w,p.y+12);
  const cx=(x1+x2)/(2*view.ratio),cy=(y1+y2)/(2*view.ratio);
  const hw=Math.max(22,(x2-x1)/(2*view.ratio)),hh=Math.max(22,(y2-y1)/(2*view.ratio));
  return Math.abs(fx-cx)<=hw&&Math.abs(fy-cy)<=hh;
}

export function bonusInputFor(S,MOVE,dt,view){
  if(S.mode==='keys'){
    if(!S.kl.on)return null;
    let dx=0,dy=0;
    for(const code of S.keys){dx+=MOVE[code]?.[0]??0;dy+=MOVE[code]?.[1]??0;}
    S.kl.x=clamp(S.kl.x+dx*110*dt,4,W-4);S.kl.y=clamp(S.kl.y+dy*110*dt,-84,0);
    return {on:true,x:S.kl.x,y:S.kl.y};
  }
  return S.pointer.on?{on:true,...bonusScreenToWorld(S.pointer.x*view.ratio,S.pointer.y*view.ratio,view)}:null;
}

export function bonusScreenToWorld(px,py,view){
  const uw=view.uw,uh=view.uh,scale=Math.min(uw/W,uh/140),ox=(uw-W*scale)/2,oy=uh*.76;
  return {x:(px/view.u-ox)/scale,y:(py/view.u-oy)/scale};
}

export function drawBonusOverlay(ctx,bonus,scene,view,ui){
  if(bonus.phase==='sink'){
    const p=bonus.box,k=clamp(bonus.phaseT/BONUS.sink,0,1);
    const [sx,sy]=scene.toScreen(p.x,p.y);
    ctx.save();
    ctx.setTransform(scene.s,0,0,scene.s,sx-p.x*scene.s,sy-p.y*scene.s);
    drawSinkMask(ctx,p,k);
    ctx.restore();
    return false;
  }
  ui();
  drawFlaps(ctx,view.uw,view.uh,bonus.phaseT/BONUS.flap);
  return true;
}
