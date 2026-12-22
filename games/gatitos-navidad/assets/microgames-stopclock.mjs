import {clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

const COOLDOWN=.8,FLIGHT=.28,BEHIND=16,KEY_REACH=14;

function toField({view},x,y){
  return [(x*view.u-view.playX)/view.playUnit,(view.playY-y*view.u)/view.playUnit];
}

function segmentGap(ax,ay,bx,by,px,py){
  const dx=bx-ax,dy=by-ay,long=dx*dx+dy*dy;
  const k=long?clamp(((px-ax)*dx+(py-ay)*dy)/long,0,1):0;
  return Math.hypot(ax+dx*k-px,ay+dy*k-py);
}

function restSpot({view,sparkAt}){
  const {page,side}=view;
  return {x:sparkAt(1)[0]+BEHIND,y:Math.round(side?page.h-30:page.h*.56)};
}

function reload(env,ball){
  Object.assign(ball,restSpot(env),{mode:'rest',id:null});
}

function splash(env,st){
  const {sparkAt,sparks,sfx,say,sense}=env,{api,ball}=st;
  const [x,y]=toField(env,...sparkAt());
  sparks(x,y,12,['#ffffff','#eef4f7','#bcd3e6']);
  sense.buzz(25);
  ball.mode='wait';ball.wait=.55;ball.fresh=true;
  st.hits++;
  if(st.hits>=st.need){api.result='win';return;}
  api.frozen=.75;
  sfx.one();
  say(0,1.5,env.T.stopclock.again);
}

function flyBall(env,st,dt){
  const {ball}=st,[tx,ty]=env.sparkAt(),before=ball.y;
  ball.y-=(ball.base-ty)/FLIGHT*dt;
  if(before>=ty&&ball.y<ty&&Math.abs(ball.x-tx)<KEY_REACH)splash(env,st);
  else if(ball.y<-14)ball.mode='wait';
}

function stepBall(env,st,dt){
  const {ball}=st,{keys,view,sparkAt}=env,spot=restSpot(env);
  ball.wait=Math.max(0,ball.wait-dt);
  if(ball.mode==='fly')flyBall(env,st,dt);
  else if(ball.mode==='wait'&&!ball.wait){
    const x=ball.x;
    reload(env,ball);
    if(!ball.fresh)ball.x=x;
    ball.fresh=false;
  }else if(ball.mode==='rest'){
    const want=(keys.right?1:0)-(keys.left?1:0);
    if(want)ball.x=clamp(ball.x+want*150*dt,sparkAt(0)[0],Math.min(spot.x,view.page.w-8));
    ball.y=Math.min(spot.y,ball.y+700*dt);
    ball.base=ball.y;
  }
}

function drawAim({ctx,C,trail,hand,reduced,S,touch},st,tip,t){
  const {ball,lv}=st,[tx,ty]=tip,r=11+(reduced()?0:Math.round(1.5*Math.sin(t*8)));
  for(const [color,grow] of [[C.ink,1],[C.goldL,0]]){
    ctx.fillStyle=color;
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      const x=Math.round(tx+sx*r),y=Math.round(ty+sy*r);
      ctx.fillRect(Math.min(x,x-sx*6)-grow,y-1-grow,6+2*grow,2+2*grow);
      ctx.fillRect(x-1-grow,Math.min(y,y-sy*6)-grow,2+2*grow,6+2*grow);
    }
  }
  if(ball.mode!=='rest')return;
  if(lv<2)trail(ctx,ball.x,ball.y-14,tx,ty+15,t);
  if(!S.cue||S.dur-S.t>(touch.matches?3:2))return;
  const k=reduced()?.5:clamp((t%1.5-.3)/.9,0,1);
  hand(ctx,lerp(ball.x,tx,k),lerp(ball.y,ty,k)+6,2,true,false);
}

export function makeStopclock(env,lv){
  const {ctx,view,sparkAt,sfx,reduced,swap,squash,blit}=env,text=env.T.stopclock;
  const api=challenge(env,text.order,'stopclock',text.hint,lv,7);
  api.duration=Math.max(5.5,7-.25*lv);
  api.goal=text.goal;
  api.yay=text.yay;
  api.frozen=0;
  const ball={x:0,y:0,base:0,mode:'rest',id:null,wait:0,fresh:false};
  const st={api,lv,ball,hits:0,need:lv<2?1:2},reach=lv?16:20;
  const cat=api.add('catHat',4,-1.2,-3.9,3),pile=api.add('snow',3,0,0,4);
  cat.shadow={y:-5.9,r:1.5};
  pile.shadow={y:0,r:1.3};
  reload(env,ball);
  ball.base=ball.y;
  const units=(x,y)=>env.toUi(x,y);
  const follow=(x,y)=>{
    const [nx,ny]=units(x,y),[tx,ty]=sparkAt();
    const gap=segmentGap(ball.x,ball.y,nx,ny,tx,ty);
    ball.x=nx;ball.y=ny;
    if(gap<reach)splash(env,st);
  };
  api.press=(x,y,id)=>{
    const [ux,uy]=units(x,y);
    if(ball.mode!=='rest'||Math.hypot(ux-ball.x,uy-ball.y)>26)return;
    ball.mode='held';ball.id=id;
    sfx.tap();
  };
  api.move=(id,x,y)=>{if(ball.mode==='held'&&ball.id===id&&!api.result)follow(x,y);};
  api.lift=id=>{if(ball.mode==='held'&&(id===undefined||ball.id===id))ball.mode='rest';};
  api.key=k=>{
    if(k!=='space'||ball.mode!=='rest'||ball.wait)return;
    ball.mode='fly';ball.wait=COOLDOWN;
    sfx.swipe();
  };
  api.topper=t=>{
    if(api.result)return;
    if(!api.frozen)drawAim(env,st,sparkAt(),t);
    if(ball.mode!=='wait')blit(ctx,'snowball',ball.x-13,ball.y-13,2);
  };
  api.update=dt=>{
    st.age=(st.age||0)+dt;
    api.frozen=Math.max(0,api.frozen-dt);
    api.cold=api.frozen>0||api.result==='win';
    const spot=restSpot(env),[px,py]=toField(env,spot.x,spot.y+13);
    pile.position.set(Math.min(px,toField(env,view.page.w,0)[0]-1.1),py-.35);
    pile.shadow.y=py-1.3;
    if(!reduced()){
      cat.turn=.25*Math.sin(st.age*3);
      cat.position.y=-3.9+(api.cold?Math.abs(Math.sin(st.age*9))*.35:0);
    }
    if(api.result)return;
    swap(cat,api.cold?'catHatHappy':'catHat');
    stepBall(env,st,dt);
  };
  api.onTimeout=()=>{api.why=text.late;return 'lose';};
  api.end=r=>{
    swap(cat,r==='win'?'catHatHappy':'catHatSad');
    squash(cat,r==='win'?.2:-.16,.6);
  };
  api.update(0);
  return api;
}
