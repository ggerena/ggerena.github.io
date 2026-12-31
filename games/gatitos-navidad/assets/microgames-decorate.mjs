import {lerp,TAU,challenge} from './microgames-kit.mjs?v=1';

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
