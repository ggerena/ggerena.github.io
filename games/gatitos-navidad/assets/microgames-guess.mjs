import {rnd,shuffle,challenge} from './microgames-kit.mjs?v=1';

export const pickCue=(choices,answer,lv,period,cut)=>lv===0?t=>({x:choices[answer].x,y:-4.55,down:t%period>cut}):null;

function guessHint(st){
  const {env,selected,choices,soundIdx}=st;
  env.setHint(env.T.guess.clues[soundIdx]+' '+(selected>=0?env.instruction(env.T.guess.what,env.T.guess.asks[choices[selected].kind]):env.T.guess.what));
}
function guessSound(st){
  const {soundIdx,soundIdx:s}=st,{meowSound,tone}=st.env;
  if(soundIdx===0)meowSound(435,.52,.23);
  if(s===1)for(const delay of [0,.21]){
    tone(1520,.58,{vol:.19,delay});
    tone(3100,.33,{vol:.09,delay});
  }
  if(s===2)for(let i=0;i<3;i++){
    tone(330-40*i,.2,{delay:i*.18,to:86,vol:.35-i*.07,type:'triangle'});
  }
}
function guessListen(st){
  if(st.shake>0)return;
  st.heard=true;st.shake=.55;
  guessHint(st);
  guessSound(st);
}
function guessChoose(st,i){
  const {env,api,choices}=st;
  st.selected=i;
  env.squash(choices[i].plate,.18,.28);
  api.result=i===st.answer?'win':'lose';
  api.yay=api.why=env.T.guess.was[st.soundIdx];
  env.squash(choices[st.answer].item,.22,.5);
}
function guessPress(st,x,y){
  if(y>-2.73){guessListen(st);return;}
  if(!st.heard){guessListen(st);return;}
  const i=Math.round(x/st.gap+(st.n-1)/2);
  if(i>=0&&i<st.n&&Math.abs(y+4.55)<1.55)guessChoose(st,i);
}
function guessDigit(st,i){
  if(i>=st.n)return;
  if(!st.heard)guessListen(st);else guessChoose(st,i);
}
function guessKey(st,k){
  if(!st.heard||k==='up'||k==='down'){guessListen(st);return;}
  if(k==='space'){
    if(st.selected>=0)guessChoose(st,st.selected);else guessListen(st);
    return;
  }
  const {n,selected}=st,left=k==='left';
  st.selected=selected<0?(left?n-1:0):(selected+(left?n-1:1))%n;
  guessHint(st);st.env.sfx.tap();
}
function guessOverlay(st){
  const {api,env}=st;
  if(!st.heard||api.result)return;
  const text=env.T.guess.clues[st.soundIdx];
  const [gx,gy]=env.toUi(0,2.55);
  const w=Math.min(env.view.page.w-16,Math.ceil(env.measure(env.ctx,text,15))+18);
  env.box(env.ctx,Math.round(gx-w/2),Math.round(gy-14),w,24,env.SKIN.cream,{drop:3,line:2});
  env.label(env.ctx,text,gx,gy+3,15,env.C.ink,{max:w-10});
}
function guessChoice(env,st,plate,item,i,shown){
  const active=i===shown;
  env.swap(plate,st.heard&&active&&(st.api.result||!env.touch.matches)?'plateOn':'plate');
  plate.opacity=st.heard?1:.7;
  item.opacity=!st.heard?.7:st.api.result&&!active?.35:1;
  item.turn=active&&st.heard&&!env.reduced() ? .46*Math.sin(st.age*4) : 0;
}
function guessUpdate(env,st,dt){
  st.age+=dt;
  st.shake=Math.max(0,st.shake-dt);
  if(!env.reduced()){
    const wobble=Math.sin(st.shake*32)*st.shake;
    st.gift.turn=.27*Math.sin(st.age*2)+wobble*1.6;
    st.gift.rotation.z=wobble*.46;
    st.gift.position.x=wobble*.88;
  }
  const shown=st.api.result?st.answer:st.selected;
  st.pick.visible=st.heard&&shown>=0&&(!env.touch.matches||!!st.api.result);
  if(shown>=0)st.pick.position.x=st.choices[shown].x;
  st.choices.forEach(({plate,item},i)=>guessChoice(env,st,plate,item,i,shown));
}

export function makeGuess(env,lv){
  const {sfx,tone,meowSound,ctx,view,touch,instruction,reduced,swap,squash,setHint,toUi,C,SKIN,box,label,measure}=env;
  const api=challenge(env,env.T.guess.order,'choose',env.T.guess.hint,lv,8);
  api.goal=env.T.guess.goal;
  api.taps=true;
  const gift=api.add('gift2',4.15,0,.12);
  gift.shadow={y:-2.18,r:2.08};
  const n=lv>=2?4:3,gap=n===4?2.22:2.78,pw=n===4?2.14:2.72;
  const keysList=['catHappy','bell','yarn','fir'];
  const slots=n===4?shuffle([0,1,2,3]):[0,1,2];
  const soundIdx=Math.floor(rnd(3)),answer=slots.indexOf(soundIdx);
  const choices=slots.map((kind,i)=>{
    const x=(i-(n-1)/2)*gap;
    const plate=api.add('plate',pw,x,-4.55,1);
    const sz=n===4?(kind===0?1.8:1.35):(kind===0?2.28:1.62);
    const item=api.add(keysList[kind],sz,x,-4.55);
    return {x,kind,plate,item};
  });
  const pick=api.add('pointer',.95,0,-6.5);
  pick.rotation.z=Math.PI/2;
  const st={env,api,lv,n,gap,choices,answer,soundIdx,gift,pick,heard:false,selected:-1,shake:0,age:0};
  api.begin=()=>guessListen(st);
  api.cue=pickCue(choices,answer,lv,.7,.3);
  api.overlay=()=>guessOverlay(st);
  api.press=(x,y)=>guessPress(st,x,y);
  api.digit=i=>guessDigit(st,i);
  api.key=k=>guessKey(st,k);
  api.update=dt=>guessUpdate(env,st,dt);
  api.update(0);
  return api;
}
