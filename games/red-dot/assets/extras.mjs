// © Gery Gerena — https://ggerena.cl
import {t} from './i18n.mjs';
import {CHAPTERS} from './levels.mjs';
import {perks,owns,dreamOf,LOOKS,LASERS,GOALS} from './rewards.mjs';
import {surface,rect,oval,tri} from './pixel.mjs';
import {LASER_STYLE} from './laser-art.mjs';

const INK='#2b1d2e';
const CAT_ICON={'':'🐱',straw:'🍓',hero:'🦸',nightcap:'🌙',lucky:'🔔',stars:'🌟'};
const NAMES={
  cat:{'':'lookNone',straw:'lookStraw',hero:'lookHero',nightcap:'lookNightcap',lucky:'lookLucky',stars:'lookStars'},
  laser:{'':'laserRed',mint:'laserMint',magenta:'laserMagenta',moon:'laserMoon',rainbow:'laserRainbow',comet:'laserComet'},
};

export const lookName=(kind,id)=>t(NAMES[kind][id]??NAMES[kind]['']);

function button(cls,act,label,data={}){
  const b=document.createElement('button');
  b.type='button';b.className='btn '+cls;b.dataset.act=act;
  Object.assign(b.dataset,data);
  b.setAttribute('aria-label',label);b.title=label;
  return b;
}

function pixels(w,h,draw){
  const c=surface(w*2,h*2),g=c.getContext('2d');
  g.scale(2,2);draw(g);
  return c;
}

function doorArt(g,got,open){
  for(const x of [4,12]){tri(g,x,6,x+3,0,x+6,6,INK);tri(g,x+1.5,5,x+3,2,x+4.5,5,'#f6abbd');}
  rect(g,3,5,16,13,INK);rect(g,4,6,14,12,open?'#1b142c':'#c98b4f');
  if(open){rect(g,7,9,2,2,'#c8ef5a');rect(g,13,9,2,2,'#c8ef5a');oval(g,17,14,2,2,'#f8f1e6');rect(g,18,6,3,12,'#8f5a32');}
  else rect(g,15,11,1,2,'#ffc63f');
  for(let i=0;i<3;i++)rect(g,5+i*4.5,14,3,2,i<got?'#ffc63f':'#5a4458');
}

function fishCounter(p,n){
  const el=document.createElement('span');
  el.className='fishc'+(p.trophy?' gold':'');
  el.textContent=`🐟 ${p.got}/8${p.trophy?' 🏆':''}`;
  el.setAttribute('role','img');
  el.setAttribute('aria-label',t(p.trophy?'fishTrophy':'fishAria',{n:p.got,code:CHAPTERS[n].code}));
  return el;
}

function doorButton(p,n){
  const got=Math.min(p.got,GOALS.door),b=button(p.door?'sun door open':'door','door',t(p.door?'doorOpen':'doorLocked',{n:got}),{n:String(n)});
  const text=document.createElement('span');
  text.textContent=p.door?t('dreamShort'):`🐟 ${got}/${GOALS.door}`;
  b.append(pixels(22,18,g=>doorArt(g,got,p.door)),text);
  return b;
}

function starsButton(p,n){
  const got=Math.min(p.got,GOALS.stars),b=button(p.stars?'sun door':'door','door',t(p.stars?'starsOpen':'starsLocked',{n:got}),{n:String(n)});
  b.textContent=p.stars?`🌠 ${t('starsShort')}`:`🌠 ${got}/${GOALS.stars}`;
  return b;
}

export function extrasRow(fish,n){
  const p=perks(fish,n),closet=button('icon','closet',t('closet'));
  closet.textContent='👕';
  return [fishCounter(p,n),(dreamOf(n)?doorButton:starsButton)(p,n),closet];
}

function swatch(id){
  const S=LASER_STYLE[id]??{halo:'#ff1f3a',edge:'#a3203a'};
  return pixels(12,12,g=>{oval(g,6,6,5,5,S.edge);oval(g,6,6,4,4,S.halo);(S.hues??[]).forEach((c,i)=>rect(g,3+i%2*3,3+(i>>1)*3,3,3,c));oval(g,6,6,1.6,1.6,'#ffffff');});
}

function option(kind,id,on,n,fish){
  const open=!id||owns(fish,kind,id),name=lookName(kind,id);
  const label=open?name:t(kind==='cat'?'lockedLook':'lockedLaser',{name,code:CHAPTERS[n]?.code});
  const b=button(open?(on?'sun wear':'wear'):'off wear','wear',label,{kind,id});
  b.disabled=!open;b.setAttribute('aria-pressed',String(on));
  if(kind==='cat')b.textContent=open?CAT_ICON[id]:'🔒';
  else b.append(open?swatch(id):'🔒');
  return b;
}

export function closetOptions(fish,look){
  const list=(kind,ids)=>['',...ids].map((id,i)=>option(kind,id,look[kind]===id,i-1,fish));
  return {cat:list('cat',LOOKS),laser:list('laser',LASERS)};
}
