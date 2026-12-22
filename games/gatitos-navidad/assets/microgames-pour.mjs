import {clamp,challenge} from './microgames-kit.mjs?v=1';
import {holdControl} from './microgames-shhh.mjs?v=1';

const SECONDS=[7,6.7,6.4,6.1,5.8],FLOW=[.32,.34,.36,.38,.4],LOW=[.5,.54,.58,.62,.66];
const HIGH=.8,SETTLE=.25,LEVEL=.12,CALIBRATE=.2,START=.35,STOP=.15,EPS=1e-9,U=12;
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

function paintLiquid({C},g,fill){
  g.fillStyle=C.ink;g.fillRect(-17,-8,34,52);
  g.fillRect(15,4,11,22);
  g.fillStyle=C.creamD;g.fillRect(16,7,7,16);
  g.fillStyle=C.paper;g.fillRect(-15,-6,30,48);
  const top=surface(fill);
  g.fillStyle=C.wine;g.fillRect(-15,top,30,42-top);
}

function paintBand({C},g,low){
  const top=surface(HIGH),bottom=surface(low);
  g.fillStyle=C.lime;
  for(let y=top+1;y<bottom;y+=2)for(let x=-15+(y&3?2:0);x<15;x+=4)g.fillRect(x,y,2,1);
  g.fillStyle=C.gold;
  for(const y of [top,bottom])g.fillRect(-18,y-1,39,2);
  g.fillRect(19,top,2,bottom-top);
}

function paintDrops({C},g){
  g.fillStyle=C.wine;
  for(const [x,y] of [[-22,-6],[-25,3],[-21,12],[23,-9],[28,-1],[30,31]]){
    g.fillRect(x,y,3,4);
    g.fillRect(x+1,y-2,1,2);
  }
}

function paintJar({box,C,SKIN},g,angle){
  g.save();
  g.translate(-1,-20);
  g.rotate(angle);
  box(g,-36,-6,11,17,SKIN.gold,{r:3});
  g.fillStyle=C.paper;g.fillRect(-33,-2,5,9);
  g.fillStyle=C.ink;
  for(let i=0;i<9;i++)g.fillRect(-10+i,-1+Math.floor(i/3)-3,1,8-Math.floor(i/2));
  g.fillStyle=C.cream;
  for(let i=0;i<8;i++)g.fillRect(-10+i,-2+Math.floor(i/3),1,5-Math.floor(i/2));
  box(g,-30,-12,21,27,SKIN.cream,{r:4,line:2});
  g.fillStyle=C.red;g.fillRect(-28,0,17,4);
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
  paintLiquid(env,g,st.fill);
  if(st.flowing){
    g.fillStyle=env.C.wine;
    g.fillRect(-3,-20,3,surface(st.fill)+20);
  }
  paintBand(env,g,st.low);
  if(st.api.why===env.T.pour.spill)paintDrops(env,g);
  paintJar(env,g,st.angle);
  if(env.sense.orientOn&&!st.manual&&!st.api.result)paintArrow(env,g);
}

function tiltJar({reduced},st,dt){
  const target=st.flowing&&!st.api.result?TILT:0;
  st.angle=reduced()?target:st.angle+(target-st.angle)*(1-Math.exp(-16*dt));
}

function finishPour({sparks,reduced},result){
  if(result==='win'&&!reduced())sparks(0,-.5,17);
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
    if(!api.result)serve(env,st,dt);
    tiltJar(env,st,dt);
  };
  api.onTimeout=()=>{api.why=env.T.pour.late;return 'lose';};
  api.end=result=>finishPour(env,result);
}

export function makePour(env,lv){
  const {sense}=env,text=env.T.pour,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'hold',sense.orientOn?text.motion:text.hint,lv,7);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay,signal:'orientOn',alt:text.hint});
  const st={api,fill:0,calm:0,rate:FLOW[step],low:LOW[step],level:0,ready:false,tipping:false,manual:false,flowing:false,angle:0,hold:holdControl(env,['space'])};
  api.group.add({order:1,visible:true,paint:g=>paintPour(env,st,g)});
  bindPour(env,st);
  if(!lv)api.cue=()=>({x:-2,y:2,down:st.fill<st.low});
  return api;
}
