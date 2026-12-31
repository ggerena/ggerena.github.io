// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';
import {FUR,paintShapes,eyeShapes} from './shapes.mjs';
import {wearBack,wearNeck,wearTop,WEAR_COLORS} from './outfit.mjs';
import {POSES,EYES,ALIAS,blend,tailAim} from './cat-pose.mjs';
import {lerp} from './util.mjs';

export const CAT={...FUR,fur:'#646c90',dark:'#4a5072',lite:'#8b94bb',...WEAR_COLORS};

function catEars(add,hx,hy,ear,turn){
  const tip=(x,y,fx,fy)=>[lerp(x,fx,ear)+turn*2.6,lerp(y,fy,ear)];
  const pairs=[
    [hx-6.4,hy-.8,hx-1.2,hy-5.2,tip(hx-5.8,hy-9.6,hx-9,hy-4.4)],
    [hx+1.6,hy-5.3,hx+6.6,hy-1,tip(hx+5.4,hy-10,hx+9.4,hy-4.2)],
  ];
  for(const [ax,ay,bx,by,[tx,ty]] of pairs){
    const cx=tx+((ax+bx)/2-tx)*.3,cy=ty+((ay+by)/2-ty)*.3;
    add(['t',ax,ay,bx,by,cx,cy,'fur']);add(['o',cx,cy,1.05,1.05,'fur']);
    const mx=(ax+bx+tx)/3,my=(ay+by+ty)/3+.5,in_=(x,y)=>[mx+(x-mx)*.55,my+(y-my)*.55];
    add(['t',...in_(ax,ay),...in_(bx,by),...in_(tx,ty),'ear'],false);
  }
}

function head(add,det,hx,hy,{eyes='open',lx=0,ly=0,ear=0,turn=0}={}){
  catEars(add,hx,hy,ear,turn);
  add(['o',hx,hy,7,5.9,'dark']);
  add(['o',hx-4.6,hy+2.6,2.6,2.3,'dark']);
  add(['o',hx+4.9,hy+2.6,2.6,2.3,'fur']);
  add(['o',hx+.4,hy-.4,6.5,5.4,'fur'],false);
  add(['o',hx+.7,hy-2.4,4.6,2.7,'lite'],false);
  add(['o',hx+.9,hy+3.1,3.8,2.3,'white'],false);
  det.push(['r',hx-1.2,hy-5.6,.9,1.8,'dark'],['r',hx+.6,hy-5.8,.9,2,'dark'],['r',hx+2.4,hy-5.6,.9,1.8,'dark']);
  for(const [ex,s] of [[hx-2,.9],[hx+3.6,1]])eyeShapes(det,ex,hy+.4,s,eyes,lx,ly);
  det.push(['o',hx-4.3,hy+3,1.3,.75,'blush'],['o',hx+5.8,hy+3,1.3,.75,'blush'],['r',hx+.4,hy+1.7,1.4,.8,'nose']);
  if(eyes==='mad')det.push(['o',hx+1,hy+3.4,1.1,.9,'o'],['r',hx+.4,hy+3,.5,.6,'shine']);
  else det.push(['r',hx-.5,hy+2.8,.6,.5,'o'],['r',hx+.1,hy+3.2,.6,.5,'o'],['r',hx+.7,hy+2.7,.6,.5,'o'],['r',hx+1.3,hy+3.2,.6,.5,'o'],['r',hx+1.9,hy+2.8,.6,.5,'o']);
}

function catTail(add,P,angles){
  const r=1.55+P.fluff*.9;
  let x=P.trx,y=P.try;
  add(['o',x,y,r,r,'fur']);
  angles.forEach((a,i)=>{
    const nx=x+Math.cos(a)*1.8,ny=Math.min(-1,y+Math.sin(a)*1.8);
    add(['o',(x+nx)/2,(y+ny)/2,r,r,'fur']);add(['o',nx,ny,r*(i===5?1.1:1),r*(i===5?1.1:1),'fur']);
    x=nx;y=ny;
  });
  add(['o',x,y,r*.85,r*.85,'dark'],false);
}

function catTorso(add,P){
  const {bx,by,brx,bry}=P;
  add(['o',bx,by,brx,bry,'dark']);
  add(['o',bx+.3,by-.6,brx-.5,bry-.6,'fur'],false);
  add(['o',bx+.6,by-bry*.45,brx*.6,bry*.32,'lite'],false);
  for(const [sx,sy] of [[-3,.6],[-1,.3],[1,.6]])add(['r',bx+sx,by-bry+sy,1,1.8,'dark'],false);
  if(P.crx>.4)add(['o',P.cx,P.cy,P.crx,P.cry,'white'],false);
  if(P.hurx>.4)add(['o',P.hux,P.huy,P.hurx,P.hury,'fur']);
  if(P.hump>.05)add(['o',bx-1,by-3,4*P.hump,2.5*P.hump,'fur']);
  if(P.spike>.5)for(let i=-4;i<=3;i+=2)add(['r',bx+i,by-bry-1.5,1,1.5,'fur']);
}

function collar(add,P){
  add(['o',P.hx+.5,P.hy+5.4,3.9,1.6,'collar']);
  add(['o',P.hx+.5,P.hy+6.1,3.5,.8,'collarD'],false);
}

export function catShapes(P,{eyes,lx=0,ly=0,blink=false,angles,claw=false,wear=null}){
  const edge=[],fill=[],det=[];
  const add=(s,out=true)=>{if(out)edge.push(s);fill.push(s);};
  const leg=(i,color,paw)=>{
    const fx=P['f'+i+'x'],fy=P['f'+i+'y'];
    add(['s',P['l'+i+'x'],P['l'+i+'y'],fx,fy,2.8,color]);
    add(['o',fx+.3,fy-.1,1.6,1.15,paw]);
  };
  leg(0,'dark','creamD');leg(1,'dark','creamD');
  catTail(add,P,angles);
  wearBack(add,P,wear);
  catTorso(add,P);
  leg(2,'fur','white');leg(3,'fur','white');
  if(!wearNeck(add,det,P,wear))collar(add,P);
  const shut=blink&&(eyes==='open'||eyes==='wide'),hx=P.hx+lx*.6,hy=P.hy+ly*.7;
  head(add,det,hx,hy,{eyes:shut?'closed':eyes,lx,ly,ear:P.ear,turn:P.turn});
  wearTop(add,det,hx,hy,wear);
  const bx2=P.hx+1,by2=P.hy+7.1;
  det.push(['o',bx2,by2,1.4,1.4,'o'],['o',bx2,by2,1,1,'bell'],['r',bx2-.6,by2+.3,1.2,.5,'bellD'],['r',bx2-.6,by2-.7,.5,.5,'shine']);
  if(claw)det.push(['r',P.f3x+1.8,P.f3y-.8,.6,.5,'shine'],['r',P.f3x+1.8,P.f3y+.2,.6,.5,'shine']);
  return {edge,fill,det};
}

export const paint=(g,shapes,k)=>paintShapes(g,shapes,k,CAT);

export function drawCat(g,x,y,face,name,t,k=1,wear=null){
  const pose=ALIAS[name]??name,w=Object.fromEntries(POSES.map(p=>[p,p===pose?1:0]));
  const P=blend(w,{t,br:0,hop:Math.abs(Math.sin(t*8)),gait:1,ph:t*34,rise:name==='fall'?-1:1,wig:Math.sin(t*36),vib:Math.sin(t*40)*.6});
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(face<0)g.scale(-1,1);
  paint(g,catShapes(P,{eyes:EYES[pose],lx:1,ly:name==='look'?-1:0,angles:tailAim(P,t*P.tf),claw:pose==='swipe',wear}),k);
  g.restore();
}

export function dotArt(g,t,k,size=1){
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
