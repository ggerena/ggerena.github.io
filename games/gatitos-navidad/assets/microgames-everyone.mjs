import {clamp,rnd,challenge} from './microgames-kit.mjs?v=1';

const SECONDS=[7.5,7,6.5,6,5.5],PURR=[1.4,1.35,1.3,1.25,1.2];
const SPOTS=[[-2.5,1.7],[2.5,1.7],[-2.5,-2.5],[2.5,-2.5]],HIT=1.85;

function nearest(x,y){
  let best=-1,dist=HIT;
  SPOTS.forEach(([sx,sy],i)=>{
    const d=Math.hypot(x-sx,y-sy);
    if(d<dist){dist=d;best=i;}
  });
  return best;
}

function lowestIn(kittens,indices){
  return indices.reduce((a,b)=>kittens[a].purr<=kittens[b].purr?a:b);
}

function pet(env,st,i){
  if(st.api.result||i<0||i>3)return;
  const k=st.kittens[i],fresh=k.purr<=0;
  k.purr=st.purrMax;
  if(!fresh)return;
  env.squash(k.m,.18,.28);
  env.tone(520+i*95,.2,{to:680+i*110,type:'triangle',vol:.18});
  env.sparks(k.x,k.y+.8,6,[env.C.redL,env.C.goldL,'#fffdf2']);
}

function spawnSnow(env){
  const {sprite,addPart,reduced}=env,count=reduced()?6:20;
  for(let i=0;i<count;i++){
    const s=rnd(.26,.52),m=sprite('flake',s,s,22);
    m.position.set(rnd(-4.6,4.6),rnd(3.5,7.2),0);
    addPart(m,{vx:rnd(-.6,.6),vy:-rnd(1.4,3.1),g:0,life:rnd(1.6,2.8),max:2.8,spin:rnd(-2,2)});
  }
}

function paintMeters(env,st,t){
  const {ctx,toUi,C,blit,reduced}=env;
  st.kittens.forEach((k,i)=>{
    const [ux,uy]=toUi(k.x,k.y-1.35),frac=clamp(k.purr/st.purrMax,0,1);
    const w=26,left=Math.round(ux-w/2),top=Math.round(uy);
    ctx.fillStyle=C.ink;ctx.fillRect(left-1,top-1,w+2,6);
    ctx.fillStyle=C.wine;ctx.fillRect(left,top,w,4);
    if(frac>0){
      ctx.fillStyle=frac>.35?C.lime:C.gold;
      ctx.fillRect(left,top,Math.round(w*frac),4);
      const bob=reduced()?0:Math.round(2*Math.sin(t*10+i));
      const [hx,hy]=toUi(k.x+.9,k.y+1.05);
      blit(ctx,'heart',hx-5,hy-5-bob);
    }
  });
}

function updateCats(env,st,dt){
  const {swap,reduced}=env,held=new Set(st.fingers.values());
  let lit=0;
  st.kittens.forEach((k,i)=>{
    if(!st.api.result){
      if(held.has(i))k.purr=st.purrMax;
      else k.purr=Math.max(0,k.purr-dt);
    }
    const happy=k.purr>0||st.api.result==='win';
    if(k.purr>0)lit++;
    swap(k.m,happy?'catHappy':st.api.result==='lose'?'catSad':'cat');
    swap(k.badge,(happy?'badgeOk':'badge')+(i+1));
    if(!reduced()){
      k.m.position.y=k.y+(happy?Math.abs(Math.sin(st.age*9+i))*.22:0);
      k.m.turn=happy?.22*Math.sin(st.age*7+i):0;
    }
  });
  if(!st.api.result&&lit===4)st.api.result='win';
}

function finishEveryone(env,st,result){
  const won=result==='win';
  if(won){
    env.swap(st.tree,'fir');
    env.squash(st.tree,.22,.5);
    env.sparks(0,.4,20,[env.C.goldL,env.C.limeL,'#fffdf2']);
    spawnSnow(env);
  }else{
    env.squash(st.tree,-.12,.5);
  }
}

function bindEveryone(env,st){
  const {api}=st;
  api.press=(x,y,id)=>{
    const i=nearest(x,y);
    if(i<0)return;
    st.fingers.set(id,i);
    pet(env,st,i);
  };
  api.move=(id,x,y)=>{
    if(!st.fingers.has(id)||api.result)return;
    const i=nearest(x,y);
    if(i>=0){st.fingers.set(id,i);pet(env,st,i);}
    else st.fingers.set(id,-1);
  };
  api.lift=id=>{
    if(id===undefined)st.fingers.clear();
    else st.fingers.delete(id);
  };
  api.digit=i=>pet(env,st,i);
  api.key=k=>{
    const pick=k==='left'?[0,2]:k==='right'?[1,3]:k==='up'?[0,1]:k==='down'?[2,3]:[0,1,2,3];
    pet(env,st,lowestIn(st.kittens,pick));
  };
  api.overlay=t=>{if(!api.result)paintMeters(env,st,t);};
  api.update=dt=>{
    st.age+=dt;
    updateCats(env,st,dt);
  };
  api.onTimeout=()=>{api.why=env.T.everyone.late;return 'lose';};
  api.end=result=>finishEveryone(env,st,result);
}

export function makeEveryone(env,lv){
  const text=env.T.everyone,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'pose4',text.hint,lv,7.5);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay,taps:true});
  const tree=api.add('firBare',4.2,0,.1,2);
  tree.shadow={y:-2.4,r:1.6};
  const kittens=SPOTS.map(([x,y],i)=>{
    const m=api.add('cat',2.45,x,y,5);
    m.shadow={y:y-1.1,r:.85};
    const badge=api.add('badge'+(i+1),.95,x-1.05,y+1,7);
    return {x,y,m,badge,purr:0};
  });
  const st={api,tree,kittens,purrMax:PURR[step],age:0,fingers:new Map()};
  bindEveryone(env,st);
  if(!lv)api.cue=t=>{
    const i=lowestIn(kittens,[0,1,2,3]);
    return {x:kittens[i].x,y:kittens[i].y,down:t%.6>.22};
  };
  return api;
}
