import {clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const SECONDS=[7,6.7,6.4,6.1,5.8],GOALS=[5,6,8,10,12];
const GAP=.1,PER_UNIT=3,EPS=1e-9,U=12;
const reach=st=>1+1.8*Math.min(1,st.points/st.goal);

function measure(st){
  const [a,b]=[...st.fingers.values()];
  if(b)return Math.abs(a.x-b.x);
  return a?a.side*a.x:0;
}

function handle(st,x,y){
  const side=x<0?-1:1;
  return Math.abs(x-side*reach(st))<=1&&Math.abs(y)<=1.5?side:0;
}

function gain(st,points){
  if(st.api.result)return;
  st.points+=points;
  if(st.points>=st.goal-EPS)st.api.result='win';
}

function tap(st){
  if(st.age-st.tapped<GAP-EPS)return;
  st.tapped=st.age;
  gain(st,1);
}

function grab(st,x,y,id){
  if(st.fingers.size>1)return;
  st.fingers.set(id,{x,side:handle(st,x,y)});
  st.best=measure(st);
  tap(st);
}

function pull(st,id,x){
  const finger=st.fingers.get(id);
  if(!finger)return;
  finger.x=x;
  const now=measure(st);
  if(now<=st.best)return;
  gain(st,(now-st.best)*PER_UNIT);
  st.best=now;
}

function drop(st,id){
  if(id===undefined)st.fingers.clear();
  else if(!st.fingers.delete(id))return;
  st.best=measure(st);
}

function paintBricks({C},g,half){
  const left=Math.round(-half*U),width=-2*left;
  g.fillStyle=C.ink;g.fillRect(left-1,0,width+2,43);
  g.fillStyle=C.red;g.fillRect(left,1,width,41);
  g.fillStyle=C.redD;
  for(let row=0;row<6;row++){
    const y=7+row*7;
    g.fillRect(left,y,width,1);
    for(let x=left+(row%2?5:11);x<left+width;x+=12)g.fillRect(x,y-6,1,6);
  }
  g.fillStyle=C.cream;g.fillRect(left-2,-1,width+4,5);
  for(let x=left+3;x<left+width-4;x+=9)g.fillRect(x,4,4,2);
}

function paintHandle({box,C,SKIN},g,side,at){
  const x=Math.round(side*at*U);
  box(g,x-5,-7,10,14,SKIN.gold);
  g.fillStyle=C.ink;
  g.fillRect(x-3,-1,4,2);
  for(let i=0;i<4;i++)g.fillRect(x+side*i-(side<0?1:0),i-3,1,6-2*i);
}

function paintNotches({box,SKIN},g,st){
  const step=72/st.goal;
  for(let i=0;i<st.goal;i++){
    const lit=i<Math.floor(st.points+EPS);
    box(g,Math.round(-36+i*step),46,Math.floor(step)-1,7,lit?SKIN.gold:SKIN.cream,{r:1,lip:1});
  }
}

function paintChimney(env,st,g){
  const at=reach(st);
  g.scale(1/U,1/U);
  paintBricks(env,g,at+.7);
  g.fillStyle=env.C.ink;
  for(const x of [-34,33])for(let y=-22;y<-7;y+=5)g.fillRect(x,y,2,3);
  for(const side of [-1,1])paintHandle(env,g,side,at);
  paintNotches(env,g,st);
}

function finishStretch({swap,sparks,squash,reduced},st,result){
  const {cat}=st,won=result==='win';
  swap(cat,won?'catHatHappy':'catHatSad');
  if(!won){squash(cat,-.14,.6);return;}
  cat.position.y=1.6;
  if(!reduced())sparks(0,1.6,16);
  squash(cat,.2,.5);
}

function bindStretch(env,st){
  const {api}=st;
  api.press=(x,y,id)=>grab(st,x,y,id);
  api.move=(id,x)=>pull(st,id,x);
  api.lift=id=>drop(st,id);
  api.key=k=>{if(k==='left'||k==='right')tap(st);};
  api.update=dt=>{st.age+=dt;};
  api.onTimeout=()=>{api.why=env.T.stretch.late;return 'lose';};
  api.end=result=>finishStretch(env,st,result);
}

export function makeStretch(env,lv){
  const text=env.T.stretch,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'sides',text.hint,lv,7);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay});
  const st={api,points:0,goal:GOALS[step],age:0,tapped:-1,best:0,fingers:new Map()};
  st.cat=api.add('catHat',3,0,0,2);
  api.group.add({order:3,visible:true,paint:g=>paintChimney(env,st,g)});
  bindStretch(env,st);
  if(!lv)api.cue=t=>{const at=t%1.2;return {x:lerp(1,2.8,Math.min(1,at/.9)),y:0,down:at<.9};};
  return api;
}
