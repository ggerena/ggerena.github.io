import {clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const SECONDS=[7,6.7,6.4,6.1,5.8],GOALS=[5,6,8,10,12];
const GAP=.1,PER_UNIT=3,EPS=1e-9,U=12,RIM=5,FLOOR=44,BASE=31;
const JAG=[0,1,2,1,-1,-2];
const CORD=[[-5,-9,11,2],[-7,-8,3,2],[5,-8,3,2],[-9,-6,2,14],[8,-6,2,14]];
const BACK_FOLDS=[[-.85,15],[.8,17],[-.45,20],[.4,19]],FRONT_FOLDS=[[-.95,13],[.95,12],[.65,10],[-.65,11]];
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

const opening=st=>(reach(st)-1)/1.8;
const bagHalf=(st,y)=>Math.round(lerp(reach(st)*U+3,BASE,Math.min(1,(y-RIM)/(FLOOR-RIM))**.6));

function paintBody(g,st,color,dx,pad=0){
  g.fillStyle=color;
  for(let y=RIM-pad;y<FLOOR+pad;y++){
    const half=bagHalf(st,clamp(y,RIM,FLOOR))+pad;
    g.fillRect(dx-half,y,2*half,1);
  }
}

function paintGusset({C},g,st){
  const depth=3+Math.round(4*opening(st));
  for(let dx=depth;dx>=0;dx--)paintBody(g,st,C.ink,dx,1);
  for(let dx=depth;dx>0;dx--)paintBody(g,st,dx%3===1?C.wine:C.redD,dx);
}

function paintFront({C},g,st){
  paintBody(g,st,C.redD,0);
  paintBody(g,st,C.red,-2);
  g.fillStyle=C.redL;
  for(let y=RIM;y<FLOOR-3;y++)g.fillRect(-bagHalf(st,y),y,y<RIM+2?2*bagHalf(st,y):1,1);
  g.fillStyle=C.redD;g.fillRect(-BASE,FLOOR-3,2*BASE,3);
  g.fillStyle=C.gold;
  for(const [x,y] of [[13,18],[21,28],[10,34],[-6,37]]){g.fillRect(x,y-1,1,3);g.fillRect(x-1,y,3,1);}
}

function paintTag({C},g){
  for(const [color,x,y,w,h] of [
    [C.ink,-17,8,1,13],[C.ink,-23,20,13,18],[C.creamD,-22,21,11,16],[C.cream,-22,21,11,14],[C.ink,-17,22,1,1],
    [C.pine,-17,24,1,2],[C.pine,-18,26,3,2],[C.pine,-19,28,5,2],[C.pine,-20,30,7,2],[C.goldD,-17,32,1,2]
  ]){g.fillStyle=color;g.fillRect(x,y,w,h);}
}

function ripRows(st){
  const won=st.api.result==='win',open=opening(st),rows=[];
  const depth=won?32:Math.round(26*open),wide=won?18:2+9*open;
  for(let i=0;i<depth;i++){
    const half=Math.round(wide*(1-i/depth))+JAG[i%JAG.length];
    if(half>0)rows.push([JAG[(i+2)%JAG.length],RIM+i,half]);
  }
  return rows;
}

function paintRip({C},g,st){
  const rows=ripRows(st);
  for(const [color,pad] of [[C.ink,2],[C.cream,1]]){
    g.fillStyle=color;
    for(const [x,y,half] of rows)g.fillRect(x-half-pad,y,2*(half+pad),1+pad);
  }
  for(const [x,y,half] of rows)g.clearRect(x-half,y-1,2*half,2);
}

function paintFlaps({C},g){
  for(const side of [-1,1])for(const [color,pad] of [[C.ink,1],[C.redL,0],[C.redD,-1]]){
    g.fillStyle=color;
    for(let i=-pad;i<16+pad;i++){
      const w=Math.max(1,16-Math.max(0,i))+2*pad;
      g.fillRect(side*28-(side<0?w-8-pad:8+pad),RIM+i,w,1);
    }
  }
}

function paintFold(g,[light,dark,ink],x,base,size){
  for(const [color,pad] of [[ink,1],[dark,0]]){
    g.fillStyle=color;
    for(let i=-pad;i<size;i++){
      const half=(Math.max(0,i)>>1)+pad;
      g.fillRect(x-half,base-size+i,2*half+1,1);
    }
  }
  g.fillStyle=light;
  for(let i=1;i<size;i++)g.fillRect(x-(i>>1),base-size+i,(i>>1)+1,1);
}

function paintTissue({C},g,st,folds){
  const half=reach(st)*U,skins=[[C.cream,C.creamD,C.ink],[C.goldL,C.gold,C.ink]];
  folds.forEach(([at,size],i)=>paintFold(g,skins[i%2],Math.round(at*half),RIM+3,size));
}

function paintInside(env,st,g){
  const {C}=env;
  g.fillStyle='#2b142055';
  g.fillRect(-BASE-3,FLOOR-1,2*BASE+12,4);
  paintTissue(env,g,st,BACK_FOLDS);
  paintBody(g,st,C.ink,0,1);
  paintBody(g,st,C.wine,0);
}

function paintOutside(env,st,g){
  paintTissue(env,g,st,FRONT_FOLDS);
  paintGusset(env,g,st);
  paintFront(env,g,st);
  paintTag(env,g);
  if(st.points>0)paintRip(env,g,st);
  if(st.api.result==='win')paintFlaps(env,g);
  for(const side of [-1,1])paintHandle(env,g,side,reach(st));
  paintNotches(env,g,st);
}

function pixelLayer(env,st,order,paint){
  const sheet=env.mkCanvas(128,112),pen=sheet.getContext('2d');
  pen.translate(64,48);
  return {order,visible:true,paint(g){
    pen.clearRect(-64,-48,128,112);
    paint(env,st,pen);
    g.drawImage(sheet,-64/U,-48/U,128/U,112/U);
  }};
}

function paintHandle({box,C,SKIN},g,side,at){
  const x=Math.round(side*at*U);
  for(const [color,pad] of [[C.ink,1],[C.gold,0]]){
    g.fillStyle=color;
    for(const [dx,y,w,h] of CORD)g.fillRect(x+dx-pad,y-pad,w+2*pad,h+2*pad);
  }
  g.fillStyle=C.goldL;g.fillRect(x-5,-9,10,1);
  for(let y=-5;y<8;y+=3){g.fillRect(x-9,y,2,1);g.fillRect(x+8,y,2,1);}
  box(g,x-7,-5,15,11,SKIN.gold,{r:2,lip:1});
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

function finishStretch({swap,sparks,squash,reduced},st,result){
  const {cat}=st,won=result==='win';
  swap(cat,won?'catHatHappy':'catHatSad');
  if(!won){squash(cat,-.14,.6);return;}
  cat.position.y=2.1;
  if(!reduced())sparks(0,2.1,16);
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
  st.cat=api.add('catHat',3,0,1.2,2);
  api.group.add(pixelLayer(env,st,1,paintInside));
  api.group.add(pixelLayer(env,st,3,paintOutside));
  bindStretch(env,st);
  if(!lv)api.cue=t=>{const at=t%1.2;return {x:lerp(1,2.8,Math.min(1,at/.9)),y:0,down:at<.9};};
  return api;
}
