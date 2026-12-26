// © Gery Gerena — https://ggerena.cl
import {LEVELS,CHAPTERS} from './levels.mjs';
import {DREAM_LEVELS} from './dream-levels.mjs';

export const GOALS={door:3,stars:3,look:6,trophy:8};
export const LOOKS=['straw','hero','nightcap','lucky','stars'];
export const LASERS=['mint','magenta','moon','rainbow','comet'];

const codes=new Set(LEVELS.map(level=>String(level.code)));

export function cleanFish(raw){
  const out={};
  for(const key of Object.keys(raw??{}))if(codes.has(key)&&raw[key]===true)out[key]=true;
  return out;
}

export const fishIn=(fish,ch)=>ch.levels.filter(i=>fish[LEVELS[i].code]).length;

export function perks(fish,n){
  const got=fishIn(fish,CHAPTERS[n]),dream=!!dreamOf(n);
  return {got,door:dream&&got>=GOALS.door,stars:!dream&&got>=GOALS.stars,look:got>=GOALS.look,trophy:got>=GOALS.trophy};
}

export function gained(before,after,n){
  const a=perks(before,n),b=perks(after,n);
  return Object.keys(GOALS).filter(key=>b[key]&&!a[key]);
}

export function owns(fish,kind,id){
  const list=kind==='cat'?LOOKS:LASERS,n=list.indexOf(id);
  if(n<0)return false;
  return perks(fish,n)[kind==='cat'?'look':'trophy'];
}

const PARTY_LEVEL=DREAM_LEVELS.find(level=>level.party);
export const partyTotal=level=>level.party?level.items.filter(it=>it.look==='fish').length:0;
export const cleanParty=n=>Number.isInteger(n)?Math.max(0,Math.min(partyTotal(PARTY_LEVEL),n)):0;
export const dreamOf=n=>DREAM_LEVELS.find(level=>level.dream===n);
