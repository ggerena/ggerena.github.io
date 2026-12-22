import {clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const SECONDS=[7,6.5,6,5.5,5],TAP=[.16,.14,.12,.11,.10],KEY_RATE=.72,GAP=.09,EPS=1e-9;

function track(env,stage){
  const {page,hud}=env.view;
  if(stage===0){
    const y=Math.round(Math.max(hud.y+hud.h+48,page.h*.58));
    return {dir:'h',x0:Math.round(page.w*.16),y0:y,x1:Math.round(page.w*.86),y1:y};
  }
  const x=Math.round(page.w*.5),top=hud.y+hud.h+46;
  return {dir:'v',x0:x,y0:Math.min(top,Math.round(page.h*.34)),x1:x,y1:Math.round(page.h*.86)};
}

function handlePos(env,st){
  const tr=track(env,st.stage);
  return [lerp(tr.x0,tr.x1,st.p),lerp(tr.y0,tr.y1,st.p),tr];
}

function advance(env,st,nextP){
  if(st.api.result)return;
  st.p=Math.max(st.p,clamp(nextP,0,1));
  if(st.p<.96-EPS)return;
  if(st.stage+1<st.stages){
    st.stage++;st.p=0;st.grab=false;st.id=null;
    env.sfx.one();
    env.sparks(0,0,10);
    return;
  }
  st.p=1;
  st.api.result='win';
}

function tug(env,st,amount){
  if(st.age-st.tapped<GAP-EPS)return;
  st.tapped=st.age;
  env.sfx.swipe();
  advance(env,st,st.p+amount);
}

function paintHalf(ctx,C,x,w,h,leftSide){
  if(w<=0)return;
  ctx.fillStyle=C.red;
  ctx.fillRect(x,0,w,h);
  ctx.fillStyle=C.redD;
  for(let y=10;y<h;y+=24){
    for(let sx=x+((y/24)%2?8:20);sx<x+w;sx+=24)ctx.fillRect(sx,y,5,5);
  }
  const edge=leftSide?x+w-5:x;
  ctx.fillStyle=C.cream;ctx.fillRect(edge,0,5,h);
  ctx.fillStyle=C.ink;ctx.fillRect(leftSide?x+w-2:x,0,2,h);
}

function paintRibbon(env,st,t){
  const {ctx,C,SKIN,box,trail,blit,hand,reduced,S,touch}=env;
  const [hx,hy,tr]=handlePos(env,st),{w,h}=env.view.page;
  if(tr.dir==='h'){
    ctx.fillStyle=C.ink;ctx.fillRect(Math.round(hx),tr.y0-7,w-Math.round(hx),14);
    ctx.fillStyle=C.gold;ctx.fillRect(Math.round(hx),tr.y0-5,w-Math.round(hx),10);
    ctx.fillStyle=C.goldL;ctx.fillRect(Math.round(hx),tr.y0-3,w-Math.round(hx),2);
  }else{
    ctx.fillStyle=C.ink;ctx.fillRect(tr.x0-7,Math.round(hy),14,h-Math.round(hy));
    ctx.fillStyle=C.gold;ctx.fillRect(tr.x0-5,Math.round(hy),10,h-Math.round(hy));
    ctx.fillStyle=C.goldL;ctx.fillRect(tr.x0-3,Math.round(hy),2,h-Math.round(hy));
  }
  trail(ctx,hx,hy,tr.x1,tr.y1,t,C.goldL);
  box(ctx,Math.round(hx-12),Math.round(hy-11),24,22,SKIN.gold,{drop:2,line:2,r:3});
  if(tr.dir==='h')blit(ctx,'chevron',hx-4,hy-6,1);
  else{
    ctx.save();ctx.translate(Math.round(hx),Math.round(hy));ctx.rotate(Math.PI/2);
    blit(ctx,'chevron',-4,-6,1);ctx.restore();
  }
  if(st.lv===0&&!st.grab&&S.cue&&S.dur-S.t<=(touch.matches?3:2)){
    const k=reduced()?.5:clamp((t%1.3-.15)/.9,0,1);
    hand(ctx,lerp(tr.x0,tr.x1,k),lerp(tr.y0,tr.y1,k)+8,2,true,false);
  }
}

function paintWrap(env,st,t){
  const {ctx,C,view}=env,{w,h}=view.page;
  const open=st.api.result==='win'?1:(st.stage+st.p)/st.stages;
  const half=Math.ceil(w/2),gap=Math.round((half+6)*open);
  paintHalf(ctx,C,-gap,half,h,true);
  paintHalf(ctx,C,half+gap,w-half,h,false);
  if(!st.api.result)paintRibbon(env,st,t);
}

function nearRibbon(env,st,ux,uy){
  const [hx,hy]=handlePos(env,st);
  return Math.hypot(ux-hx,uy-hy)<=38;
}

function project(env,st,ux,uy){
  const tr=track(env,st.stage);
  return tr.dir==='h'?(ux-tr.x0)/Math.max(20,tr.x1-tr.x0):(uy-tr.y0)/Math.max(20,tr.y1-tr.y0);
}

function finishUnwrap({sparks,squash,reduced},st,result){
  const won=result==='win';
  if(won&&!reduced())sparks(0,0,20);
  st.cats.forEach(c=>squash(c,won?.22:-.12,.5));
}

function bindUnwrap(env,st){
  const {api}=st;
  api.press=(x,y,id)=>{
    if(st.id!==null||api.result)return;
    const [ux,uy]=env.toUi(x,y);
    if(!nearRibbon(env,st,ux,uy))return;
    st.grab=true;st.id=id;st.last=project(env,st,ux,uy);
    tug(env,st,TAP[st.lv]);
  };
  api.move=(id,x,y)=>{
    if(!st.grab||st.id!==id||api.result)return;
    const [ux,uy]=env.toUi(x,y);
    const cur=project(env,st,ux,uy),delta=cur-st.last;
    st.last=cur;
    if(delta>0)advance(env,st,st.p+delta);
  };
  api.lift=id=>{
    if(id===undefined||st.id===id){st.grab=false;st.id=null;}
  };
  api.key=k=>{
    if(k==='right'||k==='down'||k==='space'||k==='left'||k==='up')tug(env,st,TAP[st.lv]);
  };
  api.overlay=t=>paintWrap(env,st,t);
  api.update=dt=>{
    st.age+=dt;
    if(!api.result&&(env.keys.right||env.keys.down||env.keys.space))advance(env,st,st.p+KEY_RATE*dt);
    if(api.result==='win'&&!env.reduced()){
      st.cats.forEach((c,i)=>{c.position.y=-2.2+Math.abs(Math.sin(st.age*9+i))*.36;c.turn=.3*Math.sin(st.age*7+i);});
    }
  };
  api.onTimeout=()=>{api.why=env.T.unwrap.late;return 'lose';};
  api.end=result=>finishUnwrap(env,st,result);
}

export function makeUnwrap(env,lv){
  const text=env.T.unwrap,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'swipe',text.hint,lv,7);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay});
  const fir=api.add('fir',4.6,0,.4,1);
  fir.shadow={y:-2.5,r:1.8};
  const c1=api.add('catHatHappy',2.7,-1.6,-2.2,3),c2=api.add('catHappy',2.7,1.6,-2.2,3);
  c1.shadow={y:-3.5,r:1};c2.shadow={y:-3.5,r:1};
  api.add('gift',1.45,-3,-3.2,4);
  api.add('gift2',1.45,3,-3.2,4);
  const st={api,lv:step,stages:step>=2?2:1,stage:0,p:0,grab:false,id:null,last:0,age:0,tapped:-1,cats:[c1,c2]};
  bindUnwrap(env,st);
  return api;
}
