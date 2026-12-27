// © Gery Gerena — https://ggerena.cl
import {oval} from './pixel.mjs';
import {FUR,paintShapes,sketch,eyeShapes} from './shapes.mjs';

const BIRD={...FUR,fur:'#4f8fd8',dark:'#2f5f9f',lite:'#8fc4f5',eye:'#ffd978',beak:'#ffae42',beakD:'#d9772b',leg:'#d9772b'};
const DOG={...FUR,fur:'#dd9258',dark:'#a85f3d',lite:'#f7c088',eye:'#e9b45c',nose:'#2b1d2e',tongue:'#ff8298'};
const MOUSE={...FUR,fur:'#b3b0c6',dark:'#827e9c',lite:'#d9d6e6',eye:'#5a4a66'};

function crown({add,det},x,y){
  add(['r',x-4,y-2,8,2.5,'bell']);
  for(const dx of [-3,0,3])add(['t',x+dx-1.5,y-1.5,x+dx+1.5,y-1.5,x+dx,y-5.2,'bell']);
  add(['r',x-4,y-.4,8,.9,'bellD'],false);
  det.push(['o',x,y-1.2,.9,.8,'collar'],['r',x-3,y-1.5,.8,.8,'shine'],['r',x+2.4,y-1.5,.8,.8,'shine']);
}

function birdWing(add,flap,flying){
  if(!flying){
    add(['o',-4,-6.8,4.4,3.3,'dark']);add(['o',-6.6,-5.2,2.6,1.7,'dark']);
    add(['o',-3.6,-7.7,3.4,1.8,'lite'],false);
    for(const [x,y] of [[-6.6,-5.4],[-4.3,-4.8]])add(['r',x,y,2,.6,'fur'],false);
    return;
  }
  const tipY=-9-flap*9;
  add(['t',.6,-8.6,-6.4,-7,-8,tipY,'dark']);add(['t',-1,-8,-6.6,-6.4,-11.6,tipY+flap*3+1,'dark']);
  add(['o',-3,-8,3.4,2.2,'dark']);
  add(['t',-.6,-8.8,-4.6,-7.8,-7,tipY+flap*2.6,'lite'],false);
}

export function birdShapes(it,t){
  const s=sketch(),{add,det}=s,flying=it.state==='fly'||it.state==='flit';
  const flap=flying?Math.sin((it.flyT??0)*46):0,tilt=t?Math.round(Math.sin(t*1.7)*2)/4:0,hx=2.4,hy=-12.6+tilt;
  add(['t',-5,-8,-6,-3.4,-13,-8.8,'dark']);add(['t',-5,-7,-5,-3,-12.4,-5,'fur']);
  if(!flying)for(const x of [-1.6,2]){add(['r',x,-2.6,1,2,'leg']);add(['o',x+1,-.6,1.6,.7,'beak']);}
  add(['o',-.8,-6.8,6.6,5,'dark']);add(['o',-.4,-7.2,6.1,4.5,'fur'],false);
  add(['o',2.3,-5.2,3.7,3.1,'white'],false);
  if(it.look!=='trophy')for(const [x,y] of [[-1.4,-5.6],[.8,-7.2],[2.8,-5.8]])add(['t',hx-1.4,hy-3.6,hx+1.8,hy-3.6,hx+x,hy+y,'fur']);
  add(['o',hx,hy,6.1,5.2,'dark']);
  add(['o',hx+.4,hy-.3,5.6,4.8,'fur'],false);
  add(['o',hx+.6,hy-2.2,3.9,2.2,'lite'],false);
  add(['o',hx+1,hy+2.6,3.9,2,'white'],false);
  birdWing(add,flap,flying);
  const shut=!flying&&t%3.3>3.15,eyes=flying?'wide':shut?'closed':'open';
  for(const [ex,z] of [[hx-1.9,.9],[hx+3.7,1]])eyeShapes(det,ex,hy+.2,z,eyes,.3,.1);
  det.push(['o',hx-3.6,hy+2.6,1.2,.7,'blush'],['o',hx+5,hy+2.6,1.1,.7,'blush'],
    ['o',hx+1.2,hy+2.2,2.3,1.7,'o'],['o',hx+1.2,hy+2,1.6,1.1,'beak'],['r',hx+.2,hy+2.4,2,.6,'beakD'],['r',hx+.4,hy+1.2,.6,.5,'shine']);
  if(it.look==='trophy')crown(s,hx+.4,hy-4.4);
  return s;
}

export function birdArt(g,it,t,k=1){
  g.save();
  if(it.flyDir<0)g.scale(-1,1);
  g.globalAlpha=.3+.1*Math.sin(t*4);
  oval(g,0,-9*k,14*k,12.5*k,'#bdeaf7');
  g.globalAlpha=1;
  paintShapes(g,birdShapes(it,t),k,BIRD);
  g.restore();
}

export function mouseShapes(t,calm){
  const s=sketch(),{add,det}=s,step=calm?0:Math.sin(t*22),wag=calm?0:Math.sin(t*9);
  let x=-4,y=-2.2;
  for(let i=0;i<5;i++){const nx=x-1.5,ny=-2.2-Math.sin(i*.9+wag)*1.1;add(['s',x,y,nx,ny,1,'ear']);x=nx;y=ny;}
  for(const [fx,d] of [[-2.6,1],[2,-1]])add(['o',fx+step*d*.8,-.6,1.1,.7,'ear']);
  add(['o',-1,-3.1,4.1,2.8,'dark']);add(['o',-.8,-3.4,3.7,2.4,'fur'],false);add(['o',-1,-4.4,2.4,1,'lite'],false);
  add(['o',.6,-7.6,2,2.1,'fur']);add(['o',4.8,-7.4,1.7,1.9,'fur']);
  add(['o',.7,-7.5,1.2,1.3,'ear'],false);add(['o',4.8,-7.3,1,1.1,'ear'],false);
  add(['o',3,-4.4,3.4,2.8,'fur']);add(['o',3,-5.3,2.3,1.1,'lite'],false);add(['o',3.8,-3.1,2.1,1.2,'white'],false);
  for(const ex of [1.9,4.9])det.push(['o',ex,-4.6,.85,1.05,'o'],['r',ex-.5,-5.2,.5,.5,'shine']);
  det.push(['r',3.2,-3.6,.9,.6,'nose'],['r',.6,-3.6,1,.5,'blush'],['r',5.4,-3.6,1,.5,'blush']);
  return s;
}

export const mouseArt=(g,k,t=0,calm=true)=>paintShapes(g,mouseShapes(t,calm),k,MOUSE);

function dogPose(state,step){
  if(state==='stun')return {by:-6,hx:5,hy:-14};
  if(state==='warn')return {by:-7,hx:9,hy:-10.5};
  return {by:-8,hx:7.5,hy:state==='bark'||state==='demo'?-16:-14.5+Math.abs(step)*.7};
}

function dogTail(add,by,wag,sit){
  const rise=sit?3:7;
  let x=-6,y=by+1;
  for(let i=1;i<=6;i++){const u=i/6,nx=-6-6*u+2.4*u*u+wag*u*u,ny=by+1-rise*u*u;add(['s',x,y,nx,ny,3.2,i===6?'white':'fur']);x=nx;y=ny;}
}

function dogLegs(add,sit,step){
  if(sit){
    add(['o',-4,-3,3.6,2.6,'fur']);add(['o',-2,-1,2.4,1.1,'white']);
    add(['s',4,-6,4.6,-1.4,3,'fur']);add(['o',5.2,-1,2,1.1,'white']);return;
  }
  for(const [x,d,c,paw] of [[-5,-1,'dark','creamD'],[5,1,'dark','creamD'],[-6,1,'fur','white'],[3.6,-1,'fur','white']]){
    const fx=x+step*d*2.4,fy=-1.1-Math.max(0,step*d)*1.4;
    add(['s',x,-5.5,fx,fy,3.2,c]);add(['o',fx+.5,fy-.1,1.9,1.2,paw]);
  }
}

const DOG_EYES={stun:'happy',warn:'mad',bark:'mad',demo:'happy'};
function dogMouth(det,x,y,state){
  if(state==='bark'||state==='demo')det.push(['o',x+2.6,y+4.4,2.4,2,'o'],['o',x+2.6,y+5.1,1.5,1,'tongue']);
  else if(state==='stun')det.push(['o',x+2.4,y+4,1.6,1,'o'],['o',x+3,y+5.2,1.2,1.6,'tongue']);
  else if(state==='warn')det.push(['r',x+.6,y+3.8,4,.7,'o'],['r',x+1.2,y+4.4,.7,.7,'shine'],['r',x+3.2,y+4.4,.7,.7,'shine']);
  else det.push(['r',x+.8,y+3.6,.6,.6,'o'],['r',x+1.4,y+4.1,1,.6,'o'],['r',x+2.4,y+3.6,.7,.6,'o'],['r',x+3.1,y+4.1,1,.6,'o'],['r',x+4.1,y+3.6,.6,.6,'o']);
}

function dogHead({add,det},x,y,state,flop,shut){
  const back=state==='warn'?-1:0;
  add(['o',x,y,6.8,5.8,'dark']);add(['o',x+.4,y-.4,6.3,5.3,'fur'],false);
  add(['o',x+.8,y-2.5,4,2.4,'lite'],false);
  add(['r',x+.8,y-5.2,1.8,4.4,'white'],false);
  add(['o',x+2.6,y+2.7,4.4,2.9,'white']);
  add(['o',x-5+back,y-.6,2.5,3.7,'dark']);add(['o',x-5.4+back-flop*.6,y+2.2,2.2,2.6,'dark']);
  add(['o',x+6.4,y-1.8,1.7,2.9,'dark']);
  const eyes=DOG_EYES[state]??(shut?'closed':'open');
  for(const [ex,s] of [[x-1.4,.9],[x+4.2,1]])eyeShapes(det,ex,y-.4,s,eyes,.5,.1);
  det.push(['o',x-2.6,y+2.7,1.3,.75,'blush'],['o',x+2.7,y+1.5,1.7,1.2,'nose'],['r',x+1.8,y+.8,.8,.6,'shine']);
  dogMouth(det,x,y,state);
}

export function dogShapes(state,t,calm){
  const s=sketch(),{add,det}=s,sit=state==='stun',step=state==='walk'&&!calm?Math.sin(t*12):0;
  const wag=calm?0:Math.sin(t*(sit?5:13))*1.5,{by,hx,hy}=dogPose(state,step);
  dogTail(add,by,wag,sit);dogLegs(add,sit,step);
  add(['o',-1,by,sit?7:8,sit?5:4.6,'dark']);add(['o',-.7,by-.5,sit?6.5:7.5,sit?4.4:4,'fur'],false);
  add(['o',-.6,by-2.3,4.6,1.4,'lite'],false);add(['o',-4.4,by-.8,2.6,2,'dark'],false);add(['o',2.6,by+1.8,3.4,2,'white'],false);
  add(['o',hx-.6,hy+5.2,4.2,1.7,'collar']);add(['o',hx-.6,hy+6,3.8,.8,'collarD'],false);
  dogHead(s,hx,hy,state,step,t%4.1>3.97);
  det.push(['o',hx-1.6,hy+7.2,1.4,1.4,'o'],['o',hx-1.6,hy+7.2,1,1,'bell'],['r',hx-2.2,hy+7.5,1.2,.5,'bellD'],['r',hx-2.2,hy+6.5,.5,.5,'shine']);
  return s;
}

export const dogArt=(g,k,state,t,calm)=>paintShapes(g,dogShapes(state,t,calm),k,DOG);
