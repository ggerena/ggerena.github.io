import {rnd,clamp,lerp,challenge,cord} from './microgames-kit.mjs?v=1';

function stampPending(st){
  return st.marks.filter(mark=>!mark.done).sort((a,b)=>Math.abs(a.slot-st.slot)-Math.abs(b.slot-st.slot))[0];
}
function stampPull(st,dir){
  const {env,cats}=st;
  const cat=cats[dir<0?0:1];
  st.last=dir;cat.pull=.26;
  env.squash(cat.arrow,.23,.24);env.squash(cat.m,.14,.26);
  if(Math.abs(st.slot+dir)>2){env.sfx.tap();env.squash(st.tag,-.06,.22);return;}
  st.slot+=dir;
  env.sfx.swipe();
}
function stampSlide(st,dt){
  const gap=st.slot*st.GAP-st.tag.position.x,step=(13+st.lv)*dt;
  st.tag.position.x+=clamp(gap,-step,step);
  st.lean=lerp(st.lean,clamp(gap*.22,-.3,.3),1-Math.exp(-16*dt));
}
function stampMarks(env,st){
  for(const mark of st.marks){
    if(mark.done&&mark.m.key==='slot'&&st.press<.62){
      env.swap(mark.m,'print');
      env.squash(mark.m,.25,.3);
      env.sparks(mark.m.position.x,st.PAPER,9,['#fc5849','#ffb12c','#fffdf2']);
      env.tone(150,.16,{to:60,vol:.4,type:'triangle'});
      if(st.marks.every(o=>o.m.key==='print'))st.api.result='win';
      else env.sfx.one();
    }
    mark.m.opacity=mark.m.key==='slot'&&!env.reduced()?.78+.22*Math.sin(st.age*8):1;
  }
}
function stampCats(env,st,dt){
  st.cats.forEach((cat,i)=>{
    cat.pull=Math.max(0,cat.pull-dt);
    if(st.api.result)return;
    env.swap(cat.m,cat.pull?'catUp':'cat');
    cat.m.position.x=(i?1:-1)*(2.7+(cat.pull&&!env.reduced()?.16:0));
  });
  if(st.api.result==='win'&&!env.reduced())st.cats.forEach(({m},i)=>{m.position.y=-3.5+Math.abs(Math.sin(st.age*9+i))*.36;});
}
function stampUpdate(env,st,dt){
  st.age+=dt;
  st.press=Math.max(0,st.press-dt*4.2);
  if(st.press<.45)stampSlide(st,dt);
  if(!st.api.result&&!st.press){
    const mark=st.marks.find(o=>!o.done&&Math.abs(o.m.position.x-st.tag.position.x)<.28);
    if(mark){mark.done=true;st.press=1;}
  }
  const down=st.press>.3?Math.sin(Math.min(1,(1-st.press)/.4)*Math.PI/2):st.press/.3;
  st.tag.position.y=st.REST-(st.press?1.62*down:0);
  st.tag.rotation.z=env.reduced()||st.press?0:st.lean+.03*Math.sin(st.age*4);
  st.tag.turn=env.reduced()?0:.16*Math.sin(st.age*2.6)+st.lean;
  stampMarks(env,st);
  st.rail.points=[[-30,4.62],[-12,4.62],[st.tag.position.x,st.tag.position.y+1.28],[12,4.62],[30,4.62]];
  stampCats(env,st,dt);
}
function stampEnd(env,st,r){
  st.cats.forEach(({m})=>{env.swap(m,r==='win'?'catHappy':'catSad');env.squash(m,r==='win'?.2:-.14,.5);});
  if(r==='win')env.sparks(0,.4,16);
}

export function makeStamp(env,lv){
  const {sfx,tone,reduced,swap,face,sparks,squash}=env;
  const api=challenge(env,env.T.stamp.order,'sides',env.T.stamp.hint,lv,7);
  api.duration=Math.max(5.8,7-.2*lv);
  api.goal=env.T.stamp.goal;
  api.yay=env.T.stamp.yay;
  api.taps=true;
  const GAP=1.62,REST=3.02,PAPER=-.02;
  const far=rnd(-1,1)<0?-2:2,routes=lv>=2?[[-1,1,far]]:[[-1,1],[-Math.sign(far),far]];
  const slots=routes[Math.floor(rnd(routes.length))];
  const rail=cord(env,0);
  api.group.add(rail);
  const sheet=api.add('sheet',8.5,0,PAPER,1);
  sheet.scale.y=sheet.userData.h=8.5*52/172;
  const marks=slots.map(slot=>({slot,done:false,m:api.add('slot',1.6,slot*GAP,PAPER,2)}));
  const tag=api.add('tag',1.62,0,REST,5);
  const cats=[-1,1].map(side=>{
    const m=api.add('cat',3,side*2.7,-3.5,6),arrow=api.add('arrow',1.9,side*2.7,-6.15,3);
    face(m,side);face(arrow,side);
    m.shadow={y:-4.84,r:1.08};
    return {m,arrow,pull:0};
  });
  const st={env,api,lv,GAP,REST,PAPER,rail,sheet,marks,tag,cats,slot:0,press:0,age:0,lean:0,last:1};
  api.cue=t=>{const mark=stampPending(st);return {x:(mark&&mark.slot<st.slot?-1:1)*2.7,y:-6.2,down:t%.7>.3};};
  api.press=x=>stampPull(st,x<0?-1:1);
  api.key=k=>stampPull(st,k==='left'?-1:k==='right'?1:st.last);
  api.update=dt=>stampUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.stamp.late;return 'lose';};
  api.end=r=>stampEnd(env,st,r);
  api.update(0);
  return api;
}
