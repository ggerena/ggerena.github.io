import {rnd,lerp,challenge} from './microgames-kit.mjs?v=1';

const LIGHT=2.5,WARM=.4,DEAF=.3;
const EYES=[[-3,-3.9],[-1.2,-5.1],[3,-3.9]];

function paintNight(g,st){
  g.fillStyle='rgba(20,12,44,'+(.9-.72*st.glow)+')';
  g.fillRect(-60,-60,120,120);
  if(st.glow<.05)return;
  for(const [r,a] of [[4.6,.1],[3.7,.13],[2.7,.16]]){
    g.fillStyle='rgba(255,226,120,'+a*st.glow+')';
    g.beginPath();g.arc(0,.9,r,0,Math.PI*2);g.fill();
  }
}

function paintEyes(g,st,C){
  if(st.glow>.45)return;
  EYES.forEach(([x,y],i)=>{
    if((st.age+i*1.1)%2.3<.13)return;
    const color=i===2?C.redL:C.goldL;
    for(const dx of [-.38,.38]){
      g.fillStyle=color;g.fillRect(x+dx-.24,-y-.2,.48,.4);g.fillRect(x+dx-.16,-y-.28,.32,.56);
      g.fillStyle=C.ink;g.fillRect(x+dx-.06,-y-.22,.12,.44);
    }
  });
}

function switchOn({sfx,sparks},st){
  Object.assign(st,{lit:true,ever:true,onFor:0,stay:WARM+st.base*rnd(.95,1.05)});
  sfx.one();
  sparks(0,1.5,8);
}

function switchOff({sfx},st){
  st.lit=false;st.deaf=DEAF;
  sfx.swipe();
}

function runLight(env,st,dt){
  const {swap,sense}=env,{api,rogue}=st,heard=sense.clap(dt);
  st.deaf=Math.max(0,st.deaf-dt);
  if(!st.lit){
    if(heard&&!st.deaf)switchOn(env,st);
    return;
  }
  st.onFor+=dt;
  if(st.onFor>WARM)st.light+=dt;
  if(st.light>=LIGHT){api.result='win';return;}
  swap(rogue,st.onFor>st.stay-.55?'catUp':'cat');
  if(st.onFor<st.stay)return;
  swap(rogue,'catHit');
  switchOff(env,st);
}

export function makeClap(env,lv){
  const {ctx,toUi,meterBar,sense,reduced,swap,face,sparks,squash,say,C}=env,text=env.T.clap;
  const api=challenge(env,text.order,'clap',sense.micLive?text.mic:text.hint,lv,7);
  api.signal='micLive';
  api.alt=text.hint;
  api.duration=Math.max(6.5,7.2-.2*lv);
  api.goal=text.goal;
  api.yay=text.yay;
  api.mic=true;
  api.taps=true;
  const st={api,lit:false,ever:false,light:0,glow:0,onFor:0,stay:0,deaf:0,age:0,tapped:-1,base:Math.max(.95,1.7-.3*lv)};
  api.group.add({order:0,visible:true,paint:g=>paintNight(g,st)});
  const tree=api.add('fir',4.7,0,-1.5,2);
  const cats=EYES.map(([x,y],i)=>api.add('cat',2.5,x,y-.35,4+i));
  const rogue=st.rogue=cats[2];
  face(rogue,-1);
  tree.shadow={y:-4.9,r:2};
  cats.forEach(m=>{m.shadow={y:m.position.y-1.25,r:.95};});
  api.group.add({order:9,visible:true,paint:g=>paintEyes(g,st,C)});
  const tap=()=>{
    if(st.age-st.tapped<.15)return;
    st.tapped=st.age;
    if(!st.lit){switchOn(env,st);return;}
    switchOff(env,st);
    say(0,2.6,text.self);
  };
  api.press=tap;
  api.key=k=>{if(k==='space')tap();};
  api.cue=t=>({x:0,y:-2,down:!st.lit&&t%.7>.3});
  api.overlay=()=>meterBar(ctx,...toUi(0,3.7),Math.min(1,st.light/LIGHT),'star');
  api.update=dt=>{
    st.age+=dt;
    if(!api.result)runLight(env,st,dt);
    st.glow=lerp(st.glow,st.lit?1:0,1-Math.exp(-(reduced()?5:9)*dt));
    tree.opacity=.14+.86*st.glow;
    cats.forEach((m,i)=>{
      m.opacity=.06+.94*st.glow;
      if(i<2)swap(m,st.lit?'catHappy':'cat');
      if(!reduced()&&api.result==='win')m.position.y=EYES[i][1]-.35+Math.abs(Math.sin(st.age*9+i))*.3;
    });
    if(!reduced())tree.turn=st.age*.5;
  };
  api.onTimeout=()=>{api.why=st.ever?text.late:text.dark;return 'lose';};
  api.end=r=>{
    if(r==='win'){sparks(0,1.8,18);swap(rogue,'catSad');squash(tree,.12,.5);}
    else squash(rogue,.16,.5);
  };
  api.update(0);
  return api;
}
