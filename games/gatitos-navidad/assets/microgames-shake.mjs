import {rnd,clamp,lerp,TAU,challenge} from './microgames-kit.mjs?v=1';

function shakePush(st,amount){
  if(st.api.result||amount<=0)return;
  st.p+=amount;st.idle=0;
  st.energy=Math.min(1,st.energy+amount*.9);
  st.wobble=Math.min(1,st.wobble+amount*.8);
}
function shakeSpawn(st,dt){
  const {env,api,heaps,L,need}=st;
  shakePush(st,env.sense.takeShake());
  st.idle+=dt;
  if(st.lv>=2&&st.idle>1&&st.p>0)st.p=Math.max(0,st.p-.3*dt);
  const left=clamp(Math.ceil(L*(1-st.p/need)-1e-9),0,L);
  while(left<st.shown){
    const h=heaps[--st.shown];
    h.gone=1;
    env.sparks(h.x,st.CY+h.y,10,['#ffffff','#eef4f7','#bcd3e6']);
    if(st.shown)env.sfx.one();
  }
  while(left>st.shown){
    const h=heaps[st.shown++];
    h.gone=0;h.m.visible=true;h.m.position.y=h.y+1.2;
  }
  if(st.p>=need)api.result='win';
}
function shakeHeap(st,h,dt){
  const m=h.m;
  if(h.gone){
    h.gone=Math.max(0,h.gone-dt*3.5);
    m.visible=h.gone>0;
    m.position.y=h.y+(1-h.gone)*1.4;
    m.scale.set(h.w*h.gone,h.w*h.gone);
    return;
  }
  m.scale.set(h.w,h.w);
  m.position.y=lerp(m.position.y,h.y,1-Math.exp(-10*dt));
  m.turn=st.env.reduced()?0:Math.sin(st.age*3+h.i)*.2+st.wobble*Math.sin(st.age*20+h.i)*.5;
}
function shakeFlake(st,f,dt){
  const reduced=st.env.reduced();
  if(st.energy>.08&&!reduced){
    f.a+=f.dir*(1.5+5*st.energy)*dt;
    f.y=lerp(f.y,Math.sin(f.a*1.3+f.r)*1.6,1-Math.exp(-3*dt));
  }else f.y=Math.max(-2.2,f.y-.5*dt);
  f.spin+=(1.2+9*st.energy)*dt;
  const r=Math.min(f.r,Math.sqrt(Math.max(0,st.R*st.R-f.y*f.y))-.35);
  f.m.position.set(Math.cos(f.a)*r,f.y);
  f.m.scale.x=reduced?.42:.42*Math.cos(f.spin);
  f.m.rotation.z=reduced?0:f.spin*.3;
  f.m.order=Math.sin(f.a)>0?1:4;
}
function shakeUpdate(env,st,dt){
  const {api,dome,heaps,flakes,cat}=st;
  st.age+=dt;
  if(!api.result)shakeSpawn(st,dt);
  st.energy=Math.max(0,st.energy-dt*.9);
  st.wobble=Math.max(0,st.wobble-dt*2.4);
  dome.rotation.z=env.reduced()?0:Math.sin(st.age*26)*.08*st.wobble;
  heaps.forEach(h=>shakeHeap(st,h,dt));
  flakes.forEach(f=>shakeFlake(st,f,dt));
  dome.children.sort((a,b)=>a.order-b.order);
  if(api.result==='win'&&!env.reduced())cat.position.y=-1.75+Math.abs(Math.sin(st.age*9))*.35;
}
function shakeEnd(env,st,r){
  env.swap(st.cat,r==='win'?'catHappy':'catSad');
  if(r==='win'){env.sparks(0,st.CY-1,16);env.squash(st.cat,.25,.5);}
  else env.squash(st.base,-.12,.5);
}

export function makeShake(env,lv){
  const {sfx,sense,reduced,group,sprite,swap,sparks,squash,C}=env;
  const api=challenge(env,env.T.shake.order,'shake',sense.accelOn?env.T.shake.motion:env.T.shake.hint,lv,7);
  api.signal='accelOn';
  api.alt=env.T.shake.hint;
  api.duration=Math.max(6,7-.25*lv);
  api.goal=env.T.shake.goal;
  api.yay=env.T.shake.yay;
  api.taps=true;
  api.begin=()=>sense.takeShake();
  sense.takeShake();
  const L=lv===0?3:lv===1?4:5,need=lv===0?2.1:lv===1?2.8:3.5,R=3.05,CY=-.55;
  const base=api.add('globeBase',4.6,0,-4.3,1);
  base.shadow={y:-6.05,r:2.1};
  const dome=group();
  dome.position.set(0,CY);
  dome.order=2;
  api.group.add(dome);
  const put=(key,w,x,y,order)=>{const m=sprite(key,w,w,order);m.position.set(x,y);dome.add(m);return m;};
  dome.add({order:0,visible:true,paint(g){
    g.fillStyle='#dff3ff38';
    g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
  }});
  const cat=put('catSad',2.35,0,-1.75,2);
  const HEAPS=[[0,-1.95,4.3],[-.35,-1.35,3.4],[.4,-.85,2.7],[-.2,-.4,2.1],[.15,0,1.6]].slice(0,L);
  const heaps=HEAPS.map(([x,y,w],i)=>({x,y,w,gone:0,m:null,i})).reverse();
  heaps.forEach(h=>{h.m=put('snow',h.w,h.x,h.y,3);});
  heaps.reverse();
  const flakes=Array.from({length:12},(_,i)=>{
    const m=put('flake',.42,0,0,i%2?4:1);
    return {m,a:rnd(TAU),r:rnd(.6,2.5),y:rnd(-2.3,1.6),spin:rnd(TAU),dir:i%3?1:-1};
  });
  dome.add({order:6,visible:true,paint(g){
    for(let i=0;i<120;i++){
      const a=i/120*TAU,x=Math.cos(a)*R,y=Math.sin(a)*R;
      g.fillStyle=C.ink;g.fillRect(x-.12,y-.12,.24,.24);
    }
    for(let i=0;i<120;i++){
      const a=i/120*TAU,x=Math.cos(a)*R,y=Math.sin(a)*R;
      g.fillStyle=a>3.4&&a<4.4?'#ffffff':'#bfe3f2';g.fillRect(x-.07,y-.07,.14,.14);
    }
    g.fillStyle='#ffffffb0';
    for(const [x,y] of [[-1.9,-1.6],[-1.6,-2],[-1.25,-2.3],[-2.15,-1.15]])g.fillRect(x-.08,y-.08,.16,.16);
  }});
  const st={env,api,lv,L,need,R,CY,base,dome,cat,heaps,flakes,p:0,idle:0,energy:0,age:0,lastX:null,shown:L,wobble:0};
  api.cue=t=>({x:1.7*Math.sin(t*9),y:CY-.4,down:t%.36>.18});
  api.press=x=>{st.lastX=x;shakePush(st,.7);sfx.tap();};
  api.drag=x=>{if(st.lastX!==null)shakePush(st,Math.min(.45,Math.abs(x-st.lastX)*.25));st.lastX=x;};
  api.key=k=>{if(k!=='up'&&k!=='down'){shakePush(st,.7);sfx.tap();}};
  api.update=dt=>shakeUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.shake.late;return 'lose';};
  api.end=r=>shakeEnd(env,st,r);
  api.update(0);
  return api;
}
