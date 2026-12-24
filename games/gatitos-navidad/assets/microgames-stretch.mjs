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

function paintDepth({C},g,right){
  g.fillStyle=C.ink;g.fillRect(right,2,4,43);
  g.fillStyle=C.redD;g.fillRect(right,3,3,39);
  g.fillStyle=C.wine;
  g.fillRect(right+2,4,1,38);
  for(let y=9;y<42;y+=7)g.fillRect(right,y,2,1);
}

function paintSnow({C},g,left,width){
  g.fillStyle=C.ink;g.fillRect(left-3,-3,width+9,8);
  g.fillStyle=C.creamD;g.fillRect(left-2,-2,width+7,6);
  g.fillStyle=C.cream;g.fillRect(left-2,-2,width+7,5);
  for(let x=left+3;x<left+width-4;x+=9){
    g.fillStyle=C.creamD;g.fillRect(x,4,4,3);
    g.fillStyle=C.cream;g.fillRect(x,2,4,4);
  }
}

function paintBricks(env,g,half){
  const {C}=env,left=Math.round(-half*U),width=-2*left;
  g.fillStyle=C.ink;g.fillRect(left-1,0,width+2,45);
  g.fillStyle=C.red;g.fillRect(left,1,width,41);
  g.fillStyle=C.redD;
  for(let row=0;row<6;row++){
    const y=7+row*7;
    g.fillRect(left,y,width,1);
    for(let x=left+(row%2?5:11);x<left+width;x+=12)g.fillRect(x,y-6,1,6);
  }
  g.fillStyle=C.wine;g.fillRect(left,42,width+3,2);
  paintDepth(env,g,left+width);
  paintSnow(env,g,left,width);
}

function paintHandle({box,C,SKIN},g,side,at){
  const x=Math.round(side*at*U);
  box(g,x-3,-11,6,6,SKIN.gold,{r:1});
  box(g,x-7,-7,15,15,SKIN.gold,{r:4});
  g.fillStyle=C.ink;
  g.fillRect(x-(side<0?0:4),-1,5,3);
  for(let i=0;i<4;i++)g.fillRect(x+side*(i+1),i-3,1,7-2*i);
}

function paintNotches({C},g,st){
  const step=72/st.goal,w=Math.min(8,Math.floor(step)-1),lit=Math.floor(st.points+EPS);
  g.fillStyle=C.ink;g.fillRect(-39,47,78,2);
  g.fillStyle=C.pine;g.fillRect(-38,47,76,1);
  for(let i=0;i<st.goal;i++){
    const x=Math.round(-36+(i+.5)*step-w/2),on=i<lit;
    g.fillStyle=C.ink;g.fillRect(x,48,w,8);g.fillRect(x+1,56,w-2,1);
    g.fillStyle=on?[C.hot,C.gold,C.lime][i%3]:C.pineD;g.fillRect(x+1,50,w-2,6);
    g.fillStyle=on?C.cream:C.pine;g.fillRect(x+1,50,1,3);
  }
}

function paintChimney(env,st,g){
  const at=reach(st);
  g.scale(1/U,1/U);
  paintBricks(env,g,at+.7);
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
  for(const side of [-1,1])api.add('fir',2,side*3.45,-1.9,1);
  st.cat=api.add('catHat',3,0,.65,2);
  api.group.add({order:3,visible:true,paint:g=>paintChimney(env,st,g)});
  bindStretch(env,st);
  if(!lv)api.cue=t=>{const at=t%1.2;return {x:lerp(1,2.8,Math.min(1,at/.9)),y:0,down:at<.9};};
  return api;
}
