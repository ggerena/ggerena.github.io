// © Gery Gerena — https://ggerena.cl
import {surface,oval,rect,tri} from './pixel.mjs';

export const FINE=2;
export const FUR={o:'#20172b',white:'#f8f1e6',creamD:'#d9cab8',eye:'#c8ef5a',pupil:'#1b142c',shine:'#ffffff',
  nose:'#ff8fa3',ear:'#f6abbd',blush:'#ff9db4',collar:'#e8384a',collarD:'#a3203a',bell:'#ffc63f',bellD:'#d2801f'};

export function shape(g,s,dx,dy,k,colors){
  const color=colors[s[s.length-1]];
  if(s[0]==='o')oval(g,s[1]*k+dx,s[2]*k+dy,s[3]*k,s[4]*k,color);
  else if(s[0]==='r')rect(g,s[1]*k+dx,s[2]*k+dy,s[3]*k,s[4]*k,color);
  else if(s[0]==='t')tri(g,s[1]*k+dx,s[2]*k+dy,s[3]*k+dx,s[4]*k+dy,s[5]*k+dx,s[6]*k+dy,color);
  else{
    const [,x0,y0,x1,y1,w]=s,n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*2));
    for(let i=0;i<=n;i++)oval(g,(x0+(x1-x0)*i/n)*k+dx,(y0+(y1-y0)*i/n)*k+dy,w/2*k,w/2*k,color);
  }
}

export function paintShapes(g,{edge,fill,det},k,colors){
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])for(const s of edge)shape(g,[...s.slice(0,-1),'o'],dx*k,dy*k,k,colors);
  for(const s of fill)shape(g,s,0,0,k,colors);
  for(const s of det)shape(g,s,0,0,k,colors);
}

export function sketch(){
  const edge=[],fill=[],det=[];
  return {edge,fill,det,add:(s,out=true)=>{if(out)edge.push(s);fill.push(s);}};
}

export function eyeShapes(det,ex,ey,s,eyes,lx,ly){
  if(eyes==='open'||eyes==='wide'){
    const z=eyes==='wide'?1.18:1;
    det.push(['o',ex,ey,1.75*z*s,2.1*z,'o'],['o',ex,ey,1.3*z*s,1.65*z,'eye'],
      ['o',ex+lx*.45*s,ey+ly*.5+.15,.95*z*s,1.3*z,'pupil'],['r',ex-.9*z,ey-1.3*z,1,1,'shine'],['r',ex+.4,ey+.7,.5,.5,'shine']);
  }else if(eyes==='happy')det.push(['r',ex-1.5,ey,1,.8,'o'],['r',ex-.5,ey-.8,1,.8,'o'],['r',ex+.5,ey,1,.8,'o']);
  else if(eyes==='mad')det.push(['o',ex,ey+.5,1.7,1.4,'o'],['o',ex,ey+.6,1.25,.95,'eye'],['r',ex-.4+lx*.3,ey+.1,.9,1.1,'pupil'],['r',ex-1.8,ey-1.4,3.6,.9,'o']);
  else det.push(['r',ex-1.5,ey,.8,.7,'o'],['r',ex-.7,ey+.6,1.4,.7,'o'],['r',ex+.7,ey,.8,.7,'o']);
}

let sheet=null;
const BOX={w:64,h:54,ox:32,oy:44};
export function sprite(ctx,x,y,face,draw){
  const {w,h,ox,oy}=BOX;
  sheet??=surface(w*FINE,h*FINE);
  const g=sheet.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,w*FINE,h*FINE);g.translate(ox*FINE,oy*FINE);
  draw(g,FINE);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(x,y);if(face<0)ctx.scale(-1,1);
  ctx.drawImage(sheet,-ox,-oy,w,h);
  ctx.restore();
}
