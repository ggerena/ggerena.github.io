import {loadSprites} from './voxel.mjs?v=41';
import {World,within} from './world.mjs?v=41';
import {Scene} from './scene.mjs?v=41';
import {Input} from './input.mjs?v=38';
import {t,lang,setLang,pick} from './i18n.mjs?v=45';
import {sfx,music,wake,sleep,setMuted} from './sound.mjs?v=40';
import {C} from './pixel.mjs?v=36';
import {createTracker} from './telemetry.mjs?v=34';
import {mountFeedback} from './feedback.mjs?v=42';
import * as intro from './intro.mjs?v=33';
import {closeLangMenu} from './lang-menu.mjs?v=32';
import {S,view,save,persist,unlocked,hasProgress,calmScreen,loadFlag,scene,input,mountPlay,$,app,canvas,still,clamp,say,moveText} from './state.mjs?v=31';
import {compose} from './panels.mjs?v=31';
import {addPanelButtons,addChromeButtons,makeControlNode} from './buttons.mjs?v=31';
import {react,talk,PARTY} from './reactions.mjs?v=31';
import {loadShareArt,doShare} from './share.mjs?v=31';
import {draw} from './overlay.mjs?v=31';
const APP_VERSION='0.8.3';
const playContext=()=>({screen:S.screen,level:S.world?.level?.code||null,notes:S.world?.notesGot??null});
const tel=createTracker('rocoto',{version:APP_VERSION,context:playContext});
const feedback=mountFeedback({game:'rocoto',version:APP_VERSION,pos:'bottom-left',onOpen:pauseForFeedback,getContext:playContext});
function pauseForFeedback(via){
  tel.track('feedback_open',{meta:{via}});
  actions.pause();
}
const openFeedback=via=>feedback?.open?feedback.open(via):document.getElementById('gg-fb-pill')?.click();

const VERSION=7,LANG='rocotoLang',SEEN='rocotoIntroSeen';
const controls=$('controls');
let introSeen=loadFlag(SEEN);

function localize(){
  document.documentElement.lang=lang;
  document.title=t('title');
  document.querySelector('meta[name="description"]').content=t('description');
  $('keysHelp').textContent=t('keysHelp');
  for(const id of ['share','install'])$(id).setAttribute('aria-label',t(id));
  feedback?.sync();
}
function useLang(value){
  setLang(value);
  try{localStorage.setItem(LANG,lang);}catch{}
  localize();
  say(t('langSet'));
  refresh();
}

function layout(){
  const w=Math.max(1,app.clientWidth),h=Math.max(1,app.clientHeight),ratio=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const pad=getComputedStyle($('safe')),side=view.side=w>h*1.05;
  const insets=['Top','Right','Bottom','Left'].map(name=>(parseFloat(pad['padding'+name])||0)*ratio);
  const need=side?[372,200]:[194,330];
  const exact=Math.min((canvas.width-insets[1]-insets[3])/need[0],(canvas.height-insets[0]-insets[2])/need[1]);
  const whole=Math.floor(exact),U=view.U=whole>=1&&whole/exact>.9?whole:exact;
  view.css=U/ratio;
  view.short=side&&h-(insets[0]+insets[2])/ratio<330;
  view.w=canvas.width/U;view.h=canvas.height/U;
  const [top,right,bottom,left]=insets.map(v=>v/U);
  Object.assign(view,{top,right,bottom,left});
  view.zoom=Math.max(1,Math.round(Math.sqrt(canvas.width*canvas.height)/340));
  const wide=Math.min(view.w-left-right-8,226);
  view.hud={x:Math.round(left+(view.w-left-right-wide)/2),y:Math.round(top+4),w:Math.round(wide),h:30};
  const low=view.h-bottom-8,big=side?54:56;
  view.pads=[
    {id:'left',x:left+6,y:low-50,w:44,h:50},{id:'right',x:left+54,y:low-50,w:44,h:50},
    {id:'jump',x:view.w-right-6-big,y:low-big,w:big,h:big},
    side?{id:'merge',x:view.w-right-6-big-50,y:low-40,w:46,h:40}:{id:'merge',x:view.w-right-6-big,y:low-big-46,w:big,h:40},
  ].map(p=>({...p,x:Math.round(p.x),y:Math.round(p.y)}));
  if(input)input.zones=view.pads.map(p=>({id:p.id,x:p.x*view.css,y:p.y*view.css,w:p.w*view.css,h:p.h*view.css}));
  frameScene();
  refresh();
}
function frameScene(){
  if(!scene||!view.zoom)return;
  const menu=calmScreen(S.screen),fx=menu&&view.side?.27:.5,fy=menu?view.side?.62:.4:view.side?.54:.51;
  scene.resize(Math.ceil(canvas.width/view.zoom),Math.ceil(canvas.height/view.zoom),fx,fy,still.matches);
}

function setScreen(name){
  const swap=calmScreen(name)!==calmScreen(S.screen);
  S.screen=name;S.since=0;S.pressed='';
  if(name!=='play')input.release();
  if(swap)frameScene();
  refresh(true);
}
function startLevel(index){
  Object.assign(S,{level:index,world:new World(index),says:[],freeze:0,result:null,note:'',run:0,combo:0,hint:null,called:-9});
  scene.load(S.world);
  setScreen('card');
  const {code,name,goalText}=S.world.level;
  say(t('levelStart',{code,name:pick(name),goal:pick(goalText)}));
}
function showMenu(){
  const world=new World(0),b=world.body(640,480,8);
  world.bodies=[b];world.lead=b;world.escaping=false;
  Object.assign(S,{world,result:null,says:[],note:'',hint:null});
  S.screen='menu';
  scene.load(world);
  frameScene();
  setScreen('menu');
}
function openIntro(then){
  Object.assign(S,{then,note:''});
  setScreen('intro');
  tel.track('intro_open',{meta:{from:then}});
  say(t('introSay'));
}
function tapIntro(){
  if(S.screen!=='intro')return;
  if(!still.matches&&S.since<intro.REVEAL){S.since=intro.REVEAL;return;}
  closeIntro(false);
}
function closeIntro(skipped){
  if(S.screen!=='intro')return;
  tel.track('intro_done',{meta:{from:S.then,skipped}});
  introSeen=true;
  try{localStorage.setItem(SEEN,'1');}catch{}
  if(S.then==='play')startLevel(nextLevel());
  else setScreen('menu');
}
const nextLevel=()=>{const i=save.stars.findIndex((stars,n)=>!stars&&unlocked(n));return i<0?0:i;};

let installPrompt=null;
const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!window.MSStream;
const canInstall=()=>!standalone&&!!(installPrompt||isIOS);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(S.screen==='menu')refresh();});
window.addEventListener('appinstalled',()=>{installPrompt=null;if(S.screen==='menu')refresh();});

async function toggleGyro(){
  if(S.busy)return;
  S.busy=true;S.note='';say(t('gyroSearching'));refresh();
  S.note=await input.toggleGyro();
  S.busy=false;
  say(t(S.note||(input.gyro.on?'gyroOn':'gyroOff')));
  refresh();
}
async function promptInstall(){
  tel.track('install_click',{meta:{ios:!installPrompt}});
  if(installPrompt){
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt=null;
    refresh();
  }else if(isIOS){
    S.note='installIOS';
    say(t('installIOS'));
    refresh();
  }
}
function playAction(){
  S.via='play';
  if(introSeen||hasProgress())startLevel(nextLevel());
  else openIntro('play');
}
const actions={
  play:playAction,
  story(){openIntro('menu');},
  controls(){S.note='';setScreen('controls');},
  back(){S.note='';setScreen('menu');},
  'intro-next'(){closeIntro(false);},
  go(){sfx.start();input.center();tel.start({level:S.world.level.code,meta:{via:S.via}});setScreen('play');},
  pause(){if(S.screen==='play')setScreen('pause');},
  resume(){input.center();setScreen('play');},
  again(){S.via='again';startLevel(S.level);},
  next(){S.via='next';startLevel(S.level+1);},
  menu(){showMenu();},
  feedback(){openFeedback(S.screen);},
  mute(){save.muted=!save.muted;setMuted(save.muted);persist();refresh();},
  gyro:toggleGyro,
  install:promptInstall,
  share(){doShare({tel,refresh});},
};

function refresh(focus){
  if(!scene||!view.hud)return;
  closeLangMenu();
  app.dataset.screen=S.screen;
  $('install').hidden=!canInstall();
  const buttons=[],panel=S.panel=compose();
  const add=(id,name,x,y,w,h,more={})=>buttons.push({id,name,x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),...more});
  addPanelButtons(panel,add);
  addChromeButtons(panel,add);
  S.buttons=buttons;
  const keep=document.activeElement?.dataset?.id;
  controls.replaceChildren(...buttons.map(makeControlNode));
  const first=panel?.parts.find(part=>part.kind==='button'||part.kind==='pair'),primary=first?.id??first?.pair[0][0];
  const target=focus?S.screen==='intro'?'intro-next':primary:keep;
  if(target)controls.querySelector(`[data-id="${target}"]`)?.focus({preventScroll:true});
}
function handleControlClick(event){
  const id=event.target.dataset?.id;
  if(!id||id==='lang')return;
  wake();
  if(id!=='mute'||save.muted)sfx.tap();
  if(id.startsWith('level')){if(unlocked(+id.slice(5))){S.via='level_pick';startLevel(+id.slice(5));}}
  else actions[id]?.();
}
const ESCAPE={play:'pause',pause:'resume',controls:'back'};
function handleKeydown(event){
  if(event.repeat||!scene||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.code==='Escape'||event.code==='KeyP')actions[ESCAPE[S.screen]]?.();
  if(event.code==='KeyM')actions.mute();
  if(S.screen==='intro')handleIntroKey(event);
}
function handleIntroKey(event){
  const onButton=event.target?.tagName==='BUTTON'&&(event.code==='Space'||event.code==='Enter'||event.code==='NumpadEnter');
  if(event.code==='Escape'){event.preventDefault?.();sfx.tap();closeIntro(true);}
  else if(!onButton&&['Space','Enter','NumpadEnter'].includes(event.code)){event.preventDefault?.();wake();sfx.tap();closeIntro(false);}
}
function handleVisibility(){
  if(document.hidden){input?.release();if(S.screen==='play')actions.pause();sleep();}
  else if(!calmScreen(S.screen))wake();
}
function bindEvents(){
  controls.addEventListener('pointerdown',event=>{const id=event.target.dataset?.id??'';S.pressed=id==='lang'?'':id;});
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{S.pressed='';});
  controls.addEventListener('click',handleControlClick);
  $('corner').addEventListener('click',handleControlClick);
  controls.addEventListener('change',event=>{if(event.target.dataset?.id==='lang')useLang(event.target.value);});
  window.addEventListener('keydown',handleKeydown);
  canvas.addEventListener('click',()=>{if(S.screen==='intro'){wake();tapIntro();}});
  document.addEventListener('visibilitychange',handleVisibility);
  for(const type of ['touchmove','gesturestart','contextmenu'])document.addEventListener(type,event=>event.preventDefault(),{passive:false});
}
bindEvents();

const applyEvent=event=>react(event,finish);
function finish(win){
  const {world}=S;
  S.hint=null;S.since=0;
  input.release();
  if(win){
    S.result=world.result();S.screen='ending';S.says=[];
    save.stars[S.level]=Math.max(save.stars[S.level],S.result.stars);persist();
    tel.track('level_complete',{level:world.level.code,score:world.notesGot,duration_s:tel.elapsed(),meta:{stars:S.result.stars}});
    scene.moodAll(world,'sing',1,S.t);sfx.win();
    say(t('wonSay',{goals:S.result.goals.map(goal=>t(goal.key,goal.vars)).join('. '),stars:S.result.stars}));
  }else{
    S.screen='down';sfx.lose();
    tel.track('level_fail',{level:world.level.code,score:world.notesGot,duration_s:tel.elapsed(),meta:{reason:world.reason}});
    say(t('downSay',{reason:t(world.reason)}));
  }
  refresh();
}

function demo(){
  const b=S.world.lead,want=650+44*Math.sin(S.t*.55);
  return {tilt:clamp((want-b.x)/70-b.vx/190,-.8,.8),jump:S.t%4.2<.1};
}
function hintBlocked(hint,world){
  const apart=world.bodies.length>1;
  if(hint.kind==='split'&&(apart||world.count<2))return true;
  if(hint.vent!==undefined&&world.winds[hint.vent].awake||hint.apart&&!apart)return true;
  return Boolean(hint.gate&&(!apart||world.gates.every(gate=>gate.opening||gate.x<hint.x||gate.x>hint.to+60)));
}
function findHint(){
  const {world}=S,{lead}=world;
  if(world.escaping)return null;
  if(!world.touched)return {kind:'move',text:moveText()};
  return world.level.hints.find(hint=>within(hint,lead)&&world.stall>=(hint.stall??0)&&!hintBlocked(hint,world))??null;
}
function tickPlay(dt,world){
  const act=input.read(dt);
  if(S.freeze>0)S.freeze-=dt;
  else world.advance(dt,act).forEach(applyEvent);
  S.hint=S.screen==='play'?findHint():null;
  if(S.hint?.gate)callGate(world);
  if(input.down.size&&!S.moved){S.moved=true;wake();}
  return !!world.gather;
}
function callGate(world){
  const gate=world.gates.find(g=>!g.opening);
  if(!gate||S.t-S.called<2.6)return;
  S.called=S.t;
  talk(gate.x,gate.y-104,t('gateCall'),C.leafL,12);
}
function tickEnding(dt,world){
  world.advance(dt).filter(event=>event.type==='split'||event.type==='bump').forEach(applyEvent);
  if(!still.matches&&Math.random()<dt*7)scene.spark(world.goal.x+(Math.random()-.5)*120,world.goal.y-100+Math.random()*50,'bit',8,PARTY);
  if(S.since>3.2)setScreen('result');
  return true;
}
function tickScreen(dt,world,screen){
  if(calmScreen(screen)){world.advance(dt,demo()).forEach(applyEvent);return false;}
  if(screen==='play')return tickPlay(dt,world);
  if(screen==='ending')return tickEnding(dt,world);
  if(screen==='result')world.advance(dt);
  else if(screen==='down'&&S.since>1.9){world.respawn();scene.states.clear();scene.snap(world);setScreen('play');}
  return false;
}
function update(dt){
  if(feedback?.isOpen())return;
  S.t+=dt;S.since+=dt;
  const {world,screen}=S;
  const singing=tickScreen(dt,world,screen);
  for(const s of S.says)s.life-=dt;
  S.says=S.says.filter(s=>s.life>0);
  music({playing:screen==='play'||screen==='ending'||screen==='result',count:world.count,apart:world.bodies.length>1,singing,mood:world.level.theme});
  S.singing=singing;
  if(screen!=='pause')scene.update(dt,world,S.t,{singing,follow:screen!=='down'});
}

let last=0;
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));
  last=now;
  update(dt);
  draw();
  window.requestAnimationFrame(frame);
}

async function boot(){
  setLang(document.documentElement.lang);
  localize();
  loadShareArt();
  try{document.fonts.load('32px "Jersey 10"').catch(()=>{});document.fonts.load('32px "DotGothic16"','あ').catch(()=>{});}catch{}
  try{
    const sprites=await loadSprites(VERSION);
    mountPlay({scene:new Scene(sprites),input:new Input(canvas,()=>S.screen==='play')});
    setMuted(save.muted);
    showMenu();
    layout();
    window.addEventListener('resize',layout);
    $('load').hidden=true;
    window.requestAnimationFrame(now=>{last=now;frame(now);});
  }catch(error){
    console.error(error);
    $('loadText').textContent=t('loadFailed',{error:error.message});
    $('retry').hidden=false;
  }
}
boot();
