import {C,oval,blit} from './pixel.mjs?v=36';

const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rect=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};

function aim(fans,lead,spot,hx,hy){
  const target=lead&&Math.hypot(lead.x-spot.x,lead.y-spot.y)<220?lead:fans.look,dx=target.x-hx,dy=target.y-hy,far=Math.hypot(dx,dy)||1;
  return [dx/far,dy/far];
}
function petals(g,x,y,i,spin){
  const [color,edge]=i%2?[C.sun,C.sunD]:['#ff92b4','#d9578a'];
  for(const [r,tone] of [[3.4,edge],[2.6,color]])for(let k=0;k<6;k++){const a=k/6*TAU+spin;oval(g,x+Math.cos(a)*6,y+Math.sin(a)*6,r,r,tone);}
}
function fanFace(g,x,y,happy,[lx,ly]){
  for(const side of [-1,1]){
    const ex=x+side*2;
    if(happy){rect(g,ex-1,y-1,1,1,C.ink);rect(g,ex,y-2,1,1,C.ink);rect(g,ex+1,y-1,1,1,C.ink);}
    else rect(g,ex+Math.round(lx),y-1+Math.round(ly),1,2,C.ink);
  }
  if(happy)oval(g,x,y+2.5,1.6,1.2,'#c0244a');else rect(g,x-1,y+2,3,1,C.ink);
}
export function drawFans(g,fans,lead,time,t,calm){
  const party=fans.cheer?time-fans.cheer:-1;
  fans.spots.forEach((spot,i)=>{
    const jump=!calm&&party>=0&&party<2.4?Math.abs(Math.sin(party*8+i*1.3))*8*(1-party/2.4):0;
    const hx=spot.x+(calm?0:Math.round(Math.sin(t*1.8+i*2))),hy=spot.y-20-jump;
    rect(g,spot.x,hy+4,1,spot.y-hy-2,'#3f9a58');oval(g,spot.x-3,spot.y-5,3,1.5,'#62bd62');oval(g,spot.x+3,spot.y-9,3,1.5,'#62bd62');
    petals(g,hx,hy,i,party>=0&&!calm?party*5:0);
    oval(g,hx,hy,5.5,5.5,C.ink);oval(g,hx,hy,4.5,4.5,'#fff3c4');
    fanFace(g,hx,hy,party>=0,aim(fans,lead,spot,hx,hy));
  });
}

function leaf(g,x,y,lean){
  for(let k=0;k<7;k++)oval(g,x+lean*k,y-k*.6,2.8,2,C.ink);
  for(let k=0;k<7;k++)oval(g,x+lean*k,y-k*.6,2,1.3,'#b5ec85');
}
export function drawConductor(g,gate,tall,t,calm,apart){
  const y=gate.y-26*tall-6;
  let reach=-1,lift=0;
  if(gate.opening)lift=calm?6:6+Math.round(Math.abs(Math.sin(t*8))*3);
  else if(gate.near&&apart){const p=calm?.25:(t*1.8)%1;reach=p<.5?-1+p*5:1.5-(p-.5)*5;}
  for(const side of [-1,1])leaf(g,gate.x+side*19,y-lift,-side*reach);
}

export function drawSplitSign(g,x,y,k,calm){
  const p=calm?1:clamp((k-.15)*2,0,1);
  g.globalAlpha=calm?.9:Math.min(1,(1-k)*3)*.9;
  if(p<.05){oval(g,x,y,9,9,C.ink);oval(g,x,y,8,8,'#ffffff');}
  else for(const way of [-1,0,1]){
    const bx=x+way*(3+p*8),by=y+(way?1:-2)*p*2;
    oval(g,bx,by,5-p,5-p,C.ink);oval(g,bx,by,4-p,4-p,'#ffffff');
  }
  g.globalAlpha=1;
}
export function drawSpiral(g,x,y,rx,ry,color,turn){
  g.fillStyle=color;
  for(let a=0;a<TAU*2;a+=.4){
    const r=a/(TAU*2);
    g.fillRect(Math.round(x+Math.cos(a+turn)*rx*r),Math.round(y+Math.sin(a+turn)*ry*r),1,1);
  }
}
export function drawDizzyStars(g,x,y,r,t,calm){
  for(let i=0;i<3;i++){
    const a=(calm?0:t*5)+i*TAU/3;
    blit(g,'starMini',x+Math.cos(a)*r,y+Math.sin(a)*r*.3,{center:true});
  }
}

export class Butterfly{
  constructor(){this.mode='away';this.wait=0;this.k=0;this.x=0;this.y=0;this.from=[0,0];}
  get sitting(){return this.mode==='sit';}
  update(dt,lead){
    if(!lead)return;
    const quiet=Math.hypot(lead.vx,lead.vy)<10&&lead.ground<.2&&!lead.fly;
    if(this.mode==='away'){
      this.wait=quiet?this.wait+dt:0;
      if(this.wait>3.5)this.go('come',[lead.x+70,lead.y-90]);
      return;
    }
    if(!quiet&&this.mode!=='leave')this.go('leave',[this.x,this.y]);
    this.k=Math.min(1,this.k+dt/(this.mode==='leave'?.9:1.4));
    this.move(lead);
  }
  go(mode,from){Object.assign(this,{mode,from,k:0,wait:0});}
  move(lead){
    const {k,from}=this,perch=[lead.x+lead.r*.25,lead.y-lead.r-3];
    if(this.mode==='leave'){
      this.x=from[0]+k*60;this.y=from[1]-k*120+Math.sin(k*14)*6;
      if(k>=1)this.go('away',from);
      return;
    }
    const e=this.mode==='sit'?1:1-(1-k)**2,wob=1-e;
    this.x=from[0]+(perch[0]-from[0])*e+Math.sin(k*12)*10*wob;
    this.y=from[1]+(perch[1]-from[1])*e+Math.cos(k*9)*8*wob;
    if(k>=1)this.mode='sit';
  }
  draw(g,t,calm){
    if(this.mode==='away')return;
    const flap=calm?1:this.sitting?.55+.45*Math.abs(Math.sin(t*2.2)):Math.abs(Math.sin(t*22)),x=this.x,y=this.y;
    for(const side of [-1,1]){
      oval(g,x+side*3*flap,y-1,3*flap+.5,2.6,C.ink);oval(g,x+side*3*flap,y-1,2.4*flap+.2,2,C.lilac);
      oval(g,x+side*2*flap,y+2,1.6*flap+.3,1.4,C.sun);
    }
    rect(g,x,y-3,1,6,C.ink);rect(g,x-2,y-5,1,2,C.ink);rect(g,x+2,y-5,1,2,C.ink);
  }
}
