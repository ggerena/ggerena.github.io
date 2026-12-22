// © Gery Gerena — https://ggerena.cl
import {clamp} from './util.mjs';

export const MEMORY=1.8;

export const within=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;

export function onMirror(m,x,y){
  const v=(y-m.y)/m.h,u=(x-m.x-m.skew*(1-v))/m.w;
  return v>=0&&v<=1&&u>=0&&u<=1?u:null;
}

export function mirrorSource(m,shelf,x){
  const u=clamp((shelf.x+shelf.w-x)/shelf.w,0,1);
  return {x:m.x+m.skew/2+u*m.w,y:m.y+m.h/2};
}

export function mirrorTip({laser}){
  if(laser.blocked)return 'tipGlass';
  if(laser.memory)return 'tipMemory';
  return laser.raw?'tipMirror':'';
}

export const mirror={
  mirrorStep(){
    if(this.level.mirror)this.reflect(this.level.mirror);
    if(this.level.stripes)this.remember(this.level.stripes);
  },

  reflect(m){
    const L=this.laser;
    L.raw=null;L.blocked=false;
    if(!L.on)return;
    const u=onMirror(m,L.x,L.y);
    if(u===null){L.blocked=within(m.glass,L.x,L.y);return;}
    const shelf=this.plats.find(p=>p.id===m.to);
    L.raw={x:L.x,y:L.y};
    L.x=clamp(shelf.x+shelf.w*(1-u),shelf.x+4,shelf.x+shelf.w-4);
    L.y=shelf.y-4;
  },

  remember(stripes){
    const L=this.laser,live=L.on,relit=live&&!this.lit;
    this.lit=live;L.memory=false;
    if(this.mark&&this.time>=this.mark.until)this.mark=null;
    if(live)this.imprint(stripes,relit);
    else if(this.mark){L.on=true;L.memory=true;L.x=this.mark.x;L.y=this.mark.y;}
  },

  imprint(stripes,relit){
    const {x,y}=this.laser;
    if(stripes.some(r=>within(r,x,y)))this.mark={x,y,until:this.time+MEMORY};
    else if(relit)this.mark=null;
  },
};
