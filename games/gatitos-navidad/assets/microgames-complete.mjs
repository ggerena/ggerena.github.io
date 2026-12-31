import {pickCue} from './microgames-guess.mjs?v=1';
import {rnd,lerp,shuffle,challenge,silhouette} from './microgames-kit.mjs?v=1';

const SYMBOLS=[['heart',1.5],['bell',1.62],['gift',1.75],['yarn',1.6],['fir',1.5]];

function completeChoose(st,i){
  st.selected=i;
  st.env.squash(st.choices[i].plate,.18,.28);
  st.api.result=i===st.answer?'win':'lose';
  st.api.why=st.env.T.complete.was[st.missing];
}
function completePress(st,x,y){
  const i=Math.round(x/st.gap+(st.n-1)/2);
  if(i>=0&&i<st.n&&Math.abs(y+4.55)<1.7)completeChoose(st,i);
}
function completeDigit(st,i){
  if(i<st.n)completeChoose(st,i);
}
function completeKey(st,k){
  if(k==='space'){if(st.selected>=0)completeChoose(st,st.selected);return;}
  if(k!=='left'&&k!=='right')return;
  const {n,selected}=st,left=k==='left';
  st.selected=selected<0?(left?n-1:0):(selected+(left?n-1:1))%n;
  st.env.sfx.tap();
}
function completeChoice(env,st,plate,item,i,shown,won){
  const active=i===shown;
  env.swap(plate,active&&(st.api.result||!env.touch.matches)?'plateOn':'plate');
  item.opacity=st.api.result&&!active?.35:1;
  item.turn=env.reduced()||won?0:(st.lv>=3?.7:.34)*Math.sin(st.age*3.4+i*2);
}
function completeFly(st,dt){
  const {env,choices,answer}=st;
  st.fly=env.reduced()?1:Math.min(1,st.fly+dt*4);
  const {x,item}=choices[answer];
  item.position.set(lerp(x,st.hole.x,st.fly),lerp(-4.55,st.hole.y,st.fly)+Math.sin(st.fly*Math.PI)*.9);
  st.shade.visible=st.fly<.8;
}
function completeUpdate(env,st,dt){
  if(!st.age)env.say(3.2,1.8,env.T.complete.munch);
  st.age+=dt;
  const won=st.api.result==='win',shown=st.api.result?st.answer:st.selected;
  if(!env.reduced()){
    st.thief.position.y=-.15+(won?Math.abs(Math.sin(st.age*9))*.4:0);
    st.thief.turn=won?.4*Math.sin(st.age*9):.12*Math.sin(st.age*3);
    if(!st.api.result)st.thief.scale.y=st.thief.userData.h*(1+.025*Math.sin(st.age*15));
  }
  st.pick.visible=shown>=0&&(!env.touch.matches||!!st.api.result);
  if(shown>=0)st.pick.position.x=st.choices[shown].x;
  st.choices.forEach(({plate,item},i)=>completeChoice(env,st,plate,item,i,shown,won));
  if(won)completeFly(st,dt);
}

export function makeComplete(env,lv){
  const {sfx,view,touch,reduced,swap,sparks,squash,say,greetingCard}=env;
  const api=challenge(env,env.T.complete.order,'pick',env.T.complete.hint,lv,7);
  api.taps=true;
  const n=lv>=2?4:3,gap=n===4?2.22:2.78,pw=n===4?2.14:2.72;
  const options=shuffle([0,1,2,3,4]).slice(0,n),answer=Math.floor(rnd(n)),missing=options[answer];
  const W=6.9,hole={x:-.75,y:2.42};
  const card=api.add('card',W,hole.x,2.4,1);
  card.image=greetingCard(env.T.complete.cards[missing],env.T.greet,Math.ceil(W*view.playUnit*view.ratio/120));
  card.scale.y=card.userData.h=W*88/120;
  const shade=api.add(SYMBOLS[missing][0],SYMBOLS[missing][1]*1.18,hole.x,hole.y,2);
  shade.turn=lv>=3?rnd(-.7,.7):0;
  silhouette(env,shade);
  const thief=api.add('cat',2.9,3,-.15,6);
  thief.shadow={y:-1.46,r:1.05};
  const choices=options.map((symbol,i)=>{
    const x=(i-(n-1)/2)*gap,[key,width]=SYMBOLS[symbol];
    return {x,plate:api.add('plate',pw,x,-4.55,1),item:api.add(key,n===4?width*.82:width,x,-4.55,7)};
  });
  const pick=api.add('pointer',.95,0,-6.5,3);
  pick.rotation.z=Math.PI/2;
  const st={env,api,lv,n,gap,choices,answer,missing,hole,shade,thief,pick,selected:-1,age:0,fly:0};
  api.yay=env.T.complete.yay;
  api.cue=pickCue(choices,answer,lv,.8,.35);
  api.press=(x,y)=>completePress(st,x,y);
  api.digit=i=>completeDigit(st,i);
  api.key=k=>completeKey(st,k);
  api.update=dt=>completeUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.complete.was[missing];return 'lose';};
  api.end=r=>{
    swap(thief,r==='win'?'catHappy':'catSad');
    if(r==='win')sparks(hole.x,hole.y,18);
    else squash(thief,-.16,.6);
  };
  api.update(0);
  return api;
}
