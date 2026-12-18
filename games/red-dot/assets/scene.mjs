// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {quakes} from './world.mjs';
import {surface,oval,rect,tri,blit,ICON} from './pixel.mjs';

const TAU=Math.PI*2,PI=Math.PI,G_FALL=720,R=2,SW=60,SH=50,OX=30,OY=38,TRAIL=.18;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const ease=(k,dt)=>1-Math.exp(-k*dt);
export const CAT={o:'#20172b',fur:'#646c90',dark:'#4a5072',lite:'#8b94bb',white:'#f8f1e6',creamD:'#d9cab8',eye:'#c8ef5a',pupil:'#1b142c',shine:'#ffffff',
  nose:'#ff8fa3',ear:'#f6abbd',blush:'#ff9db4',collar:'#e8384a',collarD:'#a3203a',bell:'#ffc63f',bellD:'#d2801f'};
const WOOD={o:'#3a2418',top:'#f2c48a',mid:'#c98b4f',low:'#8f5a32'};
const THEMES={
  living:{wall:'#f7ead5',stripe:'#f2e2c8',low:'#ecd7b8',panel:'#e0c7a1',side:'#e8d5b8',ceil:'#fbf4e6'},
  books:{wall:'#eef0df',stripe:'#e6e9d3',low:'#dfe3c8',panel:'#cdd3b3',side:'#dcdcc4',ceil:'#f6f7ec'},
  night:{wall:'#e8e6f3',stripe:'#e0ddef',low:'#d9d5ea',panel:'#c6c1dc',side:'#d6d2e6',ceil:'#f2f0f8'},
  kitchen:{wall:'#fbe9d8',stripe:'#f6dcc4',low:'#f3d0b0',panel:'#e2b48a',side:'#efd6bd',ceil:'#fff5ea'},
  window:{wall:'#e4f1f3',stripe:'#d8eaee',low:'#cfe3e8',panel:'#a9cbd3',side:'#d4e6ea',ceil:'#f2fafb'},
  tree:{wall:'#f3ecf7',stripe:'#ebe1f2',low:'#e2d5ec',panel:'#c9b6da',side:'#e5dbee',ceil:'#faf6fc'},
  curtain:{wall:'#f9e6ea',stripe:'#f3d9df',low:'#edcdd5',panel:'#d7a8b4',side:'#f0d6dc',ceil:'#fdf3f5'},
  final:{wall:'#e3e1f1',stripe:'#d9d6ec',low:'#d0cce6',panel:'#b3acd6',side:'#d2cee6',ceil:'#efedf8'},
  moving:{wall:'#f4ecdf',stripe:'#ede2d0',low:'#e6d6bd',panel:'#cdb48e',side:'#e8dcc6',ceil:'#fbf6ee'},
  wax:{wall:'#e8f3f0',stripe:'#ddece8',low:'#d2e5e0',panel:'#a7c9c0',side:'#d7e8e4',ceil:'#f4faf8'},
  alert:{wall:'#f8ead9',stripe:'#f2dfc8',low:'#ebd2b4',panel:'#d4ad83',side:'#eedcc4',ceil:'#fdf5ea'},
};
const LIVE=new Set(['floor','lamp','slide','cushion','box','slip']);
const WAX={top:'#ffffff',mid:'#9fd8ec',low:'#4f9fc0',mark:'#2f86a8'};
const DOGC={o:'#3a2418',fur:'#d9955a',lite:'#f0bb80',dark:'#9a5a30',cream:'#fbe9cc',nose:'#2b1d2e',tongue:'#ff8fa3',collar:'#5cc4e6',tag:'#ffc63f'};
const PILLOW={fill:'#f58fae',lite:'#ffc4d6',dark:'#c95f86',button:'#fff2c8'};
const CARD={fill:'#d9a560',lite:'#f1c98a',dark:'#a8743a',tape:'#f3e3b8'};

const LEGS=list=>Object.fromEntries(list.flatMap(([hx,hy,fx,fy],i)=>[['l'+i+'x',hx],['l'+i+'y',hy],['f'+i+'x',fx],['f'+i+'y',fy]]));
const BASE={hux:-4,huy:-3,hurx:0,hury:0,cx:4,cy:-6,crx:0,cry:0,fluff:0,ear:0,hump:0,spike:0,tamp:.1,tf:2,tc:0};
const SIT=LEGS([[-5,-3,-4,-1],[4,-5,4,-1],[-3,-3,-2,-1],[2,-5,2,-1]]);
const POSE={
  sit:c=>({...BASE,bx:-2,by:-6-c.br*.15,brx:5.5,bry:5.5+c.br*.25,hx:3,hy:-14-c.br*.2,hurx:5,hury:3,cx:1,cy:-6,crx:2,cry:2.5,
    trx:-6,try:-2,ta:PI-.05,tc:.3,tamp:.12,tf:2.2,...SIT}),
  happy:c=>({...BASE,bx:-2,by:-6-c.hop,brx:5.5,bry:5.5,hx:3,hy:-14-c.hop,hurx:5,hury:3,cx:1,cy:-6-c.hop,crx:2,cry:2.5,
    trx:-7,try:-7-c.hop,ta:PI+1.45,tc:.16,tamp:.22,tf:5,...SIT}),
  run:c=>{
    const g=c.gait,ph=c.ph,bob=-(.5-.5*Math.cos(ph))*1.2*g,reach=Math.sin(ph)*.7*g;
    const foot=(hx,off)=>{const a=ph+off;return [hx,-4+bob,hx+4*Math.cos(a)*g,-1-2.4*Math.max(0,-Math.sin(a))*g];};
    return {...BASE,bx:0,by:-7+bob,brx:7+reach,bry:4.2,hx:8+reach*.5,hy:-11+bob*.7,huy:-6+bob,cx:5,cy:-6+bob,crx:2,cry:1.5,
      trx:-7,try:-8+bob,ta:PI+.2,tc:.06,tamp:.18+.17*g,tf:3+7*g,...LEGS([foot(-4,0),foot(6,PI),foot(-2,.55),foot(4,PI+.55)])};
  },
  crouch:c=>{const w=c.wig;return {...BASE,bx:w*.5,by:-5.2,brx:8,bry:4,hx:9,hy:-8,hux:-4+w*.5,huy:-4,cx:6,cy:-4,crx:1.5,cry:1.2,
    trx:-8+w,try:-5,ta:PI-.1,tc:.14,tamp:.3,tf:12,...LEGS([[-5+w,-3,-6+w,-1],[8,-3,8,-1],[-2+w,-3,-3+w,-1],[5,-3,5,-1]])};},
  air:c=>{
    const u=(c.rise+1)/2,m=(a,b)=>lerp(b,a,u);
    return {...BASE,bx:m(1,0),by:m(-9,-8),brx:m(9,7.5),bry:m(4.2,4.6),hx:m(10,8),hy:m(-13,-12),huy:-8,cx:m(6,5),cy:-7,crx:1.6,cry:1.3,
      trx:m(-8,-7),try:m(-10,-9),ta:m(PI+.3,PI+1.2),tc:m(.05,.1),tamp:.1,tf:3,
      ...LEGS([[m(-7,-5),m(-6,-5),m(-11,-5),m(-6,-1)],[m(7,8),m(-8,-5),m(11,8),m(-8,-1)],[m(-6,-2),m(-4,-5),m(-10,-2),m(-4,-1)],[m(8,5),m(-6,-5),m(12,5),m(-6,-1)]])};
  },
  swipe:()=>({...BASE,bx:0,by:-7,brx:7,bry:4.6,hx:4.5,hy:-12.5,huy:-6,cx:4,cy:-7,crx:2,cry:2,
    trx:-7,try:-8,ta:PI+1.1,tc:.2,tamp:.3,tf:8,...LEGS([[-5,-4,-5,-1],[4,-4,4,-1],[-2,-4,-2,-1],[7,-6,13.5,-9.5]])}),
  angry:c=>({...BASE,bx:c.vib,by:-10,brx:7,bry:5,hx:8,hy:-11,huy:-8,cx:5,cy:-9,
    trx:-8,try:-12,ta:PI+1.4,tc:.03,tamp:.06,tf:32,fluff:1,ear:1,hump:1,spike:1,...LEGS([[-5,-7,-5,-1],[7,-7,7,-1],[-2,-7,-2,-1],[4,-7,4,-1]])}),
  sleep:c=>({...BASE,bx:0,by:-4.4-c.br*.15,brx:8,bry:4.4+c.br*.3,hx:7,hy:-6.6,hux:-1,huy:-1,hurx:6.5,hury:1,cx:4,cy:-3,
    trx:-7,try:-2,ta:PI-.25,tc:.2,tamp:.05,tf:1,...LEGS([[-4,-2,-4,-1],[4,-2,4,-1],[-2,-2,-2,-1],[2,-2,2,-1]])}),
};
const POSES=Object.keys(POSE);
const KEYS=Object.keys(POSE.run({gait:0,ph:0}));
const RATE={sit:7,happy:9,run:16,crouch:24,air:20,swipe:28,angry:12,sleep:3.5};
const EYES={sit:'open',happy:'happy',run:'open',crouch:'wide',air:'wide',swipe:'wide',angry:'mad',sleep:'closed'};
const ALIAS={stand:'sit',look:'sit',jump:'air',fall:'air'};

function blend(w,c){
  const out=Object.fromEntries(KEYS.map(k=>[k,0]));
  let sum=0;
  for(const name of POSES){
    const a=w[name];
    if(a<1e-3)continue;
    const p=POSE[name](c);sum+=a;
    for(const k of KEYS)out[k]+=p[k]*a;
  }
  for(const k of KEYS)out[k]/=sum||1;
  return out;
}
function tailAim(P,phase){
  return Array.from({length:6},(_,i)=>P.ta+P.tc*i+P.tamp*Math.sin(phase-i*.8)*(.4+.12*i));
}

function head(add,det,hx,hy,{eyes='open',lx=0,ly=0,ear=0}={}){
  const tip=(x,y,fx,fy)=>[lerp(x,fx,ear),lerp(y,fy,ear)];
  for(const [ax,ay,bx,by,[tx,ty]] of [[hx-6.4,hy-.8,hx-1.2,hy-5.2,tip(hx-5.8,hy-9.6,hx-9,hy-4.4)],[hx+1.6,hy-5.3,hx+6.6,hy-1,tip(hx+5.4,hy-10,hx+9.4,hy-4.2)]]){
    const cx=tx+((ax+bx)/2-tx)*.3,cy=ty+((ay+by)/2-ty)*.3;
    add(['t',ax,ay,bx,by,cx,cy,'fur']);add(['o',cx,cy,1.05,1.05,'fur']);
    const mx=(ax+bx+tx)/3,my=(ay+by+ty)/3+.5,in_=(x,y)=>[mx+(x-mx)*.55,my+(y-my)*.55];
    add(['t',...in_(ax,ay),...in_(bx,by),...in_(tx,ty),'ear'],false);
  }
  add(['o',hx,hy,7,5.9,'dark']);
  add(['o',hx-4.6,hy+2.6,2.6,2.3,'dark']);
  add(['o',hx+4.9,hy+2.6,2.6,2.3,'fur']);
  add(['o',hx+.4,hy-.4,6.5,5.4,'fur'],false);
  add(['o',hx+.7,hy-2.4,4.6,2.7,'lite'],false);
  add(['o',hx+.9,hy+3.1,3.8,2.3,'white'],false);
  det.push(['r',hx-1.2,hy-5.6,.9,1.8,'dark'],['r',hx+.6,hy-5.8,.9,2,'dark'],['r',hx+2.4,hy-5.6,.9,1.8,'dark']);
  for(const [ex,s] of [[hx-2,.9],[hx+3.6,1]]){
    const ey=hy+.4;
    if(eyes==='open'||eyes==='wide'){
      const z=eyes==='wide'?1.18:1;
      det.push(['o',ex,ey,1.75*z*s,2.1*z,'o'],['o',ex,ey,1.3*z*s,1.65*z,'eye'],
        ['o',ex+lx*.45*s,ey+ly*.5+.15,.95*z*s,1.3*z,'pupil'],['r',ex-.9*z,ey-1.3*z,1,1,'shine'],['r',ex+.4,ey+.7,.5,.5,'shine']);
    }else if(eyes==='happy')det.push(['r',ex-1.5,ey,1,.8,'o'],['r',ex-.5,ey-.8,1,.8,'o'],['r',ex+.5,ey,1,.8,'o']);
    else if(eyes==='mad')det.push(['o',ex,ey+.5,1.7,1.4,'o'],['o',ex,ey+.6,1.25,.95,'eye'],['r',ex-.4+lx*.3,ey+.1,.9,1.1,'pupil'],
      ['r',ex-1.8,ey-1.4,3.6,.9,'o']);
    else det.push(['r',ex-1.5,ey,.8,.7,'o'],['r',ex-.7,ey+.6,1.4,.7,'o'],['r',ex+.7,ey,.8,.7,'o']);
  }
  det.push(['o',hx-4.3,hy+3,1.3,.75,'blush'],['o',hx+5.8,hy+3,1.3,.75,'blush'],['r',hx+.4,hy+1.7,1.4,.8,'nose']);
  if(eyes==='mad')det.push(['o',hx+1,hy+3.4,1.1,.9,'o'],['r',hx+.4,hy+3,.5,.6,'shine']);
  else det.push(['r',hx-.5,hy+2.8,.6,.5,'o'],['r',hx+.1,hy+3.2,.6,.5,'o'],['r',hx+.7,hy+2.7,.6,.5,'o'],['r',hx+1.3,hy+3.2,.6,.5,'o'],['r',hx+1.9,hy+2.8,.6,.5,'o']);
}

function catShapes(P,{eyes,lx=0,ly=0,blink=false,angles,claw=false}){
  const edge=[],fill=[],det=[];
  const add=(s,out=true)=>{if(out)edge.push(s);fill.push(s);};
  const leg=(i,color,paw)=>{
    const fx=P['f'+i+'x'],fy=P['f'+i+'y'];
    add(['s',P['l'+i+'x'],P['l'+i+'y'],fx,fy,2.8,color]);
    add(['o',fx+.3,fy-.1,1.6,1.15,paw]);
  };
  leg(0,'dark','creamD');leg(1,'dark','creamD');
  const r=1.55+P.fluff*.9;
  let x=P.trx,y=P.try;
  add(['o',x,y,r,r,'fur']);
  angles.forEach((a,i)=>{
    const nx=x+Math.cos(a)*1.8,ny=Math.min(-1,y+Math.sin(a)*1.8);
    add(['o',(x+nx)/2,(y+ny)/2,r,r,'fur']);add(['o',nx,ny,r*(i===5?1.1:1),r*(i===5?1.1:1),'fur']);
    x=nx;y=ny;
  });
  add(['o',x,y,r*.85,r*.85,'dark'],false);
  const {bx,by,brx,bry}=P;
  add(['o',bx,by,brx,bry,'dark']);
  add(['o',bx+.3,by-.6,brx-.5,bry-.6,'fur'],false);
  add(['o',bx+.6,by-bry*.45,brx*.6,bry*.32,'lite'],false);
  for(const [sx,sy] of [[-3,.6],[-1,.3],[1,.6]])add(['r',bx+sx,by-bry+sy,1,1.8,'dark'],false);
  if(P.crx>.4)add(['o',P.cx,P.cy,P.crx,P.cry,'white'],false);
  if(P.hurx>.4){add(['o',P.hux,P.huy,P.hurx,P.hury,'fur']);}
  if(P.hump>.05)add(['o',bx-1,by-3,4*P.hump,2.5*P.hump,'fur']);
  if(P.spike>.5)for(let i=-4;i<=3;i+=2)add(['r',bx+i,by-bry-1.5,1,1.5,'fur']);
  leg(2,'fur','white');leg(3,'fur','white');
  add(['o',P.hx+.5,P.hy+5.4,3.9,1.6,'collar']);
  add(['o',P.hx+.5,P.hy+6.1,3.5,.8,'collarD'],false);
  const shut=blink&&(eyes==='open'||eyes==='wide');
  head(add,det,P.hx+lx*.6,P.hy+ly*.7,{eyes:shut?'closed':eyes,lx,ly,ear:P.ear});
  const bx2=P.hx+1,by2=P.hy+7.1;
  det.push(['o',bx2,by2,1.4,1.4,'o'],['o',bx2,by2,1,1,'bell'],['r',bx2-.6,by2+.3,1.2,.5,'bellD'],['r',bx2-.6,by2-.7,.5,.5,'shine']);
  if(claw)det.push(['r',P.f3x+1.8,P.f3y-.8,.6,.5,'shine'],['r',P.f3x+1.8,P.f3y+.2,.6,.5,'shine']);
  return {edge,fill,det};
}

function shape(g,s,dx,dy,k){
  const color=CAT[s[s.length-1]];
  if(s[0]==='o')oval(g,s[1]*k+dx,s[2]*k+dy,s[3]*k,s[4]*k,color);
  else if(s[0]==='r')rect(g,s[1]*k+dx,s[2]*k+dy,s[3]*k,s[4]*k,color);
  else if(s[0]==='t')tri(g,s[1]*k+dx,s[2]*k+dy,s[3]*k+dx,s[4]*k+dy,s[5]*k+dx,s[6]*k+dy,color);
  else{
    const [,x0,y0,x1,y1,w]=s,n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*2));
    for(let i=0;i<=n;i++)oval(g,(x0+(x1-x0)*i/n)*k+dx,(y0+(y1-y0)*i/n)*k+dy,w/2*k,w/2*k,color);
  }
}
export function paint(g,{edge,fill,det},k){
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])for(const s of edge)shape(g,[...s.slice(0,-1),'o'],dx*k,dy*k,k);
  for(const s of fill)shape(g,s,0,0,k);
  for(const s of det)shape(g,s,0,0,k);
}

export function drawCat(g,x,y,face,name,t){
  const pose=ALIAS[name]??name,w=Object.fromEntries(POSES.map(p=>[p,p===pose?1:0]));
  const P=blend(w,{t,br:0,hop:Math.abs(Math.sin(t*8)),gait:1,ph:t*34,rise:name==='fall'?-1:1,wig:Math.sin(t*36),vib:Math.sin(t*40)*.6});
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(face<0)g.scale(-1,1);
  paint(g,catShapes(P,{eyes:EYES[pose],lx:1,ly:name==='look'?-1:0,angles:tailAim(P,t*P.tf),claw:pose==='swipe'}),1);
  g.restore();
}

function dotArt(g,t,k,size=1){
  const p=.5+.5*Math.sin(t*14);
  g.globalAlpha=.22+.16*p;oval(g,0,0,(4.5+p)*size*k,(4.5+p)*size*k,'#ff3b4e');
  g.globalAlpha=.5;oval(g,0,0,3*size*k,3*size*k,'#ff5a68');
  g.globalAlpha=1;oval(g,0,0,2*size*k,2*size*k,'#ff1f3a');
  rect(g,-k,-k,k,k,'#ffe3e6');
}
export function drawDot(g,x,y,t,size=1){
  g.save();
  g.translate(Math.round(x),Math.round(y));
  dotArt(g,t,1,size);
  g.restore();
}

export function drawShelf(g,x,y,w){
  rect(g,x-1,y-1,w+2,6,WOOD.o);
  rect(g,x,y,w,1,WOOD.top);rect(g,x,y+1,w,2,WOOD.mid);rect(g,x,y+3,w,1,WOOD.low);
  for(const bx of [x+3,x+w-7])for(let i=0;i<4;i++){rect(g,bx-1+i,y+5+i,5-i,1,WOOD.o);rect(g,bx+i,y+5+i,Math.max(1,3-i),1,WOOD.low);}
}
export function drawSlip(g,x,y,w,dir=1,t=0){
  rect(g,x-1,y-1,w+2,6,WOOD.o);
  rect(g,x,y,w,1,WAX.top);rect(g,x,y+1,w,2,WAX.mid);rect(g,x,y+3,w,1,WAX.low);
  for(const bx of [x+3,x+w-7])for(let i=0;i<4;i++){rect(g,bx-1+i,y+5+i,5-i,1,WOOD.o);rect(g,bx+i,y+5+i,Math.max(1,3-i),1,WOOD.low);}
  const gx=x+2+((t*18)%(w+20))-10;
  if(gx>x&&gx<x+w-4){rect(g,gx,y+1,3,1,'#ffffff');rect(g,gx+3,y+2,2,1,'#e8fbff');}
  rect(g,x+2,y+2,Math.min(6,w/5),1,'#d8f4fb');
  g.globalAlpha=.55;
  const step=7,shift=Math.floor((t*8)%step)*dir;
  for(let cx=x+11;cx<x+w-13;cx+=step){
    const ax=cx+shift;
    if(ax<x+10||ax>x+w-12)continue;
    rect(g,ax-dir,y+5,1,1,WAX.mark);rect(g,ax,y+6,1,1,WAX.mark);rect(g,ax-dir,y+7,1,1,WAX.mark);
  }
  g.globalAlpha=1;
}
export function drawRoomba(g,R,t,calm,now){
  const x=Math.round(R.x),d=R.dir;
  if(!calm)for(let i=1;i<=4;i++){g.globalAlpha=.5-i*.1;rect(g,x-d*(9+i*5)+((i*7)%3)-1,-2-(i&1),2,1,'#cdb9a2');rect(g,x-d*(11+i*5),-1,1,1,'#e9dccb');}
  g.globalAlpha=.2;rect(g,x-9,-1,18,1,'#2b1d2e');g.globalAlpha=1;
  rect(g,x-8,-7,16,7,'#2b1d2e');rect(g,x-9,-6,18,5,'#2b1d2e');
  rect(g,x-7,-6,14,5,'#5b6378');rect(g,x-8,-5,16,3,'#5b6378');
  rect(g,x-6,-6,12,1,'#8f97ad');rect(g,x-7,-5,4,1,'#8f97ad');
  rect(g,x-8,-3,16,1,'#3f4559');
  rect(g,x+(d>0?6:-8),-5,2,3,'#c9ccd8');
  const on=calm||Math.sin(t*7)>-.2;
  rect(g,x-1,-7,3,1,on?'#ff1f3a':'#7a2030');
  if(on){g.globalAlpha=.35;rect(g,x-2,-8,5,1,'#ff6b7a');g.globalAlpha=1;}
  if(!calm&&now-R.hitT<.5)for(const [dx,dy] of [[-11,-9],[10,-10],[0,-12]])rect(g,x+dx,dy,1,2,'#ff6f95');
}
function dogBody(g,state,t,calm,age){
  const o=DOGC.o,walk=state==='walk'&&!calm,ph=t*12,sit=state==='stun',low=state==='warn'?1:0;
  const lift=i=>walk?Math.max(0,Math.round(Math.sin(ph+i*PI)*1.5)):0;
  const wag=calm?0:Math.round(Math.sin(t*(state==='stun'?3:14))*1.5);
  for(const [lx,i] of [[-8,0],[-4,1],[4,1],[8,0]]){
    if(sit&&lx<0)continue;
    rect(g,lx-1,-6+low,4,6-low,o);rect(g,lx,-5+low-lift(i),2,5-low,i?DOGC.fur:DOGC.dark);rect(g,lx,-1,2,1,DOGC.cream);
  }
  const by=sit?-6:-9+low;
  rect(g,-11,by-5+wag,3,4,o);rect(g,-10,by-4+wag,2,3,DOGC.fur);rect(g,-10,by-4+wag,1,1,DOGC.lite);
  oval(g,0,by,10,5,o);oval(g,0,by,9,4,DOGC.fur);oval(g,1,by+2,6,2,DOGC.cream);oval(g,-2,by-2,5,1,DOGC.lite);
  oval(g,-5,by-1,3,2,DOGC.dark);
  const up=state==='bark'?-2:0,hx=sit?7:9,hy=(sit?-14:-15+low)+up;
  oval(g,hx,hy,6,5,o);oval(g,hx,hy,5,4,DOGC.fur);oval(g,hx+4,hy+2,4,3,o);oval(g,hx+4,hy+2,3,2,DOGC.cream);
  rect(g,hx+6,hy,2,2,DOGC.nose);rect(g,hx+6,hy,1,1,'#ffffff');
  const flop=state==='warn'||state==='bark'?-2:0;
  oval(g,hx-3,hy-1+flop,2,4,o);oval(g,hx-3,hy-1+flop,1,3,DOGC.dark);
  if(sit){
    const spin=calm?0:t*6;
    for(const [ex,ey] of [[hx,hy-1],[hx+3,hy-1]]){rect(g,ex-1+Math.round(Math.cos(spin)),ey-1,1,1,o);rect(g,ex,ey,1,1,o);rect(g,ex+1-Math.round(Math.cos(spin)),ey+1,1,1,o);}
  }else{
    rect(g,hx+1,hy-2,1,2,o);
    if(state==='warn')rect(g,hx+1,hy-3,1,1,o);
  }
  if(state==='bark'){rect(g,hx+3,hy+4,5,3,o);rect(g,hx+4,hy+5,3,1,DOGC.tongue);}
  else if(!sit)rect(g,hx+3,hy+4,2,1,o);
  else {rect(g,hx+3,hy+4,3,2,o);rect(g,hx+4,hy+5,2,2,DOGC.tongue);}
  rect(g,hx-2,hy+4,5,2,o);rect(g,hx-1,hy+4,3,1,DOGC.collar);rect(g,hx,hy+5,1,1,DOGC.tag);
}
export function drawDog(g,D,t,calm,now){
  const x=Math.round(D.x),age=now-D.changed,dir=D.dir;
  g.globalAlpha=.2;oval(g,x,0,12,1,'#2b1d2e');g.globalAlpha=1;
  g.save();g.translate(x,0);if(dir<0)g.scale(-1,1);
  const jit=D.state==='warn'&&!calm?Math.round(Math.sin(age*40)*.6):0;
  g.translate(jit,0);
  dogBody(g,D.state,t,calm,age);
  if(D.state==='bark'){
    g.strokeStyle='#ff6f95';g.lineWidth=1;
    for(let i=0;i<3;i++){
      const r=5+i*5+(calm?0:age*24);
      g.globalAlpha=Math.max(0,.8-i*.2-(calm?0:age*1.2));
      g.beginPath();g.arc(17,-14,r,-1,.7);g.stroke();
    }
    g.globalAlpha=1;
  }
  g.restore();
  if(D.state==='warn'){
    const pop=calm?1:Math.min(1,age*6),bob=calm?0:Math.round(Math.sin(age*14)),by=-34+bob,show=calm||Math.sin(age*18)>-.6;
    if(show){
      const w=Math.round(9*pop),h=Math.round(11*pop);
      rect(g,x-w/2-1,by-1,w+2,h+2,'#2b1d2e');rect(g,x-w/2,by,w,h,'#ffc63f');
      rect(g,x-1,by+2,2,4,'#2b1d2e');rect(g,x-1,by+7,2,2,'#2b1d2e');
      rect(g,x-1,by+h+1,3,2,'#2b1d2e');
    }
  }else if(D.state==='stun'){
    for(let i=0;i<3;i++){
      const a=(calm?0:t*4)+i*TAU/3,sx=x+dir*7+Math.cos(a)*8,sy=-25+Math.sin(a)*2.5;
      rect(g,sx-1,sy,3,1,'#ffc63f');rect(g,sx,sy-1,1,3,'#ffc63f');rect(g,sx,sy,1,1,'#ffffff');
    }
  }
}
function couch(g,p,color,dark,light){
  const {x,w,y}=p;
  rect(g,x-1,y-15,w+2,16,'#5a3340');rect(g,x,y-14,w,14,dark);rect(g,x+2,y-12,w-4,1,color);
  for(const ax of [x-6,x+w])rect(g,ax-1,y-9,8,10-y,'#5a3340'),rect(g,ax,y-8,6,9-y-1,dark),rect(g,ax,y-8,6,1,color);
  rect(g,x-1,y-1,w+2,8,'#5a3340');rect(g,x,y,w,6,color);rect(g,x,y,w,1,light);
  for(let i=1;i<3;i++)rect(g,x+Math.round(w*i/3),y+1,1,5,dark);
  rect(g,x-6,y+6,w+12,-y-8,'#5a3340');rect(g,x-5,y+7,w+10,-y-10,dark);
  for(const lx of [x-4,x+w+2])rect(g,lx,-2,2,2,'#3a2418');
}
export function drawPlat(g,p,t){
  if(p.kind==='shelf')drawShelf(g,p.x,p.y,p.w);
  else if(p.kind==='sofa')couch(g,p,'#ef8a74','#c8604f','#ffc0ac');
  else if(p.kind==='armchair')couch(g,p,'#f0c050','#c8902c','#ffe49a');
  else if(p.kind==='counter'){
    const {x,w,y}=p;
    rect(g,x-2,y-1,w+4,5,'#3a2418');rect(g,x-1,y,w+2,1,'#ffffff');rect(g,x-1,y+1,w+2,2,'#e7e3dc');
    rect(g,x,y+4,w,-y-4,'#3a2418');rect(g,x+1,y+4,w-2,-y-5,'#9fd0c8');
    for(let dx=x+Math.floor(w/2);dx<x+w;dx+=w)rect(g,dx,y+4,1,-y-5,'#3a2418');
    for(const hx of [x+Math.floor(w/4)-3,x+Math.floor(w*3/4)-3])rect(g,hx,y+8,6,1,'#3a2418');
  }
  else if(p.kind==='table'){
    rect(g,p.x-1,p.y-1,p.w+2,5,WOOD.o);rect(g,p.x,p.y,p.w,1,WOOD.top);rect(g,p.x,p.y+1,p.w,2,'#a86b3c');
    for(const lx of [p.x+3,p.x+p.w-6]){rect(g,lx-1,p.y+4,4,-p.y-4,WOOD.o);rect(g,lx,p.y+4,2,-p.y-4,WOOD.low);}
  }
}
const LAMPS=new Map();
function lampArt(w){
  let c=LAMPS.get(w);
  if(c)return c;
  const half=Math.ceil(Math.max(w*.7,w/2+6))+2;
  c=surface(half*2,28);
  const g=c.getContext('2d');
  g.translate(half,2);
  g.globalAlpha=.28;oval(g,0,16,w*.7,8,'#fff3b0');g.globalAlpha=1;
  for(let i=0;i<10;i++){const h=w/2+i*.5;rect(g,-h-1,i-1,h*2+2,2,'#3a2418');}
  for(let i=0;i<9;i++){const h=w/2+i*.5-1;rect(g,-h,i,h*2,1,i<2?'#ffe9a8':i>6?'#e39a3a':'#ffc85a');}
  oval(g,0,11,3,2,'#fff7d0');
  LAMPS.set(w,c);
  return c;
}

function rail(g,p){
  const x0=p.x-p.slide-2,x1=p.x+p.slide+p.w+2,y=p.y+6;
  rect(g,x0,y-1,x1-x0,3,'#6f5a6c');rect(g,x0,y,x1-x0,1,'#b7a3b5');
  for(const [ex,d] of [[x0,-1],[x1,1]]){
    rect(g,ex-1,y-3,3,7,'#6f5a6c');
    for(let i=0;i<3;i++)rect(g,ex+d*(3+i),y-2+i,1,5-2*i,'#6f5a6c');
  }
}
export function drawTray(g,x,y,w){
  rect(g,x-1,y-1,w+2,6,'#3a2418');
  rect(g,x,y,w,1,'#f6f1e7');rect(g,x,y+1,w,2,'#c9ccd8');rect(g,x,y+3,w,1,'#8f93a8');
  for(const hx of [x-3,x+w])rect(g,hx,y,3,3,'#3a2418'),rect(g,hx+(hx<x?1:0),y+1,2,1,'#c9ccd8');
  rect(g,x+w/2-4,y+5,8,3,'#3a2418');rect(g,x+w/2-3,y+5,6,2,'#8f93a8');
}
export function drawCushion(g,x,y,w,t,hit=9){
  const k=Math.max(0,1-hit/.45),sq=Math.sin(hit*22)*k*2.4,floor=y>-16,base=floor?-y:8;
  const top=y-2+sq,h=base+2-sq,cx=x+w/2,st=Math.max(0,sq)*.7;
  if(!floor){
    rect(g,x+3,y+12,w-6,4,WOOD.o);rect(g,x+4,y+12,w-8,1,WOOD.top);rect(g,x+4,y+13,w-8,2,WOOD.mid);
    for(const sx of [x+7,x+w-11])for(let i=0;i<3;i++)rect(g,sx+(i&1)*2,top+h+i*2-1,3,1,'#6f5a6c'),rect(g,sx+(i&1?0:2),top+h+i*2,3,1,'#b7a3b5');
  }
  const L=x-st,R2=w+st*2;
  rect(g,L-1,top+1,R2+2,h-2,'#3a2418');rect(g,L+1,top-1,R2-2,h+2,'#3a2418');rect(g,L,top,R2,h,'#3a2418');
  rect(g,L,top+1,R2,h-2,PILLOW.fill);rect(g,L+1,top,R2-2,h,PILLOW.fill);
  rect(g,L+2,top+1,R2-4,1,PILLOW.lite);rect(g,L+1,top+2,2,1,PILLOW.lite);
  rect(g,L+1,top+h-2,R2-2,1,PILLOW.dark);rect(g,L+2,top+h-1,R2-4,1,PILLOW.dark);
  for(const [tx,ty] of [[L-2,top-1],[L+R2,top-1],[L-2,top+h-1],[L+R2,top+h-1]])rect(g,tx,ty,2,2,'#3a2418'),rect(g,tx+(tx<L?1:0),ty+(ty<top?1:0),1,1,PILLOW.fill);
  for(const bx of [cx-w/4,cx+w/4]){const by=top+Math.floor(h/2);rect(g,bx-1,by,2,2,PILLOW.dark);rect(g,bx-3,by-1,1,1,PILLOW.dark);rect(g,bx+2,by-1,1,1,PILLOW.dark);rect(g,bx-1,by,1,1,PILLOW.button);}
  const bob=Math.round((Math.sin(t*5)+1)*1.5),ay=y-12-bob;
  for(const [dy,a] of [[0,1],[4,.6]]){
    g.globalAlpha=a;
    for(let i=0;i<4;i++){rect(g,cx-i-1,ay+dy+i,2+i*2,2,'#3a2418');}
    for(let i=0;i<3;i++)rect(g,cx-i,ay+dy+i+1,i*2+1,1,'#ff6f95');
  }
  g.globalAlpha=1;
}
export function drawBox(g,x,y,w){
  const h=11;
  rect(g,x-1,y-1,w+2,h+2,'#3a2418');
  rect(g,x,y,w,h,CARD.fill);rect(g,x,y,w,1,CARD.lite);rect(g,x,y+h-2,w,2,CARD.dark);
  rect(g,x+w/2-1,y,3,h,CARD.tape);rect(g,x+w/2-1,y,1,h,'#fff8e0');
  rect(g,x+3,y+4,5,1,CARD.dark);rect(g,x+w-8,y+4,5,1,CARD.dark);
  for(const fx of [x-3,x+w])tri(g,fx+(fx<x?3:0),y,fx+(fx<x?3:0),y+3,fx+(fx<x?0:3),y-2,'#3a2418');
  rect(g,x+3,y+7,3,1,CARD.dark);rect(g,x+3,y+8,1,1,CARD.dark);
}

export function itemBob(it,t){
  if(it.state!=='rest')return 0;
  return it.kind==='treat'?Math.sin(t*4):it.kind==='goal'&&it.look!=='trophy'?Math.sin(t*3)*1.5:0;
}
function itemArt(g,it,t){
  if(it.state==='broken'&&it.kind==='yarn'){
    const o='#2b1d2e',back=it.vx<0?1:-1;
    for(let i=1;i<6;i++)rect(g,back*(3+i*2),-1-(i&1),2,1,'#9b7be0');
    oval(g,0,-4,5,4,o);oval(g,0,-4,4,3,'#9b7be0');rect(g,-2,-5,4,1,'#c7b2ff');rect(g,-1,-3,3,1,'#7d5cc4');
    return;
  }
  if(it.state==='broken'){
    const c={mug:'#f6f1e7',plant:'#c96a3f',books:'#4f7fd0',vase:'#5b9bd5',clock:'#ee3b48',frame:'#d9a560',bottle:'#7fd4b8'}[it.kind];
    for(const [dx,dy] of [[-6,-1],[-3,-2],[1,-1],[4,-2],[7,-1]]){rect(g,dx-1,dy-1,3,3,'#3a2418');rect(g,dx,dy,1+(dx&1),1,c);}
    return;
  }
  const o='#2b1d2e';
  if(it.kind==='mug'){
    rect(g,3,-6,4,5,o);rect(g,4,-5,2,3,'#f6f1e7');rect(g,5,-4,1,1,o);
    rect(g,-4,-8,8,8,o);rect(g,-3,-7,6,6,'#f6f1e7');rect(g,-3,-5,6,2,'#ee3b48');rect(g,-3,-7,6,1,'#ffffff');
  }else if(it.kind==='plant'){
    oval(g,0,-11,5,4,o);oval(g,-3,-13,3,3,o);oval(g,3,-14,3,3,o);
    oval(g,0,-11,4,3,'#4fb56a');oval(g,-3,-13,2,2,'#9be084');oval(g,3,-14,2,2,'#4fb56a');
    rect(g,-5,-7,10,3,o);rect(g,-4,-6,8,1,'#e88b58');rect(g,-4,-5,8,6,o);rect(g,-3,-5,6,4,'#c96a3f');
  }else if(it.kind==='books'){
    rect(g,-6,-10,12,10,o);rect(g,-5,-3,10,2,'#4f7fd0');rect(g,-4,-6,9,2,'#ee3b48');rect(g,-5,-9,9,2,'#4fb56a');
    rect(g,-5,-9,1,2,'#fff6e2');rect(g,4,-3,1,2,'#fff6e2');
  }else if(it.kind==='vase'){
    oval(g,0,-5,4,5,o);rect(g,-2,-12,4,4,o);oval(g,0,-5,3,4,'#5b9bd5');rect(g,-1,-11,2,3,'#5b9bd5');rect(g,-2,-6,1,2,'#bde3ff');
    rect(g,-1,-15,3,3,o);rect(g,0,-14,1,1,'#ffc63f');
  }else if(it.kind==='clock'){
    rect(g,-5,-2,3,2,o);rect(g,3,-2,3,2,o);
    rect(g,0,-15,1,2,o);oval(g,-3,-12,3,2,o);oval(g,4,-12,3,2,o);
    oval(g,-3,-12,2,1,'#ffc63f');oval(g,4,-12,2,1,'#ffc63f');
    oval(g,0,-6,6,6,o);oval(g,0,-6,5,5,'#ee3b48');oval(g,0,-6,3,3,'#fff6e2');
    rect(g,0,-8,1,3,o);rect(g,0,-6,2,1,o);rect(g,-3,-9,1,1,'#ff8f98');
    if(it.state==='rest'&&Math.sin(t*2.5)>.85)rect(g,-7,-12,1,2,o),rect(g,7,-12,1,2,o);
  }else if(it.kind==='yarn'){
    rect(g,3,-1,4,1,'#9b7be0');
    oval(g,0,-5,5,5,o);oval(g,0,-5,4,4,'#9b7be0');
    rect(g,-3,-7,6,1,'#c7b2ff');rect(g,-3,-4,5,1,'#c7b2ff');rect(g,-1,-9,1,8,'#7d5cc4');rect(g,2,-8,1,6,'#7d5cc4');
    rect(g,-6,-12,1,6,'#3a2418');rect(g,-6,-12,1,1,'#ffc63f');rect(g,5,-13,1,6,'#3a2418');rect(g,5,-13,1,1,'#ffc63f');
  }else if(it.kind==='frame'){
    rect(g,1,-3,4,3,o);
    rect(g,-5,-13,10,12,o);rect(g,-4,-12,8,10,'#d9a560');rect(g,-4,-12,8,1,'#f1c98a');
    rect(g,-3,-11,6,8,'#bfe6f5');rect(g,-3,-5,6,2,'#9be084');
    oval(g,0,-7,2,2,'#646c90');rect(g,-2,-10,1,1,'#646c90');rect(g,1,-10,1,1,'#646c90');rect(g,2,-11,1,1,'#ffffff');
  }else if(it.kind==='bottle'){
    rect(g,-2,-15,4,3,o);rect(g,-1,-14,2,1,'#c98b4f');
    rect(g,-2,-12,4,4,o);rect(g,-1,-12,2,4,'#9fe0c8');
    rect(g,-4,-9,8,9,o);rect(g,-3,-8,6,7,'#7fd4b8');rect(g,-3,-5,6,2,'#fff6e2');rect(g,-2,-8,1,2,'#e8fff6');
  }else if(it.kind==='treat'){
    blit(g,'cookie',-4,-9);
    if(Math.sin(t*5)>.6)rect(g,4,-11,1,1,'#ffffff');
  }else if(it.kind==='goal'&&it.look==='trophy'){
    const glow=.25+.15*Math.sin(t*4);
    g.globalAlpha=glow;oval(g,0,-8,11,10,'#fff3a0');g.globalAlpha=1;
    rect(g,-7,-16,14,8,o);rect(g,-9,-15,3,4,o);rect(g,6,-15,3,4,o);rect(g,-2,-9,4,5,o);rect(g,-5,-5,10,5,o);
    rect(g,-6,-15,12,6,'#ffc63f');rect(g,-6,-15,12,1,'#fff09a');rect(g,-8,-14,1,2,'#ffc63f');rect(g,7,-14,1,2,'#ffc63f');
    rect(g,-1,-9,2,4,'#d2801f');rect(g,-4,-4,8,3,'#ffc63f');rect(g,-4,-2,8,1,'#d2801f');
    oval(g,0,-12,2,2,'#ff1f3a');rect(g,-1,-13,1,1,'#ffe3e6');
    if(Math.sin(t*3)>.3)rect(g,5,-18,1,3,'#ffffff'),rect(g,4,-17,3,1,'#ffffff');
  }else if(it.kind==='goal'){
    const glow=.25+.15*Math.sin(t*4);
    g.globalAlpha=glow;oval(g,0,-7,10,9,'#fff3a0');g.globalAlpha=1;
    oval(g,0,-6,6,6,o);oval(g,0,-6,5,5,'#ffc63f');oval(g,-1,-7,3,3,'#fff09a');
    for(const [dx,dy] of [[-2,-4],[2,-8],[2,-3],[-3,-8]])rect(g,dx,dy,1,1,'#b0601a');
    if(Math.sin(t*3)>.3)rect(g,6,-14,1,3,'#ffffff'),rect(g,5,-13,3,1,'#ffffff');
  }
}
export function drawItem(g,it,t){
  g.save();
  g.translate(Math.round(it.x),Math.round(it.y)+Math.round(itemBob(it,t)));
  if(it.state==='fall'||it.state==='roll')g.rotate(Math.round(it.angle/(Math.PI/2))*(Math.PI/2));
  itemArt(g,it,t);
  g.restore();
}

export function wallStrip(g,x0,y0,w,h,theme='living'){
  const T=THEMES[theme];
  rect(g,x0,y0,w,h,T.wall);
  for(let x=Math.floor(x0/12)*12;x<x0+w;x+=12)rect(g,x,y0,5,h,T.stripe);
}
export function floorStrip(g,x0,y,w,h){
  rect(g,x0,y,w,h,'#c08a58');
  for(let row=0;row*5<h;row++){
    rect(g,x0,y+row*5,w,1,'#a97543');
    for(let x=Math.floor(x0/28)*28+(row&1)*14;x<x0+w;x+=28)rect(g,x,y+row*5,1,5,'#a97543'),rect(g,x+2,y+row*5+1,6,1,'#cd9967');
  }
}

function backdrop(level,ext,y0,height){
  const T=THEMES[level.theme],w=W+2*ext,c=surface(w,height),g=c.getContext('2d');
  g.translate(ext,-y0);
  const top=level.top-34;
  wallStrip(g,-ext,y0,w,-y0,level.theme);
  rect(g,-ext,y0,w,top-y0,T.ceil);
  rect(g,-ext,top-3,w,3,'#fffaf0');rect(g,-ext,top,w,1,T.panel);
  for(const side of [-1,1]){
    const sx=side<0?-ext:W,sw=ext;
    rect(g,sx,top,sw,-top,T.side);
    if(level.theme==='books')for(let y=top+30;y<-30;y+=26){
      rect(g,side<0?-ext+6:W+12,y,ext-18,2,T.panel);
      for(let bx=0;bx<ext-22;bx+=5)rect(g,(side<0?-ext+8:W+14)+bx,y-10+((bx*7)%5),3,10-((bx*7)%5),bx%3?T.panel:T.low);
    }
    const px=side<0?-7:W;
    rect(g,px,top,7,-top,T.low);rect(g,side<0?-1:W,top,1,-top,T.panel);
  }
  rect(g,-ext,-26,w,22,T.low);
  for(let x=Math.floor(-ext/40)*40;x<W+ext;x+=40){rect(g,x+4,-22,32,1,T.panel);rect(g,x+4,-22,1,15,T.panel);rect(g,x+35,-22,1,15,T.panel);rect(g,x+4,-8,32,1,T.panel);}
  rect(g,-ext,-4,w,4,'#d9b48a');rect(g,-ext,-4,w,1,'#c79e70');
  const frame=(x,y,fw,fh,inner)=>{rect(g,x-1,y-1,fw+2,fh+2,T.panel);rect(g,x,y,fw,fh,'#f9f1e2');rect(g,x+2,y+2,fw-4,fh-4,inner);};
  if(level.theme==='living'){
    frame(14,-112,44,40,'#d4e8ee');rect(g,35,-110,2,36,'#f9f1e2');rect(g,16,-93,40,2,'#f9f1e2');
    oval(g,24,-102,4,2,'#f4f8f8');oval(g,46,-84,5,2,'#f4f8f8');
    frame(140,-150,26,20,'#e7d3c7');oval(g,153,-140,6,4,'#d9b9a7');
  }else if(level.theme==='books'){
    frame(170,-150,22,22,'#f3ecd8');oval(g,181,-139,7,7,'#e8dcc4');rect(g,180,-144,1,5,'#b7a888');rect(g,181,-139,4,1,'#b7a888');
    frame(8,-200,26,32,'#dfe8d8');rect(g,14,-186,14,12,'#cbd9c4');
  }else if(level.theme==='kitchen'){
    for(let y=-74;y<-34;y+=8)for(let x=Math.floor(-ext/8)*8+((y/8)&1)*4;x<W+ext;x+=8)rect(g,x,y,7,7,'#fff8ef'),rect(g,x,y+7,8,1,T.stripe);
    frame(14,-150,30,30,'#d4ecf2');rect(g,28,-148,2,26,'#f9f1e2');
    for(const [hx,c] of [[120,'#ee3b48'],[136,'#f0c050'],[152,'#5cc4e6']]){rect(g,hx+3,-190,1,6,T.panel);oval(g,hx+3,-180,5,4,c);rect(g,hx-2,-178,11,1,'#3a2418');}
  }else if(level.theme==='window'){
    const wx=24,wy=level.top+60,ww=152,wh=-wy-70;
    rect(g,wx-4,wy-4,ww+8,wh+8,T.panel);rect(g,wx,wy,ww,wh,'#bfe6f5');
    for(let i=0;i<6;i++)oval(g,wx+20+i*26,wy+18+(i%3)*30,8,3,'#f4fbff');
    rect(g,wx+ww/2-1,wy,3,wh,'#f9f1e2');for(let y=wy+50;y<wy+wh;y+=60)rect(g,wx,y,ww,3,'#f9f1e2');
    oval(g,wx+ww-24,wy+26,8,8,'#fff3a0');
  }else if(level.theme==='tree'){
    for(const px of [34,164]){rect(g,px-5,level.top+30,10,-level.top-30,'#3a2418');rect(g,px-4,level.top+30,8,-level.top-30,'#e7cf9f');
      for(let y=level.top+34;y<0;y+=4)rect(g,px-4,y,8,1,'#cdae78');}
    frame(80,-110,40,26,'#f3e3f7');oval(g,100,-97,6,5,'#c9b6da');
  }else if(level.theme==='curtain'){
    for(const side of [-1,1]){
      const cx=side<0?4:W-4;
      for(let i=0;i<5;i++){const fx=cx+side*(-i*7);rect(g,fx-4,level.top-6,7,-level.top+4,i%2?'#e45b78':'#f0738e');rect(g,fx-4,level.top-6,1,-level.top+4,'#c23f5e');}
    }
    rect(g,-ext,level.top-10,w,4,'#8f5a32');
    frame(70,-150,60,34,'#e6dcf2');oval(g,100,-133,10,6,'#d5c6ea');
  }else if(level.theme==='final'){
    frame(14,-140,40,30,'#c9cde6');oval(g,34,-125,6,6,'#fdf6d8');
    for(const [sx,sy] of [[146,-300],[160,-420],[30,-380],[176,-210],[22,-480],[120,-500]])rect(g,sx,sy,1,1,'#ffffff'),rect(g,sx-1,sy+1,3,1,'#fff3a0');
    frame(140,-372,44,30,'#d5dcef');oval(g,162,-357,7,7,'#ff6b7a');oval(g,162,-357,3,3,'#ff1f3a');
  }else if(level.theme==='moving'){
    frame(96,-150,34,26,'#e6dcc8');oval(g,113,-138,6,4,'#d9cbb0');
    for(const [bx,by,bw,bh] of [[-ext+6,-36,26,20],[-ext+12,-54,18,18],[W+6,-30,24,16]]){rect(g,bx-1,by-1,bw+2,bh+2,T.panel);rect(g,bx,by,bw,bh,T.low);rect(g,bx+bw/2-1,by,2,bh,'#f6efe0');}
  }else if(level.theme==='wax'){
    frame(150,-140,36,30,'#d4ecf2');rect(g,167,-138,2,26,'#f9f1e2');
    frame(10,-210,28,22,'#e3f1ee');oval(g,24,-199,5,5,'#cfe6e0');
  }else if(level.theme==='alert'){
    frame(150,-150,34,28,'#f3e3cc');for(const [px,py] of [[160,-140],[170,-134],[164,-130]])oval(g,px,py,2,2,T.panel);
    frame(14,-260,30,24,'#e7d8c4');oval(g,29,-249,6,4,'#d9b88e');
  }else{
    frame(152,-162,38,34,'#c9cde6');oval(g,180,-152,4,4,'#fdf6d8');for(const [sx,sy] of [[158,-156],[166,-140],[172,-158],[160,-134]])rect(g,sx,sy,1,1,'#ffffff');
    frame(12,-236,48,26,'#d5dcef');
    rect(g,20,-224,28,6,'#8f9cc4');rect(g,28,-228,10,4,'#8f9cc4');rect(g,33,-233,1,5,'#8f9cc4');oval(g,33,-234,2,2,'#ff6b7a');rect(g,48,-222,3,3,'#8f9cc4');
  }
  floorStrip(g,-ext,0,w,height+y0);
  if(level.theme==='living'){rect(g,72,1,84,4,'#d9b2c8');rect(g,72,1,84,1,'#e8c8da');}
  if(level.theme==='wax'){g.globalAlpha=.45;for(let x=Math.floor(-ext/30)*30;x<W+ext;x+=30){rect(g,x+4,2,12,1,'#ffffff');rect(g,x+18,4,6,1,'#ffffff');}g.globalAlpha=1;}
  if(level.theme==='alert'){rect(g,180,-5,16,5,T.panel);rect(g,181,-4,14,3,'#ecd7b8');rect(g,183,-5,10,1,'#c9a37a');}
  for(const p of level.plats){
    if(!LIVE.has(p.kind)&&!quakes(level,p))drawPlat(g,p,0);
    if(p.kind==='slide')rail(g,p);
    if(p.kind==='box')for(const bx of [p.x+5,p.x+p.w-8]){rect(g,bx-1,p.y+11,5,3,WOOD.o);rect(g,bx,p.y+11,3,2,WOOD.low);}
  }
  return c;
}

export class Scene{
  constructor(){
    this.buf=surface(8,8);this.g=this.buf.getContext('2d');
    this.s=1;this.vw=W;this.vh=200;this.camX=0;this.camY=-200;
    this.bg=null;this.bgKey='';this.trail=[];this.bits=[];this.pops=[];this.puffs=[];
    this.calm=false;this.mood='';this.rig=null;this.pool=[];this.at=0;
    this.catBuf=surface(SW*R,SH*R);
  }
  resize(cw,ch){
    const exact=Math.min(cw/150,ch/230),whole=Math.floor(exact);
    this.s=whole>=2&&whole/exact>.88?whole:exact;
    this.cw=cw;this.ch=ch;this.vw=cw/this.s;this.vh=ch/this.s;
    this.buf.width=Math.ceil(this.vw)+2;this.buf.height=Math.ceil(this.vh)+2;
    this.g=this.buf.getContext('2d');
    this.bgKey='';
  }
  span(world){return {top:world.level.top-24,bottom:34};}
  follow(world,dt,snap=false){
    const {top,bottom}=this.span(world);
    const wantY=this.vh>=bottom-top?(top+bottom)/2-this.vh/2:Math.max(top,Math.min(bottom-this.vh,world.cat.y-8-this.vh*.6));
    const wantX=this.vw>=W+16?W/2-this.vw/2:Math.max(-8,Math.min(W+8-this.vw,world.cat.x-this.vw/2));
    this.camY+=(wantY-this.camY)*(snap?1:ease(5.5,dt));
    this.camX+=(wantX-this.camX)*(snap?1:ease(4.5,dt));
  }
  toWorld(px,py){return {x:this.camX+px/this.s,y:this.camY+py/this.s};}
  toScreen(x,y){return [(x-this.camX)*this.s,(y-this.camY)*this.s];}
  spark(x,y,colors,n=8,force=1){
    for(let i=0;i<n;i++){
      const a=Math.random()*TAU,v=(30+Math.random()*60)*force;
      this.bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40*force,life:.5+Math.random()*.4,color:colors[i%colors.length]});
    }
  }
  pop(x,y,text,color){this.pops.push({x,y,text,color,life:1.1});}
  dust(x,y,force){
    if(this.calm)return;
    const n=Math.round(2+force*4);
    for(let i=0;i<n;i++){
      const side=i%2?1:-1,v=(18+Math.random()*26)*(.5+force*.6);
      this.puffs.push({x:x+side*(2+Math.random()*3),y:y-1,vx:side*v,vy:-6-Math.random()*10,r:1.4+Math.random()*1.2,life:.35+Math.random()*.2,max:.55});
    }
  }
  update(dt,world){
    for(const b of this.bits){b.vy+=260*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;}
    this.bits=this.bits.filter(b=>b.life>0);
    for(const p of this.puffs){const k=ease(5,dt);p.vx-=p.vx*k;p.vy-=p.vy*k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
    this.puffs=this.puffs.filter(p=>p.life>0);
    for(const p of this.pops){p.life-=dt;p.y-=18*dt;}
    this.pops=this.pops.filter(p=>p.life>0);
    const L=world.laser;
    for(const p of this.trail)p.life-=dt;
    if(L.on){
      const last=this.trail[this.trail.length-1];
      if(last){
        const d=Math.hypot(L.x-last.x,L.y-last.y),n=Math.min(10,Math.floor(d/2.5));
        for(let i=1;i<n;i++)this.trail.push({x:lerp(last.x,L.x,i/n),y:lerp(last.y,L.y,i/n),life:TRAIL-(n-i)/n*dt});
      }
      this.trail.push({x:L.x,y:L.y,life:TRAIL});
    }
    this.trail=this.trail.filter(p=>p.life>0).slice(-48);
    if(!this.calm)for(const it of world.items)if(it.kind==='frame'&&it.state==='fall'&&Math.random()<dt*24)
      this.bits.push({x:it.x+(Math.random()*2-1)*5,y:it.y-6+(Math.random()*2-1)*5,vx:(Math.random()*2-1)*20,vy:-20-Math.random()*20,life:.35+Math.random()*.2,color:Math.random()<.5?'#ffffff':'#fff09a'});
    this.animate(dt,world);
  }
  rigPose(world,idle){
    const name=this.catPose(world,0,{mood:this.mood});
    return name==='stand'?(idle<.45?'run':'sit'):ALIAS[name]??name;
  }
  rigFor(world){
    if(this.rig?.world===world)return this.rig;
    const c=world.cat,pose=this.rigPose(world,1);
    this.rig={world,pose,w:Object.fromEntries(POSES.map(p=>[p,p===pose?1:0])),clock:0,idle:1,ph:0,gait:0,rise:1,tph:0,wph:0,vph:0,
      sx:1,sy:1,vsx:0,vsy:0,tilt:0,lx:.6,ly:0,air:c.air,face:c.face,land:0,vy:0,ang:null,P:null,emote:'',pop:1,vpop:0};
    return this.rig;
  }
  animate(dt,world){
    const r=this.rigFor(world),c=world.cat,calm=this.calm,L=world.laser;
    r.clock+=dt;
    r.idle=c.air||c.run?0:r.idle+dt;
    r.pose=this.rigPose(world,r.idle);
    const k=ease(RATE[r.pose],dt);
    for(const p of POSES)r.w[p]+=((p===r.pose?1:0)-r.w[p])*k;
    const speed=c.air?0:Math.abs(c.vx);
    if(!calm){r.ph+=speed*dt*TAU/16;r.wph+=36*dt;r.vph+=40*dt;}
    r.gait+=(clamp(speed/50,0,1)-r.gait)*ease(10,dt);
    if(c.air){r.rise=clamp(-c.vy/260,-1,1);r.vy=c.vy;}
    const P=r.P=blend(r.w,{t:r.clock,br:calm?0:Math.sin(r.clock*1.8),hop:calm?0:Math.abs(Math.sin(r.clock*8)),gait:r.gait,ph:r.ph,rise:r.rise,wig:calm?0:Math.sin(r.wph),vib:calm?0:Math.sin(r.vph)*.6});
    if(!calm)r.tph+=P.tf*dt;
    const aim=tailAim(calm?{...P,tamp:0}:P,r.tph);
    if(!r.ang)r.ang=aim;
    else r.ang=r.ang.map((a,i)=>a+(aim[i]-a)*ease(20-i*2.4,dt));
    let lx=r.pose==='sleep'?0:.5,ly=0;
    if(L.on){
      const dx=(L.x-(c.x+c.face*P.hx))*c.face,dy=L.y-(c.y+P.hy);
      lx=clamp(dx/22,-1,1);ly=clamp(dy/22,-1,1);
    }
    r.lx+=(lx-r.lx)*ease(12,dt);r.ly+=(ly-r.ly)*ease(12,dt);
    const tilt=calm?0:c.air?clamp(c.vy/560,-.42,.42):.04*r.gait;
    r.tilt+=(tilt-r.tilt)*ease(c.air?9:12,dt);
    const st=c.air?clamp(Math.abs(c.vy)/420,0,1)*.14:0;
    const ty=1+st-.12*r.w.crouch,tx=1-st*.7+.1*r.w.crouch;
    if(!calm){
      if(c.land>r.land+1e-6){const hit=clamp(r.vy/380,.35,1);r.vsy-=3.2*hit;r.vsx+=2.4*hit;this.dust(c.x,c.y,hit);}
      if(!r.air&&c.air){const boing=c.jump?.from?.kind==='cushion'&&!c.jump.pounce;r.vsy+=boing?4.4:2.6;r.vsx-=boing?2.6:1.4;this.dust(c.x,c.y,boing?.6:.3);}
      if(r.face!==c.face&&!c.air)r.vsx-=3.5;
    }
    r.land=c.land;r.air=c.air;r.face=c.face;
    const n=Math.max(1,Math.ceil(dt*240)),h=dt/n,K=calm?300:420,D=calm?2*Math.sqrt(300):13;
    for(let i=0;i<n;i++){
      r.vsx+=((tx-r.sx)*K-r.vsx*D)*h;r.sx+=r.vsx*h;
      r.vsy+=((ty-r.sy)*K-r.vsy*D)*h;r.sy+=r.vsy*h;
      r.vpop+=((1-r.pop)*260-r.vpop*(calm?32:11))*h;r.pop+=r.vpop*h;
    }
    const emote=this.emoteOf(world);
    if(emote!==r.emote){r.emote=emote;if(emote&&!calm){r.pop=.2;r.vpop=0;}}
  }
  background(world){
    const ext=Math.ceil(Math.max(0,(this.vw-W)/2))+8;
    const {top,bottom}=this.span(world),mid=(top+bottom)/2;
    const y0=Math.floor(Math.min(top-20,mid-this.vh/2-4)),y1=Math.ceil(Math.max(bottom+6,mid+this.vh/2+4));
    const key=world.level.code+'|'+ext+'|'+y0+'|'+y1;
    if(key!==this.bgKey){this.bg=backdrop(world.level,ext,y0,y1-y0);this.bgKey=key;this.bgAt=[-ext,y0];}
    return this.bg;
  }
  catPose(world,t,{mood}={}){
    const c=world.cat;
    if(c.air)return c.vy<0?'jump':'fall';
    if(c.crouch>0)return 'crouch';
    if(c.swipe>0)return 'swipe';
    if(c.run)return 'run';
    if(world.status==='won'||c.happy>0||mood==='happy')return 'happy';
    const m=world.mood;
    if(world.status==='lost'||m==='far'||m==='angry')return 'angry';
    if(m==='bored')return 'sleep';
    if(m==='confused')return 'look';
    if(m==='wait')return world.touched?'look':'sleep';
    return 'stand';
  }
  emoteOf(world){
    const name=this.catPose(world,0,{mood:this.mood}),c=world.cat;
    return world.status==='won'?'heart':name==='angry'?'anger':name==='sleep'&&(world.touched||world.mood==='bored')?'zz':name==='look'&&world.mood==='confused'?'ask':c.happy>0?'heart':'';
  }
  stamp(ctx,art,x,y,{w,h,ox,oy,k=1,rot=0,scale=1,pivot=0,alpha=1}){
    let c=this.pool[this.at++];
    if(!c){c=surface(8,8);this.pool.push(c);}
    const cw=w*k,ch=h*k;
    if(c.width<cw||c.height<ch){c.width=Math.max(c.width,cw);c.height=Math.max(c.height,ch);}
    const g=c.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=false;
    g.clearRect(0,0,cw,ch);
    g.translate(ox*k,oy*k);
    art(g);
    ctx.save();
    ctx.translate(x,y+pivot);
    if(rot)ctx.rotate(rot);
    if(scale!==1)ctx.scale(scale,scale);
    ctx.globalAlpha=alpha;
    ctx.drawImage(c,0,0,cw,ch,-ox,-oy-pivot,w,h);
    ctx.restore();
  }
  lamp(ctx,p,top){
    const cx=p.base+p.w/2,lx=p.x+p.w/2,art=lampArt(p.w);
    ctx.globalAlpha=.8;ctx.strokeStyle='#6f5a6c';ctx.lineWidth=1;ctx.setLineDash([1,1]);
    ctx.beginPath();ctx.moveTo(cx+.5,top);ctx.lineTo(lx+.5,p.y-1);ctx.stroke();
    ctx.setLineDash([]);ctx.globalAlpha=1;
    ctx.fillStyle='#6f5a6c';ctx.fillRect(Math.round(cx-3),top,7,3);
    ctx.drawImage(art,lx-art.width/2,p.y-2);
  }
  box(ctx,p,now,calm,t=0){
    const age=now-p.changed,art=p.kind==='box'?drawBox:p.kind==='slip'?(g,x,y,w)=>drawSlip(g,x,y,w,p.dir??1,t):drawShelf;
    if(p.state==='rest'){
      const pop=calm||age>.3?1:clamp(age/.3,0,1);
      if(pop<1)this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),p.x+p.w/2,p.y+11,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,scale:.4+.6*pop+Math.sin(pop*PI)*.15});
      else art(ctx,p.x,p.y,p.w);
    }else if(p.state==='shake'){
      const k=clamp(age/p.shakeFor,0,1),j=calm?0:Math.round(Math.sin(age*(30+40*k))*(.6+1.4*k));
      this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),p.x+p.w/2+j,p.y+11,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,rot:calm?0:Math.sin(age*25)*.05*k});
    }else if(!calm&&age<.6){
      this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),p.x+p.w/2,p.y+11+.5*G_FALL*age*age,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,rot:age*3,alpha:1-age/.6,pivot:-5});
    }
  }
  drawCatRig(ctx,world){
    const r=this.rigFor(world),c=world.cat;
    if(!r.P)this.animate(0,world);
    let eyes='open',most=-1;
    for(const p of POSES)if(r.w[p]>most){most=r.w[p];eyes=EYES[p];}
    const g=this.catBuf.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
    g.clearRect(0,0,this.catBuf.width,this.catBuf.height);
    g.translate(OX*R,OY*R);
    paint(g,catShapes(r.P,{eyes,lx:r.lx,ly:r.ly,blink:!this.calm&&r.clock%3.6<.11,angles:r.ang,claw:r.w.swipe>.5}),R);
    ctx.save();
    ctx.translate(c.x,c.y-6);
    ctx.rotate(c.face*r.tilt);
    ctx.translate(0,6);
    ctx.scale(c.face*r.sx,r.sy);
    ctx.drawImage(this.catBuf,-OX,-OY,SW,SH);
    ctx.restore();
  }
  draw(ctx,world,t,{calm=false,hints=true,mood,touchOrigin=null}={}){
    this.calm=calm;this.mood=mood;this.at=0;
    const g=this.g,ox=Math.floor(this.camX),oy=Math.floor(this.camY),s=this.s;
    g.setTransform(1,0,0,1,0,0);
    g.imageSmoothingEnabled=false;
    const bg=this.background(world);
    g.fillStyle=THEMES[world.level.theme].ceil;g.fillRect(0,0,this.buf.width,this.buf.height);
    g.drawImage(bg,this.bgAt[0]-ox,this.bgAt[1]-oy);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(this.buf,-(this.camX-ox)*s,-(this.camY-oy)*s,this.buf.width*s,this.buf.height*s);
    ctx.setTransform(s,0,0,s,-this.camX*s,-this.camY*s);
    const cat=world.cat,ft=calm?0:t,top=world.level.top-34;
    for(const p of world.plats){
      if(p.kind==='lamp')this.lamp(ctx,p,top);
      else if(p.kind==='slide')drawTray(ctx,p.x,p.y,p.w);
      else if(p.kind==='cushion')drawCushion(ctx,p.x,p.y,p.w,ft,calm?9:world.time-p.hitT);
      else if(p.kind==='box'||p.kind==='slip'||quakes(world.level,p))this.box(ctx,p,world.time,calm,ft);
    }
    if(world.roomba)drawRoomba(ctx,world.roomba,ft,calm,world.time);
    if(world.dog)drawDog(ctx,world.dog,ft,calm,world.time);
    if(hints&&!cat.air&&world.status==='play'){
      ctx.globalAlpha=calm?.7:.45+.35*Math.sin(t*5);
      ctx.fillStyle='#fffbd0';
      const shift=calm?0:(t*10)%6;
      for(const q of world.reachableFrom(cat.plat)){
        if(q.kind==='floor'||q.y>=cat.plat.y)continue;
        const end=q.x+q.w-1;
        for(let x=q.x+shift-6;x<end;x+=6){
          const a=Math.max(x,q.x),b=Math.min(x+3,end);
          if(b>a)ctx.fillRect(a,q.y-2,b-a,1);
        }
      }
      ctx.globalAlpha=1;
    }
    for(const it of world.items)if(it.state!=='gone')
      this.stamp(ctx,g=>itemArt(g,it,ft),it.x,it.y+itemBob(it,ft),{w:32,h:34,ox:16,oy:26,rot:it.state==='fall'||it.state==='roll'?it.angle:0,pivot:-5});
    for(const p of this.puffs){
      const q=p.life/p.max,rad=p.r*(1.8-q*.8);
      this.stamp(ctx,g=>oval(g,0,0,rad*R,rad*R*.75,'#fff4e2'),p.x,p.y,{w:12,h:10,ox:6,oy:5,k:R,alpha:Math.min(1,q*1.6)*.7});
    }
    this.drawCatRig(ctx,world);
    const r=this.rig;
    if(r.emote){
      const icon=ICON[r.emote];
      this.stamp(ctx,g=>{
        rect(g,-7,-6,14,12,CAT.o);rect(g,-6,-5,12,10,'#ffffff');rect(g,-1,6,3,2,CAT.o);rect(g,0,5,1,2,'#ffffff');
        g.drawImage(icon,Math.round(-icon.width/2),Math.round(-icon.height/2));
      },cat.x+cat.face*2,cat.y-34+(calm?0:Math.sin(t*6)),{w:20,h:20,ox:10,oy:9,scale:Math.max(0,r.pop),pivot:8});
    }
    for(const b of this.bits){ctx.globalAlpha=Math.min(1,b.life*2);ctx.fillStyle=b.color;ctx.fillRect(b.x,b.y,2,2);}
    ctx.globalAlpha=1;
    const L=world.laser;
    if(L.on){
      const from=touchOrigin??{x:this.camX+this.vw+16,y:this.camY+this.vh+16};
      ctx.globalAlpha=touchOrigin?.22:.13;ctx.strokeStyle='#ff3b4e';ctx.lineWidth=1;ctx.setLineDash([1,1]);
      ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(L.x,L.y);ctx.stroke();
      ctx.setLineDash([]);
      if(touchOrigin){
        ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(from.x,from.y,9,0,TAU);ctx.stroke();
        ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(from.x,from.y,11,0,TAU);ctx.stroke();
      }
      ctx.fillStyle='#ff3b4e';
      for(const p of this.trail){
        const q=Math.max(0,p.life/TRAIL),z=.6+q*1.6;
        ctx.globalAlpha=.45*q;ctx.fillRect(p.x-z/2,p.y-z/2,z,z);
      }
      ctx.globalAlpha=1;
      this.stamp(ctx,g=>dotArt(g,ft,R),L.x,L.y,{w:26,h:26,ox:13,oy:13,k:R});
    }
    ctx.globalAlpha=1;
    ctx.setTransform(1,0,0,1,0,0);
  }
}
