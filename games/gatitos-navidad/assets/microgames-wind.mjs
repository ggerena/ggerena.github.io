import {clamp,lerp,TAU,challenge} from './microgames-kit.mjs?v=1';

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
