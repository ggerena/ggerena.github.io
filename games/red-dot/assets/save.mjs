// © Gery Gerena — https://ggerena.cl
import {LEVELS,CHAPTERS} from './levels.mjs';
import {cleanFish,cleanParty,owns} from './rewards.mjs';
import {cleanPaws} from './medals.mjs';

export const STORE='redDot:v1',STORE_DEV='redDot:dev:v1';
export const devAllowed=({protocol,hostname},portal)=>!portal&&(protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(hostname));

function sanitizeBest(v){
  return typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.trunc(v)):0;
}
export const cleanLook=(look,fish)=>({cat:owns(fish,'cat',look?.cat)?look.cat:'',laser:owns(fish,'laser',look?.laser)?look.laser:''});

function loadExtras(s,old){
  s.fish=cleanFish(old.fish);
  s.paws=cleanPaws(old.paws);
  s.neko=cleanParty(old.neko);
  s.dream=Object.fromEntries(CHAPTERS.filter(ch=>old.dream?.[ch.id]===true).map(ch=>[ch.id,true]));
  s.look=cleanLook(old.look,s.fish);
}

export function loadSave(store=STORE){
  const s={done:LEVELS.map(()=>false),best:LEVELS.map(()=>0),bestLegacy:null,muted:false,rulesVer:2,neko:0,paws:{},fish:{},dream:{},look:{cat:'',laser:''}};
  try{
    const old=JSON.parse(localStorage.getItem(store))??{};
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
