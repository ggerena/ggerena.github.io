import {clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const SECONDS=[8,7.5,7,6.5,6],WALK=[2.4,2.5,2.6,2.65,2.35];
const SPANS={sleep:[1.6,1.5,1.25,1.1,1],warn:[.6,.55,.5,.45,.4],look:[.8,.85,.9,.95,1]};
const NEXT={sleep:'warn',warn:'look',look:'sleep'};
const POSE={sleep:'catSleep',warn:'catUp',look:'cat'};
const LOUD=.65,NOISE=.12,EPS=1e-9,U=12;

export function holdControl({keys},names){
  const fingers=new Set(),armed=new Set();
  return {
    press(id){fingers.add(id);},
    key(k){
      const known=names.includes(k);
      if(known)armed.add(k);
      return known;
    },
    lift(id){
      if(id!==undefined){fingers.delete(id);return;}
      fingers.clear();armed.clear();
    },
    get active(){
      for(const k of armed)if(!keys[k])armed.delete(k);
      return fingers.size+armed.size>0;
    }
  };
}

function fail(api,why){
  api.result='lose';
  api.why=why;
}

function advance(env,st){
  st.phase=NEXT[st.phase];
  st.left=SPANS[st.phase][st.step];
  st.noise=0;
  if(st.phase==='look'&&st.hold.active)fail(st.api,env.T.shhh.seen);
}

function creep(env,st,dt){
  if(st.phase==='sleep'&&st.hold.active){
    st.walked+=dt;
    if(st.walked>=st.goal-EPS)st.api.result='win';
    return;
  }
  if(st.phase!=='look')return;
  st.noise=st.loud?st.noise+dt:0;
  if(st.noise>=NOISE-EPS)fail(st.api,env.T.shhh.noise);
}

function sneak(env,st,dt){
  const {sense}=env;
  st.loud=sense.micLive&&sense.blow(dt)>=LOUD;
  let rest=dt;
  while(rest>EPS&&!st.api.result){
    const part=Math.min(rest,st.left);
    rest-=part;st.left-=part;
    creep(env,st,part);
    if(st.left<=EPS&&!st.api.result)advance(env,st);
  }
}

function paintSteps(g,C){
  g.fillStyle=C.goldD;
  for(let i=0;i<9;i++){
    const x=-28+i*7,y=38+(i%2)*3;
    g.fillRect(x,y,3,2);
    g.fillRect(x+3,y-1,1,1);
    g.fillRect(x+3,y+2,1,1);
  }
}

function paintDream({box,C,SKIN},g){
  box(g,20,-42,20,15,SKIN.cream,{r:4});
  box(g,19,-25,6,6,SKIN.cream,{r:2});
  g.fillStyle=C.ink;
  g.fillRect(26,-39,8,2);
  g.fillRect(26,-31,8,2);
  for(let i=0;i<6;i++)g.fillRect(32-i,-37+i,2,1);
}

function paintAlert({C},g){
  for(const [color,grow] of [[C.ink,1],[C.gold,0]]){
    g.fillStyle=color;
    g.fillRect(10-grow,-52-grow,4+2*grow,9+2*grow);
    g.fillRect(10-grow,-41-grow,4+2*grow,3+2*grow);
  }
}

function paintStop({C},g){
  for(const [color,r] of [[C.ink,11],[C.red,9.5]]){
    g.fillStyle=color;
    g.beginPath();
    for(let i=0;i<8;i++){
      const a=Math.PI/8+i*Math.PI/4;
      g.lineTo(34+Math.cos(a)*r,-36+Math.sin(a)*r);
    }
    g.fill();
  }
  g.fillStyle=C.cream;
  g.fillRect(28,-38,12,4);
}

const SIGNAL={sleep:paintDream,warn:paintAlert,look:paintStop};

function paintScene(env,st,g){
  g.scale(1/U,1/U);
  paintSteps(g,env.C);
  SIGNAL[st.phase](env,g);
}

function poseShhh({swap,reduced},st){
  const {walker,guard}=st,moving=st.phase==='sleep'&&!st.api.result&&st.hold.active;
  if(!st.api.result)swap(guard,POSE[st.phase]);
  walker.position.x=lerp(-3,3,Math.min(1,st.walked/st.goal));
  if(!reduced())walker.position.y=-2+(moving?Math.abs(Math.sin(st.age*11))*.18:0);
}

function finishShhh({swap,sparks,squash,reduced},st,result){
  const {walker,guard}=st,won=result==='win';
  swap(walker,won?'catHatHappy':'catHatSad');
  if(won&&!reduced())sparks(3,-2,16);
  squash(won?walker:guard,.16,.5);
}

function bindShhh(env,st){
  const {api,hold}=st,caught=()=>{if(st.phase==='look')fail(api,env.T.shhh.seen);};
  api.press=(x,y,id)=>{hold.press(id);caught();};
  api.key=k=>{if(hold.key(k))caught();};
  api.lift=hold.lift;
  api.update=dt=>{
    st.age+=dt;
    if(!api.result)sneak(env,st,dt);
    poseShhh(env,st);
  };
  api.onTimeout=()=>{api.why=env.T.shhh.late;return 'lose';};
  api.end=result=>finishShhh(env,st,result);
}

export function makeShhh(env,lv){
  const {sense}=env,text=env.T.shhh,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'hold',sense.micLive?text.mic:text.hint,lv,7);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay,signal:'micLive',alt:text.hint,mic:true});
  const st={api,step,phase:'sleep',left:SPANS.sleep[step],walked:0,goal:WALK[step],noise:0,loud:false,age:0,hold:holdControl(env,['space','right'])};
  api.group.add({order:1,visible:true,paint:g=>paintScene(env,st,g)});
  api.add('gift',1.8,3,-2,3);
  st.guard=api.add('catSleep',3.4,1,1.5,2);
  st.walker=api.add('catHat',2.1,-3,-2,4);
  bindShhh(env,st);
  if(!lv)api.cue=()=>({x:-2,y:-3,down:st.phase==='sleep'});
  api.update(0);
  return api;
}
