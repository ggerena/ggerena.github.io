import {rnd,clamp,lerp,TAU,shuffle,challenge,silhouette,cord} from './microgames-kit.mjs?v=1';
import {makeShake,makeRoll,makeBlow} from './microgames-lab.mjs?v=2';
import {makeHold} from './microgames-hold.mjs?v=1';
import {makeStopclock} from './microgames-stopclock.mjs?v=1';
import {makeClap} from './microgames-clap.mjs?v=1';

function advanceEntry(env,e,prev,dt){
  const {sfx}=env;
  if(e.state==='idle'){
    if(prev&&(prev.gift.position.y<0||prev.caught)){e.state='in';e.t=0;e.gift.visible=true;e.paw.visible=true;e.paw.position.y=8.8;}
  }else if(e.state==='wait'){
    e.t-=dt;if(e.t<=0){e.state='tap';e.t=0;}
  }else if(e.state==='in'){
    e.t+=dt;e.paw.position.y=lerp(8.8,7.1,Math.min(1,e.t/0.28));
    if(e.t>=0.28){e.state='tap';e.t=0;}
  }else if(e.state==='tap'){
    e.t+=dt;e.paw.position.y=7.1-0.55*Math.sin(Math.min(1,e.t/0.3)*Math.PI);
    if(e.t>=0.15){e.state='fall';e.pawOut=true;e.fall=0;sfx.swipe();if(e.coal){e.coal.visible=true;e.coal.position.set(e.coal.position.x,6.4+rnd(0.4,2.4),0);e.coalOn=true;}}
  }
  if(e.pawOut){e.paw.position.y+=7*dt;if(e.paw.position.y>9)e.paw.visible=false;}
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

export function makeCatch(env,lv){
  const {view,app,input,keys,reduced,speedMul,group,sprite,swap,sparks,soot,squash}=env;
  const sp=speedMul(lv),g=group(),api={result:null};
  const FLOOR=-6.55,CATCH=-4.5;
  const ground=sprite('ground',12,0.75,1);ground.position.set(0,-7.2,0);g.add(ground);
  const cat=sprite('catHat',3,3,6);cat.position.set(0,-5.7,0);g.add(cat);
  cat.shadow={y:-7.16,r:1.02};
  const count=lv>=2?2:1,entries=[];
  for(let i=0;i<count;i++){
    const mini=lv>=1&&Math.random()<0.4,size=mini?0.85:1.25;
    const e={mini,size,x:rnd(-2.7,2.7),state:i===0?'wait':'idle',t:i===0?0.5:0,fall:0,caught:false,checked:false,coal:null,coalChecked:false,coalOn:false,pawOut:false};
    const clearance=mini?2.25:1.5;
    if(i===0&&Math.abs(e.x)<clearance)e.x=Math.sign(e.x||1)*rnd(clearance,2.7);
    e.gift=sprite(i%2?'gift2':'gift',size,size,7);e.gift.position.set(e.x,4.8,0);e.gift.visible=i===0;e.gift.turn=-.38;e.gift.shadow={y:-7.12,r:size*.52};g.add(e.gift);
    e.paw=sprite('pawTop',1.52,3.45,9);e.paw.position.set(e.x,i===0?7.1:9,0);e.paw.visible=i===0;g.add(e.paw);
    if(lv>=1&&Math.random()<0.85){
      let cx,tries=0;
      do{cx=rnd(-3.6,3.6);tries++;}while(Math.abs(cx-e.x)<2.6&&tries<40);
      e.coal=sprite('coal',1,1,7);e.coal.position.set(cx,9,0);e.coal.visible=false;e.coal.shadow={y:-7.12,r:.44};g.add(e.coal);
    }
    entries.push(e);
  }
  let tx=0,lastPx=null,lastStamp=input.stamp,lastDown=input.downId,age=0;
  function control(dt){
    if(input.downId!==lastDown){lastDown=input.downId;lastPx=input.x;}
    if(input.stamp!==lastStamp){
      lastStamp=input.stamp;
      if(input.type==='mouse'){tx=input.x;lastPx=input.x;}
      else if(input.held){if(lastPx!==null)tx+=(input.x-lastPx)*1.3*9*view.playUnit/app.clientWidth;lastPx=input.x;}else lastPx=null;
    }
    tx+=((keys.right?1:0)-(keys.left?1:0))*11*dt;
    tx=clamp(tx,-3.75,3.75);
  }
  function stepEntry(e,i,dt){
    const round={api,cat,entries,sp,age,FLOOR,CATCH};
    advanceEntry(env,e,entries[i-1],dt);
    if(e.state==='fall'&&!e.caught)fallGift(env,round,e,i,dt);
    if(e.coalOn)fallCoal(env,round,e,dt);
  }
  api.group=g;api.order=env.T.catch.order;api.icon='swipe';api.hint=env.T.catch.hint;
  api.cue=t=>({x:2.3*Math.sin(t*4),y:-5.9});
  api.update=dt=>{
    age+=dt;
    if(!api.result)control(dt);
    if(!reduced()){
      const target=api.result==='win' ? .47*Math.sin(age*9) : clamp((cat.position.x-tx)*1.6,-.55,.55);
      cat.turn=lerp(cat.turn,target,1-Math.exp(-12*dt));
    }
    cat.position.x+=clamp(tx-cat.position.x,-24*dt,24*dt);
    entries.forEach((e,i)=>stepEntry(e,i,dt));
    if(!api.result&&entries.every(e=>e.caught))api.result='win';
    if(api.boxed){
      api.boxed.t+=dt;
      const k=Math.min(1,api.boxed.t/0.18),hop=Math.max(0,Math.sin(api.boxed.t*7))*.18*(api.boxed.t>0.35?1:0);
      const sz=lerp(.6,2.05,k);
      cat.position.y=lerp(-5.7,-5.3,k);
      api.boxed.gift.scale.set(sz,sz,1);
      api.boxed.gift.position.set(cat.position.x,-7.05+sz*.5-.55+hop,0);
    }else if(api.result==='win'&&!reduced())cat.position.y=-5.7+Math.abs(Math.sin(age*9))*.36;
  };
  api.onTimeout=()=>'lose';
  api.end=r=>{
    if(r==='win'){
      swap(cat,'catHatHappy');sparks(cat.position.x,-4.2,16);
      const e=entries.find(o=>o.caught);
      if(e&&!reduced()){
        e.gift.visible=true;e.gift.scale.set(.6,.6,1);e.gift.rotation.z=0;e.gift.turn=-.2;e.gift.shadow={y:-7.14,r:1.25};
        api.boxed={gift:e.gift,t:0};
      }else squash(cat,0.28,0.5);
    }
    else{
      swap(cat,'catHatSad');
      if(api.soot){soot(cat.position.x,-4.6);squash(cat,-0.2,0.7);}
      else squash(cat,-0.18,0.7);
    }
  };
  return api;
}

function placeCats(env,cats,act,age,dt){
  const {reduced}=env;
  cats.forEach(c=>{
    const base=c.side*2.95;
    if(c.mode==='in'){c.t=Math.min(1,c.t+dt/0.25);c.m.position.x=lerp(c.side*6.6,base,c.t);c.m.position.y=-0.7;if(c.t>=1)c.mode='stay';}
    else if(c.mode==='stay'){
      c.nudge=Math.max(0,c.nudge-dt);
      let off=0;
      if(act&&act.cat===c&&act.phase==='wind'&&!reduced())off=c.side*(0.12+0.05*Math.sin(age*18));
      if(c.nudge>0)off=-c.side*0.35;
      c.m.position.x=base+off;c.m.position.y=-0.7;
    }else if(c.mode==='hop'){
      c.t=Math.min(1,c.t+dt/0.5);c.m.position.x=lerp(base,c.side*6.8,c.t);c.m.position.y=-0.7+Math.sin(c.t*Math.PI)*1.4;
      if(c.t>=1){c.mode='hidden';c.m.visible=false;}
    }else if(c.mode==='leave'){
      c.t=Math.min(1,c.t+dt/0.3);c.m.position.x=lerp(base,c.side*6.6,c.t);
      if(c.t>=1){c.mode='hidden';c.m.visible=false;}
    }
  });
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

export function makeBalance(env,lv){
  const {S,sfx,sense,input,keys,reduced,speedMul,group,sprite,swap,face,sparks,squash,say,C}=env;
  const sp=speedMul(lv),g=group(),api={result:null,duration:Math.max(5,6-.15*lv)};
  const L=1.6,TH=2.6,THH=4.55,LIMIT=50*Math.PI/180,G=3.2,DAMP=.28;
  const DANGER=.45;
  let helped=false,misses=0,flash=0;
  const pivot=group();pivot.position.set(0,4.6,0);g.add(pivot);
  const limits=[-1,1].map(side=>{const w=group();w.order=-1;w.position.set(0,4.6);w.rotation.z=side*LIMIT;const m=sprite('limit',.25,6.4,2);m.position.y=-3.2;w.add(m);g.add(w);return {m,side};});
  const twine=sprite('twine',0.2,L+0.1,3);twine.position.y=-L/2;pivot.add(twine);
  const tag=sprite('tag',TH,THH,4);tag.position.y=-L-(THH/2-0.416);pivot.add(tag);
  const cats=[-1,1].map(side=>{
    const m=sprite('cat',3.55,3.55,6);face(m,-side);m.turn=-.29;m.shadow={y:-2.29,r:1.1};m.position.set(side*6.6,-0.7,0);m.visible=false;g.add(m);
    return {m,side,mode:'hidden',t:0,nudge:0};
  });
  let th=rnd(-0.06,0.06),om=0,sched=0.28,act=null,age=0,lastDown=input.downId,lastL=keys.edgeL,lastR=keys.edgeR,holdT=Infinity,fallDir=0;
  const catByDir=s=>cats[s<0?0:1];
  function showCat(c,key){swap(c.m,key);}
  function enter(c,key){c.mode='in';c.t=0;c.m.visible=true;swap(c.m,key);}
  function scare(s){
    const c=catByDir(s);
    c.mode='hop';c.t=0;swap(c.m,'catSad');
    helped=true;misses=0;sfx.scare();om=om*.42-s*.30;
    sparks(s*2.4,-0.2,14);
    say(s*2.6,1.5,env.T.balance.shoo);
    act=null;sched=lv>=2?rnd(0.45,0.75):rnd(0.7,1.1);
  }
  function tap(s){
    if(act&&act.cat.side===s&&(act.phase==='in'||act.phase==='wind')){scare(s);return;}
    if(th*s>.12){helped=true;om=om*.5-s*.52;sfx.tap();squash(tag,.05,.25);sparks(s*1.4,-.4,5);}
  }
  function spawn(){
    const side=Math.abs(th)>0.1?(th>0?1:-1):(Math.random()<0.5?-1:1);
    const feint=lv>=1&&Math.random()<0.35;
    const c=catByDir(side);
    act={cat:c,side,phase:'in',t:0,feint,wind:.95/Math.min(1.35,sp)};
    enter(c,'cat');
  }
  api.group=g;api.order=env.T.balance.order;api.icon='sides';
  api.hint=env.T.balance.hint;
  api.goal=env.T.balance.goal;
  api.yay=env.T.balance.yay;
  api.overlay=t=>{
    if(!api.result)drawBalanceAlert(env,t,act,th,DANGER);
  };
  api.update=dt=>{
    age+=dt;
    if(!api.result){
      const taps=[];
      if(input.downId!==lastDown){lastDown=input.downId;taps.push(input.x<0?-1:1);holdT=0.4;}
      else if(input.held){holdT-=dt;if(holdT<=0){holdT=0.35;taps.push(input.x<0?-1:1);}}
      if(keys.edgeL!==lastL){lastL=keys.edgeL;taps.push(-1);}
      if(keys.edgeR!==lastR){lastR=keys.edgeR;taps.push(1);}
      taps.forEach(tap);
      sched-=dt;
      if(!act&&sched<=0)spawn();
      if(act){
        act.t+=dt;
        if(act.phase==='in'&&act.t>=0.25){act.phase='wind';act.t=0;showCat(act.cat,'catUp');}
        else if(act.phase==='wind'&&act.t>=act.wind){
          if(act.feint){
            act.cat.mode='leave';act.cat.t=0;
            const other=catByDir(-act.side);
            act={cat:other,side:-act.side,phase:'in',t:0,feint:false,wind:0.3};
            enter(other,'cat');
          }else{
            act.phase='hit';act.t=0;showCat(act.cat,'catHit');act.cat.nudge=0.22;
            om=act.side*(misses++?2.1:1.22);sfx.swipe();
            S.jolt=.3;flash=.35;sense.buzz(45);say(act.side*1.2,.9,env.T.balance.whack,C.hotL);sparks(act.side*1.25,-.3,12,[C.hot,C.gold,'#fffdf2']);
          }
        }else if(act.phase==='hit'&&act.t>=0.22){
          act.cat.mode='leave';act.cat.t=0;act=null;sched=rnd(0.5,0.9)/Math.min(1.4,sp);
        }
      }
      const h=dt/2;
      for(let i=0;i<2;i++){om+=(-G*Math.sin(th)-DAMP*om)*h;om=clamp(om,-6,6);th+=om*h;}
      if(Math.abs(th)>LIMIT){api.result='lose';api.why=env.T.balance.fell;fallDir=th>0?1:-1;}
    }else if(api.result==='lose'){
      th=clamp(th+fallDir*dt*2.2,-1.5,1.5);
    }else{
      const h=dt/2;
      for(let i=0;i<2;i++){om+=(-G*Math.sin(th)-DAMP*om*3)*h;th+=om*h;}
    }
    placeCats(env,cats,act,age,dt);
    const shake=(Math.abs(th)>0.52&&!api.result&&!reduced())?Math.sin(age*70)*0.025:0;
    pivot.rotation.z=th+shake;
    if(!reduced())tag.turn=.20*Math.sin(age*2.4)+th*.33;
    flash=Math.max(0,flash-dt);
    limits.forEach(({m,side})=>{
      const hot=th*side>DANGER||flash>0||api.result==='lose'&&fallDir===side;
      swap(m,hot?'limitHot':'limit');
      m.scale.x=hot?.42:.25;
      m.opacity=hot&&!reduced()?.7+.3*Math.sin(age*16):.9;
    });
  };
  api.onTimeout=()=>{
    if(!helped){fallDir=th<0?-1:1;api.why=env.T.balance.idle;}
    return helped?'win':'lose';
  };
  api.end=r=>{
    if(r==='win'){
      cats.forEach(c=>{if(c.mode!=='hidden'){c.mode='leave';c.t=0;}});
      sparks(0,0.8,18);squash(tag,0.06,0.5);
    }else{
      cats.forEach(c=>{c.mode='in';c.t=0;c.m.visible=true;swap(c.m,'catHappy');});
    }
  };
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
  let age=0,grab=false,isAwake=false,wake=0,exitCue=0,zzzT=0,lastDown=input.downId,bounceT=0,dir=1,moving=false,land=0,hop=0;
  const catPos=()=>isAwake?awake.position:sleeper.position;
  function nearNose(){
    const c=catPos();
    return Math.hypot(yarn.position.x-c.x,(yarn.position.y-c.y)*.62)<3.9;
  }
  api.group=g;api.order=env.T.yarn.order;api.icon='drag';
  api.hint=env.T.yarn.hint;
  api.goal=env.T.yarn.goal;
  api.yay=env.T.yarn.yay;
  api.overlay=t=>{
    if(api.result)return;
    const scene={yarn,cat:catPos(),dir,side,zones,grab,GROUND,exitCue};
    if(isAwake)drawYarnExit(env,t,scene);else drawYarnLure(env,t,scene);
  };
  api.update=dt=>{
    age+=dt;
    exitCue=Math.max(0,exitCue-dt);
    if(!api.result){
      const dy=Math.hypot(input.x-yarn.position.x,input.y-yarn.position.y);
      if(input.held&&dy<1.9)grab=true;
      if(!input.held)grab=false;
      if(input.downId!==lastDown){
        lastDown=input.downId;
        const c=catPos();
        if(dy>=1.9&&Math.abs(input.x-c.x)<1.3&&Math.abs(input.y-c.y)<1.2){zzzT=1.1;sfx.growl();squash(isAwake?awake:sleeper,0.2,0.4);}
      }
      const px=yarn.position.x,py=yarn.position.y;
      if(grab){const k=1-Math.exp(-26*dt);yarn.position.x=lerp(px,input.x,k);yarn.position.y=lerp(py,input.y,k);bounceT=9;}
      const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.up?1:0)-(keys.down?1:0);
      if(kx||ky){yarn.position.x+=kx*6.5*dt;yarn.position.y+=ky*6.5*dt;bounceT=9;}
      yarn.position.x=clamp(yarn.position.x,-4.2,4.2);
      if(bounceT<0.9){bounceT+=dt;const t=Math.min(1,bounceT/0.9);yarn.position.y=-5.6+Math.abs(Math.sin(t*Math.PI*3))*(1-t)*1.6;}
      yarn.position.y=clamp(yarn.position.y,-7.2,4);
      if(!reduced()){
        yarn.rotation.z-=(yarn.position.x-px)/.65;
        yarn.turn+=(yarn.position.y-py)*.94+(yarn.position.x-px)*.47;
        box.turn=.105*Math.sin(age*1.55);
      }
      yarn.shadow.y=Math.min(-6.25,yarn.position.y-.65);
      const c=catPos();
      if(!isAwake){
        const d=Math.hypot(yarn.position.x-c.x,yarn.position.y-c.y);
        if(d<3.5)wake+=dt;else wake=Math.max(0,wake-dt*0.5);
        if(!reduced())sleeper.position.y=LID+.99+Math.sin(age*2)*0.025;
        if(wake>=wakeNeed){isAwake=true;exitCue=YARN_EXIT_CUE;zones.forEach(z=>z.visible=true);S.cue=false;setHint(env.T.yarn.lead);say(c.x,c.y+1.9,env.T.yarn.meow);sleeper.visible=false;awake.visible=true;awake.position.set(sleeper.position.x,LID+1.16,0);sfx.meow();squash(awake,0.2,0.4);}
      }else{
        moving=false;
        if(nearNose()){
          const ddx=yarn.position.x-awake.position.x,step=4.4*sp*dt;
          if(Math.abs(ddx)>0.15){awake.position.x+=clamp(ddx,-step,step);moving=true;dir=Math.sign(ddx);}
        }else{
          const f=Math.sign(yarn.position.x-awake.position.x);if(f)dir=f;
        }
        if(!reduced())awake.turn=lerp(awake.turn,-dir*.55,1-Math.exp(-9*dt));
        const onBox=Math.abs(awake.position.x-gx)<1.85,ty=onBox?LID+1.16:GROUND+1.16;
        awake.shadow.y=onBox?LID:GROUND;
        awake.position.y=lerp(awake.position.y,ty,1-Math.exp(-14*dt))+(moving&&!reduced()?Math.abs(Math.sin(age*14))*0.02:0);
        const exit=yarnExit(lv,awake.position.x-gx,zoneSide);
        if(exit){
          if(lv>=2&&exit!==zoneSide){api.why=env.T.yarn.wrong;api.result='lose';}
          else{api.result='win';land=exit;}
        }
      }
    }
    const c=catPos();
    if(zzzT>0)zzzT-=dt;
    zzz.visible=!isAwake||zzzT>0;
    zzz.position.set(c.x+0.95,c.y+1.45+(reduced()?0:Math.sin(age*3)*0.08),0);
    if(api.result==='win'){
      hop=Math.min(1,hop+dt*3.4);
      const from=gx+land*EXIT,to=gx+land*3.05;
      awake.position.x=clamp(lerp(from,to,hop),-3.9,3.9);
      awake.position.y=lerp(LID,GROUND,hop*hop)+1.16+Math.sin(hop*Math.PI)*.7+(hop===1&&!reduced()?Math.abs(Math.sin(age*9))*.16:0);
      awake.shadow.y=GROUND;
      const winZone=zones.find(z=>Math.sign(z.position.x-gx)===land);
      if(winZone)winZone.position.x=awake.position.x;
    }else if(isAwake&&!reduced())zones.forEach(z=>{if(z.visible)z.opacity=.72+.28*Math.sin(age*8);});
  };
  api.onTimeout=()=>{api.why=isAwake?env.T.yarn.late:env.T.yarn.asleep;return 'lose';};
  api.end=r=>{
    zones.forEach(z=>z.visible=r==='win');
    if(r==='win'){swap(awake,'catHappy');sparks(awake.position.x,awake.position.y+1,16);squash(awake,0.28,0.5);}
    else if(isAwake){swap(awake,'catSad');squash(awake,-0.18,0.7);}
    else squash(sleeper,-0.1,0.6);
  };
  return api;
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
  let offset=lv===0?(Math.random()<.5?1:-1)*1.45:rnd(2.3,TAU-2.3),found=0;
  let lastX=null,centered=0,age=0;
  function place(){
    const a=fir.turn+offset,depth=Math.cos(a);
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
  function catchBell(){
    sparks(bell.position.x,bell.position.y,10);
    if(++found>=count){api.result='win';return;}
    sfx.one();
    offset+=Math.PI+rnd(-.6,.6);
    centered=0;
    place();
  }
  place();
  api.press=(x,y)=>{
    lastX=x;
    if(bell.visible&&Math.hypot(x-bell.position.x,y-bell.position.y)<1){catchBell();return;}
    fir.turn+=.32;sfx.tap();place();
  };
  api.key=k=>{
    if(k==='left'||k==='right'||k==='space')fir.turn+=k==='left' ? .18 : -.18;
  };
  api.drag=x=>{
    if(lastX===null){lastX=x;return;}
    fir.turn-=(x-lastX)*.87;
    lastX=x;
    place();
  };
  api.update=dt=>{
    if(api.result)return;
    age+=dt;
    fir.turn+=(Number(keys.left)-Number(keys.right||keys.space))*3.3*dt;
    const depth=place();
    centered=depth>.925?centered+dt:0;
    if(centered>.13)catchBell();
  };
  return api;
}

export function makeAlign(env,lv){
  const {sfx,reduced,speedMul,face,sparks,squash}=env;
  const api=challenge(env,env.T.align.order,'sides',env.T.align.hint,lv,7);
  const steps=lv===0?4:8,step=TAU/steps,rounds=lv>=2?2:1;
  let target=Math.floor(rnd(steps)),done=0;
  let pose=target+Math.floor(rnd(1,steps));
  api.cue=t=>{
    const delta=((target-pose)%steps+steps)%steps;
    const dir=delta<=steps/2?1:-1;
    return {x:dir*3.36,y:-4.1,down:t%.7>.3};
  };
  api.taps=true;
  const shade=api.add('catUp',4.3,0,1.32);
  shade.turn=target*step;
  silhouette(env,shade);
  const cat=api.add('catUp',4.3,0,-3.64,5);
  cat.shadow={y:-5.48,r:1.48};
  cat.turn=pose*step;
  for(const side of [-1,1]){
    const arrow=api.add('arrow',1.92,side*3.36,-3.87);
    face(arrow,side);
  }
  function spin(dir){
    squash(api.group.children.find(m=>m.key==='arrow'&&m.userData.sg===dir),.23,.24);
    pose+=dir;
    sfx.tap();
  }
  api.press=x=>spin(x<0?-1:1);
  api.key=k=>spin(k==='left'||k==='down'?-1:1);
  api.update=dt=>{
    if(api.result){
      if(api.result==='win'&&!reduced()){
        cat.position.y=lerp(cat.position.y,shade.position.y,1-Math.exp(-12*dt));
        cat.shadow=null;
      }
      return;
    }
    const diff=pose*step-cat.turn;
    const speed=6*speedMul(lv)*dt;
    cat.turn+=reduced()?diff:clamp(diff,-speed,speed);
    if((pose-target)%steps===0&&Math.abs(cat.turn-pose*step)<.01){
      if(++done>=rounds){api.result='win';return;}
      sparks(0,1.32,10);sfx.one();
      target=(target+Math.floor(rnd(2,steps-1)))%steps;
      shade.turn=target*step;
      silhouette(env,shade);
    }
  };
  return api;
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
  let prev=null,turn=0,wind=0,caught=0,age=0;
  function trace(x,y){
    const dy=y-swirl.position.y,r=Math.hypot(x,dy);
    if(r<.43||r>4.6){prev=null;return;}
    const a=Math.atan2(dy,x);
    if(prev!==null){
      const d=Math.atan2(Math.sin(a-prev),Math.cos(a-prev));
      if(Math.abs(d)<1.4)turn+=d;
    }
    prev=a;
  }
  api.press=(x,y)=>{prev=null;trace(x,y);if(prev!==null)squash(swirl,.08,.25);};
  api.drag=trace;
  api.update=dt=>{
    if(api.result)return;
    age+=dt;
    if(keys.left||keys.right||keys.up||keys.down||keys.space){
      turn+=(turn<0?-1:1)*5.4*dt;
    }
    wind=Math.min(1,Math.max(wind,Math.abs(turn)/needed));
    const count=Math.floor(wind*flakes.length);
    if(count>caught){
      tone(435+count*70,.29,{to:790+count*70,type:'triangle'});
      sparks(0,.42,4);
      caught=count;
    }
    tag.turn=reduced()?0:Math.sin(age*3)*(.12+.24*wind);
    swirl.rotation.z=reduced()?0:turn*.55;
    flakes.forEach((m,i)=>{
      const t=clamp((wind*total-i+2)/3,0,1);
      const a=i*TAU/total+(reduced()?0:turn);
      const r=2.64*(1-t);
      m.position.set(Math.cos(a)*r,lerp(-3.87,.35,t)+Math.sin(a)*r*.89);
      m.turn=reduced()?0:a*.72;
      m.rotation.z=reduced()?0:Math.sin(a)*.43;
      m.visible=i>=count;
    });
    if(count===total)api.result='win';
  };
  api.update(0);
  return api;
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
  let heard=false,selected=-1,shake=0,age=0;
  function hint(){
    setHint(env.T.guess.clues[soundIdx]+' '+(selected>=0?instruction(env.T.guess.what,env.T.guess.asks[choices[selected].kind]):env.T.guess.what));
  }
  function listen(){
    if(shake>0)return;
    heard=true;shake=.55;
    hint();
    if(soundIdx===0)meowSound(435,.52,.23);
    if(soundIdx===1)for(const delay of [0,.21]){
      tone(1520,.58,{vol:.19,delay});
      tone(3100,.33,{vol:.09,delay});
    }
    if(soundIdx===2)for(let i=0;i<3;i++){
      tone(330-40*i,.2,{delay:i*.18,to:86,vol:.35-i*.07,type:'triangle'});
    }
  }
  api.begin=()=>{listen();};
  api.cue=pickCue(choices,answer,lv,.7,.3);
  api.overlay=()=>{
    if(!heard||api.result)return;
    const text=env.T.guess.clues[soundIdx];
    const [gx,gy]=toUi(0,2.55);
    const w=Math.min(view.page.w-16,Math.ceil(measure(ctx,text,15))+18);
    box(ctx,Math.round(gx-w/2),Math.round(gy-14),w,24,SKIN.cream,{drop:3,line:2});
    label(ctx,text,gx,gy+3,15,C.ink,{max:w-10});
  };
  function choose(i){
    selected=i;
    squash(choices[i].plate,.18,.28);
    api.result=i===answer?'win':'lose';
    api.yay=api.why=env.T.guess.was[soundIdx];
    squash(choices[answer].item,.22,.5);
  }
  api.press=(x,y)=>{
    if(y>-2.73){listen();return;}
    if(!heard){listen();return;}
    const i=Math.round(x/gap+(n-1)/2);
    if(i>=0&&i<n&&Math.abs(y+4.55)<1.55)choose(i);
  };
  api.digit=i=>{if(i<n){if(!heard)listen();else choose(i);}};
  api.key=k=>{
    if(!heard||k==='up'||k==='down'){listen();return;}
    if(k==='space'){if(selected>=0)choose(selected);else listen();return;}
    selected=selected<0?(k==='left'?n-1:0):(selected+(k==='left'?n-1:1))%n;
    hint();sfx.tap();
  };
  api.update=dt=>{
    age+=dt;
    shake=Math.max(0,shake-dt);
    if(!reduced()){
      const wobble=Math.sin(shake*32)*shake;
      gift.turn=.27*Math.sin(age*2)+wobble*1.6;
      gift.rotation.z=wobble*.46;
      gift.position.x=wobble*.88;
    }
    const shown=api.result?answer:selected;
    pick.visible=heard&&shown>=0&&(!touch.matches||!!api.result);
    if(shown>=0)pick.position.x=choices[shown].x;
    choices.forEach(({plate,item},i)=>{
      const active=i===shown;
      swap(plate,heard&&active&&(api.result||!touch.matches)?'plateOn':'plate');
      plate.opacity=heard?1:.7;
      item.opacity=!heard?.7:api.result&&!active?.35:1;
      item.turn=active&&heard&&!reduced() ? .46*Math.sin(age*4) : 0;
    });
  };
  api.update(0);
  return api;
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
  let age=0,done=0,flight=0;
  function place(){
    fir.turn=1.05*Math.cos(age*2.36*Math.min(1.52,speedMul(lv)));
    for(let i=0;i<items.length;i++){
      const m=items[i],a=fir.turn+(i-(items.length-1)/2)*.31;
      const radius=2.12-.36*i;
      const x=-Math.sin(a)*radius,y=-2.65+i*(3.3/items.length)-.28*radius*Math.cos(a);
      if(i===done){
        ring.position.set(x,y);
        ring.visible=!flight;
        aim.visible=!flight&&Math.abs(x)<.74;
        ring.opacity=aim.visible?1:.93;
      }
      if(i<done){
        m.position.set(x,y);
        m.turn=a;
      }else if(i===done&&flight){
        const t=1-flight;
        m.position.set(lerp((i-(items.length-1)/2)*gap,x,t),lerp(-6.07,y,t)+Math.sin(t*Math.PI)*1.17);
        m.turn=a+TAU*flight;
      }else{
        m.turn=reduced()?0:Math.sin(age*3+i)*.42;
        m.opacity=i===done?1:.55;
      }
    }
  }
  function launch(hit){
    if(flight)return;
    if(!hit){sfx.tap();squash(items[done],.22,.31);return;}
    flight=1;
    sfx.swipe();
  }
  api.press=(x,y)=>launch(aim.visible||Math.hypot(x-ring.position.x,y-ring.position.y)<Math.max(1.15,24/view.playUnit));
  api.key=()=>launch(aim.visible);
  api.update=dt=>{
    if(api.result)return;
    age+=dt;
    if(flight){
      flight=Math.max(0,flight-dt*4.5);
      if(!flight){
        sparks(ring.position.x,ring.position.y,7);
        if(++done===items.length){
          api.result='win';
          aim.visible=ring.visible=false;
        }else sfx.one();
      }
    }
    place();
  };
  place();
  return api;
}

const SYMBOLS=[['heart',1.5],['bell',1.62],['gift',1.75],['yarn',1.6],['fir',1.5]];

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
  let selected=-1,age=0,fly=0;
  api.yay=env.T.complete.yay;
  api.cue=pickCue(choices,answer,lv,.8,.35);
  function choose(i){
    selected=i;
    squash(choices[i].plate,.18,.28);
    api.result=i===answer?'win':'lose';
    api.why=env.T.complete.was[missing];
  }
  api.press=(x,y)=>{
    const i=Math.round(x/gap+(n-1)/2);
    if(i>=0&&i<n&&Math.abs(y+4.55)<1.7)choose(i);
  };
  api.digit=i=>{if(i<n)choose(i);};
  api.key=k=>{
    if(k==='space'){if(selected>=0)choose(selected);return;}
    if(k!=='left'&&k!=='right')return;
    selected=selected<0?(k==='left'?n-1:0):(selected+(k==='left'?n-1:1))%n;
    sfx.tap();
  };
  api.update=dt=>{
    if(!age)say(3.2,1.8,env.T.complete.munch);
    age+=dt;
    const won=api.result==='win',shown=api.result?answer:selected;
    if(!reduced()){
      thief.position.y=-.15+(won?Math.abs(Math.sin(age*9))*.4:0);
      thief.turn=won?.4*Math.sin(age*9):.12*Math.sin(age*3);
      if(!api.result)thief.scale.y=thief.userData.h*(1+.025*Math.sin(age*15));
    }
    pick.visible=shown>=0&&(!touch.matches||!!api.result);
    if(shown>=0)pick.position.x=choices[shown].x;
    choices.forEach(({plate,item},i)=>{
      const active=i===shown;
      swap(plate,active&&(api.result||!touch.matches)?'plateOn':'plate');
      item.opacity=api.result&&!active?.35:1;
      item.turn=reduced()||won?0:(lv>=3?.7:.34)*Math.sin(age*3.4+i*2);
    });
    if(won){
      fly=reduced()?1:Math.min(1,fly+dt*4);
      const {x,item}=choices[answer];
      item.position.set(lerp(x,hole.x,fly),lerp(-4.55,hole.y,fly)+Math.sin(fly*Math.PI)*.9);
      shade.visible=fly<.8;
    }
  };
  api.onTimeout=()=>{api.why=env.T.complete.was[missing];return 'lose';};
  api.end=r=>{
    swap(thief,r==='win'?'catHappy':'catSad');
    if(r==='win')sparks(hole.x,hole.y,18);
    else squash(thief,-.16,.6);
  };
  api.update(0);
  return api;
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
  let slot=0,press=0,age=0,lean=0,last=1;
  const pending=()=>marks.filter(mark=>!mark.done).sort((a,b)=>Math.abs(a.slot-slot)-Math.abs(b.slot-slot))[0];
  function pull(dir){
    const cat=cats[dir<0?0:1];
    last=dir;cat.pull=.26;
    squash(cat.arrow,.23,.24);squash(cat.m,.14,.26);
    if(Math.abs(slot+dir)>2){sfx.tap();squash(tag,-.06,.22);return;}
    slot+=dir;
    sfx.swipe();
  }
  api.cue=t=>{const mark=pending();return {x:(mark&&mark.slot<slot?-1:1)*2.7,y:-6.2,down:t%.7>.3};};
  api.press=x=>pull(x<0?-1:1);
  api.key=k=>pull(k==='left'?-1:k==='right'?1:last);
  api.update=dt=>{
    age+=dt;
    press=Math.max(0,press-dt*4.2);
    if(press<.45){
      const gap=slot*GAP-tag.position.x,step=(13+lv)*dt;
      tag.position.x+=clamp(gap,-step,step);
      lean=lerp(lean,clamp(gap*.22,-.3,.3),1-Math.exp(-16*dt));
    }
    if(!api.result&&!press){
      const mark=marks.find(o=>!o.done&&Math.abs(o.m.position.x-tag.position.x)<.28);
      if(mark){mark.done=true;press=1;}
    }
    const down=press>.3?Math.sin(Math.min(1,(1-press)/.4)*Math.PI/2):press/.3;
    tag.position.y=REST-(press?1.62*down:0);
    tag.rotation.z=reduced()||press?0:lean+.03*Math.sin(age*4);
    tag.turn=reduced()?0:.16*Math.sin(age*2.6)+lean;
    for(const mark of marks){
      if(mark.done&&mark.m.key==='slot'&&press<.62){
        swap(mark.m,'print');
        squash(mark.m,.25,.3);
        sparks(mark.m.position.x,PAPER,9,['#fc5849','#ffb12c','#fffdf2']);
        tone(150,.16,{to:60,vol:.4,type:'triangle'});
        if(marks.every(o=>o.m.key==='print'))api.result='win';
        else sfx.one();
      }
      if(mark.m.key==='slot'&&!reduced())mark.m.opacity=.78+.22*Math.sin(age*8);
      else mark.m.opacity=1;
    }
    rail.points=[[-30,4.62],[-12,4.62],[tag.position.x,tag.position.y+1.28],[12,4.62],[30,4.62]];
    cats.forEach((cat,i)=>{
      cat.pull=Math.max(0,cat.pull-dt);
      if(api.result)return;
      swap(cat.m,cat.pull?'catUp':'cat');
      cat.m.position.x=(i?1:-1)*(2.7+(cat.pull&&!reduced()?.16:0));
    });
    if(api.result==='win'&&!reduced())cats.forEach(({m},i)=>{m.position.y=-3.5+Math.abs(Math.sin(age*9+i))*.36;});
  };
  api.onTimeout=()=>{api.why=env.T.stamp.late;return 'lose';};
  api.end=r=>{
    cats.forEach(({m})=>{swap(m,r==='win'?'catHappy':'catSad');squash(m,r==='win'?.2:-.14,.5);});
    if(r==='win')sparks(0,.4,16);
  };
  api.update(0);
  return api;
}

const POSES=['cat','catUp','catHatHappy'];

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
  function pose(m,index,base){
    const key=poses[index];
    swap(m,key);
    m.position.y=base+(key==='catHatHappy'?m.userData.w*.079:0);
  }
  target.forEach((index,i)=>{const m=api.add('cat',1.92,(i-1)*2.06,0,2);pose(m,index,3.7);});
  const ground=api.add('ground',12,0,-3.16,1);
  ground.scale.y=ground.userData.h=.75;
  const rope=cord(env,7);
  rope.visible=tied;
  api.group.add(rope);
  const cats=state.map((index,i)=>{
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
  let selected=1,age=0;
  const hops=[0,0,0];
  function turnPose(i){
    selected=i;
    for(const cat of pairs.find(pair=>pair.includes(i))){
      state[cat]=(state[cat]+1)%P;
      hops[cat]=1;
      squash(cats[cat],.16,.28);
    }
    sfx.tap();
    if(state.every((index,cat)=>index===target[cat]))api.result='win';
  }
  api.cue=t=>{
    const wrong=state.findIndex((index,i)=>index!==target[i]);
    return {x:(Math.max(0,wrong)-1)*GAP,y:-1.9,down:t%.7>.3};
  };
  api.press=(x,y)=>{
    if(y<1.4&&y>-4.6){turnPose(clamp(Math.round(x/GAP)+1,0,2));return;}
    if(y<=-4.6){squash(camera,.12,.25);sfx.tap();say(0,-4.9,env.T.photo.tapCats,C.goldL);}
  };
  api.digit=i=>{if(i<3)turnPose(i);};
  api.key=k=>{
    if(k==='left'||k==='right'){selected=(selected+(k==='left'?2:1))%3;sfx.tap();}
    else turnPose(selected);
  };
  api.overlay=()=>{
    if(api.result)return;
    state.forEach((index,i)=>{
      if(index!==target[i])return;
      const [px,py]=toUi((i-1)*2.06,1.98);
      blit(ctx,'star',px-5,py-5);
      const [cx,cy]=toUi((i-1)*GAP,-.15);
      blit(ctx,'star',cx-5,cy-5);
    });
  };
  api.update=dt=>{
    age+=dt;
    cats.forEach((m,i)=>{
      hops[i]=Math.max(0,hops[i]-dt*5);
      pose(m,state[i],-1.75);
      if(reduced())return;
      m.position.y+=Math.sin(hops[i]*Math.PI)*.34+(api.result==='win'?Math.abs(Math.sin(age*9+i))*.3:0);
      m.turn=.1*Math.sin(age*2+i*2);
    });
    const pair=pairs.find(o=>o.length===2);
    if(pair){
      rope.points=pair.map(i=>[cats[i].position.x,cats[i].position.y-.5-(poses[state[i]]==='catHatHappy'?.22:0)]);
      rope.sag=.45;
    }
    pick.visible=!touch.matches&&!api.result;
    pick.position.x=(selected-1)*GAP;
    camera.opacity=api.result==='win'?1:.65;
    camera.turn=reduced()?0:.26*Math.sin(age*2.2);
    flash.power=Math.max(0,flash.power-dt*2.6);
    flash.visible=flash.power>0;
  };
  api.onTimeout=()=>{api.why=env.T.photo.late;return 'lose';};
  api.end=r=>{
    if(r==='win'){
      if(!reduced())flash.power=.95;
      tone(2400,.05,{type:'square',vol:.12});tone(1500,.07,{type:'square',vol:.12,delay:.08});
      squash(camera,.2,.4);
      sparks(0,-4.7,16);
    }else squash(camera,-.16,.5);
  };
  api.update(0);
  return api;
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
  const reach=()=>Math.max(1.4,26/view.playUnit);
  let done=0,aim=-1,age=0,pluck=0,from=null,stamp=input.stamp,held=false;
  function link(i){
    if(i!==done||api.result)return false;
    done++;pluck=1;
    const {x,y,m}=nodes[i];
    squash(m,.22,.34);
    sparks(x,y,8);
    tone(520+done*130,.22,{to:700+done*150,type:'triangle',vol:.24});
    if(done===count)api.result='win';
    return true;
  }
  function attempt(i){
    if(i<0||i>=count||i<done||link(i))return;
    squash(nodes[i].m,-.18,.3);
    say(nodes[i].x,nodes[i].y+1.1,env.T.link.wrong,C.hotL);
    sfx.tap();
  }
  const near=(x,y)=>nodes.findIndex(o=>Math.hypot(o.x-x,o.y-y)<reach());
  function sweep(x,y){
    if(!from)from=[x,y];
    const [x0,y0]=from,dx=x-x0,dy=y-y0,length=dx*dx+dy*dy;
    while(done<count){
      const o=nodes[done],k=length?clamp(((o.x-x0)*dx+(o.y-y0)*dy)/length,0,1):1;
      if(Math.hypot(o.x-x0-k*dx,o.y-y0-k*dy)>=reach())break;
      link(done);
    }
    from=[x,y];
  }
  api.cue=t=>{
    const speed=t*1.5%(count+.4),i=Math.min(count-1,Math.floor(speed)),next=nodes[Math.min(count-1,i+1)];
    const k=clamp((speed-i)*1.25,0,1);
    return {x:lerp(nodes[i].x,next.x,k),y:lerp(nodes[i].y,next.y,k)-.2,down:speed<count-.6};
  };
  api.press=(x,y)=>{from=[x,y];attempt(near(x,y));};
  api.drag=sweep;
  api.digit=attempt;
  api.key=k=>{
    if(k==='space'||k==='right'&&aim===done){
      if(aim<0)aim=order[0];
      attempt(aim);
      return;
    }
    const step=k==='left'||k==='down'?-1:1,at=order.indexOf(aim);
    aim=order[at<0?(step>0?0:count-1):(at+step+count)%count];
    sfx.tap();
  };
  api.update=dt=>{
    age+=dt;
    if(input.stamp!==stamp){
      stamp=input.stamp;
      const over=input.type==='mouse'?near(input.x,input.y):-1;
      if(over>=0)aim=over;
    }
    held=input.held&&!!from;
    if(!input.held)from=null;
    pluck=Math.max(0,pluck-dt*3.4);
    yarn.points=nodes.slice(0,done).map(o=>[o.x,o.y]);
    yarn.sag=reduced()?0:pluck*.5*Math.cos(pluck*16);
    loose.visible=held&&done>0&&done<count&&!api.result;
    if(loose.visible){
      const o=nodes[done-1];
      loose.points=[[o.x,o.y],[input.x,input.y]];
      loose.sag=.35;
    }
    nodes.forEach(({x,y,m,badge},i)=>{
      const next=i===done&&!api.result;
      swap(badge,(i<done?'badgeOk':next?'badgeOn':'badge')+(i+1));
      const size=badge.userData.w*(next&&!reduced()?1.1+.14*Math.sin(age*9):1);
      badge.scale.set(size,size);
      if(reduced())return;
      m.turn=.3*Math.sin(age*2.2+i*1.7);
      m.position.y=y+(api.result==='win'?Math.abs(Math.sin(age*9+i))*.3:0);
    });
    pick.visible=!touch.matches&&!api.result&&aim>=0&&!input.held;
    if(aim>=0)pick.position.set(nodes[aim].x,nodes[aim].y-1.9);
  };
  api.onTimeout=()=>{api.why=env.T.link.late;return 'lose';};
  api.end=r=>{
    const cat=nodes.find(o=>o.m.key==='catHat').m;
    swap(cat,r==='win'?'catHatHappy':'catHatSad');
    if(r==='win')nodes.forEach(o=>sparks(o.x,o.y,6));
    else squash(cat,-.16,.6);
  };
  api.update(0);
  return api;
}

export const createMicrogames=env=>[makeCatch,makeBalance,makeYarn,makeFind,makeAlign,makeWind,makeGuess,makeDecorate,makeComplete,makeStamp,makePhoto,makeLink,makeShake,makeRoll,makeBlow,makeHold,makeStopclock,makeClap].map(make=>lv=>make(env,lv));
