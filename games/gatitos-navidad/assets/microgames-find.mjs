import {rnd,clamp,TAU,challenge} from './microgames-kit.mjs?v=1';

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
