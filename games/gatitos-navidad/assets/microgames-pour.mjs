import {clamp,challenge} from './microgames-kit.mjs?v=1';
import {holdControl} from './microgames-shhh.mjs?v=2';

const SECONDS=[7,6.7,6.4,6.1,5.8],FLOW=[.32,.34,.36,.38,.4],LOW=[.5,.54,.58,.62,.66];
const HIGH=.8,SETTLE=.25,LEVEL=.12,CALIBRATE=.2,START=.35,STOP=.15,EPS=1e-9,U=12,SPOUT=-26,COCOA='#6b3420';
const TILT=35*Math.PI/180;
const surface=fill=>Math.round((3.5-4*Math.min(1,fill))*U);

function recalibrate(st){
  st.level=0;st.ready=false;st.tipping=false;
}

function readTilt({sense},st,dt){
  if(!sense.orientOn){recalibrate(st);return;}
  const value=sense.tilt(dt);
  if(!st.ready){
    st.level=Math.abs(value)<=LEVEL?st.level+dt:0;
    st.ready=st.level>=CALIBRATE-EPS;
    return;
  }
  st.tipping=st.tipping?value>STOP:value>=START;
}

function serve(env,st,dt){
  const {api}=st;
  readTilt(env,st,dt);
  st.flowing=st.manual?st.hold.active:st.tipping;
  if(st.flowing){
    st.fill+=st.rate*dt;st.calm=0;
    if(st.fill>HIGH+EPS){api.result='lose';api.why=env.T.pour.spill;}
    return;
  }
  st.calm=st.fill>=st.low-EPS&&st.fill<=HIGH+EPS?st.calm+dt:0;
  if(st.calm>=SETTLE-EPS)api.result='win';
}

function paintTable({C},g){
  for(const [x,y,w,h,color] of [
    [-51,35,102,24,C.ink],[-53,37,106,20,C.ink],[-52,37,104,20,C.red],[-50,36,100,22,C.red],
    [-50,39,100,16,C.pine],[-50,51,100,4,C.pineD]
  ]){g.fillStyle=color;g.fillRect(x,y,w,h);}
  g.fillStyle=C.pineD;
  for(let x=-44;x<48;x+=8)g.fillRect(x,45,4,2);
}

function paintHandle({C},g,color,[x,y,w,h]){
  for(const [fill,p] of [[C.ink,1],[color,0]]){
    g.fillStyle=fill;
    g.fillRect(x+2-p,y-p,w-2+p,4+2*p);
    g.fillRect(x-p,y+2-p,4+2*p,h-4+2*p);
    g.fillRect(x+2-p,y+h-4-p,w-2+p,4+2*p);
  }
}

function paintEar({C},g,side){
  for(const [color,rows] of [
    [C.ink,[[11,-11,10],[13,-14,7],[15,-16,4]]],
    [C.red,[[12,-10,8],[14,-13,5],[16,-15,2]]],
    [C.hotL,[[14,-10,4],[15,-11,2]]]
  ]){
    g.fillStyle=color;
    for(const [x,y,w] of rows)g.fillRect(side<0?-x-w:x,y,w,-7-y);
  }
}

function fillBowl(g,color,top,bottom=42){
  g.fillStyle=color;
  for(const [x,to] of [[19,36],[17,39],[14,42]]){
    const end=Math.min(to,bottom);
    if(end>top)g.fillRect(-x,top,2*x,end-top);
  }
}

function paintCup(env,g){
  const {C}=env;
  paintHandle(env,g,C.red,[-30,20,10,17]);
  for(const side of [-1,1])paintEar(env,g,side);
  for(const [color,p] of [[C.ink,3],[C.wine,2],[C.redD,1],[C.ink,0]]){
    g.fillStyle=color;
    for(const [x,y,h] of [[21,-8,46],[19,38,3],[16,41,3]])g.fillRect(p-x,y+p,2*x,h);
  }
  g.fillStyle=C.red;g.fillRect(-20,-7,40,44);
  fillBowl(g,C.paper,-6);
}

function paintCocoa({C},g,fill){
  const top=surface(fill);
  fillBowl(g,C.wine,top);
  fillBowl(g,COCOA,top+3,41);
  fillBowl(g,C.cream,top,top+2);
  g.fillStyle=C.goldD;g.fillRect(-16,top+4,1,Math.max(0,34-top));
}

function paintSteam({C,reduced},g,age){
  const phase=reduced()?0:age*2;
  g.fillStyle=C.cream;
  for(const x of [3,9])for(let i=0;i<4;i++)g.fillRect(x+Math.round(Math.sin(phase+i*1.2)),-12-3*i,2,3);
}

function paintStream({C},g,fill){
  const h=surface(fill)-SPOUT;
  g.fillStyle=C.wine;g.fillRect(-4,SPOUT,5,h);
  g.fillStyle=COCOA;g.fillRect(-3,SPOUT,3,h);
  g.fillStyle=C.goldD;g.fillRect(-3,SPOUT,1,h);
}

function paintBand({C},g,low){
  const top=surface(HIGH),bottom=surface(low),mid=Math.round((top+bottom)/2);
  for(const y of [top-4,bottom]){
    g.fillStyle=C.ink;g.fillRect(-21,y,42,4);
    g.fillStyle=C.gold;g.fillRect(-20,y+1,40,2);
  }
  for(const [color,p] of [[C.ink,1],[C.lime,0]]){
    g.fillStyle=color;
    for(let i=0;i<4;i++){
      const w=1+2*p,h=2*i+1+2*p;
      g.fillRect(-24-i-p,mid-i-p,w,h);
      g.fillRect(23+i-p,mid-i-p,w,h);
    }
  }
}

function paintDrops({C},g){
  for(const [x,y] of [[-27,-7],[-31,2],[-26,16],[23,-13],[29,-7],[24,17]]){
    g.fillStyle=C.wine;
    g.fillRect(x-1,y,5,5);g.fillRect(x,y-2,3,8);
    g.fillStyle=COCOA;
    g.fillRect(x,y,3,4);g.fillRect(x+1,y-1,1,1);
    g.fillStyle=C.goldD;g.fillRect(x,y,1,2);
  }
}

function paintSpout({C},g){
  const steps=[[-15,1,6,7],[-11,-1,6,7],[-7,-2,5,5],[-3,-3,3,3]];
  g.fillStyle=C.ink;
  for(const [x,y,w,h] of steps)g.fillRect(x-1,y-1,w+2,h+(x<-3?2:1));
  g.fillStyle=C.red;
  for(const [x,y,w,h] of steps)g.fillRect(x,y,w,h);
  g.fillStyle=C.redL;
  for(const [x,y,w] of steps)g.fillRect(x,y,w-1,1);
}

function paintJar(env,g,angle){
  const {box,blit,C,SKIN}=env;
  g.save();
  g.translate(-1,SPOUT);
  g.rotate(angle);
  paintHandle(env,g,C.cream,[-44,-9,9,16]);
  box(g,-34,-11,26,25,[C.wine,C.wine,C.wine],{r:5});
  box(g,-35,-12,24,23,[C.redD,C.redD,C.wine],{r:5});
  paintSpout(env,g);
  box(g,-27,-21,7,7,SKIN.gold,{r:2});
  box(g,-37,-14,26,25,SKIN.red,{r:5});
  box(g,-33,-16,18,5,SKIN.red,{r:1});
  blit(g,'star',-29,-6);
  g.restore();
}

function paintArrow({C},g){
  g.fillStyle=C.ink;
  for(const [x,y,w,h] of [[10,-42,6,5],[15,-44,9,5],[23,-42,6,5],[26,-38,7,5],[23,-34,13,6],[26,-29,7,5]])g.fillRect(x,y,w,h);
  g.fillStyle=C.goldL;
  for(const [x,y,w,h] of [[11,-41,5,3],[16,-43,7,3],[23,-41,5,3],[27,-38,5,4],[24,-33,11,3],[27,-30,5,3],[29,-27,1,2]])g.fillRect(x,y,w,h);
}

function paintPour(env,st,g){
  g.scale(1/U,1/U);
  paintCup(env,g);
  if(st.fill>0){
    paintSteam(env,g,st.age);
    paintCocoa(env,g,st.fill);
  }
  if(st.flowing)paintStream(env,g,st.fill);
  paintBand(env,g,st.low);
  if(st.api.why===env.T.pour.spill)paintDrops(env,g);
  paintJar(env,g,st.angle);
  if(env.sense.orientOn&&!st.manual&&!st.api.result)paintArrow(env,g);
}

function tiltJar({reduced},st,dt){
  const target=st.flowing&&!st.api.result?TILT:0;
  st.angle=reduced()?target:st.angle+(target-st.angle)*(1-Math.exp(-16*dt));
}

function finishPour({swap,sparks,reduced},{cat},result){
  const won=result==='win';
  swap(cat,won?'catHatHappy':'catHatSad');
  if(won&&!reduced())sparks(0,-.5,17);
}

function bindPour(env,st){
  const {api,hold}=st;
  api.press=(x,y,id)=>{st.manual=true;hold.press(id);};
  api.key=k=>{if(hold.key(k))st.manual=true;};
  api.lift=id=>{
    hold.lift(id);
    if(id===undefined)recalibrate(st);
  };
  api.update=dt=>{
    st.age+=dt;
    if(!api.result)serve(env,st,dt);
    tiltJar(env,st,dt);
  };
  api.onTimeout=()=>{api.why=env.T.pour.late;return 'lose';};
  api.end=result=>finishPour(env,st,result);
}

export function makePour(env,lv){
  const {sense}=env,text=env.T.pour,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'hold',sense.orientOn?text.motion:text.hint,lv,7);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay,signal:'orientOn',alt:text.hint});
  const st={api,fill:0,calm:0,rate:FLOW[step],low:LOW[step],level:0,ready:false,tipping:false,manual:false,flowing:false,angle:0,age:0,hold:holdControl(env,['space'])};
  api.group.add({order:1,visible:true,paint:g=>paintPour(env,st,g)});
  api.group.add({order:0,visible:true,paint:g=>{g.scale(1/U,1/U);paintTable(env,g);}});
  st.cat=api.add('catHat',2.5,3.15,-2.4,2);
  st.cat.turn=.85;
  bindPour(env,st);
  if(!lv)api.cue=()=>({x:-2,y:2,down:st.fill<st.low});
  return api;
}
