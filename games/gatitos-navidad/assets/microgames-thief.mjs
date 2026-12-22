import {clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const SECONDS=[7,6.5,6,5.5,5],ESCAPE=[4.8,4.3,3.8,3.3,2.9],GRAB=.32,YANK=.28,EPS=1e-9;

function toField({view},x,y){
  return [(x*view.u-view.playX)/view.playUnit,(view.playY-y*view.u)/view.playUnit];
}

function segmentGap(ax,ay,bx,by,px,py){
  const dx=bx-ax,dy=by-ay,long=dx*dx+dy*dy;
  const k=long?clamp(((px-ax)*dx+(py-ay)*dy)/long,0,1):0;
  return Math.hypot(ax+dx*k-px,ay+dy*k-py);
}

function escapeBottom({view}){
  return Math.max(view.hud.y+view.hud.h+46,view.page.h-14);
}

function syncProgress(env,st){
  const [,ty]=env.heartAt(),bot=escapeBottom(env);
  st.prog=clamp((st.hy-ty)/Math.max(40,bot-ty),.04,.97);
}

function rescue(env,st){
  const {api}=st;
  if(api.result)return;
  const [tx,ty]=env.heartAt();
  const [fx,fy]=toField(env,tx,ty);
  api.stolenHeart=false;
  api.result='win';
  env.sparks(fx,fy,16,[env.C.redL,env.C.goldL,'#fffdf2']);
  env.sense.buzz(25);
}

function checkHome(env,st,nx,ny){
  const [tx,ty]=env.heartAt();
  const prev=Math.hypot(st.hx-tx,st.hy-ty),next=Math.hypot(nx-tx,ny-ty);
  const gap=segmentGap(st.hx,st.hy,nx,ny,tx,ty);
  st.hx=nx;st.hy=ny;
  if(st.away&&next<prev&&gap<st.reach)rescue(env,st);
}

function stepGrab(env,st,dt){
  st.grabT+=dt;
  if(st.grabT<GRAB-EPS)return;
  const [tx,ty]=env.heartAt();
  st.mode='flee';
  st.away=false;
  st.api.stolenHeart=true;
  st.hx=tx;st.hy=ty+4;
  st.prog=.04;
  env.sfx.swipe();
  env.sfx.meow();
}

function stepKeys(env,st,dt){
  const {keys,view}=env;
  const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.down?1:0)-(keys.up?1:0);
  if(!kx&&!ky)return false;
  st.stun=.16;
  const nx=clamp(st.hx+kx*155*dt,14,view.page.w-14);
  const ny=clamp(st.hy+ky*155*dt,10,escapeBottom(env));
  checkHome(env,st,nx,ny);
  if(!st.api.result)syncProgress(env,st);
  return true;
}

function stepFlee(env,st,dt){
  if(st.away&&stepKeys(env,st,dt))return;
  st.stun=Math.max(0,st.stun-dt);
  if(st.stun>0)return;
  const [tx,ty]=env.heartAt(),bot=escapeBottom(env);
  st.prog+=dt/st.escape;
  const base=lerp(tx,clamp(tx+st.drift,22,env.view.page.w-22),st.prog);
  const wig=st.lv>=2&&!env.reduced()?Math.sin(st.age*5)*13*Math.sin(st.prog*Math.PI):0;
  st.hx=clamp(base+wig,16,env.view.page.w-16);
  st.hy=lerp(ty,bot,st.prog);
  if(Math.hypot(st.hx-tx,st.hy-ty)>st.reach+6)st.away=true;
  if(st.prog>=1-EPS){
    st.api.result='lose';
    st.api.why=env.T.thief.escaped;
  }
}

function drawTarget({ctx,C,reduced},tx,ty,t){
  const r=9+(reduced()?0:Math.round(1.5*Math.sin(t*8)));
  for(const [color,grow] of [[C.ink,1],[C.goldL,0]]){
    ctx.fillStyle=color;
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      const x=Math.round(tx+sx*r),y=Math.round(ty+sy*r);
      ctx.fillRect(Math.min(x,x-sx*5)-grow,y-1-grow,5+2*grow,2+2*grow);
      ctx.fillRect(x-1-grow,Math.min(y,y-sy*5)-grow,2+2*grow,5+2*grow);
    }
  }
}

function drawPaw({ctx,C},x,y,h){
  const rx=Math.round(x-8),ry=Math.round(y);
  ctx.fillStyle=C.ink;
  ctx.fillRect(rx-1,ry-1,18,h+2);
  ctx.fillStyle='#e5a75e';
  ctx.fillRect(rx,ry,16,h);
  ctx.fillStyle='#fff6d8';
  ctx.fillRect(rx+2,ry+1,12,6);
  ctx.fillStyle=C.ink;
  for(const dx of [4,8,12])ctx.fillRect(rx+dx,ry,1,4);
}

function drawThiefUi(env,st,t){
  const {ctx,trail,blit,hand,reduced,S,touch}=env;
  const [tx,ty]=env.heartAt();
  if(st.mode==='grab'){
    const k=clamp(st.grabT/GRAB,0,1);
    const py=lerp(ty+38,ty+2,k);
    drawPaw(env,tx,py,34);
    return;
  }
  drawTarget(env,tx,ty,t);
  trail(ctx,st.hx,st.hy-10,tx,ty+8,t);
  if(st.mode==='flee'&&st.stun<=0)drawPaw(env,st.hx,st.hy+4,Math.max(24,env.view.page.h-st.hy));
  blit(ctx,'heart',st.hx-11,st.hy-10,2);
  if(st.lv===0&&st.mode==='flee'&&S.cue&&S.dur-S.t<=(touch.matches?3:2)){
    const k=reduced()?.5:clamp((t%1.4-.2)/.9,0,1);
    hand(ctx,lerp(st.hx,tx,k),lerp(st.hy,ty,k)+6,2,true,false);
  }
}

function finishThief({swap,squash},st,result){
  const won=result==='win';
  st.api.stolenHeart=false;
  swap(st.cat,won?'catSad':'catHappy');
  squash(st.cat,won?-.16:.2,.5);
}

function bindThief(env,st){
  const {api}=st;
  api.press=(x,y,id)=>{
    if(st.mode!=='flee'||!st.away)return;
    const [ux,uy]=env.toUi(x,y);
    if(Math.hypot(ux-st.hx,uy-st.hy)>30)return;
    st.mode='held';st.id=id;
    env.sfx.tap();
  };
  api.move=(id,x,y)=>{
    if(st.mode!=='held'||st.id!==id||api.result)return;
    const [nx,ny]=env.toUi(x,y);
    checkHome(env,st,clamp(nx,10,env.view.page.w-10),clamp(ny,6,env.view.page.h-10));
  };
  api.lift=id=>{
    if(st.mode!=='held'||(id!==undefined&&st.id!==id))return;
    st.mode='flee';st.id=null;st.stun=.22;
    syncProgress(env,st);
  };
  api.key=k=>{
    if(k!=='space'||st.mode!=='flee'||!st.away)return;
    const [tx,ty]=env.heartAt();
    st.stun=.34;
    env.sfx.tap();
    checkHome(env,st,lerp(st.hx,tx,YANK),lerp(st.hy,ty,YANK));
    if(!api.result)syncProgress(env,st);
  };
  api.topper=t=>{if(!api.result)drawThiefUi(env,st,t);};
  api.update=dt=>{
    st.age+=dt;
    if(!env.reduced())st.cat.turn=.18*Math.sin(st.age*3);
    if(api.result)return;
    if(st.mode==='grab')stepGrab(env,st,dt);
    else if(st.mode==='flee')stepFlee(env,st,dt);
  };
  api.onTimeout=()=>{api.why=env.T.thief.late;return 'lose';};
  api.end=result=>finishThief(env,st,result);
}

export function makeThief(env,lv){
  const text=env.T.thief,step=clamp(lv,0,4);
  const api=challenge(env,text.order,'drag',text.hint,lv,7);
  Object.assign(api,{duration:SECONDS[step],goal:text.goal,yay:text.yay,stolenHeart:false});
  const st={api,lv:step,mode:'grab',away:false,id:null,grabT:0,prog:0,stun:0,age:0,hx:0,hy:0,escape:ESCAPE[step],reach:step>=2?15:19,drift:step%2?-26:26};
  st.cat=api.add('catUp',3.2,0,-3.6,4);
  st.cat.shadow={y:-5.1,r:1.2};
  bindThief(env,st);
  return api;
}
