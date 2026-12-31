// © Gery Gerena — https://ggerena.cl
import {quakes} from './world.mjs';
import {nightTip} from './night.mjs';
import {mirrorTip,DEMO} from './mirror.mjs';
import {partyTotal} from './rewards.mjs';
import {fishShape,drawPartyCount} from './fish-art.mjs';
import {paintLogo} from './share-card.mjs';
import {C,SKIN,box,label,measure,blit,rect} from './pixel.mjs';
import {staying} from './celebrate.mjs';
import {drawFarewell,demoLifting} from './coach.mjs';
import {t} from './i18n.mjs';
import {clamp} from './util.mjs';

const LOUD={time:1.2,beat:.4};
const RED_TIPS=new Set(['tipFar','tipDog','tipNoise']);
export const demoPhase=S=>(DEMO.time-S.demoLeft)%DEMO.loop/DEMO.loop;

function dogDanger(world){
  return world.dog?.state==='warn'&&!world.cat.air&&quakes(world.level,world.cat.plat);
}
const forTouch=(key,mode)=>key==='tipShutter'&&mode==='touch'?'tipShutterTouch':key;

export function createHud({ctx,view,scene,S,still}){
  function hudFrame(){
    const k=view.k,[top,right,,left]=view.inset;
    const x0=(left+58)/k,x1=view.uw-(right+110)/k,w=Math.min(170,x1-x0);
    return {x:Math.min((x0+x1+52/k-w)/2,x1-w),y:(top+8)/k,w,h:27};
  }
  function hpColor(hp){
    if(hp>55)return C.leaf;
    return hp>25?C.sun:C.red;
  }
  function drawHp(hp,x,y,w){
    const bx=x+5,by=y+13,bw=w-10,bh=8,n=Math.max(8,Math.floor(bw/5)),seg=bw/n,fill=Math.ceil(hp/100*n);
    const blink=hp<25&&!still.matches&&S.t%.5<.25,color=blink?C.redL:hpColor(hp);
    rect(ctx,bx,by,bw,bh,C.ink);
    for(let i=0;i<n;i++)rect(ctx,bx+1+i*seg,by+1,seg-1,bh-2,i<fill?color:'#5a4458');
  }
  function drawPanel(world,{x,y,w,h}){
    box(ctx,x,y,w,h,SKIN.cream,{r:3,line:1,drop:2,lip:2});
    label(ctx,t('hp').toUpperCase(),x+5,y+9.5,7,C.inkL,{align:'left',max:w-60});
    const sw=measure(ctx,String(world.score),11);
    label(ctx,String(world.score),x+w-5,y+11,11,C.ink,{align:'right'});
    blit(ctx,'paw',x+w-sw-13,y+4);
    if(world.stats.fish)fishShape(ctx,x+w-sw-23,y+7.5,S.t,still.matches);
    drawHp(world.hp,x,y,w);
  }
  function drawCombo(world,{x,y,w,h}){
    const text=t('combo',{n:Math.min(5,world.combo)}),cw=measure(ctx,text,9)+12;
    box(ctx,x+w-cw,y+h+3,cw,14,SKIN.sun,{r:2,line:1,lip:2});
    label(ctx,text,x+w-cw/2,y+h+13,9,C.ink);
  }
  function drawTip(tip,y){
    const text=t(tip),tw=Math.min(view.uw-16,measure(ctx,text,9)+14),wob=still.matches?0:Math.round(Math.sin(S.t*8));
    box(ctx,(view.uw-tw)/2+wob,y,tw,15,RED_TIPS.has(tip)?SKIN.red:SKIN.sky,{r:2,line:1,lip:2});
    label(ctx,text,view.uw/2+wob,y+11,9,C.white,{edge:C.ink,line:2.5,max:tw-8});
  }
  function drawHud(){
    const world=S.world,at=hudFrame(),{x,y,w,h}=at,combo=world.comboLive(),total=partyTotal(world.level);
    drawPanel(world,at);
    if(combo)drawCombo(world,at);
    if(total)drawPartyCount(ctx,x,y+h+3,`${world.stats.treats}/${total}`,S.t,still.matches);
    let below=total||combo?20:4;
    if(world.level.noise){drawNoise(world,x,y+h+below-1,w);below+=16;}
    const tip=tipKey(world)||demoTip();
    if(tip)drawTip(tip,y+h+below);
    if(S.screen==='play'&&staying(world))drawFarewell(ctx,world.level,view);
  }
  function drawNoise(world,x,y,w){
    const level=world.noise/100,age=S.t-S.loudAt,lit=age<LOUD.time&&(still.matches||age%LOUD.beat<LOUD.beat/2),grow=lit&&!still.matches?1:0;
    box(ctx,x-grow,y-grow,w+2*grow,14+2*grow,lit?SKIN.red:SKIN.cream,{r:2,line:1,lip:2});
    label(ctx,t('noise'),x+5,y+9.5,7,lit?C.white:C.inkL,{align:'left',max:44});
    const bx=x+52,bw=w-57;
    rect(ctx,bx,y+3,bw,7,C.ink);
    rect(ctx,bx+1,y+4,(bw-2)*level,5,level>.65?C.red:level>.3?C.sun:C.sky);
  }
  function demoTip(){
    const path=S.demoPath;
    if(!path)return '';
    if(demoLifting(path,demoPhase(S)))return forTouch('tipShutter',S.mode);
    return path.bounce?'tipMirror':'tipStripe';
  }
  function tipKey(world){
    if(S.ended||!world.touched)return '';
    if(dogDanger(world))return 'tipDog';
    const extra=nightTip(world)||mirrorTip(world);
    if(extra)return forTouch(extra,S.mode);
    if(world.amague&&!world.cat.air)return 'tipAmague';
    if(world.mood==='far')return 'tipFar';
    if(world.mood==='confused'&&world.farT>.35)return 'tipFar';
    if(world.mood==='angry'||world.mood==='bored')return world.laser.on?'tipBored':'tipOff';
    if(world.mood==='wait'&&world.offT>.6)return 'tipOff';
    return '';
  }
  function drawPops(){
    for(const p of scene.pops){
      const [sx,sy]=scene.toScreen(p.x,p.y),k=1.1-p.life;
      ctx.globalAlpha=clamp(p.life*3,0,1);
      const size=still.matches?10:10*Math.min(1,.5+k*5);
      label(ctx,p.text,clamp(sx/view.u,20,view.uw-20),sy/view.u,size,p.color,{edge:C.ink,line:3});
      ctx.globalAlpha=1;
    }
  }
  function drawLogo(){
    if(S.screen!=='menu')return;
    const side=view.css.w>view.css.h*1.05;
    const cx=side?view.uw*.3:view.uw/2,y=side?Math.max(58,view.uh*.26):(view.inset[0]+64)/view.k+56,size=side?42:Math.min(44,view.uw*.21);
    const subSize=Math.max(12,Math.round(size*.34));
    paintLogo(ctx,cx,y,size,S.t,still.matches,subSize);
  }
  return {drawHud,drawPops,drawLogo};
}
