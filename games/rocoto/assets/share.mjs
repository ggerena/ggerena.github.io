import {LEVELS} from './world.mjs?v=41';
import {t} from './i18n.mjs?v=45';
import {C,SKIN,box,label,wrap} from './pixel.mjs?v=36';
import {paintTitle,drawShareBackdrop,drawShareFrame} from './poster.mjs?v=32';
import {S,save,say} from './state.mjs?v=31';

const URL_HOME='https://ggerena.cl/games/rocoto/',URL_SHARE=URL_HOME+'?r=share';
let shareArt=null,sharing=false;
export function loadShareArt(){
  const img=new Image();
  img.decoding='async';
  img.src='./assets/share-rocoto.jpg';
  img.decode().then(()=>{shareArt=img;}).catch(()=>{});
}
function shareProgressText(){
  if(S.screen==='result'&&S.result)return t('shareLevel',{code:S.world.level.code,stars:S.result.stars});
  const done=save.stars.filter(s=>s>0).length,stars=save.stars.reduce((a,b)=>a+b,0);
  return done>0||stars>0?t('shareStats',{done,total:LEVELS.length,stars,maxStars:LEVELS.length*3}):'';
}
function storyCanvas(){
  const c=document.createElement('canvas');c.width=540;c.height=960;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;g.scale(2,2);
  drawShareBackdrop(g);
  drawShareFrame(g,shareArt);
  paintTitle(g,135,84,48,0,true);
  box(g,14,358,242,102,SKIN.cream,{r:4,line:1,drop:3,lip:3});
  const lines=wrap(g,t('shareText'),11,218),stats=shareProgressText();
  let y=379+(3-lines.length)*5+(stats?0:7);
  for(const line of lines){label(g,line,135,y,11,C.ink,{max:222});y+=15;}
  if(stats)label(g,stats,135,y+2,9.5,C.inkL,{max:222});
  label(g,URL_HOME.replace('https://',''),135,446,15,C.red,{max:222});
  return c;
}
function storyBlob(){
  return new Promise((resolve,reject)=>storyCanvas().toBlob(blob=>{if(blob)resolve(blob);else reject(new Error('toBlob'));},'image/png'));
}
function saveBlob(blob){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='rocoto-story.png';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function fallbackShare(blob,refresh){
  let copied=false,saved=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(URL_SHARE);copied=true;}}catch{}
  if(blob)try{saveBlob(blob);saved=true;}catch{}
  const note=copied?'copied':saved?'shareSaved':'';
  if(note){S.note=note;say(t(note));refresh();}
}
export async function doShare({tel,refresh}){
  if(sharing)return;
  sharing=true;
  const native=!!navigator.share;
  let blob=null,file=null,sharedImage=false;
  try{
    blob=await storyBlob();
    file=new File([blob],'rocoto-story.png',{type:'image/png'});
    if(native)sharedImage=!!navigator.canShare?.({files:[file]});
  }catch{}
  tel.track('share_click',{level:S.screen==='result'?S.world?.level?.code||null:null,meta:{native,image:sharedImage,from:S.screen}});
  try{
    if(!native)await fallbackShare(blob,refresh);
    else await navigator.share(sharedImage?{files:[file],title:'Rocoto',text:`${t('shareText')} ${URL_SHARE}`}:{title:'Rocoto',text:t('shareText'),url:URL_SHARE});
  }catch(error){
    if(error?.name!=='AbortError')await fallbackShare(blob,refresh);
  }finally{sharing=false;}
}
