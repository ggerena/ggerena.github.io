import {rnd,clamp,lerp,shuffle,challenge,cord} from './microgames-kit.mjs?v=1';

function linkReach(st){return Math.max(1.4,26/st.view.playUnit);}
function linkNear(st,x,y){return st.nodes.findIndex(o=>Math.hypot(o.x-x,o.y-y)<linkReach(st));}
function linkLink(st,i){
  if(i!==st.done||st.api.result)return false;
  st.done++;st.pluck=1;
  const {x,y,m}=st.nodes[i];
  st.env.squash(m,.22,.34);
  st.env.sparks(x,y,8);
  st.env.tone(520+st.done*130,.22,{to:700+st.done*150,type:'triangle',vol:.24});
  if(st.done===st.count)st.api.result='win';
  return true;
}
function linkAttempt(st,i){
  if(i<0||i>=st.count||i<st.done||linkLink(st,i))return;
  const o=st.nodes[i],{env}=st;
  env.squash(o.m,-.18,.3);
  env.say(o.x,o.y+1.1,env.T.link.wrong,env.C.hotL);
  env.sfx.tap();
}
function linkSweep(st,x,y){
  if(!st.from)st.from=[x,y];
  const [x0,y0]=st.from,dx=x-x0,dy=y-y0,length=dx*dx+dy*dy;
  while(st.done<st.count){
    const o=st.nodes[st.done],k=length?clamp(((o.x-x0)*dx+(o.y-y0)*dy)/length,0,1):1;
    if(Math.hypot(o.x-x0-k*dx,o.y-y0-k*dy)>=linkReach(st))break;
    linkLink(st,st.done);
  }
  st.from=[x,y];
}
function linkKey(st,k){
  const {count,order,aim,api}=st;
  if(k==='space'||k==='right'&&aim===st.done){
    if(st.aim<0)st.aim=order[0];
    linkAttempt(st,st.aim);
    return;
  }
  const step=k==='left'||k==='down'?-1:1,at=order.indexOf(st.aim);
  st.aim=order[at<0?(step>0?0:count-1):(at+step+count)%count];
  st.env.sfx.tap();
}
function linkUpdate(env,st,dt){
  const {input,reduced,swap,yarn,loose,nodes,pick,touch,api}=st;
  st.age+=dt;
  if(input.stamp!==st.stamp){
    st.stamp=input.stamp;
    const over=input.type==='mouse'?linkNear(st,input.x,input.y):-1;
    if(over>=0)st.aim=over;
  }
  const held=input.held&&!!st.from;
  if(!input.held)st.from=null;
  st.pluck=Math.max(0,st.pluck-dt*3.4);
  yarn.points=nodes.slice(0,st.done).map(o=>[o.x,o.y]);
  yarn.sag=reduced()?0:st.pluck*.5*Math.cos(st.pluck*16);
  loose.visible=held&&st.done>0&&st.done<st.count&&!api.result;
  if(loose.visible){
    const o=nodes[st.done-1];
    loose.points=[[o.x,o.y],[input.x,input.y]];
    loose.sag=.35;
  }
  nodes.forEach(({x,y,m,badge},i)=>{
    const next=i===st.done&&!api.result;
    swap(badge,(i<st.done?'badgeOk':next?'badgeOn':'badge')+(i+1));
    const size=badge.userData.w*(next&&!reduced()?1.1+.14*Math.sin(st.age*9):1);
    badge.scale.set(size,size);
    if(reduced())return;
    m.turn=.3*Math.sin(st.age*2.2+i*1.7);
    m.position.y=y+(api.result==='win'?Math.abs(Math.sin(st.age*9+i))*.3:0);
  });
  pick.visible=!touch.matches&&!api.result&&st.aim>=0&&!input.held;
  if(st.aim>=0)pick.position.set(nodes[st.aim].x,nodes[st.aim].y-1.9);
}
function linkEnd(env,st,r){
  const cat=st.nodes.find(o=>o.m.key==='catHat').m;
  env.swap(cat,r==='win'?'catHatHappy':'catHatSad');
  if(r==='win')st.nodes.forEach(o=>env.sparks(o.x,o.y,6));
  else env.squash(cat,-.16,.6);
}

export function makeLink(env,lv){
  const {sfx,tone,view,input,touch,reduced,swap,sparks,squash,say,C}=env;
  const count=lv>=2?4:3;
  const api=challenge(env,env.T.link.order,count>3?'link4':'link',env.T.link.hint(count),lv,7);
  api.yay=env.T.link.yay;
  const anchors=shuffle([[-2.4,3.15],[2.75,3.05],[.1,-.75],[-2.4,-4.7],[2.75,-4.8]]).slice(0,count);
  const looks=shuffle([['bell',1.95],['heart',1.85],['yarn',1.85],['gift',2.15],['fir',2]]).slice(0,count-1);
  looks.splice(Math.floor(rnd(count)),0,['catHat',2.55]);
  const yarn=cord(env,2),loose=cord(env,1);
  api.group.add(yarn);api.group.add(loose);
  const nodes=looks.map(([key,width],i)=>{
    const x=anchors[i][0]+rnd(-.3,.3),y=anchors[i][1]+rnd(-.3,.3);
    const m=api.add(key,width,x,y,4);
    m.shadow={y:y-width*(key==='fir'?.78:.53),r:width*.4};
    return {x,y,m,badge:api.add('badge'+(i+1),1.14,x-.98,y+.92,6)};
  });
  const pick=api.add('pointer',.85,0,0,7);
  pick.rotation.z=Math.PI/2;
  const order=nodes.map((_,i)=>i).sort((a,b)=>nodes[a].x-nodes[b].x);
  const st={env,api,lv,count,view,nodes,order,yarn,loose,pick,input,swap,touch,reduced,
    done:0,aim:-1,age:0,pluck:0,from:null,stamp:input.stamp};
  api.cue=t=>{
    const speed=t*1.5%(count+.4),i=Math.min(count-1,Math.floor(speed)),next=nodes[Math.min(count-1,i+1)];
    const k=clamp((speed-i)*1.25,0,1);
    return {x:lerp(nodes[i].x,next.x,k),y:lerp(nodes[i].y,next.y,k)-.2,down:speed<count-.6};
  };
  api.press=(x,y)=>{st.from=[x,y];linkAttempt(st,linkNear(st,x,y));};
  api.drag=(x,y)=>linkSweep(st,x,y);
  api.digit=i=>linkAttempt(st,i);
  api.key=k=>linkKey(st,k);
  api.update=dt=>linkUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.link.late;return 'lose';};
  api.end=r=>linkEnd(env,st,r);
  api.update(0);
  return api;
}
