import {rnd,clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const CAT_Y=-3.6,HOLD=4.5,HEART_EVERY=.5;
const inside=(m,x,y,rx,ry)=>Math.abs(x-m.position.x)<rx&&Math.abs(y-m.position.y)<ry;

function moveKeyPaw({keys},st,dt){
  if(keys.space&&!st.grip){
    st.grip='key';
    if(!st.started)st.x=st.cat.position.x;
  }
  if(st.grip!=='key')return;
  if(!keys.space){st.grip=null;return;}
  st.y=st.cat.position.y;
  st.x=clamp(st.x+((keys.right?1:0)-(keys.left?1:0))*5.4*dt,-3.6,3.6);
}

function moveSleeper({reduced},st,dt){
  const {cat,lv}=st;
  if(st.started&&lv>0){
    st.route+=dt;
    cat.position.x=st.dir*2.5*Math.sin(Math.min(1.7,.65+.25*lv)*st.route);
    if(lv>1)cat.position.y=CAT_Y+.6*Math.sin(2.1*st.route);
  }
  cat.shadow.y=cat.position.y-1.15;
  if(!reduced()&&!st.api.result)cat.turn=.12*Math.sin(st.age*2);
}

function hopGift({reduced,sfx},st,dt){
  const {gift,lv}=st,every=Math.max(.65,1.05-.1*lv);
  st.hop+=dt;
  if(st.hop>every){
    st.hop=0;
    st.from=[gift.position.x,st.floor];
    st.to=[-Math.sign(gift.position.x||1)*rnd(.6,2.5),rnd(.1,1.3)];
    sfx.tap();
  }
  const k=Math.min(1,st.hop/.5);
  st.floor=lerp(st.from[1],st.to[1],k);
  gift.position.set(lerp(st.from[0],st.to[0],k),st.floor+(reduced()?0:Math.sin(k*Math.PI)*1.1));
  gift.shadow.y=st.floor-1.75;
  if(!reduced())gift.rotation.z=k<1?0:.12*Math.sin(st.age*26);
}

function purr({sprite,addPart,tone,sense,reduced},st,dt){
  st.purr-=dt;
  if(st.purr>0)return;
  st.purr=HEART_EVERY;
  tone(68,.32,{type:'sawtooth',vol:.09,lp:260});
  sense.buzz(18);
  if(reduced())return;
  const heart=sprite('heart',.7,.7,21);
  heart.position.set(st.cat.position.x+rnd(-1.2,1.2),st.cat.position.y+1.1);
  addPart(heart,{vy:1.5,life:.9,max:.9});
}

function judgeHold(env,st,dt){
  const {api,cat}=st,text=env.T.hold;
  if(st.grip&&inside(cat,st.x,st.y,2,1.8)){
    st.started=true;st.loose=0;
    st.kept+=dt;
    purr(env,st,dt);
    if(st.kept>=HOLD)api.result='win';
    return;
  }
  if(!st.started)return;
  st.loose+=dt;
  if(st.loose<=(st.lv?.2:.4))return;
  api.why=st.grip?text.lost:text.dropped;
  api.result='lose';
}

function drawBait({ctx,T,C,SKIN,view,toUi,box,label,measure},{gift,age},calm){
  const [x,y]=toUi(gift.position.x,gift.position.y+2.45),w=Math.ceil(measure(ctx,T.hold.bait,15))+16;
  const cx=Math.round(clamp(x,w/2+4,view.page.w-w/2-4)),top=Math.round(y-10+(calm?0:Math.sin(age*9)));
  box(ctx,cx-(w>>1),top-5,w,25,SKIN.gold,{drop:3,line:2});
  ctx.fillStyle=C.ink;ctx.fillRect(Math.round(x)-3,top+19,7,3);ctx.fillRect(Math.round(x)-1,top+22,3,3);
  label(ctx,T.hold.bait,cx,top+15,15,C.ink);
}

export function makeHold(env,lv){
  const {input,ctx,toUi,hand,meterBar,reduced,swap,sparks,soot,squash}=env,text=env.T.hold;
  const api=challenge(env,text.order,lv?'follow':'hold',lv?text.follow:text.hint,lv,7.5);
  api.duration=Math.max(6.5,7.5-.25*lv);
  api.goal=text.goal;
  api.yay=text.yay;
  const cat=api.add('catSleep',3.9,0,CAT_Y,5),gift=api.add('gift',3.5,1.6,.6,4);
  cat.shadow={y:CAT_Y-1.15,r:1.7};
  gift.shadow={y:-1.15,r:1.5};
  const st={api,lv,cat,gift,grip:null,x:0,y:CAT_Y,started:false,kept:0,loose:0,age:0,route:0,purr:0,
    dir:Math.random()<.5?-1:1,hop:.4,floor:.6,from:[1.6,.6],to:[1.6,.6]};
  const grab=(x,y,id)=>{
    if(!inside(cat,x,y,2,1.8))return false;
    if(!st.grip)Object.assign(st,{grip:'finger'+id,x,y});
    return true;
  };
  api.begin=()=>{if(input.held)grab(input.x,input.y,input.id);};
  api.press=(x,y,id)=>{
    if(grab(x,y,id)||!inside(gift,x,y,1.8,1.8))return;
    api.why=text.touched;
    api.result='lose';st.tempted=true;
  };
  api.move=(id,x,y)=>{if(st.grip==='finger'+id)Object.assign(st,{x,y});};
  api.lift=id=>{if(id===undefined||st.grip==='finger'+id)st.grip=null;};
  api.cue=()=>({x:cat.position.x,y:cat.position.y,down:true});
  api.overlay=()=>{
    drawBait(env,st,reduced());
    meterBar(ctx,...toUi(0,-6.3),Math.min(1,st.kept/HOLD),'heart');
    if(st.grip==='key')hand(ctx,...toUi(st.x,st.y),2,true,false);
  };
  api.update=dt=>{
    st.age+=dt;
    if(api.result)return;
    moveKeyPaw(env,st,dt);
    moveSleeper(env,st,dt);
    hopGift(env,st,dt);
    judgeHold(env,st,dt);
  };
  api.onTimeout=()=>{api.why=text.late;return 'lose';};
  api.end=r=>{
    swap(cat,r==='win'?'catHappy':'catSad');
    cat.position.y+=.5;
    if(r==='win'){sparks(cat.position.x,cat.position.y+1,16);squash(cat,.2,.5);squash(gift,-.3,.6);return;}
    squash(cat,-.12,.5);
    if(st.tempted){swap(gift,'coal');soot(gift.position.x,gift.position.y);}
  };
  return api;
}
