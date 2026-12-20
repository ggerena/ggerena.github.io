// © Gery Gerena — https://ggerena.cl
import {clamp} from './util.mjs';

export const FISH={near:40,pull:26,reach:7};

const makeFish=(spot,plats)=>{
  const plat=spot&&plats.find(p=>p.id===spot.on);
  return plat?{plat,x0:spot.x,x:plat.x+spot.x,y:plat.y,state:'rest'}:null;
};

export const fishing={
  fishInit(){
    this.fish=makeFish(this.level.fish,this.plats);
    this.tempt=false;
    this.stats.fish=false;
  },

  nearFish(range){
    const f=this.fish,cat=this.cat;
    return Math.abs(cat.x-f.x)<=range&&cat.y-f.y>=-16&&cat.y-f.y<=2;
  },

  fishStep(events){
    const f=this.fish;
    if(f?.state!=='rest'){this.tempt=false;return;}
    f.x=f.plat.x+f.x0;f.y=f.plat.y;
    const was=this.tempt;
    this.tempt=Math.hypot(this.cat.x-f.x,this.cat.y-f.y)<FISH.near;
    if(this.tempt&&!was)events.push({type:'tempt',x:f.x,y:f.y});
    if(this.nearFish(FISH.reach))this.grabFish(events);
  },

  lure(){
    const f=this.fish,cat=this.cat;
    if(!this.tempt||cat.air||cat.plat!==f.plat||this.reach||cat.crouch>0||cat.goal!==null)return;
    if(Math.abs(f.x-cat.x)>2)cat.goal=clamp(f.x,cat.x-FISH.pull,cat.x+FISH.pull);
  },

  grabFish(events){
    const f=this.fish;
    f.state='got';this.tempt=false;this.stats.fish=true;this.cat.happy=1;
    events.push({type:'fish',x:f.x,y:f.y-8});
  },
};
