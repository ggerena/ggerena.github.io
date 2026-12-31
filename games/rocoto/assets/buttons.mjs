import {LEVELS} from './world.mjs?v=41';
import {t,lang,pick} from './i18n.mjs?v=45';
import {sfx,wake} from './sound.mjs?v=40';
import {measure} from './pixel.mjs?v=36';
import * as intro from './intro.mjs?v=33';
import {openLangMenu} from './lang-menu.mjs?v=32';
import {S,view,save,ctx,unlocked,homeScreen,calmScreen,px} from './state.mjs?v=31';

const LANGS=[['es','ES','Español'],['en','EN','English'],['pt','PT','Português (BR)'],['ja','JA','日本語'],['ko','KO','한국어'],['zh','ZH','简体中文']];

export function addPanelButtons(panel,add){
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
export function addChromeButtons(panel,add){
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
export function makeControlNode(item){
  const node=item.select?makeLangButton():document.createElement('button');
  if(item.select)node.setAttribute('aria-label',item.name);
  else{node.type='button';node.textContent=item.name;node.disabled=!!item.off;}
  node.dataset.id=item.id;
  if('on' in item)node.setAttribute('aria-pressed',String(item.on));
  const reach=(size,most)=>Math.min(most,Math.max(0,(44/view.css-size)/2)),reachX=reach(item.w,1.9),reachY=reach(item.h,3);
  for(const [key,value] of [['left',item.x-reachX],['top',item.y-reachY],['width',item.w+2*reachX],['height',item.h+2*reachY]])node.style[key]=value*view.css+'px';
  return node;
}
