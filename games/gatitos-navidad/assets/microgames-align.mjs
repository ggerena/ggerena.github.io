import {rnd,clamp,lerp,TAU,challenge,silhouette} from './microgames-kit.mjs?v=1';

function turnGap(target,pose,steps){
  const delta=((target-pose)%steps+steps)%steps;
  return delta<=steps/2?delta:delta-steps;
}

function pulseNear(m,near,dt){
  m.pulse=near?(m.pulse||0)+dt:0;
  const k=1+.03*(1-Math.cos(m.pulse*8));
  m.scale.set(m.userData.w*k,m.userData.h*k);
}

function joinShade({reduced},cat,shade,dt){
  if(reduced())return;
  cat.position.y=lerp(cat.position.y,shade.position.y,1-Math.exp(-12*dt));
  cat.shadow=null;
}

function turnTo(env,shade,angle){
  shade.turn=angle;
  silhouette(env,shade);
}

export function makeAlign(env,lv){
  const {sfx,reduced,speedMul,face,sparks,squash}=env;
  const api=challenge(env,env.T.align.order,'sides',env.T.align.hint,lv,7);
  const steps=lv<=1?4:lv<=3?6:8,step=TAU/steps,rounds=lv>=2?2:1;
  let target=Math.floor(rnd(steps)),done=0;
  let pose=target+Math.floor(rnd(1,steps));
  api.cue=t=>{
    const dir=turnGap(target,pose,steps)>=0?1:-1;
    return {x:dir*3.36,y:-4.1,down:t%.7>.3};
  };
  api.taps=true;
  const shade=api.add('catUp',4.3,0,1.32);
  turnTo(env,shade,target*step);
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
      if(api.result==='win')joinShade(env,cat,shade,dt);
      return;
    }
    const gap=turnGap(target,pose,steps);
    pulseNear(shade,Math.abs(gap)===1&&!reduced(),dt);
    const diff=pose*step-cat.turn;
    const speed=6*speedMul(lv)*dt;
    cat.turn+=reduced()?diff:clamp(diff,-speed,speed);
    if(gap===0&&Math.abs(cat.turn-pose*step)<.01){
      if(++done>=rounds){api.result='win';return;}
      sparks(0,1.32,10);sfx.one();
      target=(target+Math.floor(rnd(2,steps-1)))%steps;
      turnTo(env,shade,target*step);
    }
  };
  return api;
}
