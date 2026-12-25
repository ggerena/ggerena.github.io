// © Gery Gerena — https://ggerena.cl
import {LEVELS,CHAPTERS} from './levels.mjs';
import {cleanFish,owns} from './rewards.mjs';
import {cleanPaws} from './medals.mjs';

export const STORE='redDot:v1';

function sanitizeBest(v){
  return typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.trunc(v)):0;
}
export const cleanLook=(look,fish)=>({cat:owns(fish,'cat',look?.cat)?look.cat:'',laser:owns(fish,'laser',look?.laser)?look.laser:''});

function loadExtras(s,old){
  s.fish=cleanFish(old.fish);
  s.paws=cleanPaws(old.paws);
  s.dream=Object.fromEntries(CHAPTERS.filter(ch=>old.dream?.[ch.id]===true).map(ch=>[ch.id,true]));
  s.look=cleanLook(old.look,s.fish);
}

export function loadSave(){
  const s={done:LEVELS.map(()=>false),best:LEVELS.map(()=>0),bestLegacy:null,muted:false,rulesVer:2,paws:{},fish:{},dream:{},look:{cat:'',laser:''}};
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
