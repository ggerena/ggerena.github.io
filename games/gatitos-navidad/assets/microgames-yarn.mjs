import {rnd,clamp,lerp} from './microgames-kit.mjs?v=1';

function yarnExit(lv,dx,mark){
  if(lv<2)return Math.abs(dx)>2?Math.sign(dx):0;
  return dx*mark>2?mark:dx*mark<-2?-mark:0;
}

const YARN_EXIT_CUE=2.4;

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
