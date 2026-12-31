// © Gery Gerena — https://ggerena.cl
import {LEVELS,CHAPTERS} from './levels.mjs';
import {iconCanvas} from './pixel.mjs';
import {pawBadge,pawCount} from './medals.mjs';
import {t,pick} from './i18n.mjs';

function button(cls,act,data){
  const b=document.createElement('button');
  b.type='button';b.className='btn '+cls;
  Object.assign(b.dataset,{act,...data});
  return b;
}
function numTag(text){
  const num=document.createElement('span');
  num.className='num';num.textContent=text;
  return num;
}
function badged(canvas){
  canvas.className='badge';
  return canvas;
}
function named(b,aria,name){
  b.setAttribute('aria-label',aria);
  b.title=name;
  return b;
}

function chapterIcon(ch,open,done){
  if(!open)return 'lock';
  return done?'check':ch.badge;
}
export function chapterTabButton(ch,n,{open,on,save}){
  const b=button('chap'+(open?'':' locked'),'chapter',{n:String(n)}),name=pick(ch.name);
  b.setAttribute('role','tab');b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
  b.append(badged(iconCanvas(chapterIcon(ch,open,ch.levels.every(i=>save.done[i])),2)),numTag(String(ch.code)));
  return named(b,t(open?'chapterTab':'chapterTabLocked',{code:ch.code,name}),name);
}

const LEVEL_LOOK={
  done:{color:'leaf',aria:'levelDone'},
  open:{color:'sun',aria:'levelOpen',icon:'paw'},
  locked:{color:'off',icon:'lock'},
};
function levelLook(done,open){
  if(done)return LEVEL_LOOK.done;
  return open?LEVEL_LOOK.open:LEVEL_LOOK.locked;
}
export function levelButton(i,open,save){
  const level=LEVELS[i],done=save.done[i],look=levelLook(done,open),paws=save.paws[level.code],name=pick(level.name);
  const b=button('lvl '+look.color,'level',{i:String(i)});
  b.disabled=!open;
  b.append(numTag(String(level.code)),badged(done?pawBadge(paws):iconCanvas(look.icon,2)));
  const aria=t(open?look.aria:'levelLocked',{code:level.code,name,best:save.best[i]});
  return named(b,done?`${aria}. ${t('pawsAria',{n:pawCount(paws)})}`:aria,name);
}
export function devLevelButton(i,save){
  const level=LEVELS[i],done=save.done[i],look=levelLook(done,true),name=pick(level.name);
  const b=button('lvl '+look.color,'dev-level',{i:String(i)});
  b.append(numTag(String(level.code)),badged(iconCanvas(done?'check':'paw',2)));
  return named(b,t(look.aria,{code:level.code,name,best:save.best[i]}),name);
}
export function dreamButton(level){
  const code=CHAPTERS[level.dream].code,b=button('lvl lilac','dev-dream',{n:String(level.dream)});
  b.append(numTag(`★${code}`));
  return named(b,t('levelOpenDream',{code}),pick(level.name));
}
