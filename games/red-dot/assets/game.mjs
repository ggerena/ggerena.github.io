// © Gery Gerena — https://ggerena.cl
import {APP_VERSION} from './version.mjs';
import {World,LEVELS,CHAPTERS,W,POINTS,quakes} from './world.mjs';
import {nightTip} from './night.mjs';
import {mirrorTip,demoPath,demoLearned,DEMO} from './mirror.mjs';
import {DREAM_LEVELS} from './dream-levels.mjs';
import {perks,gained,owns,dreamOf,partyTotal} from './rewards.mjs';
import {STORE,STORE_DEV,devAllowed,loadSave,cleanLook} from './save.mjs';
import {extrasRow,closetOptions,closetPreview,lookName,lockedText} from './extras.mjs';
import {fishShape,drawPartyCount} from './fish-art.mjs';
import {Scene} from './scene.mjs';
import {loadShareArt,storyImage,paintLogo} from './share-card.mjs';
import {Intro,REVEAL} from './intro.mjs';
import {t,lang,setLang,pick} from './i18n.mjs';
import {sfx,music,wake,sleep,setMuted} from './sound.mjs';
import {C,SKIN,box,label,measure,blit,iconCanvas,rect} from './pixel.mjs';
import {createTracker} from './telemetry.mjs';
import {mountFeedback} from './feedback.mjs';
import {langMenu,closeLangMenu} from './lang-menu.mjs';
import {earnPaws,pawBadge,pawRow,pawCount} from './medals.mjs';
import {finished,chapterFull,chapterLine,totalsLine,pawsIn,progressRow,progressLabel,playLabel} from './progress.mjs';
import {endTime,staying,skipEnding} from './celebrate.mjs';
import {drawGesture,drawFarewell,drawMirrorDemo,demoLifting} from './coach.mjs';
import {HopCue,MissTrace} from './hop-cue.mjs';
import {BonusRun,secretBoxAt,secretDwell,applyBonusReturn} from './bonus.mjs';
import {drawBonusOverlay,drawBonusRoom,bonusInputFor,hitsSecretBox} from './bonus-scene.mjs';

const GAME='red-dot',URL_HOME='https://ggerena.cl/games/red-dot/';
const PORTAL=document.querySelector('meta[name="gg-build"]')?.content==='portal',DEV=devAllowed(location,PORTAL);
const LANG='redDotLang',SEEN='redDotIntroSeen',LOSE_WAIT=.5;
const $=id=>document.getElementById(id);
const app=$('app'),canvas=$('view'),ctx=canvas.getContext('2d'),status=$('status');
const langBtn=langMenu($('langs'),{cls:'lm-reddot'});
const still=window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse=window.matchMedia('(pointer: coarse)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TOUCH_LIFT=92;

const playContext=()=>({screen:S.screen,level:S.world&&!S.world.demo?S.world.level.code:null,score:S.world?.score??null,hp:S.world?Math.round(S.world.hp):null});
const tel=createTracker(GAME,{version:APP_VERSION,context:playContext});
const S={screen:'menu',press:null,tapped:-1,hold:0,jumped:false,level:0,dream:null,bonus:null,perks:[],paws:0,chapter:0,world:null,t:0,since:0,loudAt:-9,via:'play',mode:(coarse.matches||'ontouchstart' in window||navigator.maxTouchPoints>0)?'touch':'mouse',
  fails:{},trace:new MissTrace(),demoLeft:0,demoPath:null,
  pointer:{on:false,id:null,x:0,y:0,fingerX:0,fingerY:0,cut:false},keys:new Set(),kl:{on:false,x:0,y:0},ended:false,best:false,demoNext:0,demoAim:null};
const feedback=mountFeedback({game:GAME,version:APP_VERSION,pos:'bottom-left',home:!PORTAL,onOpen:via=>{actions.pause();tel.track('feedback_open',{meta:{via}});},
  onVersionSecret:DEV?()=>{openDev();return true;}:undefined,
  onClose(){if(S.screen==='pause')document.querySelector('[data-act="resume"]').focus({preventScroll:true});},
  getContext:playContext});
const openFeedback=via=>feedback?.open?feedback.open(via):document.getElementById('gg-fb-pill')?.click();

const TRY_ALL=DEV&&new URLSearchParams(location.search).get('unlock')==='1';
let store=TRY_ALL?STORE_DEV:STORE;
const save=loadSave(store);
const persist=()=>{try{localStorage.setItem(store,JSON.stringify(save));}catch{}};
const unlocked=i=>TRY_ALL||i===0||save.done[i-1];
const chapterAt=i=>Math.max(0,CHAPTERS.findIndex(ch=>ch.levels.includes(i)));
const hasProgress=()=>save.done.some(Boolean);
const nextLevel=()=>{const i=save.done.findIndex((d,n)=>!d&&unlocked(n));return i<0?0:i;};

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
  $('langs').setAttribute('aria-label',{es:'Idioma',en:'Language',pt:'Idioma',ja:'げんご',ko:'언어',zh:'语言'}[lang]);
  $('pauseBtn').setAttribute('aria-label',t('pause'));
  $('installBtn').setAttribute('aria-label',t('install'));
  $('shareBtn').setAttribute('aria-label',t('share'));
  $('nekoBtn').setAttribute('aria-label',t('nekoAria'));
  feedback?.sync();
  for(const node of document.querySelectorAll('.fb'))node.setAttribute('aria-label',t('feedback'));
  $('intro').setAttribute('aria-label',t('introSay'));
  muteButton();levelButtons();devLevelButtons();
  if(S.screen==='menu')chapterNote();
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
  b.append(badge,num);
  b.setAttribute('aria-label',t(open?'chapterTab':'chapterTabLocked',{code:ch.code,name:pick(ch.name)}));
  b.title=pick(ch.name);
  return b;
}
function chapterTabs(){
  const bar=$('chapters');
  bar.setAttribute('aria-label',t('chapters'));
  bar.replaceChildren(...CHAPTERS.map(chapterTabButton));
}
function chapterNote(){
  const ch=CHAPTERS[S.chapter],first=ch.levels[0];
  $('menuNote').textContent=unlocked(first)?chapterLine(save,ch):t('chapterLocked',{n:first});
}
function menuProgress(){
  $('playBtn').textContent=playLabel(save,nextLevel());
  $('progress').replaceChildren(...progressRow(save));
  $('progress').setAttribute('aria-label',progressLabel(save));
}
function levelButton(i){
  const level=LEVELS[i],open=unlocked(i),done=save.done[i];
  const b=document.createElement('button');
  b.type='button';b.className='btn lvl '+(done?'leaf':open?'sun':'off');
  b.dataset.act='level';b.dataset.i=String(i);b.disabled=!open;
  const num=document.createElement('span');num.className='num';num.textContent=String(level.code);
  const paws=save.paws[level.code],badge=done?pawBadge(paws):iconCanvas(open?'paw':'lock',2);badge.className='badge';
  b.append(num,badge);
  const aria=t(!open?'levelLocked':done?'levelDone':'levelOpen',{code:level.code,name:pick(level.name),best:save.best[i]});
  b.setAttribute('aria-label',done?`${aria}. ${t('pawsAria',{n:pawCount(paws)})}`:aria);
  b.title=pick(level.name);
  return b;
}
function levelButtons(){
  menuProgress();
  chapterTabs();
  $('levels').replaceChildren(...CHAPTERS[S.chapter].levels.map(levelButton));
  $('extras').replaceChildren(...extrasRow(save.fish,S.chapter));
}
function applyLook(){
  save.look=cleanLook(save.look,save.fish);
  scene.look={...save.look};
  scene.shooting=CHAPTERS.some((_,n)=>perks(save.fish,n).stars);
}
function fillCloset(){
  const {cat,laser}=closetOptions(save.fish,save.look);
  $('closetCat').replaceChildren(...cat);
  $('closetLaser').replaceChildren(...laser);
  $('closetView').replaceChildren(closetPreview(save.look));
  $('closetNow').textContent=`${t('wearNow')}: ${lookName('cat',save.look.cat)} · ${lookName('laser',save.look.laser)}`;
  $('closetNote').textContent=t('wearNote');
}
function openCloset(){
  fillCloset();
  show('closet');
}
function wear(kind,id){
  if(id&&!owns(save.fish,kind,id)){
    $('closetNote').textContent=lockedText(kind,id);say(lockedText(kind,id));
    return;
  }
  save.look[kind]=id;persist();applyLook();fillCloset();
  document.querySelector(`#closet [data-kind="${kind}"][data-id="${id}"]`)?.focus({preventScroll:true});
  say(t('wearSet',{name:lookName(kind,id)}));
}
function openDoor(n){
  if(!dreamOf(n))return;
  if(perks(save.fish,n).door){S.via='door';startDream(n);return;}
  const note=t('doorNote');
  $('menuNote').textContent=note;say(note);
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
  if(!DEV)return;
  $('devLevels').replaceChildren(...LEVELS.map((_,i)=>devLevelButton(i)));
  $('dreamTitle').textContent=t('devDream');
  $('dreamLevels').replaceChildren(...DREAM_LEVELS.map(dreamButton));
}
function dreamButton(level){
  const code=CHAPTERS[level.dream].code,b=document.createElement('button');
  b.type='button';b.className='btn lvl lilac';
  b.dataset.act='dev-dream';b.dataset.n=String(level.dream);
  const num=document.createElement('span');num.className='num';num.textContent=`★${code}`;
  b.append(num);
  b.setAttribute('aria-label',t('levelOpenDream',{code}));
  b.title=pick(level.name);
  return b;
}
function reloadSave(){
  Object.assign(save,loadSave(store));
  S.level=0;S.chapter=0;
  setMuted(save.muted);muteButton();applyLook();
}
function openDev(){
  if(store!==STORE_DEV){store=STORE_DEV;reloadSave();}
  S.ended=false;S.pointer.on=false;S.keys.clear();sleep();
  devLevelButtons();
  $('devNote').textContent='';
  show('dev');
}
function resetProgress(){
  try{localStorage.removeItem(store);localStorage.removeItem(SEEN);}catch{}
  reloadSave();
  levelButtons();chapterNote();devLevelButtons();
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
  S.screen=name;S.since=0;S.press=null;
  for(const id of ['menu','card','pausePanel','result','dev','closet','intro'])$(id).classList.toggle('on',
    id===name||id==='pausePanel'&&name==='pause');
  app.dataset.screen=name;
  langBtn.hidden=name!=='menu';
  if(name!=='menu')closeLangMenu();
  $('pauseBtn').hidden=$('playFb').hidden=name!=='play';
  $('skipBtn').hidden=name!=='intro';
  if(name!=='play'){S.pointer.on=false;S.keys.clear();}
  else S.pointer.cut=false;
  const focus={menu:'[data-act="play"]',card:'[data-act="go"]',pause:'[data-act="resume"]',result:'#resMain',dev:'[data-act="dev-close"]',closet:'#closetClose',intro:'#skipBtn'}[name];
  if(focus)requestAnimationFrame(()=>document.querySelector(focus)?.focus({preventScroll:true}));
}

function resetSceneFX(){
  scene.bits=[];scene.puffs=[];scene.pops=[];scene.trail=[];scene.waves=[];scene.hearts=[];S.loudAt=-9;
  scene.follow(S.world,0,true);scene.mark(S.world);
}
function menuChapter(){
  if(!S.world||S.world.demo)return chapterAt(nextLevel());
  if(S.dream===null)return chapterAt(S.level);
  return unlocked(CHAPTERS[S.dream].levels[0])?S.dream:S.chapter;
}
function showMenu(){
  S.chapter=menuChapter();
  S.dream=null;
  S.world=new World(0,{demo:true});S.bonus=null;scene.hop=new HopCue();
  scene.fishOwned=!!save.fish[S.world.level.code];
  S.demoNext=0;
  resetSceneFX();
  levelButtons();
  chapterNote();
  show('menu');
}
const partyBest=level=>t('best',{best:`${save.neko}/${partyTotal(level)}`});
function fillCard(){
  const level=S.world.level;
  $('cardTitle').textContent=level.dream===undefined?t('level',{code:level.code}):t('dreamTitle');
  $('cardName').textContent=pick(level.name);
  $('cardGoal').textContent=pick(level.goal);
  $('cardBest').textContent=level.party?`🐟 ${partyBest(level)}`:'';
}
function trackStart(){
  tel.start({level:S.world.level.code,meta:{via:S.via}});
}
function startLevel(index,skipCard=false){
  S.level=index;S.dream=null;
  begin(new World(index),skipCard);
}
function startDream(n,skipCard=false){
  S.dream=n;
  begin(new World(dreamOf(n)),skipCard);
}
function enterPlay(){
  sfx.start();
  trackStart();
  S.pointer.on=false;S.pointer.id=null;
  show('play');
}
function begin(world,skipCard){
  S.world=world;S.bonus=null;S.ended=false;S.kl.on=false;S.pointer.cut=false;
  S.demoPath=null;S.demoLeft=chapterAt(S.level)===3&&S.fails[world.level.code]>=DEMO.fails?DEMO.time:0;
  S.jumped=false;
  scene.hop=new HopCue(skipCard?S.trace.last:null);S.trace=new MissTrace();
  scene.fishOwned=!!save.fish[world.level.code];
  resetSceneFX();
  if(skipCard)enterPlay();
  else{fillCard();show('card');}
  const level=S.world.level;
  say(t('levelStart',{code:level.code,name:pick(level.name),goal:pick(level.goal)}));
}
function openIntro(){
  if(!intro)intro=new Intro($('strip'));
  show('intro');
  $('introGo').hidden=true;
  tel.track('intro_open',{meta:{from:'menu'}});
  say(t('introSay'));
}
function closeIntro(skipped){
  if(S.screen!=='intro')return;
  tel.track('intro_done',{meta:{from:'menu',skipped}});
  showMenu();
}

function keepFish(world){
  const code=world.level.code;
  if(!world.stats.fish||save.fish[code])return [];
  const before={...save.fish};
  save.fish[code]=true;
  return ['fish',...gained(before,save.fish,chapterAt(S.level))];
}
function winDream(world){
  save.dream[CHAPTERS[S.dream].id]=true;
  if(!world.level.party)return;
  S.best=world.stats.treats>save.neko;
  save.neko=Math.max(save.neko,world.stats.treats);
}
function winLevel(world){
  delete S.fails[world.level.code];
  if(S.dream!==null)winDream(world);
  else{
    const ch=CHAPTERS[chapterAt(S.level)],before=pawsIn(save,ch);
    S.best=world.score>save.best[S.level];
    save.done[S.level]=true;save.best[S.level]=Math.max(save.best[S.level],world.score);
    save.paws[world.level.code]=earnPaws(save.paws[world.level.code],world);
    S.perks=keepFish(world);
    S.paws=pawsIn(save,ch)-before;
  }
  persist();applyLook();
  tel.track('level_complete',{level:world.level.code,score:world.score,duration_s:tel.elapsed(),meta:{via:S.via,shelves:world.stats.shelves,knocks:world.stats.knocks,treats:world.stats.treats,combo:world.stats.maxCombo,stealth:world.stats.stealth,fish:world.stats.fish}});
  sfx.win();
  if(S.dream!==null)sfx.snore();
}
function finish(win){
  const world=S.world;
  S.ended=true;S.since=0;S.best=false;S.perks=[];S.paws=0;
  if(win)return winLevel(world);
  S.fails[world.level.code]=(S.fails[world.level.code]??0)+1;
  tel.track('game_over',{level:world.level.code,score:world.score,duration_s:tel.elapsed(),meta:{reason:world.reason,via:S.via}});
  sfx.lose();
}
const REASONS={far:'reasonFar',noise:'reasonNoise',fall:'reasonFall'};
const PERK_TEXT={fish:'perkFish',door:'perkDoor',stars:'perkStars',look:'perkLook',trophy:'perkTrophy'};
function reasonText(world){return world.status==='won'?pick(world.level.win):t(REASONS[world.reason]??'reasonBored');}
const isLast=()=>S.dream!==null||S.level===LEVELS.length-1;
const crowned=()=>S.dream===null&&isLast()&&finished(save);
function closedChapter(){
  const ch=CHAPTERS[chapterAt(S.level)];
  return S.dream===null&&ch.levels.at(-1)===S.level&&chapterFull(save,ch);
}
function nextText(){
  if(isLast())return t(crowned()?'backMenu':'menu');
  return closedChapter()?pick(CHAPTERS[chapterAt(S.level)+1].name):t('next');
}
function fillProgress(show){
  const n=chapterAt(S.level),gain=S.paws?` (+${S.paws})`:'';
  $('resProgress').replaceChildren(...(show?progressRow(save,closedChapter()?n:-1):[]));
  $('resChapter').textContent=!show?'':crowned()?totalsLine(save):chapterLine(save,CHAPTERS[n])+gain;
}
function wonTitle(){
  if(S.dream!==null)return t(S.world.level.party?'nekoDone':'dreamDone');
  if(crowned())return t('allDone',{done:LEVELS.length,total:LEVELS.length});
  return closedChapter()?t('chapterDone',{code:CHAPTERS[chapterAt(S.level)].code}):t('wonTitle');
}
function resultTitle(world){
  return world.status==='won'?wonTitle():t(world.reason==='noise'?'wokeTitle':'lostTitle');
}
function bestText(){
  const {level,stats}=S.world;
  if(level.party)return `${t('nekoStats',{n:stats.treats,total:partyTotal(level)})} · ${S.best?t('newBest'):partyBest(level)}`;
  if(S.dream!==null)return '';
  return S.best?t('newBest'):t('best',{best:save.best[S.level]});
}
const missingFish=({level,stats})=>stats.treats<partyTotal(level);
function resultButtons(world,won){
  const last=isLast(),retry=missingFish(world),again=!won||retry,main=$('resMain');
  main.textContent=retry?t('nekoRetry'):won?nextText():t('again');
  main.dataset.act=again?'again':last?'menu':'next';
  $('resAgain').hidden=again;
  $('resMenu').hidden=!again&&last;
}
function fillResult(){
  const world=S.world,won=world.status==='won';
  $('resTitle').textContent=resultTitle(world);
  $('resTitle').className='ribbon '+(won?'leaf':'red');
  $('resReason').textContent=reasonText(world);
  $('resReason').className='reason '+(won?'good':'bad');
  $('resStats').textContent=t('stats',{score:world.score,...world.stats})+(world.stats.stealth?' · '+t('stealthBonus',{pts:POINTS.stealth}):'');
  $('resPaws').replaceChildren(...(won&&S.dream===null?pawRow(save.paws[world.level.code]):[]));
  $('resBest').textContent=bestText();
  $('resPerk').textContent=S.perks.map(k=>t(PERK_TEXT[k])).join(' ');
  fillProgress(won&&S.dream===null);
  resultButtons(world,won);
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

const storyFile=()=>storyImage({save,url:URL_HOME});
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
  play(){S.via='play';startLevel(nextLevel());},
  level(node){const i=+node.dataset.i;if(unlocked(i)){S.via='level_pick';startLevel(i);}},
  chapter(node){pickChapter(+node.dataset.n);},
  story(){openIntro();},
  skip(){closeIntro(true);},
  'intro-go'(){closeIntro(false);},
  go(){
    if(S.screen==='card')enterPlay();
  },
  pause(){if(S.screen==='play'){show('pause');sleep();}},
  resume(){if(S.screen!=='pause')return;wake();show('play');},
  again(){
    const lost=S.screen==='result'&&S.world?.status==='lost';S.via='again';
    if(S.dream!==null)startDream(S.dream,lost);
    else startLevel(S.level,lost);
  },
  next(){
    S.via='next';
    startLevel(Math.min(LEVELS.length-1,S.level+1));
  },
  menu(){showMenu();},
  feedback(){openFeedback(S.screen);},
  mute(){save.muted=!save.muted;setMuted(save.muted);persist();muteButton();},
  install:doInstall,
  share:doShare,
  neko(){S.via='neko';startDream(DREAM_LEVELS.findIndex(level=>level.party));},
  door(node){openDoor(+node.dataset.n);},
  closet:openCloset,
  wear(node){wear(node.dataset.kind,node.dataset.id);},
  ...(DEV?{
    'dev-level'(node){S.via='dev';startLevel(+node.dataset.i);},
    'dev-dream'(node){S.via='dev';startDream(+node.dataset.n);},
    'dev-reset':resetProgress,
  }:{}),
  'dev-close'(){if(!DEV)return;showMenu();},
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
function onCardKey(event){
  if(event.code!=='Enter'&&event.code!=='Space')return;
  const own=event.target?.closest?.('button,a,input,select,textarea,dialog,[role="dialog"]');
  if(own&&own.dataset.act!=='go')return;
  event.preventDefault();
  if(event.repeat)return;
  wake();enterPlay();
}
function onCardDown(event){
  if(S.screen!=='card'||S.press!==null||event.pointerType==='mouse'&&event.button!==0)return;
  S.press=event.pointerId;
}
function onCardUp(event){
  if(S.press===null||S.press!==event.pointerId)return;
  S.press=null;
  if(event.type==='pointercancel')return;
  S.tapped=event.timeStamp;
  wake();enterPlay();
}
function dropTapClick(event){
  const since=event.timeStamp-S.tapped;
  if(S.tapped<0||since>400)return;
  S.tapped=-1;
  event.preventDefault();event.stopPropagation();
}
const onEscape=leave=>event=>{
  if(event.repeat||event.code!=='Escape')return;
  event.preventDefault();leave();
};
function onPauseKey(event){
  if(!event.repeat&&(event.code==='Escape'||event.code==='KeyP'))actions.resume();
}
const PLAY_KEYS={
  Escape(){actions.pause();},
  KeyP(){actions.pause();},
  Enter(event){
    const box=S.bonus?null:secretBoxAt(S.world);
    if(!box)return;
    event.preventDefault();wake();enterBonus(box);
  },
  Space(event){event.preventDefault();wake();turnOff();skipEnding(S.world);},
};
function onMoveKey(event){
  event.preventDefault();wake();
  if(event.repeat)return;
  startKeyLaser();
  S.mode='keys';S.pointer.on=false;S.keys.add(event.code);
}
function onPlayKey(event){
  if(MOVE[event.code])onMoveKey(event);
  else if(!event.repeat)PLAY_KEYS[event.code]?.(event);
}
const SCREEN_KEYS={card:onCardKey,intro:onEscape(()=>closeIntro(true)),dev:onEscape(showMenu),closet:onEscape(showMenu),pause:onPauseKey,play:onPlayKey};
function onKeyDown(event){
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.code==='KeyM'&&!event.repeat){wake();actions.mute();return;}
  SCREEN_KEYS[S.screen]?.(event);
}

const ownsPointer=event=>!S.pointer.on||S.pointer.id===null||S.pointer.id===event.pointerId;
function tapSecretBox(event){
  const box=S.bonus?null:secretBoxAt(S.world),r=canvas.getBoundingClientRect();
  if(!box||!hitsSecretBox(box,scene,view,event.clientX-r.left,event.clientY-r.top))return false;
  pointAt(event);S.pointer.cut=false;
  enterBonus(box);
  return true;
}
function onPointerDown(event){
  if(S.screen!=='play')return;
  wake();
  if(staying(S.world)){skipEnding(S.world);return;}
  const mouse=event.pointerType==='mouse';
  if(mouse&&event.button===2){turnOff();S.mode='mouse';return;}
  if(mouse&&event.button!==0||!ownsPointer(event)||tapSecretBox(event))return;
  pointAt(event);
  Object.assign(S.pointer,{cut:false,on:true,id:mouse?null:event.pointerId});
  try{canvas.setPointerCapture(event.pointerId);}catch{}
}
function onPointerMove(event){
  if(S.screen!=='play'||!ownsPointer(event))return;
  if(event.pointerType!=='mouse'){
    if(!S.pointer.on&&!S.pointer.cut&&S.pointer.id===event.pointerId)S.pointer.on=true;
    if(S.pointer.on)pointAt(event);
    return;
  }
  if(S.pointer.cut)return;
  pointAt(event);S.pointer.on=true;S.pointer.id=null;
}
function onPointerEnd(event){
  if(event.pointerType!=='mouse'&&S.pointer.id===event.pointerId)S.pointer.on=false;
}
function onPointerLeave(event){
  if(event.pointerType==='mouse'&&ownsPointer(event)){S.pointer.on=false;S.pointer.cut=false;}
}
function bindCanvasEvents(){
  canvas.addEventListener('pointerdown',event=>{onCardDown(event);onPointerDown(event);});
  $('card').addEventListener('pointerdown',onCardDown);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,onCardUp);
  document.addEventListener('click',dropTapClick,true);
  canvas.addEventListener('pointermove',onPointerMove);
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,onPointerEnd);
  canvas.addEventListener('pointerleave',onPointerLeave);
}

function onChaptersKey(event){
  const step={ArrowLeft:-1,ArrowRight:1}[event.code];
  if(!step)return;
  event.preventDefault();
  pickChapter((S.chapter+step+CHAPTERS.length)%CHAPTERS.length,true);
}
function onUiClick(event){
  const node=event.target.closest('[data-act]');
  if(!node||node.disabled)return;
  wake();
  if(node.dataset.act!=='mute'||save.muted)sfx.tap();
  actions[node.dataset.act]?.(node);
}
function onVisibility(){
  if(!document.hidden)return;
  S.keys.clear();S.pointer.on=false;
  if(S.screen==='play')actions.pause();
  sleep();
}
function finishIntroReveal(){
  if(S.screen==='intro'&&!still.matches&&S.since<REVEAL)S.since=REVEAL;
}
function bindEvents(){
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installState();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;installState();});
  $('chapters').addEventListener('keydown',onChaptersKey);
  $('ui').addEventListener('click',onUiClick);
  $('langs').addEventListener('change',event=>{wake();sfx.tap();useLang(event.target.value);});
  $('strip').addEventListener('click',finishIntroReveal);
  bindCanvasEvents();
  window.addEventListener('keydown',onKeyDown);
  window.addEventListener('keyup',event=>S.keys.delete(event.code));
  document.addEventListener('visibilitychange',onVisibility);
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

const POP_COLOR={catch:'#ffffff',shelf:'#fff09a',knock:'#dcc2ff',treat:'#9be084',goal:'#ffc63f',sneeze:'#9be084',dare:'#ffc63f',loot:'#ffc63f'};
const GOLD=['#ffc63f','#fff09a','#d2801f','#ffffff'];
const CRASH={clock:()=>sfx.ring(),yarn:()=>sfx.plop(),frame:()=>sfx.shatter(),bottle:()=>sfx.tinkle()};
const CRASH_COLORS={clock:['#ee3b48','#ffc63f','#fff6e2'],frame:['#ffffff','#fff09a','#bfe6f5','#d9a560'],bottle:['#e8fff6','#7fd4b8','#bfe6f5','#ffffff']};
const MOOD_SFX={confused:()=>sfx.confused(),far:()=>sfx.angry(),angry:()=>sfx.angry(),bored:()=>sfx.bored()},hurt=(e,key)=>{sfx.scare();scene.jolt(1.6);scene.pop(e.x,e.y,t(key,{dmg:e.dmg}),'#ff6f95');scene.spark(e.x,e.y+10,['#ffffff','#ff6f95','#c9ccd8'],8,.6);};

function reactPoints(e){
  scene.pop(e.x,e.y,`+${e.pts}${e.mult>1?' x'+e.mult:''}`,POP_COLOR[e.type]);
  if(e.type==='catch')sfx.catch(e.mult);
  else if(e.type==='shelf')sfx.shelf(e.mult);
  else if(e.type==='treat'){sfx.treat();scene.spark(e.x,e.y,['#ffc63f','#fff09a','#d2801f'],12);}
  if(e.mult>1)sfx.combo(e.mult);
  if(e.type!=='catch')scene.spark(e.x,e.y,['#fff09a','#ffffff'],6,.7);
}
const LOUD={time:1.2,beat:.4};
function ripple(e,w){
  if(!w.level.noise)return;
  S.loudAt=S.t;
  scene.wave(e.x,-2,e.amount);
}
function loud(e,w){
  if(!w.level.noise)return;
  ripple(e,w);
  scene.pop(w.cat.x,w.cat.y-34,t('noisePop'),'#ff6f95');
}
const REACTORS={
  amague:e=>{sfx.amague();scene.spark(e.x,e.y+8,['#ffc63f','#fff09a'],5,.4);},
  jump:(e,w)=>{S.trace.jump(w);if(!e.pounce)S.jumped=true;(e.pounce?sfx.pounce:e.amague?sfx.amagueJump():e.boing?sfx.boing:sfx.jump)();},
  land:(_e,w)=>{S.trace.land(w);sfx.land();},
  tip:()=>sfx.tip(),
  creak:()=>sfx.creak(),
  collapse:e=>{sfx.collapse();scene.spark(e.x,e.y+6,e.kind==='box'?['#d9a560','#a8743a','#f3e3b8']:['#f2c48a','#c98b4f','#8f5a32'],8,.7);},
  respawn:()=>sfx.respawn(),
  drop:(_e,w)=>{if(!w.demo)sfx.confused();},
  fish:(e,w)=>{if(w.demo)return;sfx.fish();scene.cheer(e.x,e.y-14);scene.pop(e.x,e.y-6,t('fishPop'),'#ffc63f');},
  tempt:(_e,w)=>{if(!w.demo)sfx.tempt();},
  slip:()=>sfx.slip(),
  roomba_hit:e=>hurt(e,'scare'),dog_hit:e=>{sfx.bark();hurt(e,'scare');},fall_hit:e=>hurt(e,'fallHit'),
  gulp:e=>{sfx.gulp(e.load);scene.spark(e.x,e.y-2,['#cdb9a2','#e9dccb','#ffc63f'],e.full?10:5,.45);},
  sneeze:e=>scene.pop(e.x,e.y+10,`+${e.pts}${e.mult>1?' x'+e.mult:''}`,POP_COLOR.sneeze),
  dare:e=>{reactPoints(e);sfx.fish();scene.pop(e.x,e.y-12,t('dare'),'#ffffff');},
  achoo:e=>{S.hold=.035;sfx.sneeze(e.load);scene.jolt(.7+e.load*.3);scene.pop(e.x,e.y-34,t('sneeze'),'#ffffff');scene.spark(e.x,e.y-2,['#cdb9a2','#e9dccb','#9be084','#ffc63f'],6+e.load*5,.8+e.load*.2);},
  dog_warn:()=>sfx.growl(),
  dog_demo:e=>{sfx.bark();scene.jolt(.9);scene.pop(e.x,e.y-8,t('woof'),'#ffc63f');},
  dog_bark:(e,w)=>{sfx.bark();scene.jolt(1.4);scene.pop(e.x,e.y-8,t('woof'),'#ffc63f');loud(e,w);},
  dog_stun:e=>{sfx.dogStun();scene.pop(e.x,e.y-6,t('dogStun'),'#9be084');scene.spark(e.x,e.y,['#ffc63f','#fff09a','#ffffff'],10,.7);},
  bounce:e=>{sfx.bounce(e.n);scene.spark(e.x,e.y-2,['#b79cf0','#e4d8ff'],3,.4);},
  crash:e=>{(CRASH[e.kind]??sfx.crash)();if(e.kind!=='yarn')scene.spark(e.x,e.y-3,CRASH_COLORS[e.kind]??['#f6f1e7','#ee3b48','#c96a3f','#5b9bd5'],10,.8);},
  chaos:(e,w)=>{if(w.demo)return;sfx.chaos();scene.jolt(2);scene.pop(W/2,w.cat.y-34,t('chaos'),'#ff6f95');scene.pop(W/2,w.cat.y-22,`+${e.pts}`,'#ffc63f');scene.spark(W/2,w.cat.y-30,['#ff6f95','#ffc63f','#9be084','#5cc4e6','#ffffff'],28,1.5);},
  ambush:e=>{sfx.boing();scene.pop(e.x,e.y,t('ambush'),'#ffc63f');scene.spark(e.x,e.y+20,['#d9a560','#f1c98a','#ffffff'],12,.9);},
  zoomies:e=>{sfx.pounce();scene.pop(e.x,e.y,t('zoomies'),'#ffc63f');},
  knead:e=>{sfx.confused();scene.pop(e.x,e.y,t('knead'),'#ff6f95');},
  heal:e=>{if(e.first)sfx.purr();scene.heal(e.x,e.y);},
  shutter_open:()=>sfx.click(),
  loot_burst:e=>{sfx.plop();sfx.mrrp();scene.spark(e.x,e.y,GOLD,20,1);},
  loot:e=>{reactPoints(e);sfx.treat();scene.spark(e.x,e.y,GOLD,12);},
  unroll:e=>{sfx.plop();scene.pop(e.x,e.y,t('unroll'),'#ffffff');},
  flit:e=>{sfx.respawn();scene.pop(e.x,e.y,t('flit'),'#6fb0f2');scene.spark(e.x,e.y+10,['#6fb0f2','#d9eefc','#ffffff'],8,.6);},
  blackout:(e,world)=>{sfx.collapse();scene.pop(e.x,e.y,t(world.level.theme==='moonroof'?'cloud':'blackout'),'#fff09a');},
  fly_buzz:e=>{sfx.slip();scene.pop(e.x,e.y-6,t('flyBuzz'),'#fff09a');},
  fly_shoo:e=>{sfx.laser();scene.pop(e.x,e.y-6,t('flyShoo'),'#9be084');},
  swat:reactPoints,
  noise:(e,w)=>{if(e.muffled){ripple(e,w);sfx.hum();scene.pop(e.x,e.y,t('humPop'),'#9be084');}else loud(e,w);},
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
function enterBonus(box,held=false){
  S.bonus=new BonusRun(box);
  if(held)Object.assign(S.kl,{x:W/2,y:-12});
  else{S.pointer.on=false;S.kl.on=false;}
  sfx.cardboard();
  tel.track('bonus_enter',{meta:{level:S.world?.level?.code}});
}
const BONUS_SFX={cardboard:()=>sfx.cardboard(),squeak:e=>sfx.squeak(e.n),mouse_catch:e=>sfx.squeak(e.n),bonus_clear:()=>sfx.chaos()};
function stepBonus(dt){
  for(const e of S.bonus.step(dt,S.bonus.phase==='play'?bonusInputFor(S,MOVE,dt,view):null)){
    BONUS_SFX[e.type]?.(e);
    if(e.type==='bonus_done'){applyBonusReturn(S.world,S.bonus);S.bonus=null;S.pointer.on=false;S.kl.on=false;return;}
  }
}
function stepDemo(dt,world){
  S.demoPath=S.demoLeft>0&&!S.ended?demoPath(world):null;
  if(!S.demoPath)return;
  S.demoLeft=demoLearned(world,S.demoPath)?0:Math.max(0,S.demoLeft-dt);
}
const demoPhase=()=>(DEMO.time-S.demoLeft)%DEMO.loop/DEMO.loop;
function resultReady(world){
  if(!S.ended)return false;
  return world.status==='won'?(world.goal?.endT??0)>=endTime(world.level):S.since>LOSE_WAIT;
}
function stepPlay(dt,world){
  if(S.bonus){stepBonus(dt);return false;}
  if(S.hold>STEP/2)S.hold-=dt;
  else if(!S.ended)react(world.step(dt,laserInput(dt)));
  const opened=S.ended?null:secretDwell(world,dt);
  if(opened){enterBonus(opened,true);return false;}
  stepDemo(dt,world);
  if(resultReady(world))showResult();
  return true;
}
function update(dt){
  S.t+=dt;S.since+=dt;
  const world=S.world,screen=S.screen,playing=screen==='play';scene.mark(world);
  if(screen==='menu'||screen==='intro')world.step(dt,demoLaser(world));
  if(playing&&!stepPlay(dt,world))return;
  if(screen!=='pause'){scene.update(dt,world);scene.follow(world,dt);}
  if(playing)for(const [name,n] of scene.living.cues)sfx[name](n);
  if(screen==='intro'&&intro)stepIntro();
  music(playing&&!S.ended,!!world.level.night||world.level.dream!==undefined);
}

function ui(){ctx.setTransform(view.u,0,0,view.u,0,0);ctx.imageSmoothingEnabled=false;}
function drawHud(){
  const world=S.world,k=view.k,[top,right,,left]=view.inset;
  const x0=(left+58)/k,x1=view.uw-(right+110)/k,w=Math.min(170,x1-x0),x=Math.min((x0+x1+52/k-w)/2,x1-w),y=(top+8)/k,h=27;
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
  const total=partyTotal(world.level);
  if(total)drawPartyCount(ctx,x,y+h+3,`${world.stats.treats}/${total}`,S.t,still.matches);
  let below=total||world.comboLive()?20:4;
  if(world.level.noise){drawNoise(world,x,y+h+below-1,w);below+=16;}
  const tip=tipKey(world)||demoTip();
  if(tip){
    const text=t(tip),tw=Math.min(view.uw-16,measure(ctx,text,9)+14),wob=still.matches?0:Math.round(Math.sin(S.t*8));
    box(ctx,(view.uw-tw)/2+wob,y+h+below,tw,15,tip==='tipFar'||tip==='tipDog'||tip==='tipNoise'?SKIN.red:SKIN.sky,{r:2,line:1,lip:2});
    label(ctx,text,view.uw/2+wob,y+h+below+11,9,C.white,{edge:C.ink,line:2.5,max:tw-8});
    below+=18;
  }
  if(S.screen==='play'&&staying(world))drawFarewell(ctx,world.level,view);
}
function drawNoise(world,x,y,w){
  const level=world.noise/100,age=S.t-S.loudAt,lit=age<LOUD.time&&(still.matches||age%LOUD.beat<LOUD.beat/2),grow=lit&&!still.matches?1:0;
  box(ctx,x-grow,y-grow,w+2*grow,14+2*grow,lit?SKIN.red:SKIN.cream,{r:2,line:1,lip:2});
  label(ctx,t('noise'),x+5,y+9.5,7,lit?C.white:C.inkL,{align:'left',max:44});
  const bx=x+52,bw=w-57;
  rect(ctx,bx,y+3,bw,7,C.ink);
  rect(ctx,bx+1,y+4,(bw-2)*level,5,level>.65?C.red:level>.3?C.sun:C.sky);
}
function dogDanger(world){
  return world.dog?.state==='warn'&&!world.cat.air&&quakes(world.level,world.cat.plat);
}
const forTouch=key=>key==='tipShutter'&&S.mode==='touch'?'tipShutterTouch':key;
function demoTip(){
  const path=S.demoPath;
  if(!path)return '';
  if(demoLifting(path,demoPhase()))return forTouch('tipShutter');
  return path.bounce?'tipMirror':'tipStripe';
}
function tipKey(world){
  if(S.ended||!world.touched)return '';
  if(dogDanger(world))return 'tipDog';
  const extra=nightTip(world)||mirrorTip(world);
  if(extra)return forTouch(extra);
  if(world.amague&&!world.cat.air)return 'tipAmague';
  if(world.mood==='far')return 'tipFar';
  if(world.mood==='confused'&&world.farT>.35)return 'tipFar';
  if(world.mood==='angry'||world.mood==='bored')return world.laser.on?'tipBored':'tipOff';
  if(world.mood==='wait'&&world.offT>.6)return 'tipOff';
  return '';
}
const needsHint=()=>S.world.level.code===1&&!S.ended&&!S.jumped&&!(S.world.touched&&hasProgress());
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
function draw(){
  if(S.screen==='play'&&S.bonus&&S.bonus.phase!=='sink'&&S.bonus.phase!=='close'){
    drawBonusRoom(ctx,S.bonus,view,S.t,still.matches);
    return;
  }
  const world=S.world;
  ctx.setTransform(1,0,0,1,0,0);
  const finger=S.screen==='play'&&S.mode==='touch'&&S.pointer.on?scene.toWorld(S.pointer.fingerX*view.ratio,S.pointer.fingerY*view.ratio):null;
  scene.draw(ctx,world,S.t,{calm:still.matches,hints:S.screen==='play'||S.screen==='card',mood:S.screen==='result'&&world.status==='won'?'happy':'',touchOrigin:finger,alpha:drawAlpha});
  if(S.screen==='play'&&S.bonus&&drawBonusOverlay(ctx,S.bonus,scene,view,ui))return;
  ui();
  if(S.screen==='menu')drawLogo();
  if(S.screen==='play'||S.screen==='pause'||S.screen==='card'||S.screen==='result'){drawHud();drawPops();}
  if(S.screen==='play'&&S.demoPath)drawMirrorDemo(ctx,{view,scene,path:S.demoPath,k:demoPhase(),mode:S.mode,calm:still.matches});
  if(S.screen==='play'&&needsHint())drawGesture(ctx,{view,scene,cat:world.cat,mode:S.mode,time:S.t,calm:still.matches});
}

const STEP=1/60;
let last=0,acc=0,drawAlpha=1;
function frame(now){
  acc=Math.min(.05,acc+Math.max(0,(now-last)/1000));
  last=now;
  while(acc>=STEP-1e-6){update(STEP);acc-=STEP;}
  drawAlpha=clamp(acc/STEP,0,1);draw();
  requestAnimationFrame(frame);
}

async function boot(){
  bindEvents();
  setLang(document.documentElement.lang);
  if(!PORTAL)loadShareArt();
  try{
    $('pauseBtn').replaceChildren(iconCanvas('pause',3));
    $('pauseBtn').setAttribute('aria-label',t('pause'));
    try{document.fonts.load('32px "Jersey 10"').catch(()=>{});document.fonts.load('32px "DotGothic16"','あ').catch(()=>{});}catch{}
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
