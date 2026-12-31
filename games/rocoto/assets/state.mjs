import {LEVELS} from './world.mjs?v=41';
import {t} from './i18n.mjs?v=45';

const STORE='rocoto:v2';
export const $=id=>document.getElementById(id);
export const app=$('app'),canvas=$('view'),status=$('status');
export const ctx=canvas.getContext('2d');
export const still=window.matchMedia('(prefers-reduced-motion: reduce)');
export const coarse=window.matchMedia('(pointer: coarse)');
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function loadSave(){
  const data={stars:LEVELS.map(()=>0),muted:false};
  try{
    const old=JSON.parse(localStorage.getItem(STORE))??{};
    data.muted=old.muted===true;
    LEVELS.forEach((_,i)=>{data.stars[i]=clamp(Math.trunc(Number(old.stars?.[i]))||0,0,3);});
  }catch{}
  return data;
}
export function loadFlag(key){
  try{return localStorage.getItem(key)==='1';}catch{return false;}
}
export const save=loadSave();
export const persist=()=>{try{localStorage.setItem(STORE,JSON.stringify(save));}catch{}};
export const unlocked=i=>i===0||save.stars[i-1]>0;
export const hasProgress=()=>save.stars.some(s=>s>0);
export const homeScreen=name=>['menu','controls'].includes(name);
export const calmScreen=name=>['menu','controls','intro'].includes(name);

export const S={screen:'menu',then:'menu',level:0,world:null,t:0,since:0,buttons:[],pressed:'',freeze:0,says:[],note:'',busy:false,result:null,run:0,ran:-9,combo:0,rang:0,squashed:-9,called:-9,hint:null,moved:false,via:'play'};
export const view={};
export let scene,input;
export function mountPlay(parts){({scene,input}=parts);}

export function say(text){status.textContent=text;}
export const px=size=>size/view.css;
export const padsOn=()=>input?.used?input.used==='touch':coarse.matches;
export const hintKind=()=>input?.gyro.on?'gyro':padsOn()?'touch':'keys';
export const moveText=()=>t({gyro:'moveGyro',touch:'moveTouch',keys:'moveKeys'}[hintKind()]);
