// © Gery Gerena — https://ggerena.cl
import {World,LEVELS,CHAPTERS,W,POINTS,quakes} from './world.mjs';
import {MIRROR_LEVELS,MIRROR_CHAPTER} from './mirror-levels.mjs';
import {mirrorTip} from './mirror.mjs';
import {DREAM_LEVELS} from './dream-levels.mjs';
import {cleanFish,perks,gained,owns,dreamOf} from './rewards.mjs';
import {extrasRow,closetOptions,lookName} from './extras.mjs';
import {fishShape} from './fish-art.mjs';
import {Scene,drawCat,drawDot,drawShelf,drawItem,drawPlat,wallStrip,floorStrip} from './scene.mjs';
import {Intro,REVEAL} from './intro.mjs';
import {t,lang,setLang,pick} from './i18n.mjs';
import {sfx,music,wake,sleep,setMuted} from './sound.mjs';
import {C,SKIN,box,label,measure,wrap,blit,iconCanvas,rect} from './pixel.mjs';
import {createTracker} from './telemetry.mjs';
import {mountFeedback} from './feedback.mjs';
import {langMenu,closeLangMenu} from './lang-menu.mjs';

const APP_VERSION='0.13.1',GAME='red-dot',URL_HOME='https://ggerena.cl/games/red-dot/';
const PORTAL=document.querySelector('meta[name="gg-build"]')?.content==='portal';
const STORE='redDot:v1',LANG='redDotLang',SEEN='redDotIntroSeen';
const $=id=>document.getElementById(id);
const app=$('app'),canvas=$('view'),ctx=canvas.getContext('2d'),status=$('status');
const langBtn=langMenu($('langs'),{cls:'lm-reddot'});
const still=window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse=window.matchMedia('(pointer: coarse)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TOUCH_LIFT=92;

const playContext=()=>S.mirror!==null?{screen:'menu',level:null,score:null,hp:null}:{screen:S.screen,level:S.world&&!S.world.demo?S.world.level.code:null,score:S.world?.score??null,hp:S.world?Math.round(S.world.hp):null};
const tel=createTracker(GAME,{version:APP_VERSION,context:playContext});
const S={screen:'menu',then:'menu',level:0,mirror:null,dream:null,perks:[],chapter:0,world:null,t:0,since:0,via:'play',mode:coarse.matches?'touch':'mouse',
  pointer:{on:false,x:0,y:0,fingerX:0,fingerY:0,cut:false},keys:new Set(),kl:{on:false,x:0,y:0},ended:false,best:false,demoNext:0,demoAim:null};
const feedback=mountFeedback({game:GAME,version:APP_VERSION,pos:'bottom-left',home:!PORTAL,onOpen:via=>{if(S.screen==='play')show('pause');tel.track('feedback_open',{meta:{via}});},
  onVersionSecret:()=>{openDev();return true;},
  getContext:playContext});
const openFeedback=via=>feedback?.open?feedback.open(via):document.getElementById('gg-fb-pill')?.click();

function sanitizeBest(v){
  return typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.trunc(v)):0;
}
const cleanLook=(look,fish)=>({cat:owns(fish,'cat',look?.cat)?look.cat:'',laser:owns(fish,'laser',look?.laser)?look.laser:''});
function loadExtras(s,old){
  s.fish=cleanFish(old.fish);
  s.dream=Object.fromEntries(CHAPTERS.filter(ch=>old.dream?.[ch.id]===true).map(ch=>[ch.id,true]));
  s.look=cleanLook(old.look,s.fish);
}
function loadSave(){
  const s={done:LEVELS.map(()=>false),best:LEVELS.map(()=>0),bestLegacy:null,muted:false,rulesVer:2,fish:{},dream:{},look:{cat:'',laser:''}};
  try{
    const old=JSON.parse(localStorage.getItem(STORE))??{};
    s.muted=old.muted===true;
    const fresh=old.rulesVer>=2;
    if(!fresh&&Array.isArray(old.best))s.bestLegacy=old.best;
    else if(Array.isArray(old.bestLegacy))s.bestLegacy=old.bestLegacy;
    LEVELS.forEach((_,i)=>{
      s.done[i]=old.done?.[i]===true;
      s.best[i]=sanitizeBest(fresh?old.best?.[i]:0);
    });
    loadExtras(s,old);
  }catch{}
  return s;
}
function loadIntroSeen(){
  try{return localStorage.getItem(SEEN)==='1';}catch{return false;}
}

const save=loadSave();
const persist=()=>{try{localStorage.setItem(STORE,JSON.stringify(save));}catch{}};
const TRY_ALL=new URLSearchParams(location.search).get('unlock')==='1';
const unlocked=i=>TRY_ALL||i===0||save.done[i-1];
const chapterAt=i=>Math.max(0,CHAPTERS.findIndex(ch=>ch.levels.includes(i)));
const hasProgress=()=>save.done.some(Boolean);
const nextLevel=()=>{const i=save.done.findIndex((d,n)=>!d&&unlocked(n));return i<0?0:i;};
let introSeen=loadIntroSeen();

const scene=new Scene();
let intro=null;
const view={ratio:1,u:2,uw:200,uh:300,css:{w:1,h:1},inset:[0,0,0,0]};

function localize(){
  document.documentElement.lang=lang;
  document.title=t('title');
  document.querySelector('meta[name="description"]').content=t('description');
  $('keysHelp').textContent=t('keysHelp');
  for(const node of document.querySelectorAll('[data-t]'))node.textContent=t(node.dataset.t);
  $('langs').value=lang;
  $('langs').setAttribute('aria-label',{es:'Idioma',en:'Language',pt:'Idioma',ja:'げんご'}[lang]);
  $('pauseBtn').setAttribute('aria-label',t('pause'));
  $('installBtn').setAttribute('aria-label',t('install'));
  $('shareBtn').setAttribute('aria-label',t('share'));
  feedback?.sync();
  for(const node of document.querySelectorAll('.fb'))node.setAttribute('aria-label',t('feedback'));
  $('intro').setAttribute('aria-label',t('introSay'));
  muteButton();levelButtons();devLevelButtons();
  if(S.screen==='menu'&&!unlocked(CHAPTERS[S.chapter].levels[0]))chapterNote();
  if(S.screen==='card')fillCard();
  if(S.screen==='result')fillResult();
  if(S.screen==='closet')fillCloset();
}
function useLang(value){
  setLang(value);
  try{localStorage.setItem(LANG,lang);}catch{}
  localize();
  say(t('langSet'));
}
function say(text){status.textContent=text;}

function muteButton(){
  const b=$('muteBtn');
  b.replaceChildren(iconCanvas(save.muted?'silent':'sound',3));
  b.setAttribute('aria-label',t(save.muted?'soundOn':'soundOff'));b.setAttribute('aria-pressed',String(save.muted));
  b.classList.toggle('red',save.muted);
}
function chapterTabButton(ch,n){
  const b=document.createElement('button'),open=unlocked(ch.levels[0]),done=ch.levels.every(i=>save.done[i]),on=n===S.chapter;
  b.type='button';b.className='btn chap'+(open?'':' locked');
  b.dataset.act='chapter';b.dataset.n=String(n);
  b.setAttribute('role','tab');b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
  const badge=iconCanvas(!open?'lock':done?'check':ch.badge,2);badge.className='badge';
  const num=document.createElement('span');num.className='num';num.textContent=String(ch.code);
  const name=document.createElement('span');name.className='cname';name.textContent=pick(ch.name);
  b.append(badge,num,name);
  b.setAttribute('aria-label',t(open?'chapterTab':'chapterTabLocked',{code:ch.code,name:pick(ch.name)}));
  b.title=pick(ch.name);
  return b;
}
function chapterTabs(){
  const bar=$('chapters');
  bar.setAttribute('aria-label',t('chapters'));
  bar.replaceChildren(...CHAPTERS.map(chapterTabButton));
  bar.children[S.chapter]?.scrollIntoView?.({block:'nearest',inline:'nearest'});
}
function chapterNote(){
  const ch=CHAPTERS[S.chapter];
  $('menuNote').textContent=unlocked(ch.levels[0])?'':t('chapterLocked',{code:ch.code,prev:CHAPTERS[S.chapter-1]?.code??1});
}
function levelButton(i){
  const level=LEVELS[i],open=unlocked(i),done=save.done[i];
  const b=document.createElement('button');
  b.type='button';b.className='btn lvl '+(done?'leaf':open?'sun':'off');
  b.dataset.act='level';b.dataset.i=String(i);b.disabled=!open;
  const num=document.createElement('span');num.className='num';num.textContent=String(level.code);
  const badge=iconCanvas(done?'check':open?'paw':'lock',2);badge.className='badge';
  b.append(num,badge);
  b.setAttribute('aria-label',t(!open?'levelLocked':done?'levelDone':'levelOpen',{code:level.code,name:pick(level.name),best:save.best[i]}));
  b.title=pick(level.name);
  return b;
}
function levelButtons(){
  chapterTabs();
  $('levels').replaceChildren(...CHAPTERS[S.chapter].levels.map(levelButton));
  $('extras').replaceChildren(...extrasRow(save.fish,S.chapter));
}
function applyLook(){
  save.look=cleanLook(save.look,save.fish);
  scene.look={...save.look};
}
function fillCloset(){
  const {cat,laser}=closetOptions(save.fish,save.look);
  $('closetCat').replaceChildren(...cat);
  $('closetLaser').replaceChildren(...laser);
}
function openCloset(){
  fillCloset();
  show('closet');
}
function wear(kind,id){
  if(id&&!owns(save.fish,kind,id))return;
  save.look[kind]=id;persist();applyLook();fillCloset();
  say(t('wearSet',{name:lookName(kind,id)}));
}
function openDoor(n){
  const p=perks(save.fish,n);
  if(p.door){S.via='door';startDream(n);return;}
  $('menuNote').textContent=t('doorNote');say(t('doorNote'));
}
function devLevelButton(i){
  const level=LEVELS[i],done=save.done[i];
  const b=document.createElement('button');
  b.type='button';b.className='btn lvl '+(done?'leaf':'sun');
  b.dataset.act='dev-level';b.dataset.i=String(i);
  const num=document.createElement('span');num.className='num';num.textContent=String(level.code);
  const badge=iconCanvas(done?'check':'paw',2);badge.className='badge';
  b.append(num,badge);
  b.setAttribute('aria-label',t(done?'levelDone':'levelOpen',{code:level.code,name:pick(level.name),best:save.best[i]}));
  b.title=pick(level.name);
  return b;
}
function devLevelButtons(){
  $('devLevels').replaceChildren(...LEVELS.map((_,i)=>devLevelButton(i)));
  $('dreamTitle').textContent=t('devDream');
  $('dreamLevels').replaceChildren(...DREAM_LEVELS.map(dreamButton));
  $('mirrorTitle').textContent=t('devNight',{code:MIRROR_CHAPTER.code,name:pick(MIRROR_CHAPTER.name)});
  $('mirrorLevels').replaceChildren(...MIRROR_LEVELS.map(mirrorButton));
}
function dreamButton(level){
  const code=CHAPTERS[level.dream].code;
  return specialButton(level,'lilac',{act:'dev-dream',n:String(level.dream)},`★${code}`,t('levelOpenDream',{code}));
}
function mirrorButton(level,i){
  return specialButton(level,'sun',{act:'mirror-level',i:String(i)},String(level.code),t('levelOpenNight',{code:level.code,name:pick(level.name)}));
}
function specialButton(level,color,data,text,aria){
  const b=document.createElement('button');
  b.type='button';b.className='btn lvl '+color;
  Object.assign(b.dataset,data);
  const num=document.createElement('span');num.className='num';num.textContent=text;
  b.append(num);
  b.setAttribute('aria-label',aria);
  b.title=pick(level.name);
  return b;
}
function openDev(){
  S.ended=false;S.pointer.on=false;S.keys.clear();sleep();
  devLevelButtons();
  $('devNote').textContent='';
  show('dev');
}
function resetProgress(){
  try{localStorage.removeItem(STORE);localStorage.removeItem(SEEN);}catch{}
  Object.assign(save,loadSave());
  introSeen=false;S.level=0;S.chapter=0;
  setMuted(save.muted);muteButton();applyLook();
  levelButtons();devLevelButtons();
  $('devNote').textContent=t('devResetDone');
  say(t('devResetDone'));
}

function layout(){
  const w=Math.max(1,app.clientWidth),h=Math.max(1,app.clientHeight),ratio=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const pad=getComputedStyle($('safe'));
  view.inset=['Top','Right','Bottom','Left'].map(name=>parseFloat(pad['padding'+name])||0);
  const k=clamp(Math.min(w,h)/200,1.5,2.2);
  Object.assign(view,{ratio,u:ratio*k,k,css:{w,h},uw:w/k,uh:h/k});
  scene.resize(canvas.width,canvas.height);
  if(S.world)scene.follow(S.world,0,true);
}

function show(name){
  S.screen=name;S.since=0;
  for(const id of ['menu','card','pausePanel','result','dev','closet','intro'])$(id).classList.toggle('on',
    id===name||id==='pausePanel'&&name==='pause');
  app.dataset.screen=name;
  langBtn.hidden=name!=='menu';
  if(name!=='menu')closeLangMenu();
  $('pauseBtn').hidden=name!=='play';
  $('skipBtn').hidden=name!=='intro';
  if(name!=='play'){S.pointer.on=false;S.keys.clear();}
  else S.pointer.cut=false;
  const focus={menu:'[data-act="play"]',card:'[data-act="go"]',pause:'[data-act="resume"]',result:'#resMain',dev:'[data-act="dev-close"]',closet:'#closetClose',intro:'#skipBtn'}[name];
  if(focus)requestAnimationFrame(()=>document.querySelector(focus)?.focus({preventScroll:true}));
}

function resetSceneFX(){
  scene.bits=[];scene.puffs=[];scene.pops=[];scene.trail=[];
  scene.follow(S.world,0,true);
}
function showMenu(){
  const played=S.world&&!S.world.demo;
  S.chapter=played&&S.dream!==null?S.dream:chapterAt(played&&S.mirror===null?S.level:nextLevel());
  S.dream=null;S.mirror=null;
  S.world=new World(0,{demo:true});
  scene.fishOwned=!!save.fish[S.world.level.code];
  S.demoNext=0;
  resetSceneFX();
  levelButtons();
  $('menuNote').textContent='';
  show('menu');
}
function fillCard(){
  const level=S.world.level;
  $('cardTitle').textContent=level.dream===undefined?t('level',{code:level.code}):t('dreamTitle');
  $('cardName').textContent=pick(level.name);
  $('cardGoal').textContent=pick(level.goal);
}
function trackStart(){
  if(S.mirror===null)tel.start({level:S.world.level.code,meta:{via:S.via}});
}
function startLevel(index,skipCard=false){
  S.level=index;S.dream=null;S.mirror=null;
  begin(new World(index),skipCard);
}
function startDream(n,skipCard=false){
  S.dream=n;S.mirror=null;
  begin(new World(dreamOf(n)),skipCard);
}
function startMirror(index,skipCard=false){
  S.mirror=index;S.dream=null;
  begin(new World(MIRROR_LEVELS[index]),skipCard);
}
function begin(world,skipCard){
  S.world=world;S.ended=false;S.kl.on=false;S.pointer.cut=false;
  scene.fishOwned=!!save.fish[world.level.code];
  resetSceneFX();
  if(skipCard){
    sfx.start();
    trackStart();
    S.pointer.on=false;
    show('play');
    return;
  }
  fillCard();
  show('card');
  const level=S.world.level;
  say(t('levelStart',{code:level.code,name:pick(level.name),goal:pick(level.goal)}));
}
function openIntro(then){
  S.then=then;
  if(!intro)intro=new Intro($('strip'));
  show('intro');
  $('introGo').hidden=true;
  tel.track('intro_open',{meta:{from:then}});
  say(t('introSay'));
}
function closeIntro(skipped){
  if(S.screen!=='intro')return;
  tel.track('intro_done',{meta:{from:S.then,skipped}});
  introSeen=true;
  try{localStorage.setItem(SEEN,'1');}catch{}
  if(S.then==='play')startLevel(nextLevel());
  else showMenu();
}

function keepFish(world){
  const code=world.level.code;
  if(!world.stats.fish||save.fish[code])return [];
  const before={...save.fish};
  save.fish[code]=true;
  return ['fish',...gained(before,save.fish,chapterAt(S.level))];
}
function winLevel(world){
  if(S.dream!==null)save.dream[CHAPTERS[S.dream].id]=true;
  else{
    S.best=world.score>save.best[S.level];
    save.done[S.level]=true;save.best[S.level]=Math.max(save.best[S.level],world.score);
    S.perks=keepFish(world);
  }
  persist();applyLook();
  tel.track('level_complete',{level:world.level.code,score:world.score,duration_s:tel.elapsed(),meta:{via:S.via,shelves:world.stats.shelves,knocks:world.stats.knocks,treats:world.stats.treats,combo:world.stats.maxCombo,stealth:world.stats.stealth,fish:world.stats.fish}});
  sfx.win();
  if(S.dream!==null)sfx.snore();
}
function finish(win){
  const world=S.world;
  S.ended=true;S.since=0;S.best=false;S.perks=[];
  if(S.mirror!==null){
    if(win)sfx.win();else sfx.lose();
    return;
  }
  if(win)return winLevel(world);
  tel.track('game_over',{level:world.level.code,score:world.score,duration_s:tel.elapsed(),meta:{reason:world.reason,via:S.via}});
  sfx.lose();
}
const REASONS={far:'reasonFar',noise:'reasonNoise',fall:'reasonFall'};
const PERK_TEXT={fish:'perkFish',door:'perkDoor',look:'perkLook',trophy:'perkTrophy'};
function reasonText(world){return world.status==='won'?pick(world.level.win):t(REASONS[world.reason]??'reasonBored');}
const isLast=()=>S.mirror!==null?S.mirror===MIRROR_LEVELS.length-1:S.dream!==null||S.level===LEVELS.length-1;
function wonTitle(){
  if(S.mirror!==null)return t(isLast()?'mirrorDone':'wonTitle');
  if(S.dream!==null)return t('dreamDone');
  if(isLast())return t('allDone');
  const ch=CHAPTERS[chapterAt(S.level)];
  return ch.levels.at(-1)===S.level?t('chapterDone',{code:ch.code}):t('wonTitle');
}
function resultTitle(world){
  return world.status==='won'?wonTitle():t(world.reason==='noise'?'wokeTitle':'lostTitle');
}
function bestText(){
  if(S.mirror!==null)return t('devNoSave');
  if(S.dream!==null)return '';
  return S.best?t('newBest'):t('best',{best:save.best[S.level]});
}
function fillResult(){
  const world=S.world,won=world.status==='won',last=isLast();
  $('resTitle').textContent=resultTitle(world);
  $('resTitle').className='ribbon '+(won?'leaf':'red');
  $('resReason').textContent=reasonText(world);
  $('resReason').className='reason '+(won?'good':'bad');
  $('resStats').textContent=t('stats',{score:world.score,...world.stats})+(world.stats.stealth?' · '+t('stealthBonus',{pts:POINTS.stealth}):'');
  $('resBest').textContent=bestText();
  $('resPerk').textContent=S.perks.map(k=>t(PERK_TEXT[k])).join(' ');
  const main=$('resMain');
  main.textContent=won?last?t('menu'):t('next'):t('again');
  main.dataset.act=won?last?'menu':'next':'again';
  $('resAgain').hidden=!won;
  $('resMenu').hidden=won&&last;
  $('resFb').hidden=won;
}
function showResult(){
  fillResult();
  show('result');
  const world=S.world;
  say(world.status==='won'?t('winSay',{reason:reasonText(world),score:world.score}):t('loseSay',{reason:reasonText(world)}));
}

let installPrompt=null;
const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const installState=()=>{$('installBtn').hidden=PORTAL||standalone||!(installPrompt||isIOS);$('shareBtn').hidden=PORTAL;};

let shareArt=null;
function loadShareArt(){
  const img=new Image();
  img.decoding='async';
  img.src='./assets/share-cat.jpg';
  img.decode().then(()=>{shareArt=img;}).catch(()=>{});
}
function drawShareArt(g){
  g.save();
  g.shadowColor='#2b1d2e73';g.shadowBlur=24;g.shadowOffsetY=8;
  rect(g,16,112,238,238,C.ink);
  g.restore();
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(shareArt,19,115,232,232);
  g.imageSmoothingEnabled=false;
}
function drawSharePixels(g){
  g.save();g.translate(0,330);g.scale(2,2);
  drawPlat(g,{kind:'sofa',x:12,w:52,y:-22},0);
  drawShelf(g,80,-48,44);
  drawItem(g,{kind:'plant',state:'rest',x:92,y:-48},0);
  drawItem(g,{kind:'mug',state:'rest',x:112,y:-48},0);
  g.restore();
  const dx=202,dy=152;
  g.strokeStyle=C.laser;g.lineWidth=2;
  [[18,.6],[29,.35],[40,.18]].forEach(([r,a])=>{g.globalAlpha=a;g.beginPath();g.arc(dx,dy,r,0,7);g.stroke();});
  g.globalAlpha=1;
  drawDot(g,dx,dy,0,3);
  g.save();g.translate(104,240);g.rotate(-.35);g.scale(4,4);drawCat(g,0,0,1,'jump',0);g.restore();
}
function storyCanvas(){
  const c=document.createElement('canvas');c.width=540;c.height=960;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;g.scale(2,2);
  wallStrip(g,0,0,270,330);
  rect(g,0,308,270,18,'#ecd7b8');rect(g,0,326,270,4,'#d9b48a');
  floorStrip(g,0,330,270,150);
  if(shareArt)drawShareArt(g);else drawSharePixels(g);
  paintLogo(g,135,100,46,0,true);
  box(g,14,362,242,96,SKIN.cream,{r:4,line:1,drop:3,lip:3});
  const lines=wrap(g,t('shareText'),11,218),done=save.done.filter(Boolean).length,best=Math.max(...save.best),stats=done>0||best>0;
  let y=381+(3-lines.length)*5+(stats?0:7);
  for(const line of lines){label(g,line,135,y,11,C.ink,{max:222});y+=15;}
  if(stats)label(g,t('shareStats',{done,total:LEVELS.length,best}),135,y+1,9,C.inkL,{max:222});
  label(g,URL_HOME.replace('https://',''),135,446,15,C.red,{max:222});
  return c;
}
function storyFile(){
  return new Promise((resolve,reject)=>storyCanvas().toBlob(blob=>{
    try{if(blob)resolve(new File([blob],'red-dot-story.png',{type:'image/png'}));else reject(new Error('toBlob'));}
    catch(err){reject(err);}
  },'image/png'));
}
async function copyLink(){
  try{
    await navigator.clipboard.writeText(URL_HOME);
    $('menuNote').textContent=t('copied');say(t('copied'));
  }catch{}
}
let sharing=false;

async function doInstall(){
  tel.track('install_click',{meta:{ios:!installPrompt}});
  if(installPrompt){
    installPrompt.prompt();
    try{await installPrompt.userChoice;}catch{}
    installPrompt=null;installState();
  }else if(isIOS){$('menuNote').textContent=t('installIOS');say(t('installIOS'));}
}
async function doShare(){
  if(sharing)return;
  sharing=true;
  const native=!!navigator.share;
  let file=null,sharedImage=false;
  if(native)try{
    file=await storyFile();
    sharedImage=!!navigator.canShare?.({files:[file]});
  }catch{}
  tel.track('share_click',{meta:{native,image:sharedImage}});
  try{
    if(!native)await copyLink();
    else await navigator.share(sharedImage?{files:[file],title:'Red Dot',text:`${t('shareText')} ${URL_HOME}`}:{title:'Red Dot',text:t('shareText'),url:URL_HOME});
  }catch(error){
    if(error?.name!=='AbortError')await copyLink();
  }finally{sharing=false;}
}

const actions={
  play(){S.via='play';if(!introSeen&&!hasProgress())openIntro('play');else startLevel(nextLevel());},
  level(node){const i=+node.dataset.i;if(unlocked(i)){S.via='level_pick';startLevel(i);}},
  chapter(node){pickChapter(+node.dataset.n);},
  story(){openIntro('menu');},
  skip(){closeIntro(true);},
  'intro-go'(){closeIntro(false);},
  go(){
    if(S.screen!=='card')return;
    sfx.start();
    trackStart();
    S.pointer.on=false;
    show('play');
  },
  pause(){if(S.screen==='play'){show('pause');sleep();}},
  resume(){if(S.screen!=='pause')return;wake();show('play');},
  again(){
    const lost=S.screen==='result'&&S.world?.status==='lost';S.via='again';
    if(S.mirror!==null)startMirror(S.mirror,lost);
    else if(S.dream!==null)startDream(S.dream,lost);
    else startLevel(S.level,lost);
  },
  next(){
    S.via='next';
    if(S.mirror!==null)startMirror(Math.min(MIRROR_LEVELS.length-1,S.mirror+1));
    else startLevel(Math.min(LEVELS.length-1,S.level+1));
  },
  menu(){showMenu();},
  feedback(){openFeedback(S.screen);},
  mute(){save.muted=!save.muted;setMuted(save.muted);persist();muteButton();},
  install:doInstall,
  share:doShare,
  'dev-level'(node){S.via='dev';startLevel(+node.dataset.i);},
  'mirror-level'(node){S.via='dev';startMirror(+node.dataset.i);},
  'dev-dream'(node){S.via='dev';startDream(+node.dataset.n);},
  door(node){openDoor(+node.dataset.n);},
  closet:openCloset,
  wear(node){wear(node.dataset.kind,node.dataset.id);},
  'dev-reset':resetProgress,
  'dev-close'(){showMenu();},
};

function pickChapter(n,focus=false){
  if(!CHAPTERS[n])return;
  S.chapter=n;
  levelButtons();chapterNote();
  const ch=CHAPTERS[n];
  say(t(unlocked(ch.levels[0])?'chapterTab':'chapterTabLocked',{code:ch.code,name:pick(ch.name)}));
  if(focus)$('chapters').children[n]?.focus({preventScroll:true});
}

function pointAt(event){
  const r=canvas.getBoundingClientRect(),touch=event.pointerType!=='mouse';
  const fx=clamp(event.clientX-r.left,0,r.width),fy=clamp(event.clientY-r.top,0,r.height);
  S.pointer.fingerX=fx;S.pointer.fingerY=fy;
  let lift=0;
  if(touch){
    const maxLift=Math.min(TOUCH_LIFT,r.height*.26);
    const bot=Math.max(1,r.height*.18);
    lift=maxLift*clamp((r.height-fy)/bot,0,1);
  }
  S.pointer.x=fx;S.pointer.y=clamp(fy-lift,8,Math.max(8,r.height-4));
  S.mode=touch?'touch':'mouse';
}

const MOVE={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
function startKeyLaser(){
  if(S.kl.on)return;
  const c=S.world.cat,L=S.world.laser;
  Object.assign(S.kl,L.on?{on:true,x:L.x,y:L.y}:{on:true,x:c.x+c.face*20,y:c.y-6});
}
function turnOff(){
  S.kl.on=false;S.pointer.on=false;S.pointer.cut=true;
}
function onKeyDown(event){
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.code==='KeyM'&&!event.repeat){wake();actions.mute();return;}
  if(S.screen==='intro'&&!event.repeat){
    if(event.code==='Escape'){event.preventDefault();closeIntro(true);}
    return;
  }
  if((S.screen==='dev'||S.screen==='closet')&&!event.repeat){
    if(event.code==='Escape'){event.preventDefault();showMenu();}
    return;
  }
  if((event.code==='Escape'||event.code==='KeyP')&&!event.repeat){
    if(S.screen==='play')actions.pause();
    else if(S.screen==='pause')actions.resume();
    return;
  }
  if(S.screen==='play'&&event.code==='Space'&&!event.repeat){
    event.preventDefault();wake();turnOff();return;
  }
  if(S.screen==='play'&&MOVE[event.code]){
    event.preventDefault();wake();
    if(event.repeat)return;
    startKeyLaser();
    S.mode='keys';S.pointer.on=false;S.keys.add(event.code);
  }
}

function bindCanvasEvents(){
  canvas.addEventListener('pointerdown',event=>{
    if(S.screen!=='play')return;
    wake();
    if(event.pointerType==='mouse'&&event.button===2){turnOff();S.mode='mouse';return;}
    if(event.pointerType==='mouse'&&event.button!==0)return;
    pointAt(event);S.pointer.cut=false;S.pointer.on=true;
    try{canvas.setPointerCapture(event.pointerId);}catch{}
  });
  canvas.addEventListener('pointermove',event=>{
    if(S.screen!=='play')return;
    if(event.pointerType==='mouse'){
      if(S.pointer.cut)return;
      pointAt(event);S.pointer.on=true;
    }else if(S.pointer.on)pointAt(event);
  });
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,event=>{if(event.pointerType!=='mouse')S.pointer.on=false;});
  canvas.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){S.pointer.on=false;S.pointer.cut=false;}});
}

function bindEvents(){
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installState();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;installState();});
  $('chapters').addEventListener('keydown',event=>{
    const step={ArrowLeft:-1,ArrowRight:1}[event.code];
    if(!step)return;
    event.preventDefault();
    pickChapter((S.chapter+step+CHAPTERS.length)%CHAPTERS.length,true);
  });
  $('ui').addEventListener('click',event=>{
    const node=event.target.closest('[data-act]');
    if(!node||node.disabled)return;
    wake();
    if(node.dataset.act!=='mute'||save.muted)sfx.tap();
    actions[node.dataset.act]?.(node);
  });
  $('langs').addEventListener('change',event=>{wake();sfx.tap();useLang(event.target.value);});
  $('strip').addEventListener('click',()=>{if(S.screen==='intro'&&!still.matches&&S.since<REVEAL)S.since=REVEAL;});
  bindCanvasEvents();
  window.addEventListener('keydown',onKeyDown);
  window.addEventListener('keyup',event=>S.keys.delete(event.code));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){S.keys.clear();S.pointer.on=false;if(S.screen==='play')actions.pause();sleep();}
  });
  for(const type of ['gesturestart','contextmenu'])document.addEventListener(type,event=>event.preventDefault(),{passive:false});
  document.addEventListener('touchmove',event=>{if(event.target===canvas)event.preventDefault();},{passive:false});
}

function laserInput(dt){
  const world=S.world;
  if(S.mode==='keys'){
    if(!S.kl.on)return null;
    let dx=0,dy=0;
    for(const code of S.keys){dx+=MOVE[code]?.[0]??0;dy+=MOVE[code]?.[1]??0;}
    const top=scene.camY+4,bottom=Math.min(0,scene.camY+scene.vh-4);
    S.kl.x=clamp(S.kl.x+dx*110*dt,Math.max(1,scene.camX+3),Math.min(W-1,scene.camX+scene.vw-3));
    S.kl.y=clamp(S.kl.y+dy*110*dt,Math.max(world.level.top+4,top),bottom);
    return {on:true,x:S.kl.x,y:S.kl.y};
  }
  if(!S.pointer.on)return null;
  const p=scene.toWorld(S.pointer.x*view.ratio,S.pointer.y*view.ratio);
  return {on:true,x:p.x,y:p.y};
}
function demoLaser(world){
  const c=world.cat;
  if(world.time>=S.demoNext&&!c.air){
    const up=world.reachableFrom(c.plat).filter(q=>q.y<c.plat.y);
    const pick1=up.length?up[Math.floor(Math.random()*up.length)]:world.floor;
    S.demoAim={x:pick1===world.floor?20+Math.random()*160:pick1.x+pick1.w/2,y:pick1.y-4};
    S.demoNext=world.time+1.4+Math.random()*.8;
  }
  const a=S.demoAim??{x:c.x+20,y:-4},wob=still.matches?0:Math.sin(world.time*5)*5;
  return {on:true,x:a.x+wob,y:a.y};
}

const POP_COLOR={catch:'#ffffff',shelf:'#fff09a',knock:'#dcc2ff',treat:'#9be084',goal:'#ffc63f'};
const CRASH={clock:()=>sfx.ring(),yarn:()=>sfx.plop(),frame:()=>sfx.shatter(),bottle:()=>sfx.tinkle()};
const CRASH_COLORS={clock:['#ee3b48','#ffc63f','#fff6e2'],frame:['#ffffff','#fff09a','#bfe6f5','#d9a560'],bottle:['#e8fff6','#7fd4b8','#bfe6f5','#ffffff']};
const MOOD_SFX={confused:()=>sfx.confused(),far:()=>sfx.angry(),angry:()=>sfx.angry(),bored:()=>sfx.bored()},hurt=(e,key)=>{sfx.scare();scene.pop(e.x,e.y,t(key,{dmg:e.dmg}),'#ff6f95');scene.spark(e.x,e.y+10,['#ffffff','#ff6f95','#c9ccd8'],8,.6);};

function reactPoints(e){
  scene.pop(e.x,e.y,`+${e.pts}${e.mult>1?' x'+e.mult:''}`,POP_COLOR[e.type]);
  if(e.type==='catch')sfx.catch(e.mult);
  else if(e.type==='shelf')sfx.shelf(e.mult);
  else if(e.type==='treat'){sfx.treat();scene.spark(e.x,e.y,['#ffc63f','#fff09a','#d2801f'],12);}
  if(e.mult>1)sfx.combo(e.mult);
  if(e.type!=='catch')scene.spark(e.x,e.y,['#fff09a','#ffffff'],6,.7);
}
const REACTORS={
  jump:e=>(e.pounce?sfx.pounce:e.boing?sfx.boing:sfx.jump)(),
  land:()=>sfx.land(),
  tip:()=>sfx.tip(),
  creak:()=>sfx.creak(),
  collapse:e=>{sfx.collapse();scene.spark(e.x,e.y+6,e.kind==='box'?['#d9a560','#a8743a','#f3e3b8']:['#f2c48a','#c98b4f','#8f5a32'],8,.7);},
  respawn:()=>sfx.respawn(),
  drop:(_e,w)=>{if(!w.demo)sfx.confused();},
  fish:(e,w)=>{if(w.demo)return;sfx.fish();scene.cheer(e.x,e.y-14);scene.pop(e.x,e.y-6,t('fishPop'),'#ffc63f');},
  tempt:(_e,w)=>{if(!w.demo)sfx.tempt();},
  slip:()=>sfx.slip(),
  roomba_hit:e=>hurt(e,'scare'),fall_hit:e=>hurt(e,'fallHit'),
  dog_warn:()=>sfx.growl(),
  dog_bark:e=>{sfx.bark();scene.pop(e.x,e.y-8,t('woof'),'#ffc63f');},
  dog_stun:e=>{sfx.dogStun();scene.pop(e.x,e.y-6,t('dogStun'),'#9be084');scene.spark(e.x,e.y,['#ffc63f','#fff09a','#ffffff'],10,.7);},
  bounce:e=>{sfx.bounce(e.n);scene.spark(e.x,e.y-2,['#b79cf0','#e4d8ff'],3,.4);},
  crash:e=>{(CRASH[e.kind]??sfx.crash)();if(e.kind!=='yarn')scene.spark(e.x,e.y-3,CRASH_COLORS[e.kind]??['#f6f1e7','#ee3b48','#c96a3f','#5b9bd5'],10,.8);},
  chaos:(e,w)=>{if(w.demo)return;sfx.chaos();scene.pop(W/2,w.cat.y-34,t('chaos'),'#ff6f95');scene.pop(W/2,w.cat.y-22,`+${e.pts}`,'#ffc63f');scene.spark(W/2,w.cat.y-30,['#ff6f95','#ffc63f','#9be084','#5cc4e6','#ffffff'],28,1.5);},
  ambush:e=>{sfx.boing();scene.pop(e.x,e.y,t('ambush'),'#ffc63f');scene.spark(e.x,e.y+20,['#d9a560','#f1c98a','#ffffff'],12,.9);},
  zoomies:e=>{sfx.pounce();scene.pop(e.x,e.y,t('zoomies'),'#ffc63f');},
  knead:e=>{sfx.confused();scene.pop(e.x,e.y,t('knead'),'#ff6f95');},
  unroll:e=>{sfx.plop();scene.pop(e.x,e.y,t('unroll'),'#ffffff');},
  fly_buzz:e=>{sfx.slip();scene.pop(e.x,e.y-6,t('flyBuzz'),'#fff09a');},
  fly_shoo:e=>{sfx.laser();scene.pop(e.x,e.y-6,t('flyShoo'),'#9be084');},
  swat:reactPoints,
  noise:(e,w)=>{if(w.level.noise==='lose')scene.pop(W/2,e.y,t('noisePop'),'#ff6f95');},
  stealth:(e,w)=>{if(w.demo)return;scene.pop(W/2,w.cat.y-34,t('stealth'),'#9be084');scene.pop(W/2,w.cat.y-22,`+${e.pts}`,'#ffc63f');},
  catch:reactPoints,
  shelf:reactPoints,
  knock:reactPoints,
  treat:reactPoints,
  goal:reactPoints,
  mood:(e,w)=>{if(!w.demo)MOOD_SFX[e.mood]?.();},
  win:()=>finish(true),
  lose:()=>finish(false),
};
function react(events){
  const world=S.world;
  for(const e of events)REACTORS[e.type]?.(e,world);
}

function stepIntro(){
  intro.draw(S.since,S.t,still.matches);
  if((still.matches||S.since>=REVEAL)&&$('introGo').hidden)$('introGo').hidden=false;
}
function update(dt){
  S.t+=dt;S.since+=dt;
  const world=S.world,screen=S.screen;
  if(screen==='menu'||screen==='intro')world.step(dt,demoLaser(world));
  else if(screen==='play'){
    if(!S.ended)react(world.step(dt,laserInput(dt)));
    if(S.ended&&(world.status==='won'?(world.goal?.endT??0)>=1.3:S.since>1.3))showResult();
  }
  if(screen!=='pause'){scene.update(dt,world);scene.follow(world,dt);}
  if(screen==='intro'&&intro)stepIntro();
  music(screen==='play'&&!S.ended);
}

function ui(){ctx.setTransform(view.u,0,0,view.u,0,0);ctx.imageSmoothingEnabled=false;}
function drawHud(){
  const world=S.world,k=view.k,[top,right,,left]=view.inset;
  const x0=(left+58)/k,x1=view.uw-(right+58)/k,w=Math.min(170,x1-x0),x=(x0+x1-w)/2,y=(top+8)/k,h=27;
  box(ctx,x,y,w,h,SKIN.cream,{r:3,line:1,drop:2,lip:2});
  label(ctx,t('hp').toUpperCase(),x+5,y+9.5,7,C.inkL,{align:'left',max:w-60});
  const sw=measure(ctx,String(world.score),11);
  label(ctx,String(world.score),x+w-5,y+11,11,C.ink,{align:'right'});
  blit(ctx,'paw',x+w-sw-13,y+4);
  if(world.stats.fish)fishShape(ctx,x+w-sw-23,y+7.5,S.t,still.matches);
  const bx=x+5,by=y+13,bw=w-10,bh=8,n=Math.max(8,Math.floor(bw/5)),seg=bw/n,fill=Math.ceil(world.hp/100*n);
  const low=world.hp<25,blink=low&&!still.matches&&S.t%.5<.25;
  rect(ctx,bx,by,bw,bh,C.ink);
  const color=world.hp>55?C.leaf:world.hp>25?C.sun:C.red;
  for(let i=0;i<n;i++)rect(ctx,bx+1+i*seg,by+1,seg-1,bh-2,i<fill?(blink?C.redL:color):'#5a4458');
  if(world.comboLive()){
    const text=t('combo',{n:Math.min(5,world.combo)}),cw=measure(ctx,text,9)+12;
    box(ctx,x+w-cw,y+h+3,cw,14,SKIN.sun,{r:2,line:1,lip:2});
    label(ctx,text,x+w-cw/2,y+h+13,9,C.ink);
  }
  let below=world.comboLive()?20:4;
  if(world.level.noise){drawNoise(world,x,y+h+below-1,w);below+=16;}
  const tip=tipKey(world);
  if(tip){
    const text=t(tip),tw=Math.min(view.uw-16,measure(ctx,text,9)+14),wob=still.matches?0:Math.round(Math.sin(S.t*8));
    box(ctx,(view.uw-tw)/2+wob,y+h+below,tw,15,tip==='tipFar'||tip==='tipDog'||tip==='tipNoise'?SKIN.red:SKIN.sky,{r:2,line:1,lip:2});
    label(ctx,text,view.uw/2+wob,y+h+below+11,9,C.white,{edge:C.ink,line:2.5,max:tw-8});
  }
}
function drawNoise(world,x,y,w){
  const level=world.noise/100;
  box(ctx,x,y,w,14,SKIN.cream,{r:2,line:1,lip:2});
  label(ctx,t('noise'),x+5,y+9.5,7,C.inkL,{align:'left',max:44});
  const bx=x+52,bw=w-57;
  rect(ctx,bx,y+3,bw,7,C.ink);
  rect(ctx,bx+1,y+4,(bw-2)*level,5,level>.65?C.red:level>.3?C.sun:C.sky);
}
function nightTip(world){
  const cat=world.cat;
  if(cat.distract>0)return 'tipFly';
  if(world.level.noise==='lose'&&world.noise>=60)return 'tipNoise';
  if(world.need==='zoom')return 'tipZoom';
  if(cat.kneading)return 'tipKneading';
  if(!cat.air&&cat.plat.kind==='blanket'&&cat.plat.reserve>0&&world.hp<70)return 'tipKnead';
  return '';
}
function dogDanger(world){
  return world.dog?.state==='warn'&&!world.cat.air&&quakes(world.level,world.cat.plat);
}
function tipKey(world){
  if(S.ended||!world.touched)return '';
  if(dogDanger(world))return 'tipDog';
  const extra=world.level.night?nightTip(world):mirrorTip(world);
  if(extra)return extra;
  if(world.mood==='far')return 'tipFar';
  if(world.mood==='confused'&&world.farT>.35)return 'tipFar';
  if(world.mood==='angry'||world.mood==='bored')return world.laser.on?'tipBored':'tipOff';
  if(world.mood==='wait'&&world.offT>.6)return 'tipOff';
  return '';
}
function drawGesture(){
  const world=S.world;
  if(S.ended||world.touched)return;
  const kind=S.mode,text=t(kind==='keys'?'hintKeys':kind==='touch'?'hintTouch':'hintMouse');
  const lines=wrap(ctx,text,9,140),w=152,h=46+lines.length*11;
  const x=(view.uw-w)/2,y=view.uh-(view.inset[2]+70)/view.k-h;
  box(ctx,x,y,w,h,SKIN.cream,{r:3,line:1,drop:2,lip:2});
  const k=still.matches?.5:(Math.sin(S.t*2.2)+1)/2,cx=x+w/2-28+k*56,cy=y+18;
  const dot=(dx,dy)=>{ctx.globalAlpha=.3;rect(ctx,dx-3,dy-3,7,7,C.laser);ctx.globalAlpha=1;rect(ctx,dx-1,dy-1,3,3,C.laser);rect(ctx,dx,dy,1,1,C.laserL);};
  if(kind==='keys'){
    dot(cx,cy-6);
    for(const [i,dx,arrow] of [[0,-20,'◀'],[1,0,'▲'],[2,20,'▶']]){
      const on=i===(k<.33?0:k>.66?2:1);
      box(ctx,x+w/2+dx-8,y+16+(on?1:0),16,14-(on?1:0),on?SKIN.sun:SKIN.cream,{r:2,line:1,lip:on?1:2});
      label(ctx,arrow,x+w/2+dx,y+26+(on?1:0),7,C.ink);
    }
  }else if(kind==='touch'){
    dot(cx,cy-10);
    ctx.globalAlpha=.25;rect(ctx,cx,cy-7,1,12,C.laser);ctx.globalAlpha=1;
    ctx.globalAlpha=.35;ctx.strokeStyle=C.laser;ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx+.5,cy+6.5,4,0,7);ctx.stroke();ctx.globalAlpha=1;
    blit(ctx,'hand',cx-5,cy+6);
  }else{
    dot(cx,cy-2);
    blit(ctx,'cursor',cx+2,cy+1);
  }
  lines.forEach((line,i)=>label(ctx,line,x+w/2,y+50+i*11,9,C.ink));
}
function drawPops(){
  for(const p of scene.pops){
    const [sx,sy]=scene.toScreen(p.x,p.y),k=1.1-p.life;
    ctx.globalAlpha=clamp(p.life*3,0,1);
    const size=still.matches?10:10*Math.min(1,.5+k*5);
    label(ctx,p.text,clamp(sx/view.u,20,view.uw-20),sy/view.u,size,p.color,{edge:C.ink,line:3});
    ctx.globalAlpha=1;
  }
}
function drawLogo(){
  if(S.screen!=='menu')return;
  const side=view.css.w>view.css.h*1.05;
  const cx=side?view.uw*.3:view.uw/2,y=side?Math.max(58,view.uh*.26):(view.inset[0]+64)/view.k+56,size=side?42:Math.min(44,view.uw*.21);
  const subSize=Math.max(12,Math.round(size*.34));
  paintLogo(ctx,cx,y,size,S.t,still.matches,subSize);
}
function paintLogo(g,cx,y,size,time,calm,subSize=Math.max(12,Math.round(size*.34))){
  label(g,t('eyebrow'),cx,y-size*.88,subSize,C.sun,{edge:C.ink,line:4});
  const text='RED D',tw=measure(g,text,size),dotR=size*.3,total=tw+dotR*2+measure(g,'T',size)+2;
  let x=cx-total/2;
  const hop=i=>calm?0:Math.round(Math.max(0,Math.sin(time*2.4-i*.55))*3);
  [...text].forEach((ch,i)=>{const cw=measure(g,ch,size);label(g,ch,x+cw/2,y-hop(i),size,i<3?C.red:C.cream,{edge:C.ink,line:6});x+=cw;});
  const dx=x+dotR+1,dy=y-size*.33,p=calm?0:Math.sin(time*6)*.12;
  if(!calm){
    const ping=(time*.85)%1;
    g.save();
    g.globalAlpha=(1-ping)*.55;
    g.strokeStyle=C.laser;
    g.lineWidth=2;
    g.beginPath();
    g.arc(dx,dy,dotR*(1.3+ping*2.1),0,7);
    g.stroke();
    g.restore();
  }
  g.globalAlpha=.3;g.fillStyle=C.laser;g.beginPath();g.arc(dx,dy,dotR*(1.5+p),0,7);g.fill();g.globalAlpha=1;
  g.fillStyle=C.ink;g.beginPath();g.arc(dx,dy,dotR+2,0,7);g.fill();
  g.fillStyle=C.laser;g.beginPath();g.arc(dx,dy,dotR,0,7);g.fill();
  g.fillStyle=C.laserL;g.fillRect(Math.round(dx-dotR*.45),Math.round(dy-dotR*.45),Math.max(2,dotR*.35),Math.max(2,dotR*.35));
  x+=dotR*2+2;
  label(g,'T',x+measure(g,'T',size)/2,y-hop(6),size,C.cream,{edge:C.ink,line:6});
}
function draw(){
  const world=S.world;
  ctx.setTransform(1,0,0,1,0,0);
  const finger=S.screen==='play'&&S.mode==='touch'&&S.pointer.on?scene.toWorld(S.pointer.fingerX*view.ratio,S.pointer.fingerY*view.ratio):null;
  scene.draw(ctx,world,S.t,{calm:still.matches,hints:S.screen==='play'||S.screen==='card',mood:S.screen==='result'&&world.status==='won'?'happy':'',touchOrigin:finger});
  ui();
  if(S.screen==='menu')drawLogo();
  if(S.screen==='play'||S.screen==='pause'||S.screen==='card'||S.screen==='result'){drawHud();drawPops();}
  if(S.screen==='play')drawGesture();
}

const STEP=1/60;
let last=0,acc=0;
function frame(now){
  acc=Math.min(.05,acc+Math.max(0,(now-last)/1000));
  last=now;
  while(acc>=STEP-1e-6){update(STEP);acc-=STEP;}
  draw();
  requestAnimationFrame(frame);
}

async function boot(){
  bindEvents();
  setLang(document.documentElement.lang);
  loadShareArt();
  try{
    $('pauseBtn').replaceChildren(iconCanvas('pause',3));
    $('pauseBtn').setAttribute('aria-label',t('pause'));
    await Promise.all([document.fonts.load('32px "Jersey 10"').catch(()=>{}),document.fonts.load('32px "DotGothic16"','あ').catch(()=>{})]);
    setMuted(save.muted);
    applyLook();
    localize();
    installState();
    layout();
    showMenu();
    window.addEventListener('resize',layout);
    $('load').hidden=true;
    requestAnimationFrame(now=>{last=now;frame(now);});
  }catch(error){
    console.error(error);
    $('loadText').textContent=t('loadFailed',{error:error.message});
    $('retry').hidden=false;
  }
}
boot();
