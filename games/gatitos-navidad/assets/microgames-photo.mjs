import {rnd,clamp,challenge,cord} from './microgames-kit.mjs?v=1';

const POSES=['cat','catUp','catHatHappy'];

function photoPose(st,m,index,base){
  const key=st.poses[index];
  st.env.swap(m,key);
  m.position.y=base+(key==='catHatHappy'?m.userData.w*.079:0);
}
function photoTurn(st,i){
  st.selected=i;
  for(const cat of st.pairs.find(pair=>pair.includes(i))){
    st.state[cat]=(st.state[cat]+1)%st.P;
    st.hops[cat]=1;
    st.env.squash(st.cats[cat],.16,.28);
  }
  st.env.sfx.tap();
  if(st.state.every((index,cat)=>index===st.target[cat]))st.api.result='win';
}
function photoOverlay(st){
  const {api,state,target,toUi,ctx,blit,GAP}=st;
  if(api.result)return;
  state.forEach((index,i)=>{
    if(index!==target[i])return;
    const [px,py]=toUi((i-1)*2.06,1.98);
    blit(ctx,'star',px-5,py-5);
    const [cx,cy]=toUi((i-1)*GAP,-.15);
    blit(ctx,'star',cx-5,cy-5);
  });
}
function photoMiss(st,t){
  const {ctx,C,GAP,toUi,state,target}=st,grow=t%.4<.2?0:.12;
  const frame=(x,y,w,h)=>{
    const [left,top]=toUi(x-w/2-grow,y+h/2+grow),[right,bottom]=toUi(x+w/2+grow,y-h/2-grow);
    for(const [color,line] of [[C.ink,5],[C.hot,2.5]]){
      ctx.strokeStyle=color;ctx.lineWidth=line;
      ctx.strokeRect(left,top,right-left,bottom-top);
    }
  };
  state.forEach((index,i)=>{
    if(index===target[i])return;
    frame((i-1)*2.06,3.7,1.9,2.2);
    frame((i-1)*GAP,-1.75,2.7,3.1);
  });
}
function photoUpdate(env,st,dt){
  const {cats,hops,api,reduced,pairs,rope,poses,state,pick,touch,GAP,camera,flash}=st;
  st.age+=dt;
  cats.forEach((m,i)=>{
    hops[i]=Math.max(0,hops[i]-dt*5);
    photoPose(st,m,state[i],-1.75);
    if(reduced())return;
    m.position.y+=Math.sin(hops[i]*Math.PI)*.34+(api.result==='win'?Math.abs(Math.sin(st.age*9+i))*.3:0);
    m.turn=.1*Math.sin(st.age*2+i*2);
  });
  const pair=pairs.find(o=>o.length===2);
  if(pair){
    rope.points=pair.map(i=>[cats[i].position.x,cats[i].position.y-.5-(poses[state[i]]==='catHatHappy'?.22:0)]);
    rope.sag=.45;
  }
  pick.visible=!touch.matches&&!api.result;
  pick.position.x=(st.selected-1)*GAP;
  camera.opacity=api.result==='win'?1:.65;
  camera.turn=reduced()?0:.26*Math.sin(st.age*2.2);
  flash.power=Math.max(0,flash.power-dt*2.6);
  flash.visible=flash.power>0;
}
function photoEnd(env,st,r){
  if(r==='win'){
    if(!env.reduced())st.flash.power=.95;
    env.tone(2400,.05,{type:'square',vol:.12});env.tone(1500,.07,{type:'square',vol:.12,delay:.08});
    env.squash(st.camera,.2,.4);
    env.sparks(0,-4.7,16);
  }else env.squash(st.camera,-.16,.5);
}

export function makePhoto(env,lv){
  const {sfx,tone,ctx,touch,reduced,swap,sparks,squash,say,toUi,C,blit}=env;
  const tied=lv>=2,poses=lv===0?['cat','catHatHappy']:POSES,P=poses.length;
  const api=challenge(env,env.T.photo.order,'pose',tied?env.T.photo.tied:env.T.photo.hint,lv,7.5);
  api.goal=env.T.photo.goal;
  api.yay=env.T.photo.yay;
  api.taps=true;
  const GAP=2.95,pairs=tied?(Math.random()<.5?[[0,1],[2]]:[[0],[1,2]]):[[0],[1],[2]];
  const target=[0,1,2].map(()=>Math.floor(rnd(P)));
  if(target.every(pose=>pose===target[0]))target[Math.floor(rnd(3))]=(target[0]+1)%P;
  const state=target.slice();
  for(let left=lv<1?2:3,used=pairs.map(()=>0);left>0;){
    const i=Math.floor(rnd(pairs.length));
    if(used[i]===P-1)continue;
    used[i]++;left--;
    for(const cat of pairs[i])state[cat]=(state[cat]+P-1)%P;
  }
  const photo=api.add('photo',6.9,0,3.72,1);
  photo.scale.y=photo.userData.h=6.9*78/128;
  const st={env,api,lv,ctx,C,blit,toUi,pairs,poses,P,target,state,touch,reduced,GAP,selected:1,age:0,hops:[0,0,0]};
  target.forEach((index,i)=>{const m=api.add('cat',1.92,(i-1)*2.06,0,2);photoPose(st,m,index,3.7);});
  const ground=api.add('ground',12,0,-3.16,1);
  ground.scale.y=ground.userData.h=.75;
  const rope=cord(env,7);
  rope.visible=tied;
  api.group.add(rope);
  st.rope=rope;
  st.cats=state.map((index,i)=>{
    const m=api.add('cat',2.85,(i-1)*GAP,0,6);
    m.shadow={y:-3.08,r:1.02};
    return m;
  });
  const camera=api.add('camera',1.65,0,-6.25,4);
  camera.opacity=.65;
  camera.shadow={y:-7.05,r:.7};
  const pick=api.add('pointer',.85,0,-4.05,5);
  pick.rotation.z=Math.PI/2;
  const flash={order:30,visible:false,power:0,paint(g){g.globalAlpha=this.power;g.fillStyle='#fffdf2';g.fillRect(-30,-30,60,60);}};
  api.group.add(flash);
  st.camera=camera;st.pick=pick;st.flash=flash;
  api.cue=t=>{
    const wrong=state.findIndex((index,i)=>index!==target[i]);
    return {x:(Math.max(0,wrong)-1)*GAP,y:-1.9,down:t%.7>.3};
  };
  api.press=(x,y)=>{
    if(y<1.4&&y>-4.6){photoTurn(st,clamp(Math.round(x/GAP)+1,0,2));return;}
    if(y<=-4.6){squash(camera,.12,.25);sfx.tap();say(0,-4.9,env.T.photo.tapCats,C.goldL);}
  };
  api.digit=i=>{if(i<3)photoTurn(st,i);};
  api.key=k=>{
    if(k==='left'||k==='right'){st.selected=(st.selected+(k==='left'?2:1))%3;sfx.tap();}
    else photoTurn(st,st.selected);
  };
  api.overlay=()=>photoOverlay(st);
  api.resultOverlay=t=>photoMiss(st,t);
  api.update=dt=>photoUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.photo.late;return 'lose';};
  api.end=r=>photoEnd(env,st,r);
  api.update(0);
  return api;
}
