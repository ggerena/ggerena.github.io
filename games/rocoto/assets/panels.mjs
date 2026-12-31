import {LEVELS,NEED} from './world.mjs?v=41';
import {t,pick} from './i18n.mjs?v=45';
import {C,HINT,wrap} from './pixel.mjs?v=36';
import {S,view,input,ctx,coarse,clamp,px,padsOn,moveText} from './state.mjs?v=31';

const TINTS=['leaf','red','lilac','leaf','lilac'],TITLES=[C.leafD,C.redD,C.lilacD,C.leafD,C.lilacD];

function column(x,y,w,rows){
  const parts=[];
  let top=y;
  for(const row of rows)if(row){parts.push({...row,x,y:top,w});top+=row.h;}
  return {parts,bottom:top};
}
const text=(value,size,color,w,gap=0,extra={})=>{
  const lines=wrap(ctx,value,size,w);
  return {kind:'text',lines,size,color,h:lines.length*(size+2)+gap,...extra};
};
const button=(id,title,skin,h=30,extra={})=>({kind:'button',id,title,skin,h,size:Math.min(17,h*.55),...extra});
const gap=h=>({kind:'gap',h});
const gyroButton=()=>coarse.matches&&'DeviceOrientationEvent' in window?
  button('gyro',S.busy?t('searching'):t('gyro',{state:t(input?.gyro.on?'yes':'no')}),input?.gyro.on?'leaf':'cream',24,{size:11,on:!!input?.gyro.on}):null;
const noteText=w=>S.note&&!S.busy?text(t(S.note),9.5,C.redD,w,2):null;

function panelExtras(gyro,note){
  return [
    ...(gyro?[gap(view.side?4:6),gyro]:[]),
    ...(note?[gap(3),note]:[]),
  ];
}
function composeMenu(note){
  const size=Math.min(12,px(22)),tall=Math.min(px(56),view.h*.28),links={kind:'pair',dot:true,h:Math.min(px(44),view.h*.22),pair:[['story',t('story'),'link',size],['controls',t('controls'),'link',size]]};
  const play=button('play',t('play'),'sun',tall,{size:Math.min(20,tall*.6)});
  return {rows:[play,gap(px(8)),{kind:'levels',h:view.side?36:76},...(note?[gap(3),note]:[]),links],title:'',tint:'red'};
}
function composeControls(inner,gyro,note){
  const rows=[{kind:'gesture',h:HINT.h+3},text(t(padsOn()?'touchHelp':'keysHelp'),10,C.ink,inner,2),...panelExtras(gyro,note),gap(px(8)),button('back',t('back'),'sun',Math.min(px(44),view.h*.15))];
  return {rows,title:t('controls'),tint:'lilac'};
}
function composeCard(inner,gyro,extra){
  const {level}=S.world;
  const tail=view.side&&gyro?[{kind:'pair',h:30,pair:[['go',t('go'),'sun',16],['gyro',gyro.title,gyro.skin,11,gyro.on]]},...extra.slice(2)]:[button('go',t('go'),'sun',30),...extra];
  const rows=[text(pick(level.name),17,TITLES[level.theme],inner,2),text(pick(level.goalText),view.side?10:11,C.ink,inner,3),text(t('cardStar',{need:NEED}),10,C.leafD,inner-14,3,{goal:{ok:true},left:true}),{kind:'gesture',h:HINT.h+3},text(moveText(),10,C.inkL,inner,4),...tail];
  return {rows,title:t('level',{code:level.code}),tint:TINTS[level.theme]};
}
function composePause(extra){
  return {rows:[button('resume',t('resume'),'sun',32),gap(6),{kind:'pair',h:26,pair:[['again',t('again')],['menu',t('menu')]]},gap(5),button('feedback',t('feedback'),'cream',24,{size:13}),...extra],title:t('pauseTitle'),tint:'red'};
}
function composeResult(inner,note){
  const last=S.level===LEVELS.length-1,{goals}=S.result;
  const fb=['feedback',t('feedback'),'cream',12];
  const pair=last?[['again',t('again')],['share',t('share'),'lilac',12],fb]:view.side?[['again',t('again')],['menu',t('menu')],['share',t('share'),'lilac',12],fb]:[['again',t('again')],['menu',t('menu')]];
  const rows=[{kind:'stars',h:32},...goals.map(goal=>text(t(goal.key,goal.vars),10.5,goal.ok?C.ink:C.inkL,inner-14,3,{goal,left:true})),gap(3),
    last?button('menu',t('backToMenu'),'sun',30,{size:15}):button('next',t('next'),'sun',30),gap(5),
    {kind:'pair',h:26,pair},...(!last&&!view.side?[gap(5),{kind:'pair',h:24,pair:[['share',t('share'),'lilac',13],fb]}]:[]),...(note?[gap(3),note]:[])];
  const [n,stage]=S.world.level.code.split('-');
  return {rows,title:t(stage==='3'?'worldDone':'won',{n}),tint:'leaf'};
}
export function compose(){
  const {screen}=S;
  if(screen==='play'||screen==='ending'||screen==='down'||screen==='intro')return null;
  const w=screen==='menu'?Math.min(view.w-(view.side&&view.short?px(164):14),px(320),view.side?170:186):view.side?clamp(view.w-200,226,270):Math.min(view.w-14,186),inner=w-20;
  const gyro=gyroButton(),note=noteText(inner),extra=panelExtras(gyro,note);
  const spec={
    menu:()=>composeMenu(note),controls:()=>composeControls(inner,gyro,note),card:()=>composeCard(inner,gyro,extra),pause:()=>composePause(extra),
  }[screen]?.()??composeResult(inner,note);
  const {rows,title,tint}=spec,top=title?24:10,probe=column(0,0,0,rows),h=top+probe.bottom+11;
  const mid=view.left+(view.w-view.left-view.right)/2,x=view.side&&screen==='menu'?Math.max(view.left+(view.short?px(68):10),view.w-view.right-w-(view.short?px(96):10)):mid-w/2;
  const floor=view.h-view.bottom-h-(screen==='menu'&&!view.short?px(64):8),low=view.side?view.top+18:view.hud.y+view.hud.h+18;
  const y=screen==='menu'?view.side?Math.min(floor,Math.max(view.top+(view.short?8:px(64)),(view.h-h)/2)):floor:Math.min(floor,Math.max(low,(view.h-h)/2+(view.side?8:0)));
  return {x:Math.round(x),y:Math.round(y),w,h,title,tint,parts:column(Math.round(x)+10,Math.round(y)+top,inner,rows).parts};
}
