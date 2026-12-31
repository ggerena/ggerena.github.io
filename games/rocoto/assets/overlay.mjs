import {LEVELS} from './world.mjs?v=41';
import {t,pick} from './i18n.mjs?v=45';
import {sfx} from './sound.mjs?v=40';
import {C,SKIN,HINT,blit,box,label,measure,wrap,gesture,keycap} from './pixel.mjs?v=36';
import {drawHud} from './hud.mjs?v=33';
import {drawLink,drawSelect} from './links.mjs?v=32';
import * as intro from './intro.mjs?v=33';
import {paintTitle} from './poster.mjs?v=32';
import {S,view,save,scene,input,ctx,still,clamp,px,padsOn,hintKind} from './state.mjs?v=31';

function padCalls(hint,id){
  if(!hint)return false;
  if(hint.kind==='move')return id==='left'||id==='right';
  if(hint.kind==='jump'||hint.kind==='back')return id===(hint.kind==='jump'?'jump':'left');
  return (hint.kind==='split'||hint.kind==='join')&&id==='merge';
}
function padSkin(id,apart,count){
  if(id==='jump')return SKIN.sun;
  if(id!=='merge')return SKIN.cream;
  return apart?SKIN.leaf:count>1?SKIN.red:SKIN.off;
}
function drawPadFace(p,y,apart,skin){
  const cx=p.x+p.w/2,cy=y+p.h/2;
  if(p.id==='left'||p.id==='right'){blit(ctx,'turn',cx,cy-2,{scale:2,flip:p.id==='right',center:true});return;}
  if(p.id==='jump'){blit(ctx,'jump',cx,cy-9,{scale:2,center:true});label(ctx,t('jump'),cx,y+p.h-8,11,C.ink);return;}
  mergeIcon(cx,cy-7,apart);
  label(ctx,t(apart?'merge':'split'),cx,y+p.h-7,10.5,skin===SKIN.off?C.inkL:C.white,skin===SKIN.off?{}:{edge:C.ink});
}
function drawPads(){
  if(S.screen!=='play'||!padsOn())return;
  const {world,hint}=S,apart=world.bodies.length>1,down=input.down??new Set(),pulse=!still.matches&&S.t*2.4%1<.5;
  for(const p of view.pads){
    const on=down.has(p.id),call=padCalls(hint,p.id),skin=padSkin(p.id,apart,world.count),y=p.y+(on?2:0);
    ctx.globalAlpha=on||call?1:.86;
    if(call&&pulse)box(ctx,p.x-3,p.y-3,p.w+6,p.h+6,SKIN.sun,{r:7,line:2,lip:0});
    box(ctx,p.x,y,p.w,p.h-(on?2:0),skin,{r:6,line:2,drop:on?0:2,lip:on?2:4});
    drawPadFace(p,y,apart,skin);
    ctx.globalAlpha=1;
  }
}
function mergeIcon(x,y,apart){
  const k=still.matches?.5:.5+.5*Math.sin(S.t*4);
  if(apart){blit(ctx,'dot',x-13+k*4,y,{center:true});blit(ctx,'dot',x+13-k*4,y,{center:true});blit(ctx,'ball',x,y-1,{center:true});}
  else for(const way of [-1,0,1])blit(ctx,'dot',x+way*(6+k*4),y+(way?1:-3),{center:true});
}
function hintIconWidth(kind,tag){
  if(tag)return measure(ctx,tag,9)+10;
  if(kind==='wind'||kind==='pad'||kind==='stomp'||kind==='back')return 16;
  return kind==='jump'?14:38;
}
function drawHintIcon(kind,tag,x,y,icon,down){
  const cx=x+8+icon/2;
  if(tag)keycap(ctx,x+7,y+5,icon,tag,down);
  else if(kind==='jump')blit(ctx,'jump',cx,y+12-(down?2:0),{center:true});
  else if(kind==='split'||kind==='join')mergeIcon(cx+2,y+12,kind==='join');
  else if(kind==='back')blit(ctx,'turn',cx-(down?3:0),y+12,{center:true});
  else blit(ctx,kind==='wind'?'leaf':'ball',cx,y+12-(down?3:0),{center:true});
}
function drawHint(){
  const {hint}=S;
  if(S.screen!=='play'||!hint)return;
  const big=hint.kind==='move',keys=hintKind()==='keys',value=big?hint.text:pick(hint.text);
  const tag=keys&&{jump:t('space'),split:'S',join:'S'}[hint.kind]||'';
  const icon=big?0:hintIconWidth(hint.kind,tag);
  const w=Math.min(view.w-view.left-view.right-8,Math.max(big?HINT.w+14:0,measure(ctx,value,big?11:12)+icon+20)),h=big?HINT.h+24:26;
  const x=Math.round(view.left+(view.w-view.left-view.right-w)/2),y=view.hud.y+view.hud.h+8+(still.matches?0:Math.round(Math.sin(S.t*3)));
  box(ctx,x,y,w,h,SKIN.cream,{r:4,line:2,drop:3});
  if(big){gesture(ctx,hintKind(),x+(w-HINT.w)/2,y+5,S.t);label(ctx,value,x+w/2,y+h-8,11,C.ink,{max:w-12});return;}
  drawHintIcon(hint.kind,tag,x,y,icon,S.t*1.6%1<.4);
  label(ctx,value,x+12+icon,y+16.5,12,C.ink,{align:'left',max:w-icon-18});
}
function drawSays(){
  const ratio=view.zoom/view.U;
  for(const s of S.says){
    const [x,y]=scene.project(s.x,s.y).map(v=>v*ratio),half=measure(ctx,s.value,s.size)/2+5,k=1.1-s.life;
    const size=still.matches?s.size:s.size*Math.min(1,.4+k*6);
    ctx.globalAlpha=clamp(s.life*4,0,1);
    label(ctx,s.value,clamp(x,half,view.w-half),Math.max(view.hud.y+view.hud.h+14,y-(still.matches?0:k*14)),size,s.color,{edge:C.ink,line:4});
    ctx.globalAlpha=1;
  }
}
function drawDown(){
  if(S.screen!=='down')return;
  const [cx,cy]=scene.project(scene.x,scene.y).map(v=>v*view.zoom/view.U),far=Math.hypot(view.w,view.h);
  const shut=clamp((S.since-.9)/.8,0,1),r=still.matches?far*(shut<.9):far*(1-shut);
  ctx.fillStyle=C.ink;
  ctx.beginPath();ctx.rect(0,0,view.w,view.h);ctx.moveTo(cx+r,cy);ctx.arc(cx,cy,Math.max(0,r),0,7);ctx.fill('evenodd');
  const w=Math.min(view.w-14,190),lines=wrap(ctx,t(S.world.reason),13,w-20),h=lines.length*15+38,mid=view.w/2,y=Math.max(view.hud.y+view.hud.h+8,view.h*.28-h/2);
  box(ctx,mid-w/2,y,w,h,SKIN.cream,{r:5,line:2,drop:3,lip:3});
  lines.forEach((line,i)=>label(ctx,line,mid,y+18+i*15,13,C.redD));
  label(ctx,t('backToFlag'),mid,y+h-11,10.5,C.ink,{max:w-12});
}
function drawTitle(){
  const side=view.side,cx=side?view.short?(view.left+S.panel.x)/2:view.left+(view.w-190)/2:view.w/2,size=side?40:Math.min(50,view.w*.23);
  const y=view.top+(side?58:Math.max(px(62)+size*.85,Math.min(92,view.h*.2)));
  paintTitle(ctx,cx,y,size,S.t,still.matches);
}
function drawLevelButton(item,cx,y,light){
  if(item.off){blit(ctx,'lock',cx,y+item.h/2-1,{center:true});return;}
  label(ctx,LEVELS[item.level].code,cx,y+18,16,light?C.white:C.ink,{max:item.w-5,...(light?{edge:C.ink}:{})});
  for(let i=0;i<3;i++)blit(ctx,i<save.stars[item.level]?'starMini':'starMiniOff',cx-9+i*6.4,y+item.h-12);
}
function drawButton(item){
  const down=S.pressed===item.id&&!item.off,y=item.y+(down?2:0);
  const x=item.x;
  if(item.skin==='link'){drawLink(ctx,item,y);return;}
  box(ctx,x,y,item.w,item.h-(down?2:0),SKIN[item.skin],{r:3,line:2,lip:down?1:3});
  const cx=x+item.w/2,light=item.skin==='leaf'||item.skin==='red'||item.skin==='lilac';
  if(item.icon)blit(ctx,item.icon,cx,y+item.h/2-1,{center:true,scale:Math.min(1,item.w/20)});
  else if('level' in item)drawLevelButton(item,cx,y,light);
  else if(item.select)drawSelect(ctx,item,cx,y);
  else label(ctx,item.title,cx,y+item.h/2+item.size*.36-1,item.size,light?C.white:C.ink,{max:item.w-8,...(light?{edge:C.ink}:{})});
}
function drawPanelStars(cx,y){
  for(let i=0;i<3;i++){
    const shown=i<S.result.stars&&(still.matches||S.since>.15+i*.28);
    if(shown&&(S.result.rung??0)<=i){S.result.rung=i+1;sfx.star(i);}
    blit(ctx,shown?'star':'starOff',cx+(i-1)*34,y+13-(i===1?3:0),{scale:2,center:true});
  }
}
function drawPanelPart(part){
  const cx=part.x+part.w/2;
  if(part.kind==='text')part.lines.forEach((line,i)=>label(ctx,line,part.left?part.x+14:cx,part.y+part.size*.86+i*(part.size+2),part.size,part.color,part.left?{align:'left'}:{}));
  if(part.goal)blit(ctx,part.goal.ok?'starMini':'starMiniOff',part.x+1,part.y+2,{scale:2});
  if(part.dot)label(ctx,'·',cx,part.y+part.h/2+4,12,C.inkL);
  if(part.kind==='gesture')gesture(ctx,hintKind(),cx-HINT.w/2,part.y+1,S.t);
  if(part.kind==='stars')drawPanelStars(cx,part.y);
}
function drawPanel(){
  const {panel}=S;
  if(!panel)return;
  const {x,y,w,h}=panel,mid=x+w/2;
  if(S.screen!=='menu'){ctx.fillStyle='#43213f4a';ctx.fillRect(0,0,view.w,view.h);}
  box(ctx,x,y,w,h,SKIN.cream,{r:5,line:2,drop:4,lip:4});
  if(panel.title){
    const wide=Math.min(w-10,measure(ctx,panel.title,18)+30);
    box(ctx,mid-wide/2,y-13,wide,31,SKIN[panel.tint],{r:4,line:2,drop:2,lip:3});
    label(ctx,panel.title,mid,y+8,18,C.white,{edge:C.ink,line:3.5,max:wide-10});
  }
  for(const part of panel.parts)drawPanelPart(part);
}
export function draw(){
  const {world,screen}=S;
  scene.draw(ctx,world,S.t,view.zoom,{singing:S.singing&&screen!=='menu',mood:screen==='result'?'happy':''});
  ctx.imageSmoothingEnabled=false;
  ctx.setTransform(view.U,0,0,view.U,0,0);
  if(screen==='menu')drawTitle();
  else if(screen==='intro'&&S.intro)intro.draw(ctx,scene,view,S.intro,{t:S.t,since:S.since,calm:still.matches});
  else if(screen!=='controls'&&(!view.side||!S.panel))drawHud(ctx,view.hud,S.world);
  drawSays();drawPads();drawHint();drawPanel();
  S.buttons.forEach(drawButton);
  drawDown();
}
