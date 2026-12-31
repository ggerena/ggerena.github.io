import {rnd,clamp,lerp,TAU,challenge} from './microgames-kit.mjs?v=1';

function rollY(v){return lerp(3.6,-4.4,v);}
function rollHW(v){return lerp(2.3,4.1,v);}
function rollX(u,v){return u*rollHW(v);}
function rollSize(v){return lerp(.8,1.4,v);}
function rollPlace(st){
  const s=rollSize(st.v);
  st.yarn.scale.set(s,s);st.yarn.userData.w=st.yarn.userData.h=s;
  st.yarn.position.set(rollX(st.u,st.v),rollY(st.v)+s*.42);
  st.yarn.shadow={y:rollY(st.v)-.02,r:s*.45};
}
function rollCoalCheck(st){
  for(const c of st.coals){
    if(Math.abs(st.v-c.v)<.04&&Math.abs(st.u-c.u)<.15){
      st.api.result='lose';st.api.why=st.env.T.roll.coal;
      st.env.soot(c.m.position.x,c.m.position.y);st.env.S.jolt=.25;
      return true;
    }
  }
  return false;
}
function rollMove(st,dt){
  const {env}=st,{sense,input,keys}=env;
  const want=(keys.right?1:0)-(keys.left?1:0);
  const lean=sense.tilt(dt);
  if(input.held||want||lean)st.acted=true;
  const steer=input.held?clamp((input.x/rollHW(st.v)-st.u)*4,-1,1):want||lean;
  st.vu+=(steer*.95-st.vu)*(1-Math.exp(-7*dt));
  const before=st.u;
  st.u=clamp(st.u+st.vu*dt,-1,1);
  if(Math.abs(st.u)===1)st.vu=0;
  if(st.v>.8&&Math.abs(st.u-st.cu)<st.tol*1.4)st.u+=(st.cu-st.u)*(1-Math.exp(-2.5*dt));
  const pv=st.v;
  if(st.wait>0)st.wait-=dt;
  else st.v=Math.min(1,st.v+dt*st.sp/4.4);
  if(!env.reduced()){
    st.yarn.rotation.z-=(st.u-before)*rollHW(st.v)/(rollSize(st.v)*.5);
    st.yarn.turn+=(st.v-pv)*14;
    st.cat.turn=clamp((rollX(st.u,st.v)-st.cat.position.x)*-.25,-.5,.5);
  }
  rollPlace(st);
}
function rollUpdate(env,st,dt){
  const {api,yarn,cat}=st;
  st.age+=dt;
  if(api.result){
    st.hop=Math.min(1,st.hop+dt*3);
    if(api.result==='win'){
      yarn.position.set(lerp(yarn.position.x,cat.position.x,st.hop),lerp(yarn.position.y,cat.position.y+.3,st.hop));
      if(!env.reduced())cat.position.y=st.CATY+Math.abs(Math.sin(st.age*9))*.35;
    }
    return;
  }
  rollMove(st,dt);
  if(rollCoalCheck(st))return;
  if(st.v>=1){
    if(st.acted&&Math.abs(st.u-st.cu)<st.tol)api.result='win';
    else{api.result='lose';api.why=env.T.roll.miss;}
  }
  if(!env.reduced())st.zone.opacity=.72+.28*Math.sin(st.age*8);
}
function rollEnd(env,st,r){
  env.swap(st.cat,r==='win'?'catHatHappy':'catHatSad');
  if(r==='win')env.sparks(st.cat.position.x,st.cat.position.y+.6,16);
  else env.squash(st.cat,-.16,.6);
}

export function makeRoll(env,lv){
  const {S,ctx,sense,input,keys,reduced,speedMul,sprite,swap,sparks,soot,squash,toUi,C,trail}=env;
  const coal=lv>=2,sp=Math.min(1.35,speedMul(lv));
  const api=challenge(env,env.T.roll.order,'roll',sense.orientOn?env.T.roll.motion:env.T.roll.hint,lv,7);
  api.signal='orientOn';
  api.alt=env.T.roll.hint;
  sense.zeroTilt?.();
  api.goal=coal?env.T.roll.goalCoal:env.T.roll.goal;
  api.yay=env.T.roll.yay;
  const tol=lv===0?.36:lv===1?.3:.25,CATY=-5.9;
  const cu=rnd(-.7,.7);
  let u0;
  do{u0=rnd(-.85,.85);}while(Math.abs(u0-cu)<tol+.3);
  api.group.add({order:0,visible:true,paint(g){
    const top=rollY(-.09),bottom=rollY(1.06),step=.12;
    for(let y=top;y>bottom;y-=step){
      const v=(3.6-y)/(3.6+4.4),hw=rollHW(v)+.75,row=Math.floor((v+.09)*9);
      g.fillStyle=C.ink;g.fillRect(-hw-.15,-y,2*hw+.3,step+.01);
      g.fillStyle=v<-.02?'#fffdf2':v>1?C.gold:(v*9+.09*9)%1<.16?C.redL:C.red;
      g.fillRect(-hw,-y,2*hw,step+.01);
      if(v>=-.02&&v<=1){
        g.fillStyle=C.redD;
        const cols=7,shift=row%2?.5:0;
        for(let k=-cols;k<=cols;k++){const x=(k+shift)/cols*hw;if(Math.abs(x)<hw-.1)g.fillRect(x-.05,-y,.1,step+.01);}
      }
    }
    g.fillStyle='#fffdf2';
    for(let k=-9;k<=9;k++){const x=k/9*(rollHW(-.09)+.7);g.fillRect(x-.2,-top-.18-(k%2?.08:0),.4,.25);}
  }});
  const zw=2*tol*rollHW(1);
  const zone=sprite('zone',zw,zw*16/52,1);
  zone.position.set(rollX(cu,1),-4.4+.05);
  api.group.add(zone);
  const cat=api.add('catHat',2.5,rollX(cu,1),CATY,5);
  cat.shadow={y:CATY-1.05,r:.95};
  const coals=(coal?[{v:.55,u:lerp(u0,cu,.22)}].concat(lv>=4?[{v:.82,u:clamp(cu+Math.sign(u0-cu)*.34,-.95,.95)}]:[]):[]).map(c=>{
    const s=rollSize(c.v)*.9,m=api.add('coal',s,rollX(c.u,c.v),rollY(c.v)+s*.38,3);
    m.turn=rnd(TAU);
    return Object.assign(c,{m});
  });
  const yarn=api.add('yarn',rollSize(0),rollX(u0,0),rollY(0),6);
  const st={env,api,lv,tol,sp,cu,CATY,zone,cat,coals,yarn,u:u0,v:0,vu:0,wait:.8,age:0,hop:0,acted:false};
  api.cue=t=>({x:(cu>st.u?1:-1)*3,y:-6.3,down:t%.7>.3});
  api.overlay=t=>{
    if(api.result||lv>=2)return;
    const a=toUi(yarn.position.x,yarn.position.y),b=toUi(rollX(cu,1),-4.4+.4);
    trail(ctx,a[0],a[1],b[0],b[1],t);
  };
  api.update=dt=>rollUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.roll.miss;return 'lose';};
  api.end=r=>rollEnd(env,st,r);
  rollPlace(st);
  return api;
}
