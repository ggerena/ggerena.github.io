import {rnd,clamp,lerp} from './microgames-kit.mjs?v=1';

function placeCatIn(c,base,dt){
  c.t=Math.min(1,c.t+dt/0.25);c.m.position.x=lerp(c.side*6.6,base,c.t);c.m.position.y=-0.7;
  if(c.t>=1)c.mode='stay';
}
function placeCatStay(env,c,act,age,dt,base){
  c.nudge=Math.max(0,c.nudge-dt);
  let off=0;
  if(act&&act.cat===c&&act.phase==='wind'&&!env.reduced())off=c.side*(0.12+0.05*Math.sin(age*18));
  if(c.nudge>0)off=-c.side*0.35;
  c.m.position.x=base+off;c.m.position.y=-0.7;
}
function placeCatHop(c,base,dt){
  c.t=Math.min(1,c.t+dt/0.5);c.m.position.x=lerp(base,c.side*6.8,c.t);c.m.position.y=-0.7+Math.sin(c.t*Math.PI)*1.4;
  if(c.t>=1){c.mode='hidden';c.m.visible=false;}
}
function placeCatLeave(c,base,dt){
  c.t=Math.min(1,c.t+dt/0.3);c.m.position.x=lerp(base,c.side*6.6,c.t);
  if(c.t>=1){c.mode='hidden';c.m.visible=false;}
}
function placeCat(env,c,act,age,dt){
  const base=c.side*2.95;
  if(c.mode==='in')placeCatIn(c,base,dt);
  else if(c.mode==='stay')placeCatStay(env,c,act,age,dt,base);
  else if(c.mode==='hop')placeCatHop(c,base,dt);
  else if(c.mode==='leave')placeCatLeave(c,base,dt);
}
function placeCats(env,cats,act,age,dt){
  cats.forEach(c=>placeCat(env,c,act,age,dt));
}
function drawBalanceAlert(env,t,act,th,DANGER){
  const {ctx,view,toUi,C,SKIN,box,label,hand}=env;
  const warned=act&&(act.phase==='in'||act.phase==='wind');
  const side=warned?act.side:Math.abs(th)>DANGER?Math.sign(th):0;
  if(!side)return;
  const [x,y]=toUi(side*2.95,warned?1.55:-.9),near=toUi(side*1.45,0)[0];
  ctx.fillStyle=warned?'#fff18940':'#ff304033';
  ctx.fillRect(side<0?0:near,0,side<0?near:view.page.w-near,view.page.h);
  ctx.fillStyle=warned?C.gold:C.hot;
  for(let dash=Math.round(t*20)%12-12;dash<view.page.h;dash+=12)ctx.fillRect(Math.round(near)-1,dash,2,7);
  const pressed=t%.4>.16;
  if(warned){
    const left=act.phase==='wind'?clamp(1-act.t/act.wind,0,1):1;
    box(ctx,Math.round(x-13),Math.round(y-25),26,22,left>.45?SKIN.gold:SKIN.red,{drop:2,line:2});
    label(ctx,'!',x,y-9,17,C.cream,{edge:C.ink});
    ctx.fillStyle=C.ink;ctx.fillRect(Math.round(x-13),Math.round(y-2),26,5);
    ctx.fillStyle=left>.45?C.goldL:C.hot;ctx.fillRect(Math.round(x-12),Math.round(y-1),Math.round(24*left),3);
  }
  const [hx,hy]=toUi(side*2.95,-1.5);
  hand(ctx,hx,hy,2,pressed);
}

function balanceCatByDir(st,s){return st.cats[s<0?0:1];}
function balanceShowCat(st,c,key){st.env.swap(c.m,key);}
function balanceEnter(st,c,key){c.mode='in';c.t=0;c.m.visible=true;st.env.swap(c.m,key);}
function balanceScare(st,s){
  const c=balanceCatByDir(st,s),{env}=st;
  c.mode='hop';c.t=0;env.swap(c.m,'catSad');
  st.helped=true;st.misses=0;env.sfx.scare();st.om=st.om*.42-s*.30;
  env.sparks(s*2.4,-0.2,14);
  env.say(s*2.6,1.5,env.T.balance.shoo);
  st.act=null;st.sched=st.lv>=2?rnd(0.45,0.75):rnd(0.7,1.1);
}
function balanceTap(st,s){
  if(st.act&&st.act.cat.side===s&&(st.act.phase==='in'||st.act.phase==='wind')){balanceScare(st,s);st.lastTap=s;st.lastTapAt=st.age;return;}
  if(s!==st.lastTap&&st.age-st.lastTapAt<.3)return;
  st.lastTap=s;st.lastTapAt=st.age;
  if(st.th*s>.12){st.helped=true;st.om=st.om*.5-s*.52;st.env.sfx.tap();st.env.squash(st.tag,.05,.25);st.env.sparks(s*1.4,-.4,5);}
}
function balanceSpawn(st){
  const side=Math.abs(st.th)>0.1?(st.th>0?1:-1):(Math.random()<0.5?-1:1);
  const feint=st.lv>=1&&Math.random()<0.35;
  const c=balanceCatByDir(st,side);
  st.act={cat:c,side,phase:'in',t:0,feint,wind:.95/Math.min(1.35,st.sp)};
  balanceEnter(st,c,'cat');
}
function balanceWhack(st,a){
  const {env}=st;
  if(a.feint){
    a.cat.mode='leave';a.cat.t=0;
    const other=balanceCatByDir(st,-a.side);
    st.act={cat:other,side:-a.side,phase:'in',t:0,feint:false,wind:0.3};
    balanceEnter(st,other,'cat');
    return;
  }
  a.phase='hit';a.t=0;balanceShowCat(st,a.cat,'catHit');a.cat.nudge=0.22;
  st.om=a.side*(st.misses++?2.1:1.22);env.sfx.swipe();
  env.S.jolt=.3;st.flash=.35;env.sense.buzz(45);env.say(a.side*1.2,.9,env.T.balance.whack,env.C.hotL);
  env.sparks(a.side*1.25,-.3,12,[env.C.hot,env.C.gold,'#fffdf2']);
}
function balanceStepAct(st,dt){
  const a=st.act;
  if(!a)return;
  a.t+=dt;
  if(a.phase==='in'&&a.t>=0.25){a.phase='wind';a.t=0;balanceShowCat(st,a.cat,'catUp');}
  else if(a.phase==='wind'&&a.t>=a.wind)balanceWhack(st,a);
  else if(a.phase==='hit'&&a.t>=0.22){a.cat.mode='leave';a.cat.t=0;st.act=null;st.sched=rnd(0.5,0.9)/Math.min(1.4,st.sp);}
}
function balanceInput(st,dt){
  const {input,keys}=st.env;
  if(input.downId!==st.lastDown){st.lastDown=input.downId;balanceTap(st,input.x<0?-1:1);st.holdT=0.4;}
  else if(input.held){st.holdT-=dt;if(st.holdT<=0){st.holdT=0.35;balanceTap(st,input.x<0?-1:1);}}
  if(keys.edgeL!==st.lastL){st.lastL=keys.edgeL;balanceTap(st,-1);}
  if(keys.edgeR!==st.lastR){st.lastR=keys.edgeR;balanceTap(st,1);}
}
function balanceSimActive(st,dt){
  const h=dt/2;
  for(let i=0;i<2;i++){st.om+=(-st.G*Math.sin(st.th)-st.DAMP*st.om)*h;st.om=clamp(st.om,-6,6);st.th+=st.om*h;}
}
function balanceSimWin(st,dt){
  const h=dt/2;
  for(let i=0;i<2;i++){st.om+=(-st.G*Math.sin(st.th)-st.DAMP*3*st.om)*h;st.th+=st.om*h;}
}
function balanceMotion(st,dt){
  if(st.api.result==='lose'){st.th=clamp(st.th+st.fallDir*dt*2.2,-1.5,1.5);return;}
  if(st.api.result){balanceSimWin(st,dt);return;}
  balanceInput(st,dt);
  st.sched-=dt;
  if(!st.act&&st.sched<=0)balanceSpawn(st);
  balanceStepAct(st,dt);
  balanceSimActive(st,dt);
  if(Math.abs(st.th)>st.LIMIT){st.api.result='lose';st.api.why=st.env.T.balance.fell;st.fallDir=st.th>0?1:-1;}
}
function balanceLimit(st,limit){
  const {m,side}=limit,{env}=st;
  const hot=st.th*side>st.DANGER||st.flash>0||st.api.result==='lose'&&st.fallDir===side;
  env.swap(m,hot?'limitHot':'limit');
  m.scale.x=hot?.42:.25;
  m.opacity=hot&&!env.reduced()?.7+.3*Math.sin(st.age*16):.9;
}
function balanceVisual(st,dt){
  const {env}=st,{reduced}=env;
  placeCats(env,st.cats,st.act,st.age,dt);
  const shake=(Math.abs(st.th)>0.52&&!st.api.result&&!reduced())?Math.sin(st.age*70)*0.025:0;
  st.pivot.rotation.z=st.th+shake;
  if(!reduced())st.tag.turn=.20*Math.sin(st.age*2.4)+st.th*.33;
  st.flash=Math.max(0,st.flash-dt);
  st.limits.forEach(limit=>balanceLimit(st,limit));
}
function balanceOverlay(env,st,t){
  if(!st.api.result)drawBalanceAlert(env,t,st.act,st.th,st.DANGER);
}
function balanceUpdate(env,st,dt){
  st.age+=dt;
  balanceMotion(st,dt);
  balanceVisual(st,dt);
}
function balanceEnd(env,st,r){
  if(r==='win'){
    st.cats.forEach(c=>{if(c.mode!=='hidden'){c.mode='leave';c.t=0;}});
    env.sparks(0,0.8,18);env.squash(st.tag,0.06,0.5);
  }else{
    st.cats.forEach(c=>{c.mode='in';c.t=0;c.m.visible=true;env.swap(c.m,'catHappy');});
  }
}

export function makeBalance(env,lv){
  const {S,sfx,sense,input,keys,reduced,speedMul,group,sprite,swap,face,sparks,squash,say,C}=env;
  const sp=speedMul(lv),g=group(),api={result:null,duration:Math.max(5,6-.15*lv)};
  const L=1.6,TH=2.6,THH=4.55,LIMIT=50*Math.PI/180,G=3.2,DAMP=.28;
  const DANGER=.45;
  const pivot=group();pivot.position.set(0,4.6,0);g.add(pivot);
  const limits=[-1,1].map(side=>{const w=group();w.order=-1;w.position.set(0,4.6);w.rotation.z=side*LIMIT;const m=sprite('limit',.25,6.4,2);m.position.y=-3.2;w.add(m);g.add(w);return {m,side};});
  const twine=sprite('twine',0.2,L+0.1,3);twine.position.y=-L/2;pivot.add(twine);
  const tag=sprite('tag',TH,THH,4);tag.position.y=-L-(THH/2-0.416);pivot.add(tag);
  const cats=[-1,1].map(side=>{
    const m=sprite('cat',3.55,3.55,6);face(m,-side);m.turn=-.29;m.shadow={y:-2.29,r:1.1};m.position.set(side*6.6,-0.7,0);m.visible=false;g.add(m);
    return {m,side,mode:'hidden',t:0,nudge:0};
  });
  const st={env,api,lv,sp,L,TH,THH,LIMIT,G,DAMP,DANGER,pivot,limits,twine,tag,cats,
    th:rnd(-0.06,0.06),om:0,sched:0.28,act:null,age:0,lastDown:input.downId,lastL:keys.edgeL,lastR:keys.edgeR,
    holdT:Infinity,fallDir:0,lastTap:0,lastTapAt:-10,helped:false,misses:0,flash:0};
  api.group=g;api.order=env.T.balance.order;api.icon='sides';
  api.hint=env.T.balance.hint;
  api.goal=env.T.balance.goal;
  api.yay=env.T.balance.yay;
  api.overlay=t=>balanceOverlay(env,st,t);
  api.update=dt=>balanceUpdate(env,st,dt);
  api.onTimeout=()=>{
    if(!st.helped){st.fallDir=st.th<0?-1:1;api.why=env.T.balance.idle;}
    return st.helped?'win':'lose';
  };
  api.end=r=>balanceEnd(env,st,r);
  return api;
}
