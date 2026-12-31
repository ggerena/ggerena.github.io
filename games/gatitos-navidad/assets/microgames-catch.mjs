import {rnd,clamp,lerp} from './microgames-kit.mjs?v=1';

function entryIdle(e,prev){
  if(prev&&(prev.gift.position.y<0||prev.caught)){e.state='in';e.t=0;e.gift.visible=true;e.paw.visible=true;e.paw.position.y=8.8;}
}
function entryWait(e,dt){
  e.t-=dt;if(e.t<=0){e.state='tap';e.t=0;}
}
function entryIn(e,dt){
  e.t+=dt;e.paw.position.y=lerp(8.8,7.1,Math.min(1,e.t/0.28));
  if(e.t>=0.28){e.state='tap';e.t=0;}
}
function entryDrop(env,e){
  e.state='fall';e.pawOut=true;e.fall=0;env.sfx.swipe();
  if(!e.coal)return;
  e.coal.visible=true;e.coal.position.set(e.coal.position.x,6.4+rnd(0.4,2.4),0);e.coalOn=true;
}
function entryTap(env,e,dt){
  e.t+=dt;e.paw.position.y=7.1-0.55*Math.sin(Math.min(1,e.t/0.3)*Math.PI);
  if(e.t>=0.15)entryDrop(env,e);
}
function entryPaw(e,dt){
  if(!e.pawOut)return;
  e.paw.position.y+=7*dt;
  if(e.paw.position.y>9)e.paw.visible=false;
}
function advanceEntry(env,e,prev,dt){
  if(e.state==='idle')entryIdle(e,prev);
  else if(e.state==='wait')entryWait(e,dt);
  else if(e.state==='in')entryIn(e,dt);
  else if(e.state==='tap')entryTap(env,e,dt);
  entryPaw(e,dt);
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

function catchEntry(env,g,lv,i){
  const {sprite}=env;
  const mini=lv>=1&&Math.random()<0.4,size=mini?0.85:1.25;
  const e={mini,size,x:rnd(-2.7,2.7),state:i===0?'wait':'idle',t:i===0?0.5:0,fall:0,caught:false,checked:false,coal:null,coalChecked:false,coalOn:false,pawOut:false};
  const clearance=mini?2.25:1.5;
  if(i===0&&Math.abs(e.x)<clearance)e.x=Math.sign(e.x||1)*rnd(clearance,2.7);
  e.gift=sprite(i%2?'gift2':'gift',size,size,7);e.gift.position.set(e.x,4.8,0);e.gift.visible=i===0;e.gift.turn=-.38;e.gift.shadow={y:-7.12,r:size*.52};g.add(e.gift);
  e.paw=sprite('pawTop',1.52,3.45,9);e.paw.position.set(e.x,i===0?7.1:9,0);e.paw.visible=i===0;g.add(e.paw);
  if(lv>=1&&Math.random()<0.85){
    let cx=rnd(-3.6,3.6),tries=1;
    while(Math.abs(cx-e.x)<2.6&&tries<40){cx=rnd(-3.6,3.6);tries++;}
    e.coal=sprite('coal',1,1,7);e.coal.position.set(cx,9,0);e.coal.visible=false;e.coal.shadow={y:-7.12,r:.44};g.add(e.coal);
  }
  return e;
}
function catchMakeEntries(env,g,lv,count){
  const entries=[];
  for(let i=0;i<count;i++)entries.push(catchEntry(env,g,lv,i));
  return entries;
}
function catchControl(st,dt){
  const {input,keys,view,app}=st.env;
  if(input.downId!==st.lastDown){st.lastDown=input.downId;st.lastPx=input.x;}
  if(input.stamp!==st.lastStamp){
    st.lastStamp=input.stamp;
    if(input.type==='mouse'){st.tx=input.x;st.lastPx=input.x;}
    else if(input.held){if(st.lastPx!==null)st.tx+=(input.x-st.lastPx)*1.3*9*view.playUnit/app.clientWidth;st.lastPx=input.x;}
    else st.lastPx=null;
  }
  st.tx+=((keys.right?1:0)-(keys.left?1:0))*11*dt;
  st.tx=clamp(st.tx,-3.75,3.75);
}
function catchStepEntry(env,e,i,dt,st){
  const round={api:st.api,cat:st.cat,entries:st.entries,sp:st.sp,age:st.age,FLOOR:st.FLOOR,CATCH:st.CATCH};
  advanceEntry(env,e,st.entries[i-1],dt);
  if(e.state==='fall'&&!e.caught)fallGift(env,round,e,i,dt);
  if(e.coalOn)fallCoal(env,round,e,dt);
}
function catchSteer(st,dt){
  if(!st.env.reduced()){
    const target=st.api.result==='win' ? .47*Math.sin(st.age*9) : clamp((st.cat.position.x-st.tx)*1.6,-.55,.55);
    st.cat.turn=lerp(st.cat.turn,target,1-Math.exp(-12*dt));
  }
  st.cat.position.x+=clamp(st.tx-st.cat.position.x,-24*dt,24*dt);
}
function catchBox(st,dt){
  const {api,cat}=st;
  if(api.boxed){
    api.boxed.t+=dt;
    const k=Math.min(1,api.boxed.t/0.18),hop=Math.max(0,Math.sin(api.boxed.t*7))*.18*(api.boxed.t>0.35?1:0);
    const sz=lerp(.6,2.05,k);
    cat.position.y=lerp(-5.7,-5.3,k);
    api.boxed.gift.scale.set(sz,sz,1);
    api.boxed.gift.position.set(cat.position.x,-7.05+sz*.5-.55+hop,0);
  }else if(api.result==='win'&&!st.env.reduced())cat.position.y=-5.7+Math.abs(Math.sin(st.age*9))*.36;
}
function catchUpdate(env,st,dt){
  st.age+=dt;
  if(!st.api.result)catchControl(st,dt);
  catchSteer(st,dt);
  st.entries.forEach((e,i)=>catchStepEntry(env,e,i,dt,st));
  if(!st.api.result&&st.entries.every(e=>e.caught))st.api.result='win';
  catchBox(st,dt);
}
function catchEnd(env,st,r){
  const {api,cat,entries}=st;
  if(r==='win'){
    env.swap(cat,'catHatHappy');env.sparks(cat.position.x,-4.2,16);
    const e=entries.find(o=>o.caught);
    if(e&&!env.reduced()){
      e.gift.visible=true;e.gift.scale.set(.6,.6,1);e.gift.rotation.z=0;e.gift.turn=-.2;e.gift.shadow={y:-7.14,r:1.25};
      api.boxed={gift:e.gift,t:0};
    }else env.squash(cat,0.28,0.5);
    return;
  }
  env.swap(cat,'catHatSad');
  if(api.soot){env.soot(cat.position.x,-4.6);env.squash(cat,-0.2,0.7);}
  else env.squash(cat,-0.18,0.7);
}

export function makeCatch(env,lv){
  const {view,app,input,keys,reduced,speedMul,group,sprite,swap,sparks,soot,squash}=env;
  const sp=speedMul(lv),g=group(),api={result:null};
  const FLOOR=-6.55,CATCH=-4.5;
  const ground=sprite('ground',12,0.75,1);ground.position.set(0,-7.2,0);g.add(ground);
  const cat=sprite('catHat',3,3,6);cat.position.set(0,-5.7,0);g.add(cat);
  cat.shadow={y:-7.16,r:1.02};
  const count=lv>=2?2:1,entries=catchMakeEntries(env,g,lv,count);
  const st={env,api,lv,sp,g,FLOOR,CATCH,cat,entries,tx:0,lastPx:null,lastStamp:input.stamp,lastDown:input.downId,age:0};
  api.group=g;api.order=env.T.catch.order;api.icon='swipe';api.hint=env.T.catch.hint;
  api.cue=t=>({x:2.3*Math.sin(t*4),y:-5.9});
  api.update=dt=>catchUpdate(env,st,dt);
  api.onTimeout=()=>'lose';
  api.end=r=>catchEnd(env,st,r);
  return api;
}
