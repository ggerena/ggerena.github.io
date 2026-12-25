// © Gery Gerena — https://ggerena.cl
import {LEVELS,CHAPTERS} from './levels.mjs';
import {t,pick} from './i18n.mjs';
import {pawCount} from './medals.mjs';

const sum=list=>list.reduce((a,b)=>a+b,0);
export const finished=save=>save.done.every(Boolean);
export const doneIn=(save,ch)=>ch.levels.filter(i=>save.done[i]).length;
export const chapterFull=(save,ch)=>doneIn(save,ch)===ch.levels.length;
export const pawsIn=(save,ch)=>sum(ch.levels.map(i=>save.done[i]?pawCount(save.paws[LEVELS[i].code]):0));

export function chapterLine(save,ch){
  return `${pick(ch.name)} · ${doneIn(save,ch)}/${ch.levels.length} · 🐾 ${pawsIn(save,ch)}/${ch.levels.length*3}`;
}

export function totalsLine(save){
  return `🐾 ${sum(CHAPTERS.map(ch=>pawsIn(save,ch)))}/${LEVELS.length*3} · 🐟 ${Object.keys(save.fish).length}/${LEVELS.length}`;
}

function segment(save,ch,lit){
  const el=document.createElement('span'),done=doneIn(save,ch);
  el.className='seg'+(done===ch.levels.length?' full':'')+(lit?' lit':'');
  el.style.setProperty('--p',`${done/ch.levels.length*100}%`);
  return el;
}

export function progressRow(save,lit=-1){
  const bar=document.createElement('span'),text=document.createElement('span'),done=save.done.filter(Boolean).length;
  bar.className='bar';
  bar.append(...CHAPTERS.map((ch,n)=>segment(save,ch,n===lit)));
  text.textContent=`${done}/${LEVELS.length}${finished(save)?' 👑':''}`;
  return [bar,text];
}

export const progressLabel=save=>t('progressAria',{done:save.done.filter(Boolean).length,total:LEVELS.length})+(finished(save)?' 👑':'');

export function playLabel(save,next){
  return save.done.some(Boolean)&&!finished(save)?t('continue',{n:LEVELS[next].code}):t('play');
}
