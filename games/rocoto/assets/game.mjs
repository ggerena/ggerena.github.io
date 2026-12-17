import {loadSprites} from './voxel.mjs?v=1';
import {World,LEVELS,starsFor} from './world.mjs?v=1';
import {Scene} from './scene.mjs?v=1';
import {Input} from './input.mjs?v=1';
import {sfx,music,wake,sleep,setMuted} from './sound.mjs?v=1';
import {C,SKIN,PAD,HINT,blit,box,label,measure,wrap,fuse,gesture} from './pixel.mjs?v=1';

const VERSION=1, STORE='rocoto:v1', STICK=26, BANNER=1.3;
const $=id=>document.getElementById(id);
const app=$('app'),canvas=$('view'),controls=$('controls'),status=$('status');
const ctx=canvas.getContext('2d');
const still=window.matchMedia('(prefers-reduced-motion: reduce)');
const coarse=window.matchMedia('(pointer: coarse)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const save={stars:LEVELS.map(()=>0),muted:false};
try{
  const old=JSON.parse(localStorage.getItem(STORE))??{};
  save.muted=old.muted===true;
  LEVELS.forEach((_,i)=>{save.stars[i]=clamp(Math.trunc(Number(old.stars?.[i]))||0,0,3);});
}catch{}
const persist=()=>{try{localStorage.setItem(STORE,JSON.stringify(save));}catch{}};
const unlocked=i=>i===0||save.stars[i-1]>0;

const S={screen:'menu',level:0,world:null,t:0,since:0,buttons:[],pressed:'',banner:null,freeze:0,says:[],tick:0,note:'',busy:false,hops:0,result:null};
const view={};
let scene,input;

function layout(){
  const w=Math.max(1,app.clientWidth),h=Math.max(1,app.clientHeight),ratio=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const pad=getComputedStyle($('safe')),side=view.side=w>h*1.05;
  const insets=['Top','Right','Bottom','Left'].map(name=>(parseFloat(pad['padding'+name])||0)*ratio);
  const need=side?[334,312]:[194,384];
  const exact=Math.min((canvas.width-insets[1]-insets[3])/need[0],(canvas.height-insets[0]-insets[2])/need[1]);
  const whole=Math.floor(exact);
  const U=view.U=whole>=1&&whole/exact>.84?whole:exact;
  view.css=U/ratio;
  view.w=canvas.width/U;view.h=canvas.height/U;
  const [top,right,bottom,left]=insets.map(v=>v/U);
  Object.assign(view,{top,right,bottom,left});
  if(side){
    const span=Math.min(view.w-left-right,430);
    view.x0=(view.w-span+left-right)/2;
    view.hud={x:view.x0+6,y:top+8,w:132,h:72};
    view.ox=Math.round(view.x0+138+(span-138)/2);
    view.oy=Math.round(top+(view.h-top-bottom-312)/2+38+128);
  }else{
    const wide=Math.min(view.w-8,260);
    view.hud={x:(view.w-wide)/2,y:top+4,w:wide,h:48};
    view.ox=Math.round(view.w/2);
    const free=view.h-top-bottom-384;
    view.oy=Math.round(top+52+24+35+128+Math.max(0,free)*.42);
  }
  scene?.resize(Math.ceil(view.w),Math.ceil(view.h),view.ox,view.oy);
  refresh();
}

function setScreen(name){
  S.screen=name;S.since=0;S.pressed='';
  if(name!=='play')input.release();
  refresh(true);
}
function startLevel(index){
  S.level=index;S.world=new World(index);S.says=[];S.banner=null;S.freeze=0;S.tick=0;S.result=null;S.hops=0;S.note='';
  scene.reset();
  Object.assign(scene.ball,{x:S.world.rocoto.x,y:S.world.rocoto.y});
  scene.flip(S.world.flipped,false);
  setScreen('card');
  say(`Nivel ${index+1}: ${S.world.level.name}. ${S.world.level.goal}`);
}
function showMenu(){
  S.result=null;S.banner=null;S.says=[];S.note='';
  scene.reset();scene.flip(false,false);
  newDemo({x:0,y:-1});
  Object.assign(scene.ball,{x:0,y:-1});
  setScreen('menu');
}
function say(text){status.textContent=text;}
const nextLevel=()=>{const i=save.stars.findIndex((stars,n)=>!stars&&unlocked(n));return i<0?0:i;};

const actions={
  play(){startLevel(nextLevel());},
  go(){sfx.start();input.center();setScreen('play');},
  pause(){if(S.screen==='play')setScreen('pause');},
  resume(){input.center();setScreen('play');},
  again(){startLevel(S.level);},
  next(){startLevel(S.level+1);},
  menu(){showMenu();},
  mute(){save.muted=!save.muted;setMuted(save.muted);persist();refresh();},
  async gyro(){
    if(S.busy)return;
    S.busy=true;S.note='Buscando el giroscopio…';refresh();
    S.note=await input.toggleGyro();
    S.busy=false;
    say(S.note||(input.gyro.on?'Giroscopio activado':'Giroscopio desactivado'));
    refresh();
  },
};

function column(x,y,w,rows){
  const parts=[];
  let top=y;
  for(const row of rows){
    if(row){parts.push({...row,x,y:top,w});top+=row.h;}
  }
  return {parts,bottom:top};
}
const text=(value,size,color,w,gap=0,extra={})=>{
  const lines=wrap(ctx,value,size,w);
  return {kind:'text',lines,size,color,h:lines.length*(size+2)+gap,...extra};
};
const button=(id,title,skin,h=30,extra={})=>({kind:'button',id,title,skin,h,size:Math.min(17,h*.55),...extra});
const gap=h=>({kind:'gap',h});
const gyroButton=()=>coarse.matches&&'DeviceOrientationEvent' in window?
  button('gyro',S.busy?'Buscando…':'Giroscopio: '+(input?.gyro.on?'sí':'no'),input?.gyro.on?'leaf':'cream',24,{size:11,on:!!input?.gyro.on}):null;
const noteText=w=>S.note&&!S.busy?text(S.note,9.5,C.redD,w,2):null;

function compose(){
  const {screen}=S;
  if(screen==='play')return null;
  const w=view.side?132:Math.min(view.w-14,186),inner=w-20;
  let rows,title='',tint='red';
  const gyro=gyroButton(),extra=gyro?[gap(6),gyro,noteText(inner)&&gap(3),noteText(inner)]:[];
  if(screen==='menu'){
    rows=[text('Lleva las semillitas a su puerta',10.5,C.ink,inner,5),button('play','Jugar','sun',36,{size:20}),gap(8),{kind:'levels',h:34},...extra];
  }else if(screen==='card'){
    const {level}=S.world;
    title='Nivel '+(S.level+1);tint=level.flipped||level.flips?'lilac':'red';
    rows=[text(level.name,17,tint==='lilac'?C.lilacD:C.redD,inner,2),text(level.goal,11,C.ink,inner,4),
      {kind:'gesture',h:HINT.h+2},text(hintText(),10,C.inkL,inner,5),button('go','¡Vamos!','sun',32),...extra];
  }else if(screen==='pause'){
    title='Pausa';
    rows=[button('resume','Seguir','sun',32),gap(6),button('again','Repetir nivel','cream',26,{size:13}),gap(6),button('menu','Menú','cream',26,{size:13}),...extra];
  }else{
    const win=S.world.status==='win',last=S.level===LEVELS.length-1;
    title=win?last?'¡Fiesta completa!':'¡Muy bien!':'¡Casi!';tint=win?'leaf':'red';
    rows=[win?{kind:'stars',h:34}:null,text(S.result.reason,12,C.ink,inner,6),
      last&&win?text(`Juntaste ${save.stars.reduce((a,b)=>a+b)} de ${LEVELS.length*3} estrellas.`,11,C.inkL,inner,6):null,
      win?last?button('menu','Volver al menú','sun',32,{size:15}):button('next','Siguiente','sun',32):button('again','Reintentar','sun',32),gap(6),
      {kind:'pair',h:26,pair:win?last?[['again','Repetir']]:[['again','Repetir'],['menu','Menú']]:[['menu','Menú']]}];
  }
  const top=title?25:10,probe=column(0,0,0,rows),h=top+probe.bottom+12;
  const x=view.side&&screen==='menu'?view.x0+6:view.ox-w/2;
  const y=screen==='menu'?view.h-view.bottom-h-10:clamp(view.oy-h/2-6,view.side?6:view.hud.y+view.hud.h+6,Math.max(6,view.h-h-10));
  const {parts}=column(x+10,y+top,inner,rows);
  return {x:Math.round(x),y:Math.round(y),w,h,title,tint,parts};
}
const hintKind=()=>input?.gyro.on?'gyro':coarse.matches?'touch':'keys';
const hintText=()=>{
  const kind=hintKind();
  return kind==='gyro'?'Inclina el teléfono':kind==='touch'?'Arrastra el dedo para inclinar':'Flechas, WASD o arrastrar';
};

function refresh(focus){
  if(!scene)return;
  const buttons=[],panel=S.panel=compose(),{hud}=view;
  const add=(id,name,x,y,w,h,more={})=>buttons.push({id,name,x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),...more});
  if(panel)for(const part of panel.parts){
    if(part.kind==='button')add(part.id,part.title,part.x,part.y,part.w,part.h,part);
    if(part.kind==='levels')LEVELS.forEach((level,i)=>{
      const each=(part.w+4)/LEVELS.length,stars=save.stars[i];
      add('level'+i,`Nivel ${i+1}, ${level.name}. ${unlocked(i)?`${stars} de 3 estrellas`:'Bloqueado'}`,part.x+i*each,part.y,each-4,part.h,{level:i,off:!unlocked(i),skin:unlocked(i)?stars?'leaf':'sun':'off'});
    });
    if(part.kind==='pair')part.pair.forEach(([id,title],i,all)=>{
      const each=(part.w+6)/all.length;
      add(id,title,part.x+i*each,part.y,each-6,part.h,{skin:'cream',title,size:13});
    });
  }
  const size=24;
  if(S.screen==='play')add('pause','Pausar',hud.x+3,hud.y+3,size,size,{skin:'sun',icon:'pause'});
  add('mute',save.muted?'Activar sonido':'Silenciar sonido',hud.x+hud.w-size-3,hud.y+3,size,size,{skin:save.muted?'red':'sun',icon:save.muted?'silent':'sound',on:save.muted});
  S.buttons=buttons;
  const keep=document.activeElement?.dataset?.id;
  controls.replaceChildren(...buttons.map(item=>{
    const node=document.createElement('button');
    node.type='button';node.dataset.id=item.id;node.textContent=item.name;node.disabled=!!item.off;
    if('on' in item)node.setAttribute('aria-pressed',String(item.on));
    const reach=(size,most)=>Math.min(most,Math.max(0,(44/view.css-size)/2)),reachX=reach(item.w,1.9),reachY=reach(item.h,3);
    for(const [key,value] of [['left',item.x-reachX],['top',item.y-reachY],['width',item.w+2*reachX],['height',item.h+2*reachY]])node.style[key]=value*view.css+'px';
    return node;
  }));
  const primary=panel?.parts.find(part=>part.kind==='button')?.id;
  const target=focus?primary:keep;
  if(target)controls.querySelector(`[data-id="${target}"]`)?.focus({preventScroll:true});
}
controls.addEventListener('pointerdown',event=>{S.pressed=event.target.dataset?.id??'';});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{S.pressed='';});
controls.addEventListener('click',event=>{
  const id=event.target.dataset?.id;
  if(!id)return;
  wake();
  if(id!=='mute'||save.muted)sfx.tap();
  if(id.startsWith('level')){if(unlocked(+id.slice(5)))startLevel(+id.slice(5));}
  else actions[id]?.();
});
window.addEventListener('keydown',event=>{
  if(event.repeat||!scene||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.code==='Escape'||event.code==='KeyP'){if(S.screen==='play')actions.pause();else if(S.screen==='pause')actions.resume();}
  if(event.code==='KeyM')actions.mute();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){input?.release();if(S.screen==='play')actions.pause();sleep();}
  else if(S.screen!=='menu')wake();
});
for(const type of ['touchmove','gesturestart','contextmenu'])document.addEventListener(type,event=>event.preventDefault(),{passive:false});

const PARTY=['#ff92b4','#5cc4e6','#ffc845','#b48cf0','#8fdc7a'];
function talk(body,value,color=C.white){S.says=S.says.filter(s=>s.body!==body);S.says.push({body,value,color,life:1.2});}
function react(event){
  const {world}=S,quiet=S.screen!=='play',ball=world.rocoto,hit=sound=>{if(!quiet)sound();};
  if(event.type==='wall'){
    const force=Math.min(1,event.speed/7);
    scene.nudge(event.nx,event.ny,force);hit(()=>sfx.wall(force));
    if(force>.75)scene.mood('ouch',.35,S.t);
  }else if(event.type==='cushion'){
    scene.hit(event.cushion);hit(sfx.cushion);
    if(event.body===ball){scene.nudge(event.nx,event.ny,.9);scene.mood('happy',.5,S.t);}
    scene.spark(event.cushion.x+event.nx*.9,event.cushion.y+event.ny*.9,.5,'bit',5,['#ffe1e6','#f78bab']);
  }else if(event.type==='bop')hit(()=>sfx.bop(Math.min(1,event.speed/6)));
  else if(event.type==='giggle')hit(()=>{sfx.giggle(event.seed.id);scene.spark(event.seed.x,event.seed.y,.9,'note',1);});
  else if(event.type==='squeeze')hit(()=>{sfx.squeeze();talk(event.seed,'¡Yupi!',C.sunL);});
  else if(event.type==='hop')hit(sfx.hop);
  else if(event.type==='wake')hit(()=>{sfx.wake();talk(event.seed,'¿Eh?');});
  else if(event.type==='stuck')hit(()=>{sfx.stuck();scene.rattle=.6;scene.mood('worry',1.2,S.t);talk(ball,'¡No quepo!');});
  else if(event.type==='goal'){
    scene.leave(event.seed,world.door.x);
    scene.spark(world.door.x,-7.6,.8,'bit',12,PARTY);scene.spark(world.door.x,-7.6,1,'heart',2);
    scene.mood('happy',.8,S.t);
    hit(()=>{sfx.goal(event.count);say(`${event.count} de ${world.total} semillitas`);});
  }else if(event.type==='warn')hit(()=>{sfx.warn();say('La gravedad se va a dar vuelta');});
  else if(event.type==='flip'){
    scene.flip(event.flipped,still.matches);scene.mood('dizzy',1,S.t);
    hit(()=>sfx.flip(event.flipped));
    S.banner={title:event.flipped?'¡Al revés!':'¡Normal!',sub:event.flipped?'Inclina al lado contrario':'Todo rueda como siempre',life:BANNER,skin:event.flipped?'lilac':'leaf'};
    S.freeze=BANNER-.2;
    say(S.banner.title+' '+S.banner.sub);
  }else if(event.type==='win'||event.type==='lose')finish(event.type==='win');
}
function finish(win){
  const {world}=S;
  S.result={reason:world.reason(),stars:win?starsFor(world.level,world.left):0};
  S.banner=null;S.says=[];
  if(win){save.stars[S.level]=Math.max(save.stars[S.level],S.result.stars);persist();sfx.win();}
  else sfx.lose();
  input.release();
  S.screen='ending';S.since=0;
  refresh();
  say(S.result.reason);
}

function newDemo({x,y}){
  S.world=new World(0);
  Object.assign(S.world.rocoto,{x,y});
  for(const seed of S.world.seeds)seed.y-=2;
  scene.minis.clear();
}
function demoTilt(){
  const {rocoto,seeds,left}=S.world;
  if(!seeds.length||left<5)newDemo(rocoto);
  const x=2.2*Math.sin(S.t*.9)-rocoto.x,y=-3+2.6*Math.sin(S.t*.63)-rocoto.y;
  return {x:clamp(x*.5,-.6,.6),y:clamp(y*.5,-.6,.6)};
}
function update(dt){
  S.t+=dt;S.since+=dt;
  const {world}=S;
  if(S.screen==='menu')S.world.advance(dt,demoTilt()).forEach(react);
  else if(S.screen==='play'){
    const tilt=input.read(dt,STICK*view.css);
    if(S.freeze>0)S.freeze-=dt;
    else world.advance(dt,tilt).forEach(react);
    const left=Math.ceil(world.left);
    if(S.screen==='play'&&world.left/world.level.time<=.25&&left!==S.tick){S.tick=left;sfx.tick();}
  }else if(S.screen==='ending'&&S.since>(world.status==='win'?1.7:1.3))setScreen('result');
  if(world.status==='win'&&(S.screen==='ending'||S.screen==='result')&&!still.matches&&S.since*2.2>S.hops&&S.hops<5){
    S.hops++;scene.spark((Math.random()-.5)*6,(Math.random()-.5)*9,2,'bit',9,PARTY);
  }
  if(S.banner&&(S.banner.life-=dt)<=0)S.banner=null;
  for(const s of S.says)s.life-=dt;
  S.says=S.says.filter(s=>s.life>0);
  music(S.screen==='play',S.screen==='play'&&world.left/world.level.time<=.25);
  if(S.screen!=='pause')scene.update(dt,S.world,S.t,{open:S.screen==='menu'||S.screen==='play'||S.world.status==='win'});
}

function drawHud(){
  const {hud}=view,{world}=S,row=view.side?hud.y+52:hud.y+29;
  box(ctx,hud.x,hud.y,hud.w,hud.h,SKIN.cream,{r:4,line:2,drop:3});
  const mid=hud.x+hud.w/2;
  label(ctx,'Nivel '+(S.level+1),mid,hud.y+13,10.5,C.redD);
  const step=view.side?12:11,width=world.total*step-2,y=view.side?hud.y+34:hud.y+17;
  for(let i=0;i<world.total;i++){
    const on=i<world.saved;
    blit(ctx,on?'seed':'seedOff',mid-width/2+i*step,y);
  }
  fuse(ctx,hud.x+5,row,hud.w-10,clamp(world.left/world.level.time,0,1),Math.ceil(world.left),S.t,still.matches||S.screen!=='play');
}
function drawChip(){
  const {world}=S,{hud}=view;
  if(S.screen!=='play')return;
  const warn=world.warned,wait=Math.max(1,Math.ceil(world.nextFlip-world.time));
  if(!warn&&!world.flipped)return;
  const line=warn?`Se da vuelta en ${wait}`:'Gravedad al revés',w=measure(ctx,line,12)+32,h=20;
  const x=(view.side?hud.x+hud.w/2:view.ox)-w/2,y=hud.y+hud.h+5;
  const blinkOn=warn&&!still.matches&&S.t*4%1<.5;
  box(ctx,x,y,w,h,warn?blinkOn?SKIN.cream:SKIN.sun:SKIN.lilac,{r:3,line:2,drop:2});
  blit(ctx,'flip',x+6,y+4);
  label(ctx,line,x+w/2+8,y+14,12,warn?C.ink:C.white,warn?{}:{edge:C.lilacD});
}
function drawAlarm(){
  const {world}=S;
  if(S.screen!=='play'||world.left/world.level.time>.25||!still.matches&&S.t*2.6%1>=.5)return;
  ctx.fillStyle=C.hot;
  for(const [x,y,w,h] of [[0,0,view.w,3],[0,view.h-3,view.w,3],[0,0,3,view.h],[view.w-3,0,3,view.h]])ctx.fillRect(x,y,w,h);
}
function drawHint(){
  if(S.screen!=='play'||S.world.touched)return;
  const value=hintText(),w=Math.max(HINT.w+14,measure(ctx,value,11)+16),h=HINT.h+24;
  const x=view.ox-w/2,y=Math.min(view.oy+96,view.h-view.bottom-h-5)+(still.matches?0:Math.round(Math.sin(S.t*3)));
  box(ctx,x,y,w,h,SKIN.cream,{r:4,line:2,drop:3});
  gesture(ctx,hintKind(),x+(w-HINT.w)/2,y+5,S.t,S.world.flipped);
  label(ctx,value,view.ox,y+h-8,11,C.ink);
}
function drawStick(){
  const {stick}=input;
  if(S.screen!=='play'||!stick)return;
  const bounds=canvas.getBoundingClientRect(),to=(x,y)=>[(x-bounds.left)/view.css,(y-bounds.top)/view.css];
  const [x0,y0]=to(stick.x0,stick.y0),[x,y]=to(stick.x,stick.y);
  blit(ctx,PAD.base,x0,y0,{center:true});
  blit(ctx,PAD.knob,x,y,{center:true});
}
function drawSays(){
  for(const s of S.says){
    const [x,y]=scene.at(s.body.x,s.body.y,s.body.z+(s.body.r*2+.5));
    ctx.globalAlpha=clamp(s.life*4,0,1);
    const half=measure(ctx,s.value,15)/2+4;
    label(ctx,s.value,clamp(x,half,view.w-half),y-(still.matches?0:(1.2-s.life)*9),15,s.color,{edge:C.ink,line:4});
    ctx.globalAlpha=1;
  }
}
function drawBanner(){
  const b=S.banner;
  if(!b||S.screen!=='play')return;
  const pop=still.matches?1:Math.min(1,(BANNER-b.life)*6),w=168*pop,h=46;
  const x=view.ox-w/2,y=view.oy-70;
  box(ctx,x,y,w,h,SKIN[b.skin],{r:4,line:2,drop:4});
  if(pop<1)return;
  blit(ctx,'flip',x+8,y+9,{scale:1});blit(ctx,'flip',x+w-20,y+9,{scale:1});
  label(ctx,b.title,view.ox,y+23,21,C.white,{edge:C.ink,line:4,max:w-50});
  label(ctx,b.sub,view.ox,y+38,12,C.sunL,{edge:C.ink,max:w-12});
}
function drawTitle(){
  const side=view.side,cx=side?view.x0+72:view.ox,y=side?view.top+66:Math.min(view.top+74,view.oy-170);
  const size=side?34:Math.min(50,view.w*.225,(y-view.top-31)*1.25);
  const colors=['#ff6b6b','#5cc4e6','#8fdc7a','#ffc845','#b48cf0','#ff9d5c'];
  const widths=[...'ROCOTO'].map(letter=>measure(ctx,letter,size)+1),total=widths.reduce((a,b)=>a+b);
  let x=cx-total/2;
  [...'ROCOTO'].forEach((letter,i)=>{
    const hop=still.matches?0:Math.round(Math.max(0,Math.sin(S.t*2.4-i*.55))*5);
    label(ctx,letter,x+widths[i]/2,y-hop,size,colors[i],{edge:C.ink,line:7,drop:3});
    x+=widths[i];
  });
}
function drawButton(item){
  const down=S.pressed===item.id&&!item.off,y=item.y+(down?2:0);
  box(ctx,item.x,y,item.w,item.h-(down?2:0),SKIN[item.skin],{r:3,line:2,lip:down?1:3});
  const cx=item.x+item.w/2,light=item.skin==='leaf'||item.skin==='red'||item.skin==='lilac';
  if(item.icon)blit(ctx,item.icon,cx,y+item.h/2-1,{center:true});
  else if('level' in item){
    if(item.off){blit(ctx,'lock',cx,y+item.h/2-1,{center:true});return;}
    label(ctx,String(item.level+1),cx,y+18,16,light?C.white:C.ink,light?{edge:C.ink}:{});
    for(let i=0;i<3;i++)blit(ctx,i<save.stars[item.level]?'starMini':'starMiniOff',cx-9+i*6.4,y+item.h-11);
  }else label(ctx,item.title,cx,y+item.h/2+item.size*.36-1,item.size,light?C.white:C.ink,{max:item.w-8,...(light?{edge:C.ink}:{})});
}
function drawPanel(){
  const {panel}=S;
  if(!panel)return;
  const {x,y,w,h}=panel;
  if(S.screen!=='menu'){ctx.fillStyle='#43213f52';ctx.fillRect(0,0,view.w,view.h);}
  box(ctx,x,y,w,h,SKIN.cream,{r:5,line:2,drop:4,lip:4});
  if(panel.title){
    const wide=Math.min(w-14,measure(ctx,panel.title,18)+34);
    box(ctx,view.ox-wide/2,y-13,wide,31,SKIN[panel.tint],{r:4,line:2,drop:2,lip:3});
    label(ctx,panel.title,view.ox,y+8,18,C.white,{edge:C.ink,line:3.5,max:wide-10});
  }
  for(const part of panel.parts){
    const cx=part.x+part.w/2;
    if(part.kind==='text')part.lines.forEach((line,i)=>label(ctx,line,cx,part.y+part.size*.86+i*(part.size+2),part.size,part.color));
    if(part.kind==='gesture')gesture(ctx,hintKind(),cx-HINT.w/2,part.y+3,S.t,S.world.level.flipped);
    if(part.kind==='stars')for(let i=0;i<3;i++){
      const shown=i<S.result.stars&&(still.matches||S.since>.15+i*.28);
      blit(ctx,shown?'star':'starOff',cx+(i-1)*34,part.y+14-(i===1?3:0),{scale:2,center:true});
    }
  }
}
function draw(){
  const {world,screen}=S,win=world.status==='win',ending=screen==='ending'||screen==='result';
  const urgent=screen==='play'&&world.left/world.level.time<=.25;
  const jump=ending&&win&&!still.matches?Math.abs(Math.sin(S.t*6))*.8:0;
  scene.draw(world,S.t,{goal:screen==='play'||screen==='card',calm:still.matches,jump,arrow:screen==='play',
    mood:ending?win?'happy':'sad':urgent?'worry':''});
  ctx.setTransform(1,0,0,1,0,0);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(scene.canvas,0,0,scene.canvas.width*view.U,scene.canvas.height*view.U);
  ctx.setTransform(view.U,0,0,view.U,0,0);
  if(screen==='menu')drawTitle();
  else drawHud();
  drawChip();drawAlarm();drawSays();drawHint();drawStick();drawBanner();
  drawPanel();
  S.buttons.forEach(drawButton);
}

let last=0;
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));
  last=now;
  update(dt);
  draw();
  window.requestAnimationFrame(frame);
}

async function boot(){
  try{
    const [sprites]=await Promise.all([loadSprites(VERSION),document.fonts.load('32px "Jersey 10"').catch(()=>{})]);
    scene=new Scene(sprites);
    input=new Input(canvas,()=>S.screen==='play');
    setMuted(save.muted);
    S.world=new World(0);
    layout();
    showMenu();
    window.addEventListener('resize',layout);
    $('load').hidden=true;
    window.requestAnimationFrame(now=>{last=now;frame(now);});
  }catch(error){
    console.error(error);
    $('loadText').textContent='No se pudo cargar el juego. '+error.message+'.';
    $('retry').hidden=false;
  }
}
boot();
