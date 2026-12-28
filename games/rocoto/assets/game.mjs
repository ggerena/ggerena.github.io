import {loadSprites} from './voxel.mjs?v=10';
import {World,LEVELS,MOST,NEED,CHORUS,chorusTier,within} from './world.mjs?v=11';
import {Scene} from './scene.mjs?v=10';
import {Input} from './input.mjs?v=8';
import {t,lang,setLang,pick} from './i18n.mjs?v=15';
import {sfx,music,wake,sleep,setMuted} from './sound.mjs?v=9';
import {C,SKIN,HINT,blit,box,label,measure,wrap,gesture,keycap} from './pixel.mjs?v=6';
import {drawHud} from './hud.mjs?v=3';
import {drawLink,drawSelect} from './links.mjs?v=2';
import {createTracker} from './telemetry.mjs?v=4';
import {mountFeedback} from './feedback.mjs?v=12';
import * as intro from './intro.mjs?v=3';
import {paintTitle,drawShareBackdrop,drawShareFrame} from './poster.mjs?v=2';
import {openLangMenu,closeLangMenu} from './lang-menu.mjs?v=2';
const APP_VERSION='0.8.2',URL_HOME='https://ggerena.cl/games/rocoto/';
const playContext=()=>({screen:S.screen,level:S.world?.level?.code||null,notes:S.world?.notesGot??null});
const tel=createTracker('rocoto',{version:APP_VERSION,context:playContext});
const feedback=mountFeedback({game:'rocoto',version:APP_VERSION,pos:'bottom-left',onOpen:pauseForFeedback,getContext:playContext});
function pauseForFeedback(via){
  tel.track('feedback_open',{meta:{via}});
  actions.pause();
}
const openFeedback=via=>feedback?.open?feedback.open(via):document.getElementById('gg-fb-pill')?.click();

const VERSION=7, STORE='rocoto:v2', LANG='rocotoLang', SEEN='rocotoIntroSeen', PARTY=['#ff92b4','#5cc4e6','#ffc845','#b48cf0','#8fdc7a'];
const $=id=>document.getElementById(id);
const app=$('app'),canvas=$('view'),controls=$('controls'),status=$('status');
const ctx=canvas.getContext('2d');
const still=window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse=window.matchMedia('(pointer: coarse)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function loadSave(){
  const data={stars:LEVELS.map(()=>0),muted:false};
  try{
    const old=JSON.parse(localStorage.getItem(STORE))??{};
    data.muted=old.muted===true;
    LEVELS.forEach((_,i)=>{data.stars[i]=clamp(Math.trunc(Number(old.stars?.[i]))||0,0,3);});
  }catch{}
  return data;
}
function loadFlag(key){
  try{return localStorage.getItem(key)==='1';}catch{return false;}
}
const save=loadSave();
const persist=()=>{try{localStorage.setItem(STORE,JSON.stringify(save));}catch{}};
const unlocked=i=>i===0||save.stars[i-1]>0;
const hasProgress=()=>save.stars.some(s=>s>0);
let introSeen=loadFlag(SEEN);
const homeScreen=name=>['menu','controls'].includes(name);
const calmScreen=name=>['menu','controls','intro'].includes(name);

const TINTS=['leaf','red','lilac','leaf','lilac'],TITLES=[C.leafD,C.redD,C.lilacD,C.leafD,C.lilacD];
const S={screen:'menu',then:'menu',level:0,world:null,t:0,since:0,buttons:[],pressed:'',freeze:0,says:[],note:'',busy:false,result:null,run:0,ran:-9,combo:0,rang:0,squashed:-9,called:-9,hint:null,moved:false,via:'play'};
const view={};
const LANGS=[['es','ES','Español'],['en','EN','English'],['pt','PT','Português (BR)'],['ja','JA','日本語'],['ko','KO','한국어'],['zh','ZH','简体中文']];
let scene,input;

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
function say(text){status.textContent=text;}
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
  share:doShare,
};

let shareArt=null,sharing=false;
function loadShareArt(){
  const img=new Image();
  img.decoding='async';
  img.src='./assets/share-rocoto.jpg';
  img.decode().then(()=>{shareArt=img;}).catch(()=>{});
}
function shareProgressText(){
  if(S.screen==='result'&&S.result)return t('shareLevel',{code:S.world.level.code,stars:S.result.stars});
  const done=save.stars.filter(s=>s>0).length,stars=save.stars.reduce((a,b)=>a+b,0);
  return done>0||stars>0?t('shareStats',{done,total:LEVELS.length,stars,maxStars:LEVELS.length*3}):'';
}
function storyCanvas(){
  const c=document.createElement('canvas');c.width=540;c.height=960;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;g.scale(2,2);
  drawShareBackdrop(g);
  drawShareFrame(g,shareArt);
  paintTitle(g,135,84,48,0,true);
  box(g,14,358,242,102,SKIN.cream,{r:4,line:1,drop:3,lip:3});
  const lines=wrap(g,t('shareText'),11,218),stats=shareProgressText();
  let y=379+(3-lines.length)*5+(stats?0:7);
  for(const line of lines){label(g,line,135,y,11,C.ink,{max:222});y+=15;}
  if(stats)label(g,stats,135,y+2,9.5,C.inkL,{max:222});
  label(g,URL_HOME.replace('https://',''),135,446,15,C.red,{max:222});
  return c;
}
function storyBlob(){
  return new Promise((resolve,reject)=>storyCanvas().toBlob(blob=>{if(blob)resolve(blob);else reject(new Error('toBlob'));},'image/png'));
}
function saveBlob(blob){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='rocoto-story.png';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function fallbackShare(blob){
  let copied=false,saved=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(URL_HOME);copied=true;}}catch{}
  if(blob)try{saveBlob(blob);saved=true;}catch{}
  const note=copied?'copied':saved?'shareSaved':'';
  if(note){S.note=note;say(t(note));refresh();}
}
async function doShare(){
  if(sharing)return;
  sharing=true;
  const native=!!navigator.share;
  let blob=null,file=null,sharedImage=false;
  try{
    blob=await storyBlob();
    file=new File([blob],'rocoto-story.png',{type:'image/png'});
    if(native)sharedImage=!!navigator.canShare?.({files:[file]});
  }catch{}
  tel.track('share_click',{level:S.screen==='result'?S.world?.level?.code||null:null,meta:{native,image:sharedImage,from:S.screen}});
  try{
    if(!native)await fallbackShare(blob);
    else await navigator.share(sharedImage?{files:[file],title:'Rocoto',text:`${t('shareText')} ${URL_HOME}`}:{title:'Rocoto',text:t('shareText'),url:URL_HOME});
  }catch(error){
    if(error?.name!=='AbortError')await fallbackShare(blob);
  }finally{sharing=false;}
}

function column(x,y,w,rows){
  const parts=[];
  let top=y;
  for(const row of rows)if(row){parts.push({...row,x,y:top,w});top+=row.h;}
  return {parts,bottom:top};
}
const text=(value,size,color,w,gap=0,extra={})=>{
  const lines=wrap(ctx,value,size,w);
  return {kind:'text',lines,size,color,h:lines.length*(size+2)+gap,...extra};
};
const button=(id,title,skin,h=30,extra={})=>({kind:'button',id,title,skin,h,size:Math.min(17,h*.55),...extra});
const gap=h=>({kind:'gap',h});
const gyroButton=()=>coarse.matches&&'DeviceOrientationEvent' in window?
  button('gyro',S.busy?t('searching'):t('gyro',{state:t(input?.gyro.on?'yes':'no')}),input?.gyro.on?'leaf':'cream',24,{size:11,on:!!input?.gyro.on}):null;
const canInstall=()=>!standalone&&!!(installPrompt||isIOS);
const px=size=>size/view.css;
const noteText=w=>S.note&&!S.busy?text(t(S.note),9.5,C.redD,w,2):null;

function panelExtras(gyro,note){
  return [
    ...(gyro?[gap(view.side?4:6),gyro]:[]),
    ...(note?[gap(3),note]:[]),
  ];
}
function composeMenu(note){
  const size=Math.min(12,px(22)),tall=Math.min(px(56),view.h*.28),links={kind:'pair',dot:true,h:Math.min(px(44),view.h*.22),pair:[['story',t('story'),'link',size],['controls',t('controls'),'link',size]]};
  const play=button('play',t('play'),'sun',tall,{size:Math.min(20,tall*.6)});
  return {rows:[play,gap(px(8)),{kind:'levels',h:view.side?36:76},...(note?[gap(3),note]:[]),links],title:'',tint:'red'};
}
function composeControls(inner,gyro,note){
  const rows=[{kind:'gesture',h:HINT.h+3},text(t(padsOn()?'touchHelp':'keysHelp'),10,C.ink,inner,2),...panelExtras(gyro,note),gap(px(8)),button('back',t('back'),'sun',Math.min(px(44),view.h*.15))];
  return {rows,title:t('controls'),tint:'lilac'};
}
function composeCard(inner,gyro,extra){
  const {level}=S.world;
  const tail=view.side&&gyro?[{kind:'pair',h:30,pair:[['go',t('go'),'sun',16],['gyro',gyro.title,gyro.skin,11,gyro.on]]},...extra.slice(2)]:[button('go',t('go'),'sun',30),...extra];
  const rows=[text(pick(level.name),17,TITLES[level.theme],inner,2),text(pick(level.goalText),view.side?10:11,C.ink,inner,3),text(t('cardStar',{need:NEED}),10,C.leafD,inner-14,3,{goal:{ok:true},left:true}),{kind:'gesture',h:HINT.h+3},text(moveText(),10,C.inkL,inner,4),...tail];
  return {rows,title:t('level',{code:level.code}),tint:TINTS[level.theme]};
}
function composePause(extra){
  return {rows:[button('resume',t('resume'),'sun',32),gap(6),{kind:'pair',h:26,pair:[['again',t('again')],['menu',t('menu')]]},gap(5),button('feedback',t('feedback'),'cream',24,{size:13}),...extra],title:t('pauseTitle'),tint:'red'};
}
function composeResult(inner,note){
  const last=S.level===LEVELS.length-1,{goals}=S.result;
  const fb=['feedback',t('feedback'),'cream',12];
  const pair=last?[['again',t('again')],['share',t('share'),'lilac',12],fb]:view.side?[['again',t('again')],['menu',t('menu')],['share',t('share'),'lilac',12],fb]:[['again',t('again')],['menu',t('menu')]];
  const rows=[{kind:'stars',h:32},...goals.map(goal=>text(t(goal.key,goal.vars),10.5,goal.ok?C.ink:C.inkL,inner-14,3,{goal,left:true})),gap(3),
    last?button('menu',t('backToMenu'),'sun',30,{size:15}):button('next',t('next'),'sun',30),gap(5),
    {kind:'pair',h:26,pair},...(!last&&!view.side?[gap(5),{kind:'pair',h:24,pair:[['share',t('share'),'lilac',13],fb]}]:[]),...(note?[gap(3),note]:[])];
  const [n,stage]=S.world.level.code.split('-');
  return {rows,title:t(stage==='3'?'worldDone':'won',{n}),tint:'leaf'};
}
function compose(){
  const {screen}=S;
  if(screen==='play'||screen==='ending'||screen==='down'||screen==='intro')return null;
  const w=screen==='menu'?Math.min(view.w-(view.side&&view.short?px(164):14),px(320),view.side?170:186):view.side?clamp(view.w-200,226,270):Math.min(view.w-14,186),inner=w-20;
  const gyro=gyroButton(),note=noteText(inner),extra=panelExtras(gyro,note);
  const spec={
    menu:()=>composeMenu(note),controls:()=>composeControls(inner,gyro,note),card:()=>composeCard(inner,gyro,extra),pause:()=>composePause(extra),
  }[screen]?.()??composeResult(inner,note);
  const {rows,title,tint}=spec,top=title?24:10,probe=column(0,0,0,rows),h=top+probe.bottom+11;
  const mid=view.left+(view.w-view.left-view.right)/2,x=view.side&&screen==='menu'?Math.max(view.left+(view.short?px(68):10),view.w-view.right-w-(view.short?px(96):10)):mid-w/2;
  const floor=view.h-view.bottom-h-(screen==='menu'&&!view.short?px(64):8),low=view.side?view.top+18:view.hud.y+view.hud.h+18;
  const y=screen==='menu'?view.side?Math.min(floor,Math.max(view.top+(view.short?8:px(64)),(view.h-h)/2)):floor:Math.min(floor,Math.max(low,(view.h-h)/2+(view.side?8:0)));
  return {x:Math.round(x),y:Math.round(y),w,h,title,tint,parts:column(Math.round(x)+10,Math.round(y)+top,inner,rows).parts};
}
const padsOn=()=>input?.used?input.used==='touch':coarse.matches;
const hintKind=()=>input?.gyro.on?'gyro':padsOn()?'touch':'keys';
const moveText=()=>t({gyro:'moveGyro',touch:'moveTouch',keys:'moveKeys'}[hintKind()]);

function addPanelButtons(panel,add){
  if(!panel)return;
  for(const part of panel.parts){
    if(part.kind==='button')add(part.id,part.title,part.x,part.y,part.w,part.h,part);
    if(part.kind==='levels')addLevelButtons(part,add);
    if(part.kind==='pair')addPairButtons(part,add);
  }
}
function addLevelButtons(part,add){
  LEVELS.forEach((level,i)=>{
    const across=view.side?LEVELS.length:3,each=(part.w+4)/across,stars=save.stars[i],high=view.side?part.h:36;
    add('level'+i,t(unlocked(i)?'levelOpen':'levelLocked',{code:level.code,name:pick(level.name),stars}),part.x+i%across*each,part.y+Math.floor(i/across)*(high+4),each-4,high,{level:i,off:!unlocked(i),skin:unlocked(i)?stars?'leaf':'sun':'off'});
  });
}
function addPairButtons(part,add){
  part.pair.forEach(([id,title,skin='cream',size=13,on],i,all)=>{
    const each=(part.w+6)/all.length;
    add(id,title,part.x+i*each,part.y,each-6,part.h,{skin,title,size,...(on===undefined?{}:{on})});
  });
}
function addChromeButtons(panel,add){
  const {hud}=view,size=24;
  if(S.screen==='intro'){
    const go=t('introEnd'),plan=S.intro=intro.plan(view,{goW:Math.round(Math.max(110,measure(ctx,go,16)+40))});
    add('intro-next',go,plan.go.x,plan.go.y,plan.go.w,plan.go.h,{skin:'sun',title:go,size:16});
  }
  if(S.screen==='play')add('pause',t('pause'),hud.x+3,hud.y+3,size,size,{skin:'sun',icon:'pause'});
  const home=homeScreen(S.screen),tool=home?Math.ceil(px(44)):size,edge=home?px(12):0;
  add('mute',t(save.muted?'soundOn':'soundOff'),home?view.w-view.right-tool-edge:calmScreen(S.screen)||view.side&&panel?view.w-view.right-size-6:hud.x+hud.w-size-3,home?view.top+edge:hud.y+3,tool,tool,{skin:save.muted?'red':'sun',icon:save.muted?'silent':'sound',on:save.muted});
  if(S.screen==='menu'){const title=LANGS.find(([code])=>code===lang)[1];add('lang','Idioma / Language / 言語',view.w-view.right-tool-edge-px(64),view.top+edge+px(6),px(56),Math.ceil(px(32)),{title,size:11,skin:'cream',select:true});}
}
function makeLangButton(){
  const node=document.createElement('button');
  node.type='button';node.value=lang;
  node.setAttribute('aria-haspopup','listbox');node.setAttribute('aria-expanded','false');
  node.addEventListener('click',()=>{
    wake();sfx.tap();
    openLangMenu(node,LANGS.map(([code,,name])=>({value:code,label:name,lang:code==='pt'?'pt-BR':code})),lang,code=>{
      if(code===lang)return;
      node.value=code;node.dispatchEvent(new Event('change',{bubbles:true}));
    },'lm-rocoto');
  });
  return node;
}
function makeControlNode(item){
  const node=item.select?makeLangButton():document.createElement('button');
  if(item.select)node.setAttribute('aria-label',item.name);
  else{node.type='button';node.textContent=item.name;node.disabled=!!item.off;}
  node.dataset.id=item.id;
  if('on' in item)node.setAttribute('aria-pressed',String(item.on));
  const reach=(size,most)=>Math.min(most,Math.max(0,(44/view.css-size)/2)),reachX=reach(item.w,1.9),reachY=reach(item.h,3);
  for(const [key,value] of [['left',item.x-reachX],['top',item.y-reachY],['width',item.w+2*reachX],['height',item.h+2*reachY]])node.style[key]=value*view.css+'px';
  return node;
}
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

function talk(x,y,value,color=C.white,size=13){
  S.says=S.says.filter(s=>Math.hypot(s.x-x,s.y-y)>14);
  S.says.push({x,y,value,color,size,life:1.1});
}
function chorusTalk(gate,n){
  const value=chorusTier(n)?t('chorusBoost',{n}):t('chorusMore',{need:CHORUS});
  talk(gate.x,gate.y-104,value,C.sunL,14);
  say(`${t('gateSay')}. ${value}`);
}
function tickled({pad,body},now,hit){
  const solo=body.n===1;
  scene.dent(body,0,-1,solo?2.2:1.2);scene.mood(body,solo?'happy':'squish',.6,now);
  if(now-(pad.rang??-9)<.12)return;
  pad.rang=now;pad.laughs=(pad.laughs??0)+1;
  scene.spark(pad.x,pad.y-22,'bit',solo?8:3,['#ffe27a','#fff3dc','#ffb45e']);
  hit(solo?()=>sfx.giggle(pad.laughs):sfx.pof);
}
const REACTORS={
  pollen(e,{hit}){
    scene.sign(e.x,e.y,e.reach);
    for(const m of e.hit)scene.spark(m.x,m.y-8,'bit',8,['#ffe27a','#ffffff']);
    hit(()=>{sfx.pollen(e.hit.length);if(e.hit.length){talk(e.hit[0].x,e.hit[0].y-28,t('achoo'),C.sunL,15);say(t('achooSay'));}});
  },
  wake(e,{world,now,hit}){
    scene.moodAll(world,'happy',1,now);scene.spark(e.x,e.y-14,'leaf',10);scene.shake=1;
    hit(()=>{sfx.yawn();talk(e.x,e.y-60,t('yawn'),C.sunL,17);say(t('yawnSay'));});
  },
  bump(e,{now,hit}){
    const force=Math.min(1,e.speed/420);
    scene.dent(e.body,e.nx,e.ny,force*1.5);
    if(e.speed>170&&now-S.rang>.07){S.rang=now;hit(()=>sfx.bump(force,e.body.n));}
    if(e.speed>300)scene.spark(e.body.x-e.nx*e.body.r,e.body.y-e.ny*e.body.r,'bit',4,['#ffffff','#f4dcab'],.5);
  },
  jump(e,{now,hit}){
    scene.dent(e.body,-e.nx,-e.ny,-1.1);
    if(now-S.rang>.05){S.rang=now;hit(()=>sfx.jump(e.body.n));}
  },
  boing(e,{now,hit}){
    if(e.pad.ticklish){tickled(e,now,hit);return;}
    scene.dent(e.body,0,-1,2.2);scene.mood(e.body,'happy',.7,now);
    scene.spark(e.pad.x,e.pad.y-20,'bit',8,['#ffe1e6','#f78bab','#ffe27a']);
    hit(sfx.boing);
  },
  split(e,{world,now,hit}){
    scene.moodAll(world,'happy',.5,now);scene.spark(e.x,e.y,'bit',12,['#ff7660','#ffc9a8','#93dc78']);
    hit(()=>{sfx.split(e.count);say(t('splitSay',{count:e.count}));});
  },
  alone(_,{world,now,hit}){
    scene.mood(world.lead,'worry',.8,now);
    hit(()=>{sfx.tight();talk(world.lead.x,world.lead.y-28,t('needFruit'),C.sunL,11);});
  },
  sing(_,{hit}){hit(sfx.call);},
  join(e,{world,now,hit}){
    scene.pulse(world.lead,.5);scene.spark(e.x,e.y,e.whole?'heart':'note',e.whole?5:1);
    hit(()=>{if(e.whole){sfx.whole();say(t('whole'));}else sfx.join(e.count);});
    if(e.whole)scene.mood(world.lead,'happy',1,now);
  },
  tight(_,{world,now,hit}){
    scene.moodAll(world,'worry',1,now);
    hit(()=>{sfx.tight();talk(world.lead.x,world.lead.y-28,t('tight'),C.sunL,11);});
  },
  fruit(e,{now,hit}){
    scene.pulse(e.body,e.first?1.3:.8);scene.mood(e.body,'puff',e.first?.9:.45,now);
    scene.spark(e.x,e.y,e.first?'note':'bit',e.first?4:9,['#f76c9c','#ffe27a','#93dc78']);
    hit(()=>{if(e.first)sfx.duet();else sfx.fruit(e.count);talk(e.x,e.y-22,e.full?t('full'):'+1',C.white,17);say(t('countSay',{count:e.count,most:MOST}));});
  },
  note(e,{now,hit}){
    S.run=now-S.ran<.7?S.run+1:0;S.ran=now;
    scene.spark(e.x,e.y,'bit',3,['#ffe36e','#fffbd0'],.6);
    hit(()=>sfx.note(S.run));
  },
  pal(e,{world,now,hit}){
    scene.spark(e.x,e.y,'heart',6);scene.moodAll(world,'happy',1.2,now);
    hit(()=>{sfx.pal(e.count);talk(e.x,e.y-24,t('pal'),C.sunL,17);say(t('palSay'));});
  },
  flag(e,{hit}){
    scene.spark(e.flag.x+12,e.flag.y-44,'bit',12,PARTY);
    hit(()=>{sfx.flag();talk(e.flag.x,e.flag.y-74,t('flag'),C.white,14);});
  },
  gate(e,{world,now,hit}){
    const chorus=e.count,big=chorusTier(chorus);
    scene.moodAll(world,'sing',1.2+big*.25,now);
    scene.spark(e.gate.x,e.gate.y-70,'note',6+big*4);
    if(big)scene.spark(e.gate.x,e.gate.y-64,'starMini',big*4);
    hit(()=>{sfx.gate(chorus);chorusTalk(e.gate,chorus);});
  },
  wind(e,{now,hit}){hit(()=>{sfx.wind();scene.mood(e.body,'happy',.8,now);});},
  squash(e,{now,hit}){
    S.combo=now-S.squashed<3?S.combo+1:0;S.squashed=now;
    S.freeze=.07;scene.shake=1;
    scene.dent(e.body,0,-1,2);scene.mood(e.body,'happy',.8,now);
    scene.spark(e.x,e.y,'bit',16,['#463660','#9484b8','#ffffff','#ffe27a'],1.3);scene.spark(e.x,e.y-8,'starMini',5);
    hit(()=>{sfx.squash(S.combo);talk(e.x,e.y-26,S.combo?t('plopCombo',{n:S.combo+1}):t('plop'),C.sunL,19);});
  },
  hurt(e,{world,now,hit}){
    S.freeze=.08;scene.shake=1;scene.moodAll(world,'ouch',.9,now);
    scene.spark(e.x,e.y,'bit',10,['#ea4546','#ffc9a8']);
    hit(()=>{sfx.hurt();talk(e.x,e.y-24,'−1',C.hotL,18);say(t('hurtSay',{count:e.count}));});
  },
  awning(e,{now,hit}){
    scene.dent(e.body,e.aw.nx,e.aw.ny,1.6);scene.mood(e.body,'happy',.6,now);
    hit(()=>sfx.awning(e.speed));
  },
  landed(e,{now,hit}){
    scene.dent(e.body,0,-1,1.8);scene.mood(e.body,'happy',1,now);
    scene.spark(e.x,e.y,'bit',10,['#ffffff','#f4dcab','#b5ec85'],.7);
    hit(()=>{sfx.plop();talk(e.x,e.y-34,t('plop'),C.sunL,17);say(t('escapeSay'));});
  },
  cheer(e,{world,now,hit}){
    for(const spot of e.spots)scene.spark(spot.x,spot.y-24,'heart',3);
    scene.moodAll(world,'happy',1,now);
    hit(()=>{sfx.cheer();talk(e.x,e.y-40,t('bravo'),C.sunL,15);});
  },
  squeeze(e,{now,hit}){
    scene.dent(e.body,e.nx,0,1.4);scene.mood(e.body,'squish',1,now);scene.sign(e.x,e.y);
    hit(sfx.squeeze);
  },
  tickle(e,{now,hit}){
    scene.mood(e.body,'happy',.5,now);scene.spark(e.x,e.y-10,'note',1);
    hit(()=>sfx.tickle(e.index));
  },
  arc(e,{hit}){
    scene.spark(e.x,e.y,'starMini',6);
    hit(()=>{sfx.arc();talk(e.x,e.y-22,t('arc'),C.sunL,13);});
  },
  chef(e,{hit}){hit(()=>{sfx.chef(e.mode);if(e.mode==='scared')say(t('chefScared'));});},
  down(){finish(false);},
  goal(){finish(true);},
};
function react(event){
  const handler=REACTORS[event.type];
  if(!handler)return;
  const quiet=calmScreen(S.screen);
  handler(event,{world:S.world,now:S.t,hit:sound=>{if(!quiet)sound();}});
}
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
  else world.advance(dt,act).forEach(react);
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
  world.advance(dt).filter(event=>event.type==='split'||event.type==='bump').forEach(react);
  if(!still.matches&&Math.random()<dt*7)scene.spark(world.goal.x+(Math.random()-.5)*120,world.goal.y-100+Math.random()*50,'bit',8,PARTY);
  if(S.since>3.2)setScreen('result');
  return true;
}
function tickScreen(dt,world,screen){
  if(calmScreen(screen)){world.advance(dt,demo()).forEach(react);return false;}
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

function padCalls(hint,id){
  if(!hint)return false;
  if(hint.kind==='move')return id==='left'||id==='right';
  if(hint.kind==='jump'||hint.kind==='back')return id===(hint.kind==='jump'?'jump':'left');
  return (hint.kind==='split'||hint.kind==='join')&&id==='merge';
}
function padSkin(id,apart,count){
  if(id==='jump')return SKIN.sun;
  if(id!=='merge')return SKIN.cream;
  return apart?SKIN.leaf:count>1?SKIN.red:SKIN.off;
}
function drawPadFace(p,y,apart,skin){
  const cx=p.x+p.w/2,cy=y+p.h/2;
  if(p.id==='left'||p.id==='right'){blit(ctx,'turn',cx,cy-2,{scale:2,flip:p.id==='right',center:true});return;}
  if(p.id==='jump'){blit(ctx,'jump',cx,cy-9,{scale:2,center:true});label(ctx,t('jump'),cx,y+p.h-8,11,C.ink);return;}
  mergeIcon(cx,cy-7,apart);
  label(ctx,t(apart?'merge':'split'),cx,y+p.h-7,10.5,skin===SKIN.off?C.inkL:C.white,skin===SKIN.off?{}:{edge:C.ink});
}
function drawPads(){
  if(S.screen!=='play'||!padsOn())return;
  const {world,hint}=S,apart=world.bodies.length>1,down=input.down??new Set(),pulse=!still.matches&&S.t*2.4%1<.5;
  for(const p of view.pads){
    const on=down.has(p.id),call=padCalls(hint,p.id),skin=padSkin(p.id,apart,world.count),y=p.y+(on?2:0);
    ctx.globalAlpha=on||call?1:.86;
    if(call&&pulse)box(ctx,p.x-3,p.y-3,p.w+6,p.h+6,SKIN.sun,{r:7,line:2,lip:0});
    box(ctx,p.x,y,p.w,p.h-(on?2:0),skin,{r:6,line:2,drop:on?0:2,lip:on?2:4});
    drawPadFace(p,y,apart,skin);
    ctx.globalAlpha=1;
  }
}
function mergeIcon(x,y,apart){
  const k=still.matches?.5:.5+.5*Math.sin(S.t*4);
  if(apart){blit(ctx,'dot',x-13+k*4,y,{center:true});blit(ctx,'dot',x+13-k*4,y,{center:true});blit(ctx,'ball',x,y-1,{center:true});}
  else for(const way of [-1,0,1])blit(ctx,'dot',x+way*(6+k*4),y+(way?1:-3),{center:true});
}
function hintIconWidth(kind,tag){
  if(tag)return measure(ctx,tag,9)+10;
  if(kind==='wind'||kind==='pad'||kind==='stomp'||kind==='back')return 16;
  return kind==='jump'?14:38;
}
function drawHintIcon(kind,tag,x,y,icon,down){
  const cx=x+8+icon/2;
  if(tag)keycap(ctx,x+7,y+5,icon,tag,down);
  else if(kind==='jump')blit(ctx,'jump',cx,y+12-(down?2:0),{center:true});
  else if(kind==='split'||kind==='join')mergeIcon(cx+2,y+12,kind==='join');
  else if(kind==='back')blit(ctx,'turn',cx-(down?3:0),y+12,{center:true});
  else blit(ctx,kind==='wind'?'leaf':'ball',cx,y+12-(down?3:0),{center:true});
}
function drawHint(){
  const {hint}=S;
  if(S.screen!=='play'||!hint)return;
  const big=hint.kind==='move',keys=hintKind()==='keys',value=big?hint.text:pick(hint.text);
  const tag=keys&&{jump:t('space'),split:'S',join:'S'}[hint.kind]||'';
  const icon=big?0:hintIconWidth(hint.kind,tag);
  const w=Math.min(view.w-view.left-view.right-8,Math.max(big?HINT.w+14:0,measure(ctx,value,big?11:12)+icon+20)),h=big?HINT.h+24:26;
  const x=Math.round(view.left+(view.w-view.left-view.right-w)/2),y=view.hud.y+view.hud.h+8+(still.matches?0:Math.round(Math.sin(S.t*3)));
  box(ctx,x,y,w,h,SKIN.cream,{r:4,line:2,drop:3});
  if(big){gesture(ctx,hintKind(),x+(w-HINT.w)/2,y+5,S.t);label(ctx,value,x+w/2,y+h-8,11,C.ink,{max:w-12});return;}
  drawHintIcon(hint.kind,tag,x,y,icon,S.t*1.6%1<.4);
  label(ctx,value,x+12+icon,y+16.5,12,C.ink,{align:'left',max:w-icon-18});
}
function drawSays(){
  const ratio=view.zoom/view.U;
  for(const s of S.says){
    const [x,y]=scene.project(s.x,s.y).map(v=>v*ratio),half=measure(ctx,s.value,s.size)/2+5,k=1.1-s.life;
    const size=still.matches?s.size:s.size*Math.min(1,.4+k*6);
    ctx.globalAlpha=clamp(s.life*4,0,1);
    label(ctx,s.value,clamp(x,half,view.w-half),Math.max(view.hud.y+view.hud.h+14,y-(still.matches?0:k*14)),size,s.color,{edge:C.ink,line:4});
    ctx.globalAlpha=1;
  }
}
function drawDown(){
  if(S.screen!=='down')return;
  const [cx,cy]=scene.project(scene.x,scene.y).map(v=>v*view.zoom/view.U),far=Math.hypot(view.w,view.h);
  const shut=clamp((S.since-.9)/.8,0,1),r=still.matches?far*(shut<.9):far*(1-shut);
  ctx.fillStyle=C.ink;
  ctx.beginPath();ctx.rect(0,0,view.w,view.h);ctx.moveTo(cx+r,cy);ctx.arc(cx,cy,Math.max(0,r),0,7);ctx.fill('evenodd');
  const w=Math.min(view.w-14,190),lines=wrap(ctx,t(S.world.reason),13,w-20),h=lines.length*15+38,mid=view.w/2,y=Math.max(view.hud.y+view.hud.h+8,view.h*.28-h/2);
  box(ctx,mid-w/2,y,w,h,SKIN.cream,{r:5,line:2,drop:3,lip:3});
  lines.forEach((line,i)=>label(ctx,line,mid,y+18+i*15,13,C.redD));
  label(ctx,t('backToFlag'),mid,y+h-11,10.5,C.ink,{max:w-12});
}
function drawTitle(){
  const side=view.side,cx=side?view.short?(view.left+S.panel.x)/2:view.left+(view.w-190)/2:view.w/2,size=side?40:Math.min(50,view.w*.23);
  const y=view.top+(side?58:Math.max(px(62)+size*.85,Math.min(92,view.h*.2)));
  paintTitle(ctx,cx,y,size,S.t,still.matches);
}
function drawLevelButton(item,cx,y,light){
  if(item.off){blit(ctx,'lock',cx,y+item.h/2-1,{center:true});return;}
  label(ctx,LEVELS[item.level].code,cx,y+18,16,light?C.white:C.ink,{max:item.w-5,...(light?{edge:C.ink}:{})});
  for(let i=0;i<3;i++)blit(ctx,i<save.stars[item.level]?'starMini':'starMiniOff',cx-9+i*6.4,y+item.h-12);
}
function drawButton(item){
  const down=S.pressed===item.id&&!item.off,y=item.y+(down?2:0);
  const x=item.x;
  if(item.skin==='link'){drawLink(ctx,item,y);return;}
  box(ctx,x,y,item.w,item.h-(down?2:0),SKIN[item.skin],{r:3,line:2,lip:down?1:3});
  const cx=x+item.w/2,light=item.skin==='leaf'||item.skin==='red'||item.skin==='lilac';
  if(item.icon)blit(ctx,item.icon,cx,y+item.h/2-1,{center:true,scale:Math.min(1,item.w/20)});
  else if('level' in item)drawLevelButton(item,cx,y,light);
  else if(item.select)drawSelect(ctx,item,cx,y);
  else label(ctx,item.title,cx,y+item.h/2+item.size*.36-1,item.size,light?C.white:C.ink,{max:item.w-8,...(light?{edge:C.ink}:{})});
}
function drawPanelStars(cx,y){
  for(let i=0;i<3;i++){
    const shown=i<S.result.stars&&(still.matches||S.since>.15+i*.28);
    if(shown&&(S.result.rung??0)<=i){S.result.rung=i+1;sfx.star(i);}
    blit(ctx,shown?'star':'starOff',cx+(i-1)*34,y+13-(i===1?3:0),{scale:2,center:true});
  }
}
function drawPanelPart(part){
  const cx=part.x+part.w/2;
  if(part.kind==='text')part.lines.forEach((line,i)=>label(ctx,line,part.left?part.x+14:cx,part.y+part.size*.86+i*(part.size+2),part.size,part.color,part.left?{align:'left'}:{}));
  if(part.goal)blit(ctx,part.goal.ok?'starMini':'starMiniOff',part.x+1,part.y+2,{scale:2});
  if(part.dot)label(ctx,'·',cx,part.y+part.h/2+4,12,C.inkL);
  if(part.kind==='gesture')gesture(ctx,hintKind(),cx-HINT.w/2,part.y+1,S.t);
  if(part.kind==='stars')drawPanelStars(cx,part.y);
}
function drawPanel(){
  const {panel}=S;
  if(!panel)return;
  const {x,y,w,h}=panel,mid=x+w/2;
  if(S.screen!=='menu'){ctx.fillStyle='#43213f4a';ctx.fillRect(0,0,view.w,view.h);}
  box(ctx,x,y,w,h,SKIN.cream,{r:5,line:2,drop:4,lip:4});
  if(panel.title){
    const wide=Math.min(w-10,measure(ctx,panel.title,18)+30);
    box(ctx,mid-wide/2,y-13,wide,31,SKIN[panel.tint],{r:4,line:2,drop:2,lip:3});
    label(ctx,panel.title,mid,y+8,18,C.white,{edge:C.ink,line:3.5,max:wide-10});
  }
  for(const part of panel.parts)drawPanelPart(part);
}
function draw(){
  const {world,screen}=S;
  scene.draw(ctx,world,S.t,view.zoom,{singing:S.singing&&screen!=='menu',mood:screen==='result'?'happy':''});
  ctx.imageSmoothingEnabled=false;
  ctx.setTransform(view.U,0,0,view.U,0,0);
  if(screen==='menu')drawTitle();
  else if(screen==='intro'&&S.intro)intro.draw(ctx,scene,view,S.intro,{t:S.t,since:S.since,calm:still.matches});
  else if(screen!=='controls'&&(!view.side||!S.panel))drawHud(ctx,view.hud,S.world);
  drawSays();drawPads();drawHint();drawPanel();
  S.buttons.forEach(drawButton);
  drawDown();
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
    scene=new Scene(sprites);
    input=new Input(canvas,()=>S.screen==='play');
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
