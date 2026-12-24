import {rnd,clamp,lerp,TAU,shuffle,challenge,silhouette,cord} from './microgames-kit.mjs?v=1';
import {makeShake,makeRoll,makeBlow} from './microgames-lab.mjs?v=3';
import {makeAlign} from './microgames-align.mjs?v=1';
import {makeHold} from './microgames-hold.mjs?v=1';
import {makeStopclock} from './microgames-stopclock.mjs?v=1';
import {makeClap} from './microgames-clap.mjs?v=1';
import {makeShhh} from './microgames-shhh.mjs?v=2';
import {makeStretch} from './microgames-stretch.mjs?v=1';
import {makePour} from './microgames-pour.mjs?v=2';
import {makeThief} from './microgames-thief.mjs?v=1';
import {makeUnwrap} from './microgames-unwrap.mjs?v=1';
import {makeEveryone} from './microgames-everyone.mjs?v=1';

function entryIdle(e,prev){
  if(prev&&(prev.gift.position.y<0||prev.caught)){e.state='in';e.t=0;e.gift.visible=true;e.paw.visible=true;e.paw.position.y=8.8;}
}
function entryWait(e,dt){
  e.t-=dt;if(e.t<=0){e.state='tap';e.t=0;}
}
function entryIn(e,dt){
  e.t+=dt;e.paw.position.y=lerp(8.8,7.1,Math.min(1,e.t/0.28));
  if(e.t>=0.28){e.state='tap';e.t=0;}
}
function entryDrop(env,e){
  e.state='fall';e.pawOut=true;e.fall=0;env.sfx.swipe();
  if(!e.coal)return;
  e.coal.visible=true;e.coal.position.set(e.coal.position.x,6.4+rnd(0.4,2.4),0);e.coalOn=true;
}
function entryTap(env,e,dt){
  e.t+=dt;e.paw.position.y=7.1-0.55*Math.sin(Math.min(1,e.t/0.3)*Math.PI);
  if(e.t>=0.15)entryDrop(env,e);
}
function entryPaw(e,dt){
  if(!e.pawOut)return;
  e.paw.position.y+=7*dt;
  if(e.paw.position.y>9)e.paw.visible=false;
}
function advanceEntry(env,e,prev,dt){
  if(e.state==='idle')entryIdle(e,prev);
  else if(e.state==='wait')entryWait(e,dt);
  else if(e.state==='in')entryIn(e,dt);
  else if(e.state==='tap')entryTap(env,e,dt);
  entryPaw(e,dt);
}

function fallGift(env,round,e,i,dt){
  const {sfx,reduced,sparks,squash}=env;
  const {api,cat,entries,sp,age,FLOOR,CATCH}=round;
  e.fall+=dt;
  e.gift.position.y-=5*sp*(e.mini?1.1:1)*dt;
  const zig=e.mini?Math.sin(e.fall*5)*1.0:0;
  e.gift.position.x=clamp(e.x+zig,-3.9,3.9);
  if(!reduced()){
    e.gift.rotation.z=Math.sin(age*5+i)*.14;
    e.gift.turn=-.38+e.fall*2.45;
  }
  if(!e.checked&&e.gift.position.y<=CATCH){
    e.checked=true;
    if(Math.abs(e.gift.position.x-cat.position.x)<(e.mini?1.2:1.4)&&!api.result){
      e.caught=true;e.gift.visible=false;
      sparks(cat.position.x,-4.4,12);squash(cat,0.2,0.4);
      if(entries.some(o=>!o.caught))sfx.one();
    }
  }
  if(!e.caught&&e.gift.position.y<=FLOOR){
    e.gift.position.y=FLOOR;
    if(!api.result){api.result='lose';api.why=env.T.catch.dropped;}
  }
}

function fallCoal(env,round,e,dt){
  const {reduced}=env;
  const {api,cat,sp,CATCH}=round;
  e.coal.position.y-=4.4*sp*dt;if(!reduced()){e.coal.rotation.z+=dt*2;e.coal.turn+=dt*3;}
  if(!e.coalChecked&&e.coal.position.y<=CATCH){
    e.coalChecked=true;
    if(Math.abs(e.coal.position.x-cat.position.x)<1.15&&!api.result){api.result='lose';e.coal.visible=false;api.soot=true;api.why=env.T.catch.coal;}
  }
  if(e.coal.position.y<-6.8)e.coal.visible=false;
}

function catchEntry(env,g,lv,i){
  const {sprite}=env;
  const mini=lv>=1&&Math.random()<0.4,size=mini?0.85:1.25;
  const e={mini,size,x:rnd(-2.7,2.7),state:i===0?'wait':'idle',t:i===0?0.5:0,fall:0,caught:false,checked:false,coal:null,coalChecked:false,coalOn:false,pawOut:false};
  const clearance=mini?2.25:1.5;
  if(i===0&&Math.abs(e.x)<clearance)e.x=Math.sign(e.x||1)*rnd(clearance,2.7);
  e.gift=sprite(i%2?'gift2':'gift',size,size,7);e.gift.position.set(e.x,4.8,0);e.gift.visible=i===0;e.gift.turn=-.38;e.gift.shadow={y:-7.12,r:size*.52};g.add(e.gift);
  e.paw=sprite('pawTop',1.52,3.45,9);e.paw.position.set(e.x,i===0?7.1:9,0);e.paw.visible=i===0;g.add(e.paw);
  if(lv>=1&&Math.random()<0.85){
    let cx=rnd(-3.6,3.6),tries=1;
    while(Math.abs(cx-e.x)<2.6&&tries<40){cx=rnd(-3.6,3.6);tries++;}
    e.coal=sprite('coal',1,1,7);e.coal.position.set(cx,9,0);e.coal.visible=false;e.coal.shadow={y:-7.12,r:.44};g.add(e.coal);
  }
  return e;
}
function catchMakeEntries(env,g,lv,count){
  const entries=[];
  for(let i=0;i<count;i++)entries.push(catchEntry(env,g,lv,i));
  return entries;
}
function catchControl(st,dt){
  const {input,keys,view,app}=st.env;
  if(input.downId!==st.lastDown){st.lastDown=input.downId;st.lastPx=input.x;}
  if(input.stamp!==st.lastStamp){
    st.lastStamp=input.stamp;
    if(input.type==='mouse'){st.tx=input.x;st.lastPx=input.x;}
    else if(input.held){if(st.lastPx!==null)st.tx+=(input.x-st.lastPx)*1.3*9*view.playUnit/app.clientWidth;st.lastPx=input.x;}
    else st.lastPx=null;
  }
  st.tx+=((keys.right?1:0)-(keys.left?1:0))*11*dt;
  st.tx=clamp(st.tx,-3.75,3.75);
}
function catchStepEntry(env,e,i,dt,st){
  const round={api:st.api,cat:st.cat,entries:st.entries,sp:st.sp,age:st.age,FLOOR:st.FLOOR,CATCH:st.CATCH};
  advanceEntry(env,e,st.entries[i-1],dt);
  if(e.state==='fall'&&!e.caught)fallGift(env,round,e,i,dt);
  if(e.coalOn)fallCoal(env,round,e,dt);
}
function catchSteer(st,dt){
  if(!st.env.reduced()){
    const target=st.api.result==='win' ? .47*Math.sin(st.age*9) : clamp((st.cat.position.x-st.tx)*1.6,-.55,.55);
    st.cat.turn=lerp(st.cat.turn,target,1-Math.exp(-12*dt));
  }
  st.cat.position.x+=clamp(st.tx-st.cat.position.x,-24*dt,24*dt);
}
function catchBox(st,dt){
  const {api,cat}=st;
  if(api.boxed){
    api.boxed.t+=dt;
    const k=Math.min(1,api.boxed.t/0.18),hop=Math.max(0,Math.sin(api.boxed.t*7))*.18*(api.boxed.t>0.35?1:0);
    const sz=lerp(.6,2.05,k);
    cat.position.y=lerp(-5.7,-5.3,k);
    api.boxed.gift.scale.set(sz,sz,1);
    api.boxed.gift.position.set(cat.position.x,-7.05+sz*.5-.55+hop,0);
  }else if(api.result==='win'&&!st.env.reduced())cat.position.y=-5.7+Math.abs(Math.sin(st.age*9))*.36;
}
function catchUpdate(env,st,dt){
  st.age+=dt;
  if(!st.api.result)catchControl(st,dt);
  catchSteer(st,dt);
  st.entries.forEach((e,i)=>catchStepEntry(env,e,i,dt,st));
  if(!st.api.result&&st.entries.every(e=>e.caught))st.api.result='win';
  catchBox(st,dt);
}
function catchEnd(env,st,r){
  const {api,cat,entries}=st;
  if(r==='win'){
    env.swap(cat,'catHatHappy');env.sparks(cat.position.x,-4.2,16);
    const e=entries.find(o=>o.caught);
    if(e&&!env.reduced()){
      e.gift.visible=true;e.gift.scale.set(.6,.6,1);e.gift.rotation.z=0;e.gift.turn=-.2;e.gift.shadow={y:-7.14,r:1.25};
      api.boxed={gift:e.gift,t:0};
    }else env.squash(cat,0.28,0.5);
    return;
  }
  env.swap(cat,'catHatSad');
  if(api.soot){env.soot(cat.position.x,-4.6);env.squash(cat,-0.2,0.7);}
  else env.squash(cat,-0.18,0.7);
}

export function makeCatch(env,lv){
  const {view,app,input,keys,reduced,speedMul,group,sprite,swap,sparks,soot,squash}=env;
  const sp=speedMul(lv),g=group(),api={result:null};
  const FLOOR=-6.55,CATCH=-4.5;
  const ground=sprite('ground',12,0.75,1);ground.position.set(0,-7.2,0);g.add(ground);
  const cat=sprite('catHat',3,3,6);cat.position.set(0,-5.7,0);g.add(cat);
  cat.shadow={y:-7.16,r:1.02};
  const count=lv>=2?2:1,entries=catchMakeEntries(env,g,lv,count);
  const st={env,api,lv,sp,g,FLOOR,CATCH,cat,entries,tx:0,lastPx:null,lastStamp:input.stamp,lastDown:input.downId,age:0};
  api.group=g;api.order=env.T.catch.order;api.icon='swipe';api.hint=env.T.catch.hint;
  api.cue=t=>({x:2.3*Math.sin(t*4),y:-5.9});
  api.update=dt=>catchUpdate(env,st,dt);
  api.onTimeout=()=>'lose';
  api.end=r=>catchEnd(env,st,r);
  return api;
}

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

function yarnExit(lv,dx,mark){
  if(lv<2)return Math.abs(dx)>2?Math.sign(dx):0;
  return dx*mark>2?mark:dx*mark<-2?-mark:0;
}

const YARN_EXIT_CUE=2.4;
const pickCue=(choices,answer,lv,period,cut)=>lv===0?t=>({x:choices[answer].x,y:-4.55,down:t%period>cut}):null;
function yarnScene(env,{yarn,cat,dir}){
  const {view,toUi}=env;
  return {y:toUi(yarn.position.x,yarn.position.y),c:toUi(cat.x-dir*.2,cat.y),size:.8*view.playUnit/view.u};
}
function drawYarnHand(env,from,to,phase,period,grab){
  if(grab||env.keys.up||env.keys.left||env.keys.right||env.keys.down)return;
  const k=Math.min(1,(phase%period)/1.05);
  env.hand(env.ctx,lerp(from[0],to[0],k),lerp(from[1],to[1],k),2,k<1,false);
}
function drawYarnLure(env,t,s){
  const {y,c,size}=yarnScene(env,s),goal=[c[0]+s.side*size*1.5,c[1]-size*.2];
  if(Math.hypot(goal[0]-y[0],goal[1]-y[1])>size)env.trail(env.ctx,...y,...goal,t);
  if(env.S.cue)drawYarnHand(env,y,goal,t,1.5,s.grab);
}
function drawYarnExit(env,t,s){
  const {ctx,toUi,C,blit,trail}=env,{y,c,size}=yarnScene(env,s);
  const outs=s.zones.map(z=>toUi(z.position.x,s.GROUND+.2));
  const out=outs.reduce((best,o)=>Math.hypot(o[0]-c[0],o[1]-c[1])<Math.hypot(best[0]-c[0],best[1]-c[1])?o:best,outs[0]);
  trail(ctx,c[0]+s.side*size,c[1],out[0],out[1]-size*1.3,t,C.lime,size*.9);
  const bob=Math.round(3*Math.abs(Math.sin(t*6)));
  for(const o of outs){ctx.save();ctx.translate(Math.round(o[0]),Math.round(o[1]-size*1.15-bob));ctx.rotate(Math.PI/2);blit(ctx,'arrow',-12,-10,2);ctx.restore();}
  if(s.exitCue>0)drawYarnHand(env,y,out,YARN_EXIT_CUE-s.exitCue,1.4,s.grab);
}

function yarnCatPos(st){return st.isAwake?st.awake.position:st.sleeper.position;}
function yarnNearNose(st){
  const c=yarnCatPos(st);
  return Math.hypot(st.yarn.position.x-c.x,(st.yarn.position.y-c.y)*.62)<3.9;
}
function yarnInput(st,dt){
  const {env,input,api}=st,{yarn,awake,sleeper}=st;
  const dy=Math.hypot(input.x-yarn.position.x,input.y-yarn.position.y);
  if(input.held&&dy<1.9)st.grab=true;
  if(!input.held)st.grab=false;
  if(input.downId===st.lastDown)return dy;
  st.lastDown=input.downId;
  const c=yarnCatPos(st);
  if(dy<1.9||Math.abs(input.x-c.x)>=1.3||Math.abs(input.y-c.y)>=1.2)return dy;
  st.zzzT=1.1;env.sfx.growl();env.squash(st.isAwake?awake:sleeper,0.2,0.4);
  return dy;
}
function yarnDrag(st,input,dt){
  const {env,yarn,box}=st,{keys,reduced}=env;
  const px=yarn.position.x,py=yarn.position.y;
  if(st.grab){const k=1-Math.exp(-26*dt);yarn.position.x=lerp(px,input.x,k);yarn.position.y=lerp(py,input.y,k);st.bounceT=9;}
  const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.up?1:0)-(keys.down?1:0);
  if(kx||ky){yarn.position.x+=kx*6.5*dt;yarn.position.y+=ky*6.5*dt;st.bounceT=9;}
  yarn.position.x=clamp(yarn.position.x,-4.2,4.2);
  if(st.bounceT<0.9){st.bounceT+=dt;const t=Math.min(1,st.bounceT/0.9);yarn.position.y=-5.6+Math.abs(Math.sin(t*Math.PI*3))*(1-t)*1.6;}
  yarn.position.y=clamp(yarn.position.y,-7.2,4);
  if(!reduced()){yarn.rotation.z-=(yarn.position.x-px)/.65;yarn.turn+=(yarn.position.y-py)*.94+(yarn.position.x-px)*.47;box.turn=.105*Math.sin(st.age*1.55);}
  yarn.shadow.y=Math.min(-6.25,yarn.position.y-.65);
}
function yarnWake(st,dt){
  const {env,sleeper,awake,zones,api,yarn}=st,{reduced,S,setHint,sfx,squash,say}=env;
  const c=yarnCatPos(st);
  const d=Math.hypot(yarn.position.x-c.x,yarn.position.y-c.y);
  if(d<3.5)st.wake+=dt;else st.wake=Math.max(0,st.wake-dt*0.5);
  if(!reduced())sleeper.position.y=st.LID+.99+Math.sin(st.age*2)*0.025;
  if(st.wake<st.wakeNeed)return;
  st.isAwake=true;st.exitCue=YARN_EXIT_CUE;zones.forEach(z=>z.visible=true);
  S.cue=false;setHint(env.T.yarn.lead);say(c.x,c.y+1.9,env.T.yarn.meow);
  sleeper.visible=false;awake.visible=true;awake.position.set(sleeper.position.x,st.LID+1.16,0);
  sfx.meow();squash(awake,0.2,0.4);
}
function yarnChase(st,dt){
  const {env,awake,yarn,gx,GROUND,LID,lv,sp,zoneSide,api}=st,{reduced}=env;
  st.moving=false;
  if(yarnNearNose(st)){
    const ddx=yarn.position.x-awake.position.x,step=4.4*sp*dt;
    if(Math.abs(ddx)>0.15){awake.position.x+=clamp(ddx,-step,step);st.moving=true;st.dir=Math.sign(ddx);}
  }else{
    const f=Math.sign(yarn.position.x-awake.position.x);
    if(f)st.dir=f;
  }
  if(!reduced())awake.turn=lerp(awake.turn,-st.dir*.55,1-Math.exp(-9*dt));
  const onBox=Math.abs(awake.position.x-gx)<1.85,ty=onBox?LID+1.16:GROUND+1.16;
  awake.shadow.y=onBox?LID:GROUND;
  awake.position.y=lerp(awake.position.y,ty,1-Math.exp(-14*dt))+(st.moving&&!reduced()?Math.abs(Math.sin(st.age*14))*0.02:0);
  const exit=yarnExit(lv,awake.position.x-gx,zoneSide);
  if(!exit)return;
  if(lv>=2&&exit!==zoneSide){api.why=env.T.yarn.wrong;api.result='lose';return;}
  api.result='win';st.land=exit;
}
function yarnStep(st,dt){
  const {input,api}=st;
  yarnInput(st,dt);
  yarnDrag(st,input,dt);
  if(api.result)return;
  if(st.isAwake)yarnChase(st,dt);
  else yarnWake(st,dt);
}
function yarnWinAnim(st,dt){
  const {env,awake,zones}=st,{reduced}=env;
  st.hop=Math.min(1,st.hop+dt*3.4);
  const from=st.gx+st.land*st.EXIT,to=st.gx+st.land*3.05;
  awake.position.x=clamp(lerp(from,to,st.hop),-3.9,3.9);
  awake.position.y=lerp(st.LID,st.GROUND,st.hop*st.hop)+1.16+Math.sin(st.hop*Math.PI)*.7+(st.hop===1&&!reduced()?Math.abs(Math.sin(st.age*9))*.16:0);
  awake.shadow.y=st.GROUND;
  const winZone=zones.find(z=>Math.sign(z.position.x-st.gx)===st.land);
  if(winZone)winZone.position.x=awake.position.x;
}
function yarnZzz(st,dt){
  const {zzz,env}=st,c=yarnCatPos(st);
  if(st.zzzT>0)st.zzzT-=dt;
  zzz.visible=!st.isAwake||st.zzzT>0;
  zzz.position.set(c.x+0.95,c.y+1.45+(env.reduced()?0:Math.sin(st.age*3)*0.08),0);
}

export function makeYarn(env,lv){
  const {S,sfx,input,keys,reduced,speedMul,group,sprite,swap,sparks,squash,say,setHint}=env;
  const sp=speedMul(lv),g=group(),api={result:null,duration:Math.max(5,6-.15*lv)};
  const gx=rnd(-.8,.8),gy=-3,GW=3.7,GH=3.5,EXIT=2;
  const LID=gy+1.02,GROUND=gy-1.55;
  const ground=sprite('ground',12,0.75,1);ground.position.set(0,GROUND-0.02,0);g.add(ground);
  const box=sprite('giftFlat',GW,GH,4);box.position.set(gx,gy,0);box.shadow={y:GROUND,r:2.02};g.add(box);
  const sleeper=sprite('catSleep',3,3*400/512,6);sleeper.position.set(gx,LID+.99,0);sleeper.turn=-.14;sleeper.shadow={y:LID,r:1.27};g.add(sleeper);
  const awake=sprite('cat',2.6,2.6,6);awake.position.set(gx,LID+1.16,0);awake.visible=false;awake.shadow={y:LID,r:1};g.add(awake);
  const zzz=sprite('zzz',1.1,1.1,8);g.add(zzz);
  const yarn=sprite('yarn',1.3,1.3,9);
  const side=gx>0?-1:1;
  const yx0=side*rnd(2.7,3.3);
  const zoneSide=lv>=2?-side:0,wakeNeed=lv>=2?.3:.1;
  const zones=(lv>=2?[zoneSide]:[-1,1]).map(s=>{const z=sprite('zone',2.5,.77,2);z.position.set(gx+s*3.05,GROUND+.03);z.visible=false;g.add(z);return z;});
  yarn.position.set(yx0,-5.6,0);yarn.shadow={y:-6.25,r:.57};g.add(yarn);
  const st={env,api,lv,sp,gx,GROUND,LID,EXIT,zoneSide,wakeNeed,side,input,
    box,sleeper,awake,zzz,yarn,zones,
    age:0,grab:false,isAwake:false,wake:0,exitCue:0,zzzT:0,lastDown:input.downId,bounceT:0,dir:1,moving:false,land:0,hop:0};
  api.group=g;api.order=env.T.yarn.order;api.icon='drag';
  api.hint=env.T.yarn.hint;
  api.goal=env.T.yarn.goal;
  api.yay=env.T.yarn.yay;
  api.overlay=t=>yarnOverlay(env,st,t);
  api.update=dt=>yarnUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=st.isAwake?env.T.yarn.late:env.T.yarn.asleep;return 'lose';};
  api.end=r=>yarnEnd(env,st,r);
  return api;
}

function yarnOverlay(env,st,t){
  if(st.api.result)return;
  const scene={yarn:st.yarn,cat:yarnCatPos(st),dir:st.dir,side:st.side,zones:st.zones,grab:st.grab,GROUND:st.GROUND,exitCue:st.exitCue};
  if(st.isAwake)drawYarnExit(env,t,scene);else drawYarnLure(env,t,scene);
}
function yarnUpdate(env,st,dt){
  st.age+=dt;
  st.exitCue=Math.max(0,st.exitCue-dt);
  if(!st.api.result)yarnStep(st,dt);
  yarnZzz(st,dt);
  if(st.api.result==='win')yarnWinAnim(st,dt);
  else if(st.isAwake&&!env.reduced())st.zones.forEach(z=>{if(z.visible)z.opacity=.72+.28*Math.sin(st.age*8);});
}
function yarnEnd(env,st,r){
  const {zones,awake,sleeper}=st;
  zones.forEach(z=>z.visible=r==='win');
  if(r==='win'){env.swap(awake,'catHappy');env.sparks(awake.position.x,awake.position.y+1,16);env.squash(awake,0.28,0.5);}
  else if(st.isAwake){env.swap(awake,'catSad');env.squash(awake,-0.18,0.7);}
  else env.squash(sleeper,-0.1,0.6);
}

function findPlace(env,st){
  const {fir,bell,glow,ring,age}=st,{sfx,reduced}=env;
  const a=fir.turn+st.offset,depth=Math.cos(a);
  bell.position.set(-2.05*Math.sin(a),-.98-.57*depth);
  bell.turn=a;
  glow.position.set(bell.position.x+.53,bell.position.y+.45);
  glow.rotation.z=reduced()?0:age*3;
  const visible=depth>-.2;
  if(visible&&!bell.visible)sfx.one();
  glow.visible=bell.visible=visible;
  bell.opacity=glow.opacity=clamp((depth+.2)*3,0,1);
  ring.opacity=1;
  return depth;
}
function findCatch(env,st){
  const {bell,count,api}=st;
  env.sparks(bell.position.x,bell.position.y,10);
  if(++st.found>=count){api.result='win';return;}
  env.sfx.one();
  st.offset+=Math.PI+rnd(-.6,.6);
  st.centered=0;
  findPlace(env,st);
}
function findPress(env,st,x,y){
  const {bell,fir,api}=st;
  st.lastX=x;
  if(bell.visible&&Math.hypot(x-bell.position.x,y-bell.position.y)<1){findCatch(env,st);return;}
  fir.turn+=.32;env.sfx.tap();findPlace(env,st);
}
function findKey(st,k){
  if(k==='left'||k==='right'||k==='space')st.fir.turn+=k==='left' ? .18 : -.18;
}
function findDrag(env,st,x){
  if(st.lastX===null){st.lastX=x;return;}
  st.fir.turn-=(x-st.lastX)*.87;
  st.lastX=x;
  findPlace(env,st);
}
function findUpdate(env,st,dt){
  if(st.api.result)return;
  st.age+=dt;
  const {keys}=env;
  st.fir.turn+=(Number(keys.left)-Number(keys.right||keys.space))*3.3*dt;
  const depth=findPlace(env,st);
  st.centered=depth>.925?st.centered+dt:0;
  if(st.centered>.13)findCatch(env,st);
}

export function makeFind(env,lv){
  const {sfx,keys,reduced,sparks}=env;
  const count=lv>=2?2:1;
  const api=challenge(env,env.T.find.order,'spin',env.T.find.hint(count),lv,6.5);
  api.cue=t=>({x:2.6*Math.sin(t*3),y:-3.2});
  const fir=api.add('fir',5.7,0,-1.25);
  fir.shadow={y:-5.19,r:2.4};
  const bell=api.add('bell',1.52,0,0,5);
  const glow=api.add('spark',.74,0,0,6);
  const ring=api.add('mark',2.6,0,-1.55,4);
  const st={api,count,fir,bell,glow,ring,offset:lv===0?(Math.random()<.5?1:-1)*1.45:rnd(2.3,TAU-2.3),found:0,lastX:null,centered:0,age:0};
  findPlace(env,st);
  api.press=(x,y)=>findPress(env,st,x,y);
  api.key=k=>findKey(st,k);
  api.drag=x=>findDrag(env,st,x);
  api.update=dt=>findUpdate(env,st,dt);
  return api;
}

function windTrace(st,x,y){
  const dy=y-st.swirl.position.y,r=Math.hypot(x,dy);
  if(r<.43||r>4.6){st.prev=null;return;}
  const a=Math.atan2(dy,x);
  if(st.prev!==null){
    const d=Math.atan2(Math.sin(a-st.prev),Math.cos(a-st.prev));
    if(Math.abs(d)<1.4)st.turn+=d;
  }
  st.prev=a;
}
function windFlake(env,st,m,i,count){
  const {reduced}=env,t=clamp((st.wind*st.total-i+2)/3,0,1);
  const a=i*TAU/st.total+(reduced()?0:st.turn),r=2.64*(1-t);
  m.position.set(Math.cos(a)*r,lerp(-3.87,.35,t)+Math.sin(a)*r*.89);
  m.turn=reduced()?0:a*.72;
  m.rotation.z=reduced()?0:Math.sin(a)*.43;
  m.visible=i>=count;
}
function windUpdate(env,st,dt){
  if(st.api.result)return;
  const {keys,reduced}=env;
  st.age+=dt;
  if(keys.left||keys.right||keys.up||keys.down||keys.space)st.turn+=(st.turn<0?-1:1)*5.4*dt;
  st.wind=Math.min(1,Math.max(st.wind,Math.abs(st.turn)/st.needed));
  const count=Math.floor(st.wind*st.flakes.length);
  if(count>st.caught){
    env.tone(435+count*70,.29,{to:790+count*70,type:'triangle'});
    env.sparks(0,.42,4);
    st.caught=count;
  }
  st.tag.turn=reduced()?0:Math.sin(st.age*3)*(.12+.24*st.wind);
  st.swirl.rotation.z=reduced()?0:st.turn*.55;
  st.flakes.forEach((m,i)=>windFlake(env,st,m,i,count));
  if(count===st.total)st.api.result='win';
}

export function makeWind(env,lv){
  const {tone,keys,reduced,sparks,squash}=env;
  const api=challenge(env,env.T.wind.order,'circle',env.T.wind.hint,lv,7);
  api.cue=t=>({x:1.7*Math.cos(t*4),y:-3.87-1.7*Math.sin(t*4)});
  const tag=api.add('tag',2.47,0,1.01);
  const swirl=api.add('swirl',5.32,0,-3.87,1);
  const total=lv>=3?12:lv>=2?10:8;
  const flakes=Array.from({length:total},(_,i)=>api.add(i%2?'flake':'heart',i%2 ? .94 : .77,0,0,5));
  const needed=TAU*Math.min(2.5,1.5+.12*lv);
  const st={api,tag,swirl,total,flakes,needed,prev:null,turn:0,wind:0,caught:0,age:0};
  api.press=(x,y)=>{st.prev=null;windTrace(st,x,y);if(st.prev!==null)squash(swirl,.08,.25);};
  api.drag=(x,y)=>windTrace(st,x,y);
  api.update=dt=>windUpdate(env,st,dt);
  api.update(0);
  return api;
}

function guessHint(st){
  const {env,selected,choices,soundIdx}=st;
  env.setHint(env.T.guess.clues[soundIdx]+' '+(selected>=0?env.instruction(env.T.guess.what,env.T.guess.asks[choices[selected].kind]):env.T.guess.what));
}
function guessSound(st){
  const {soundIdx,soundIdx:s}=st,{meowSound,tone}=st.env;
  if(soundIdx===0)meowSound(435,.52,.23);
  if(s===1)for(const delay of [0,.21]){
    tone(1520,.58,{vol:.19,delay});
    tone(3100,.33,{vol:.09,delay});
  }
  if(s===2)for(let i=0;i<3;i++){
    tone(330-40*i,.2,{delay:i*.18,to:86,vol:.35-i*.07,type:'triangle'});
  }
}
function guessListen(st){
  if(st.shake>0)return;
  st.heard=true;st.shake=.55;
  guessHint(st);
  guessSound(st);
}
function guessChoose(st,i){
  const {env,api,choices}=st;
  st.selected=i;
  env.squash(choices[i].plate,.18,.28);
  api.result=i===st.answer?'win':'lose';
  api.yay=api.why=env.T.guess.was[st.soundIdx];
  env.squash(choices[st.answer].item,.22,.5);
}
function guessPress(st,x,y){
  if(y>-2.73){guessListen(st);return;}
  if(!st.heard){guessListen(st);return;}
  const i=Math.round(x/st.gap+(st.n-1)/2);
  if(i>=0&&i<st.n&&Math.abs(y+4.55)<1.55)guessChoose(st,i);
}
function guessDigit(st,i){
  if(i>=st.n)return;
  if(!st.heard)guessListen(st);else guessChoose(st,i);
}
function guessKey(st,k){
  if(!st.heard||k==='up'||k==='down'){guessListen(st);return;}
  if(k==='space'){
    if(st.selected>=0)guessChoose(st,st.selected);else guessListen(st);
    return;
  }
  const {n,selected}=st,left=k==='left';
  st.selected=selected<0?(left?n-1:0):(selected+(left?n-1:1))%n;
  guessHint(st);st.env.sfx.tap();
}
function guessOverlay(st){
  const {api,env}=st;
  if(!st.heard||api.result)return;
  const text=env.T.guess.clues[st.soundIdx];
  const [gx,gy]=env.toUi(0,2.55);
  const w=Math.min(env.view.page.w-16,Math.ceil(env.measure(env.ctx,text,15))+18);
  env.box(env.ctx,Math.round(gx-w/2),Math.round(gy-14),w,24,env.SKIN.cream,{drop:3,line:2});
  env.label(env.ctx,text,gx,gy+3,15,env.C.ink,{max:w-10});
}
function guessChoice(env,st,plate,item,i,shown){
  const active=i===shown;
  env.swap(plate,st.heard&&active&&(st.api.result||!env.touch.matches)?'plateOn':'plate');
  plate.opacity=st.heard?1:.7;
  item.opacity=!st.heard?.7:st.api.result&&!active?.35:1;
  item.turn=active&&st.heard&&!env.reduced() ? .46*Math.sin(st.age*4) : 0;
}
function guessUpdate(env,st,dt){
  st.age+=dt;
  st.shake=Math.max(0,st.shake-dt);
  if(!env.reduced()){
    const wobble=Math.sin(st.shake*32)*st.shake;
    st.gift.turn=.27*Math.sin(st.age*2)+wobble*1.6;
    st.gift.rotation.z=wobble*.46;
    st.gift.position.x=wobble*.88;
  }
  const shown=st.api.result?st.answer:st.selected;
  st.pick.visible=st.heard&&shown>=0&&(!env.touch.matches||!!st.api.result);
  if(shown>=0)st.pick.position.x=st.choices[shown].x;
  st.choices.forEach(({plate,item},i)=>guessChoice(env,st,plate,item,i,shown));
}

export function makeGuess(env,lv){
  const {sfx,tone,meowSound,ctx,view,touch,instruction,reduced,swap,squash,setHint,toUi,C,SKIN,box,label,measure}=env;
  const api=challenge(env,env.T.guess.order,'choose',env.T.guess.hint,lv,8);
  api.goal=env.T.guess.goal;
  api.taps=true;
  const gift=api.add('gift2',4.15,0,.12);
  gift.shadow={y:-2.18,r:2.08};
  const n=lv>=2?4:3,gap=n===4?2.22:2.78,pw=n===4?2.14:2.72;
  const keysList=['catHappy','bell','yarn','fir'];
  const slots=n===4?shuffle([0,1,2,3]):[0,1,2];
  const soundIdx=Math.floor(rnd(3)),answer=slots.indexOf(soundIdx);
  const choices=slots.map((kind,i)=>{
    const x=(i-(n-1)/2)*gap;
    const plate=api.add('plate',pw,x,-4.55,1);
    const sz=n===4?(kind===0?1.8:1.35):(kind===0?2.28:1.62);
    const item=api.add(keysList[kind],sz,x,-4.55);
    return {x,kind,plate,item};
  });
  const pick=api.add('pointer',.95,0,-6.5);
  pick.rotation.z=Math.PI/2;
  const st={env,api,lv,n,gap,choices,answer,soundIdx,gift,pick,heard:false,selected:-1,shake:0,age:0};
  api.begin=()=>guessListen(st);
  api.cue=pickCue(choices,answer,lv,.7,.3);
  api.overlay=()=>guessOverlay(st);
  api.press=(x,y)=>guessPress(st,x,y);
  api.digit=i=>guessDigit(st,i);
  api.key=k=>guessKey(st,k);
  api.update=dt=>guessUpdate(env,st,dt);
  api.update(0);
  return api;
}

function decoratePlaceItem(env,st,i,x,y,a){
  const m=st.items[i];
  if(i===st.done){
    st.ring.position.set(x,y);
    st.ring.visible=!st.flight;
    st.aim.visible=!st.flight&&Math.abs(x)<.74;
    st.ring.opacity=st.aim.visible?1:.93;
  }
  if(i<st.done){
    m.position.set(x,y);
    m.turn=a;
  }else if(i===st.done&&st.flight){
    const t=1-st.flight;
    m.position.set(lerp((i-(st.items.length-1)/2)*st.gap,x,t),lerp(-6.07,y,t)+Math.sin(t*Math.PI)*1.17);
    m.turn=a+TAU*st.flight;
  }else{
    m.turn=env.reduced()?0:Math.sin(st.age*3+i)*.42;
    m.opacity=i===st.done?1:.55;
  }
}
function decoratePlace(st){
  const {env,fir,items,age}=st;
  fir.turn=1.05*Math.cos(age*2.36*Math.min(1.52,env.speedMul(st.lv)));
  for(let i=0;i<items.length;i++){
    const a=fir.turn+(i-(items.length-1)/2)*.31,radius=2.12-.36*i;
    const x=-Math.sin(a)*radius,y=-2.65+i*(3.3/items.length)-.28*radius*Math.cos(a);
    decoratePlaceItem(env,st,i,x,y,a);
  }
}
function decorateLaunch(st,hit){
  if(st.flight)return;
  if(!hit){st.env.sfx.tap();st.env.squash(st.items[st.done],.22,.31);return;}
  st.flight=1;
  st.env.sfx.swipe();
}
function decorateUpdate(env,st,dt){
  if(st.api.result)return;
  st.age+=dt;
  if(st.flight){
    st.flight=Math.max(0,st.flight-dt*4.5);
    if(!st.flight){
      env.sparks(st.ring.position.x,st.ring.position.y,7);
      if(++st.done===st.items.length){
        st.api.result='win';
        st.aim.visible=st.ring.visible=false;
      }else env.sfx.one();
    }
  }
  decoratePlace(st);
}

export function makeDecorate(env,lv){
  const {sfx,view,reduced,speedMul,sparks,squash}=env;
  const list=lv>=2?['yarn','bell','heart','gift']:['yarn','bell','heart'];
  const api=challenge(env,env.T.decorate.order,'targets',env.T.decorate.hint(list.length),lv,7.5);
  api.cue=t=>({x:ring.position.x,y:ring.position.y,down:t%.6>.22});
  api.taps=true;
  const fir=api.add('firBare',5.32,0,-.64);
  fir.shadow={y:-4.35,r:2.24};
  const ring=api.add('mark',2.18,0,0,6);
  const aim=api.add('pointer',1.05,0,-4.76,7);
  aim.rotation.z=Math.PI/2;
  const gap=list.length===4?1.58:1.93;
  const items=list.map((key,i)=>api.add(key,list.length===4?1.08:1.23,(i-(list.length-1)/2)*gap,-6.07,5));
  const st={env,api,lv,fir,ring,aim,items,gap,age:0,done:0,flight:0};
  api.press=(x,y)=>decorateLaunch(st,Math.hypot(x-ring.position.x,y-ring.position.y)<Math.max(1.15,24/view.playUnit));
  api.key=()=>decorateLaunch(st,aim.visible);
  api.update=dt=>decorateUpdate(env,st,dt);
  decoratePlace(st);
  return api;
}

const SYMBOLS=[['heart',1.5],['bell',1.62],['gift',1.75],['yarn',1.6],['fir',1.5]];

function completeChoose(st,i){
  st.selected=i;
  st.env.squash(st.choices[i].plate,.18,.28);
  st.api.result=i===st.answer?'win':'lose';
  st.api.why=st.env.T.complete.was[st.missing];
}
function completePress(st,x,y){
  const i=Math.round(x/st.gap+(st.n-1)/2);
  if(i>=0&&i<st.n&&Math.abs(y+4.55)<1.7)completeChoose(st,i);
}
function completeDigit(st,i){
  if(i<st.n)completeChoose(st,i);
}
function completeKey(st,k){
  if(k==='space'){if(st.selected>=0)completeChoose(st,st.selected);return;}
  if(k!=='left'&&k!=='right')return;
  const {n,selected}=st,left=k==='left';
  st.selected=selected<0?(left?n-1:0):(selected+(left?n-1:1))%n;
  st.env.sfx.tap();
}
function completeChoice(env,st,plate,item,i,shown,won){
  const active=i===shown;
  env.swap(plate,active&&(st.api.result||!env.touch.matches)?'plateOn':'plate');
  item.opacity=st.api.result&&!active?.35:1;
  item.turn=env.reduced()||won?0:(st.lv>=3?.7:.34)*Math.sin(st.age*3.4+i*2);
}
function completeFly(st,dt){
  const {env,choices,answer}=st;
  st.fly=env.reduced()?1:Math.min(1,st.fly+dt*4);
  const {x,item}=choices[answer];
  item.position.set(lerp(x,st.hole.x,st.fly),lerp(-4.55,st.hole.y,st.fly)+Math.sin(st.fly*Math.PI)*.9);
  st.shade.visible=st.fly<.8;
}
function completeUpdate(env,st,dt){
  if(!st.age)env.say(3.2,1.8,env.T.complete.munch);
  st.age+=dt;
  const won=st.api.result==='win',shown=st.api.result?st.answer:st.selected;
  if(!env.reduced()){
    st.thief.position.y=-.15+(won?Math.abs(Math.sin(st.age*9))*.4:0);
    st.thief.turn=won?.4*Math.sin(st.age*9):.12*Math.sin(st.age*3);
    if(!st.api.result)st.thief.scale.y=st.thief.userData.h*(1+.025*Math.sin(st.age*15));
  }
  st.pick.visible=shown>=0&&(!env.touch.matches||!!st.api.result);
  if(shown>=0)st.pick.position.x=st.choices[shown].x;
  st.choices.forEach(({plate,item},i)=>completeChoice(env,st,plate,item,i,shown,won));
  if(won)completeFly(st,dt);
}

export function makeComplete(env,lv){
  const {sfx,view,touch,reduced,swap,sparks,squash,say,greetingCard}=env;
  const api=challenge(env,env.T.complete.order,'pick',env.T.complete.hint,lv,7);
  api.taps=true;
  const n=lv>=2?4:3,gap=n===4?2.22:2.78,pw=n===4?2.14:2.72;
  const options=shuffle([0,1,2,3,4]).slice(0,n),answer=Math.floor(rnd(n)),missing=options[answer];
  const W=6.9,hole={x:-.75,y:2.42};
  const card=api.add('card',W,hole.x,2.4,1);
  card.image=greetingCard(env.T.complete.cards[missing],env.T.greet,Math.ceil(W*view.playUnit*view.ratio/120));
  card.scale.y=card.userData.h=W*88/120;
  const shade=api.add(SYMBOLS[missing][0],SYMBOLS[missing][1]*1.18,hole.x,hole.y,2);
  shade.turn=lv>=3?rnd(-.7,.7):0;
  silhouette(env,shade);
  const thief=api.add('cat',2.9,3,-.15,6);
  thief.shadow={y:-1.46,r:1.05};
  const choices=options.map((symbol,i)=>{
    const x=(i-(n-1)/2)*gap,[key,width]=SYMBOLS[symbol];
    return {x,plate:api.add('plate',pw,x,-4.55,1),item:api.add(key,n===4?width*.82:width,x,-4.55,7)};
  });
  const pick=api.add('pointer',.95,0,-6.5,3);
  pick.rotation.z=Math.PI/2;
  const st={env,api,lv,n,gap,choices,answer,missing,hole,shade,thief,pick,selected:-1,age:0,fly:0};
  api.yay=env.T.complete.yay;
  api.cue=pickCue(choices,answer,lv,.8,.35);
  api.press=(x,y)=>completePress(st,x,y);
  api.digit=i=>completeDigit(st,i);
  api.key=k=>completeKey(st,k);
  api.update=dt=>completeUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.complete.was[missing];return 'lose';};
  api.end=r=>{
    swap(thief,r==='win'?'catHappy':'catSad');
    if(r==='win')sparks(hole.x,hole.y,18);
    else squash(thief,-.16,.6);
  };
  api.update(0);
  return api;
}

function stampPending(st){
  return st.marks.filter(mark=>!mark.done).sort((a,b)=>Math.abs(a.slot-st.slot)-Math.abs(b.slot-st.slot))[0];
}
function stampPull(st,dir){
  const {env,cats}=st;
  const cat=cats[dir<0?0:1];
  st.last=dir;cat.pull=.26;
  env.squash(cat.arrow,.23,.24);env.squash(cat.m,.14,.26);
  if(Math.abs(st.slot+dir)>2){env.sfx.tap();env.squash(st.tag,-.06,.22);return;}
  st.slot+=dir;
  env.sfx.swipe();
}
function stampSlide(st,dt){
  const gap=st.slot*st.GAP-st.tag.position.x,step=(13+st.lv)*dt;
  st.tag.position.x+=clamp(gap,-step,step);
  st.lean=lerp(st.lean,clamp(gap*.22,-.3,.3),1-Math.exp(-16*dt));
}
function stampMarks(env,st){
  for(const mark of st.marks){
    if(mark.done&&mark.m.key==='slot'&&st.press<.62){
      env.swap(mark.m,'print');
      env.squash(mark.m,.25,.3);
      env.sparks(mark.m.position.x,st.PAPER,9,['#fc5849','#ffb12c','#fffdf2']);
      env.tone(150,.16,{to:60,vol:.4,type:'triangle'});
      if(st.marks.every(o=>o.m.key==='print'))st.api.result='win';
      else env.sfx.one();
    }
    mark.m.opacity=mark.m.key==='slot'&&!env.reduced()?.78+.22*Math.sin(st.age*8):1;
  }
}
function stampCats(env,st,dt){
  st.cats.forEach((cat,i)=>{
    cat.pull=Math.max(0,cat.pull-dt);
    if(st.api.result)return;
    env.swap(cat.m,cat.pull?'catUp':'cat');
    cat.m.position.x=(i?1:-1)*(2.7+(cat.pull&&!env.reduced()?.16:0));
  });
  if(st.api.result==='win'&&!env.reduced())st.cats.forEach(({m},i)=>{m.position.y=-3.5+Math.abs(Math.sin(st.age*9+i))*.36;});
}
function stampUpdate(env,st,dt){
  st.age+=dt;
  st.press=Math.max(0,st.press-dt*4.2);
  if(st.press<.45)stampSlide(st,dt);
  if(!st.api.result&&!st.press){
    const mark=st.marks.find(o=>!o.done&&Math.abs(o.m.position.x-st.tag.position.x)<.28);
    if(mark){mark.done=true;st.press=1;}
  }
  const down=st.press>.3?Math.sin(Math.min(1,(1-st.press)/.4)*Math.PI/2):st.press/.3;
  st.tag.position.y=st.REST-(st.press?1.62*down:0);
  st.tag.rotation.z=env.reduced()||st.press?0:st.lean+.03*Math.sin(st.age*4);
  st.tag.turn=env.reduced()?0:.16*Math.sin(st.age*2.6)+st.lean;
  stampMarks(env,st);
  st.rail.points=[[-30,4.62],[-12,4.62],[st.tag.position.x,st.tag.position.y+1.28],[12,4.62],[30,4.62]];
  stampCats(env,st,dt);
}
function stampEnd(env,st,r){
  st.cats.forEach(({m})=>{env.swap(m,r==='win'?'catHappy':'catSad');env.squash(m,r==='win'?.2:-.14,.5);});
  if(r==='win')env.sparks(0,.4,16);
}

export function makeStamp(env,lv){
  const {sfx,tone,reduced,swap,face,sparks,squash}=env;
  const api=challenge(env,env.T.stamp.order,'sides',env.T.stamp.hint,lv,7);
  api.duration=Math.max(5.8,7-.2*lv);
  api.goal=env.T.stamp.goal;
  api.yay=env.T.stamp.yay;
  api.taps=true;
  const GAP=1.62,REST=3.02,PAPER=-.02;
  const far=rnd(-1,1)<0?-2:2,routes=lv>=2?[[-1,1,far]]:[[-1,1],[-Math.sign(far),far]];
  const slots=routes[Math.floor(rnd(routes.length))];
  const rail=cord(env,0);
  api.group.add(rail);
  const sheet=api.add('sheet',8.5,0,PAPER,1);
  sheet.scale.y=sheet.userData.h=8.5*52/172;
  const marks=slots.map(slot=>({slot,done:false,m:api.add('slot',1.6,slot*GAP,PAPER,2)}));
  const tag=api.add('tag',1.62,0,REST,5);
  const cats=[-1,1].map(side=>{
    const m=api.add('cat',3,side*2.7,-3.5,6),arrow=api.add('arrow',1.9,side*2.7,-6.15,3);
    face(m,side);face(arrow,side);
    m.shadow={y:-4.84,r:1.08};
    return {m,arrow,pull:0};
  });
  const st={env,api,lv,GAP,REST,PAPER,rail,sheet,marks,tag,cats,slot:0,press:0,age:0,lean:0,last:1};
  api.cue=t=>{const mark=stampPending(st);return {x:(mark&&mark.slot<st.slot?-1:1)*2.7,y:-6.2,down:t%.7>.3};};
  api.press=x=>stampPull(st,x<0?-1:1);
  api.key=k=>stampPull(st,k==='left'?-1:k==='right'?1:st.last);
  api.update=dt=>stampUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.stamp.late;return 'lose';};
  api.end=r=>stampEnd(env,st,r);
  api.update(0);
  return api;
}

const POSES=['cat','catUp','catHatHappy'];

function photoPose(st,m,index,base){
  const key=st.poses[index];
  st.env.swap(m,key);
  m.position.y=base+(key==='catHatHappy'?m.userData.w*.079:0);
}
function photoTurn(st,i){
  st.selected=i;
  for(const cat of st.pairs.find(pair=>pair.includes(i))){
    st.state[cat]=(st.state[cat]+1)%st.P;
    st.hops[cat]=1;
    st.env.squash(st.cats[cat],.16,.28);
  }
  st.env.sfx.tap();
  if(st.state.every((index,cat)=>index===st.target[cat]))st.api.result='win';
}
function photoOverlay(st){
  const {api,state,target,toUi,ctx,blit,GAP}=st;
  if(api.result)return;
  state.forEach((index,i)=>{
    if(index!==target[i])return;
    const [px,py]=toUi((i-1)*2.06,1.98);
    blit(ctx,'star',px-5,py-5);
    const [cx,cy]=toUi((i-1)*GAP,-.15);
    blit(ctx,'star',cx-5,cy-5);
  });
}
function photoUpdate(env,st,dt){
  const {cats,hops,api,reduced,pairs,rope,poses,state,pick,touch,GAP,camera,flash}=st;
  st.age+=dt;
  cats.forEach((m,i)=>{
    hops[i]=Math.max(0,hops[i]-dt*5);
    photoPose(st,m,state[i],-1.75);
    if(reduced())return;
    m.position.y+=Math.sin(hops[i]*Math.PI)*.34+(api.result==='win'?Math.abs(Math.sin(st.age*9+i))*.3:0);
    m.turn=.1*Math.sin(st.age*2+i*2);
  });
  const pair=pairs.find(o=>o.length===2);
  if(pair){
    rope.points=pair.map(i=>[cats[i].position.x,cats[i].position.y-.5-(poses[state[i]]==='catHatHappy'?.22:0)]);
    rope.sag=.45;
  }
  pick.visible=!touch.matches&&!api.result;
  pick.position.x=(st.selected-1)*GAP;
  camera.opacity=api.result==='win'?1:.65;
  camera.turn=reduced()?0:.26*Math.sin(st.age*2.2);
  flash.power=Math.max(0,flash.power-dt*2.6);
  flash.visible=flash.power>0;
}
function photoEnd(env,st,r){
  if(r==='win'){
    if(!env.reduced())st.flash.power=.95;
    env.tone(2400,.05,{type:'square',vol:.12});env.tone(1500,.07,{type:'square',vol:.12,delay:.08});
    env.squash(st.camera,.2,.4);
    env.sparks(0,-4.7,16);
  }else env.squash(st.camera,-.16,.5);
}

export function makePhoto(env,lv){
  const {sfx,tone,ctx,touch,reduced,swap,sparks,squash,say,toUi,C,blit}=env;
  const tied=lv>=2,poses=lv===0?['cat','catHatHappy']:POSES,P=poses.length;
  const api=challenge(env,env.T.photo.order,'pose',tied?env.T.photo.tied:env.T.photo.hint,lv,7.5);
  api.goal=env.T.photo.goal;
  api.yay=env.T.photo.yay;
  api.taps=true;
  const GAP=2.95,pairs=tied?(Math.random()<.5?[[0,1],[2]]:[[0],[1,2]]):[[0],[1],[2]];
  const target=[0,1,2].map(()=>Math.floor(rnd(P)));
  if(target.every(pose=>pose===target[0]))target[Math.floor(rnd(3))]=(target[0]+1)%P;
  const state=target.slice();
  for(let left=lv<1?2:3,used=pairs.map(()=>0);left>0;){
    const i=Math.floor(rnd(pairs.length));
    if(used[i]===P-1)continue;
    used[i]++;left--;
    for(const cat of pairs[i])state[cat]=(state[cat]+P-1)%P;
  }
  const photo=api.add('photo',6.9,0,3.72,1);
  photo.scale.y=photo.userData.h=6.9*78/128;
  const st={env,api,lv,ctx,blit,toUi,pairs,poses,P,target,state,touch,reduced,GAP,selected:1,age:0,hops:[0,0,0]};
  target.forEach((index,i)=>{const m=api.add('cat',1.92,(i-1)*2.06,0,2);photoPose(st,m,index,3.7);});
  const ground=api.add('ground',12,0,-3.16,1);
  ground.scale.y=ground.userData.h=.75;
  const rope=cord(env,7);
  rope.visible=tied;
  api.group.add(rope);
  st.rope=rope;
  st.cats=state.map((index,i)=>{
    const m=api.add('cat',2.85,(i-1)*GAP,0,6);
    m.shadow={y:-3.08,r:1.02};
    return m;
  });
  const camera=api.add('camera',1.65,0,-6.25,4);
  camera.opacity=.65;
  camera.shadow={y:-7.05,r:.7};
  const pick=api.add('pointer',.85,0,-4.05,5);
  pick.rotation.z=Math.PI/2;
  const flash={order:30,visible:false,power:0,paint(g){g.globalAlpha=this.power;g.fillStyle='#fffdf2';g.fillRect(-30,-30,60,60);}};
  api.group.add(flash);
  st.camera=camera;st.pick=pick;st.flash=flash;
  api.cue=t=>{
    const wrong=state.findIndex((index,i)=>index!==target[i]);
    return {x:(Math.max(0,wrong)-1)*GAP,y:-1.9,down:t%.7>.3};
  };
  api.press=(x,y)=>{
    if(y<1.4&&y>-4.6){photoTurn(st,clamp(Math.round(x/GAP)+1,0,2));return;}
    if(y<=-4.6){squash(camera,.12,.25);sfx.tap();say(0,-4.9,env.T.photo.tapCats,C.goldL);}
  };
  api.digit=i=>{if(i<3)photoTurn(st,i);};
  api.key=k=>{
    if(k==='left'||k==='right'){st.selected=(st.selected+(k==='left'?2:1))%3;sfx.tap();}
    else photoTurn(st,st.selected);
  };
  api.overlay=()=>photoOverlay(st);
  api.update=dt=>photoUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.photo.late;return 'lose';};
  api.end=r=>photoEnd(env,st,r);
  api.update(0);
  return api;
}

function linkReach(st){return Math.max(1.4,26/st.view.playUnit);}
function linkNear(st,x,y){return st.nodes.findIndex(o=>Math.hypot(o.x-x,o.y-y)<linkReach(st));}
function linkLink(st,i){
  if(i!==st.done||st.api.result)return false;
  st.done++;st.pluck=1;
  const {x,y,m}=st.nodes[i];
  st.env.squash(m,.22,.34);
  st.env.sparks(x,y,8);
  st.env.tone(520+st.done*130,.22,{to:700+st.done*150,type:'triangle',vol:.24});
  if(st.done===st.count)st.api.result='win';
  return true;
}
function linkAttempt(st,i){
  if(i<0||i>=st.count||i<st.done||linkLink(st,i))return;
  const o=st.nodes[i],{env}=st;
  env.squash(o.m,-.18,.3);
  env.say(o.x,o.y+1.1,env.T.link.wrong,env.C.hotL);
  env.sfx.tap();
}
function linkSweep(st,x,y){
  if(!st.from)st.from=[x,y];
  const [x0,y0]=st.from,dx=x-x0,dy=y-y0,length=dx*dx+dy*dy;
  while(st.done<st.count){
    const o=st.nodes[st.done],k=length?clamp(((o.x-x0)*dx+(o.y-y0)*dy)/length,0,1):1;
    if(Math.hypot(o.x-x0-k*dx,o.y-y0-k*dy)>=linkReach(st))break;
    linkLink(st,st.done);
  }
  st.from=[x,y];
}
function linkKey(st,k){
  const {count,order,aim,api}=st;
  if(k==='space'||k==='right'&&aim===st.done){
    if(st.aim<0)st.aim=order[0];
    linkAttempt(st,st.aim);
    return;
  }
  const step=k==='left'||k==='down'?-1:1,at=order.indexOf(st.aim);
  st.aim=order[at<0?(step>0?0:count-1):(at+step+count)%count];
  st.env.sfx.tap();
}
function linkUpdate(env,st,dt){
  const {input,reduced,swap,yarn,loose,nodes,pick,touch,api}=st;
  st.age+=dt;
  if(input.stamp!==st.stamp){
    st.stamp=input.stamp;
    const over=input.type==='mouse'?linkNear(st,input.x,input.y):-1;
    if(over>=0)st.aim=over;
  }
  const held=input.held&&!!st.from;
  if(!input.held)st.from=null;
  st.pluck=Math.max(0,st.pluck-dt*3.4);
  yarn.points=nodes.slice(0,st.done).map(o=>[o.x,o.y]);
  yarn.sag=reduced()?0:st.pluck*.5*Math.cos(st.pluck*16);
  loose.visible=held&&st.done>0&&st.done<st.count&&!api.result;
  if(loose.visible){
    const o=nodes[st.done-1];
    loose.points=[[o.x,o.y],[input.x,input.y]];
    loose.sag=.35;
  }
  nodes.forEach(({x,y,m,badge},i)=>{
    const next=i===st.done&&!api.result;
    swap(badge,(i<st.done?'badgeOk':next?'badgeOn':'badge')+(i+1));
    const size=badge.userData.w*(next&&!reduced()?1.1+.14*Math.sin(st.age*9):1);
    badge.scale.set(size,size);
    if(reduced())return;
    m.turn=.3*Math.sin(st.age*2.2+i*1.7);
    m.position.y=y+(api.result==='win'?Math.abs(Math.sin(st.age*9+i))*.3:0);
  });
  pick.visible=!touch.matches&&!api.result&&st.aim>=0&&!input.held;
  if(st.aim>=0)pick.position.set(nodes[st.aim].x,nodes[st.aim].y-1.9);
}
function linkEnd(env,st,r){
  const cat=st.nodes.find(o=>o.m.key==='catHat').m;
  env.swap(cat,r==='win'?'catHatHappy':'catHatSad');
  if(r==='win')st.nodes.forEach(o=>env.sparks(o.x,o.y,6));
  else env.squash(cat,-.16,.6);
}

export function makeLink(env,lv){
  const {sfx,tone,view,input,touch,reduced,swap,sparks,squash,say,C}=env;
  const count=lv>=2?4:3;
  const api=challenge(env,env.T.link.order,count>3?'link4':'link',env.T.link.hint(count),lv,7);
  api.yay=env.T.link.yay;
  const anchors=shuffle([[-2.4,3.15],[2.75,3.05],[.1,-.75],[-2.4,-4.7],[2.75,-4.8]]).slice(0,count);
  const looks=shuffle([['bell',1.95],['heart',1.85],['yarn',1.85],['gift',2.15],['fir',2]]).slice(0,count-1);
  looks.splice(Math.floor(rnd(count)),0,['catHat',2.55]);
  const yarn=cord(env,2),loose=cord(env,1);
  api.group.add(yarn);api.group.add(loose);
  const nodes=looks.map(([key,width],i)=>{
    const x=anchors[i][0]+rnd(-.3,.3),y=anchors[i][1]+rnd(-.3,.3);
    const m=api.add(key,width,x,y,4);
    m.shadow={y:y-width*(key==='fir'?.78:.53),r:width*.4};
    return {x,y,m,badge:api.add('badge'+(i+1),1.14,x-.98,y+.92,6)};
  });
  const pick=api.add('pointer',.85,0,0,7);
  pick.rotation.z=Math.PI/2;
  const order=nodes.map((_,i)=>i).sort((a,b)=>nodes[a].x-nodes[b].x);
  const st={env,api,lv,count,view,nodes,order,yarn,loose,pick,input,swap,touch,reduced,
    done:0,aim:-1,age:0,pluck:0,from:null,stamp:input.stamp};
  api.cue=t=>{
    const speed=t*1.5%(count+.4),i=Math.min(count-1,Math.floor(speed)),next=nodes[Math.min(count-1,i+1)];
    const k=clamp((speed-i)*1.25,0,1);
    return {x:lerp(nodes[i].x,next.x,k),y:lerp(nodes[i].y,next.y,k)-.2,down:speed<count-.6};
  };
  api.press=(x,y)=>{st.from=[x,y];linkAttempt(st,linkNear(st,x,y));};
  api.drag=(x,y)=>linkSweep(st,x,y);
  api.digit=i=>linkAttempt(st,i);
  api.key=k=>linkKey(st,k);
  api.update=dt=>linkUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.link.late;return 'lose';};
  api.end=r=>linkEnd(env,st,r);
  api.update(0);
  return api;
}

export const createMicrogames=env=>[makeCatch,makeBalance,makeYarn,makeFind,makeAlign,makeWind,makeGuess,makeDecorate,makeComplete,makeStamp,makePhoto,makeLink,makeShake,makeRoll,makeBlow,makeHold,makeStopclock,makeClap,makeShhh,makeStretch,makePour,makeThief,makeUnwrap,makeEveryone].map(make=>lv=>make(env,lv));
