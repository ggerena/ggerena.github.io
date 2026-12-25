// © Gery Gerena — https://ggerena.cl
import {LEVELS} from './levels.mjs';
import {t} from './i18n.mjs';
import {surface,rect} from './pixel.mjs';

const INK='#2b1d2e',EMPTY='#c9b3a6';
const PAW=['.o.o.','o.o.o','.....','.ooo.','ooooo','.ooo.'];
const KINDS=[['done','#ffc63f','pawDone'],['chaos','#ff6f95','pawChaos'],['stealth','#7fe0c0','pawStealth']];

export function cleanPaws(raw){
  const out={};
  for(const {code} of LEVELS)if(raw?.[code])out[code]={chaos:raw[code].chaos===true,stealth:raw[code].stealth===true};
  return out;
}

export function earnPaws(old,world){
  const total=world.ornaments.length;
  return {chaos:!!old?.chaos||total>0&&world.stats.knocks>=total,stealth:!!old?.stealth||world.stats.stealth};
}

const earned=(paws,kind)=>kind==='done'||!!paws?.[kind];
export const pawCount=paws=>KINDS.filter(([kind])=>earned(paws,kind)).length;

function stampPaw(g,x,y,color){
  PAW.forEach((row,j)=>[...row].forEach((k,i)=>{if(k==='o')rect(g,x+i,y+j,1,1,color);}));
}

export function pawArt(color){
  const c=surface(7,8),g=c.getContext('2d');
  for(const [x,y] of [[0,1],[2,1],[1,0],[1,2]])stampPaw(g,x,y,INK);
  stampPaw(g,1,1,color);
  return c;
}

export function pawBadge(paws){
  const c=surface(28,30),g=c.getContext('2d');
  g.scale(2,2);
  KINDS.forEach(([kind,color],i)=>{
    const [x,y]=[[3.5,0],[0,7],[7,7]][i];
    g.drawImage(pawArt(earned(paws,kind)?color:EMPTY),x,y);
  });
  return c;
}

export function pawRow(paws){
  return KINDS.map(([kind,color,key])=>{
    const on=earned(paws,kind),el=document.createElement('span'),c=surface(21,24),g=c.getContext('2d');
    g.imageSmoothingEnabled=false;g.drawImage(pawArt(on?color:EMPTY),0,0,21,24);
    const text=document.createElement('span');text.textContent=t(key);
    el.className=on?'on':'';
    el.append(c,text);
    return el;
  });
}
