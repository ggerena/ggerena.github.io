import {W} from './levels.mjs';
import {surface,oval,rect} from './pixel.mjs';
import {THEMES,drawStaticPlats} from './backdrop.mjs';
import {clamp} from './util.mjs';

const INK='#3a2418';
const TILT=.14,SWEEP=2;
const PICTURE={x:140,y:-138,w:26,h:20};
const POTS=[{x:120,color:'#ee3b48'},{x:136,color:'#f0c050'},{x:152,color:'#5cc4e6'}];
const CLOTH={edge:44,open:.28,rest:.8,spread:34,reach:70,fold:3.4};
const PLANT={columns:[16,180],step:28,first:-36,links:3,lag:.08,rest:.9};
const PETAL={life:2.6,speed:22,color:'#ff6f9a',lite:'#ffd0dc'};
const TUBE={time:.75,rise:34,drift:12};

const spring=(o,dt,stiff,damp,to=0)=>{o.v+=((to-o.a)*stiff-o.v*damp)*dt;o.a+=o.v*dt;};
const heading=cat=>Math.sign(cat.vx)||cat.face||1;
const grazes=(cat,x0,x1,y0,y1)=>cat.x+8>x0&&cat.x-8<x1&&cat.y>y0&&cat.y-24<y1;

function sprite(w,h,paint){
  let art=null;
  return ()=>{
    if(!art){art=surface(w,h);paint(art.getContext('2d'));}
    return art;
  };
}
function turned(g,art,x,y,ax,ay,angle){
  g.save();
  g.translate(x,y);g.rotate(angle);
  g.drawImage(art,-ax,-ay);
  g.restore();
}

const pictureArt=sprite(PICTURE.w+6,PICTURE.h+6,g=>{
  const {w,h}=PICTURE;
  rect(g,2,2,w+2,h+2,THEMES.living.panel);rect(g,3,3,w,h,'#f9f1e2');rect(g,5,5,w-4,h-4,'#e7d3c7');
  oval(g,16,13,6,4,'#d9b9a7');
});
const potArts=POTS.map(({color})=>sprite(15,19,g=>{
  rect(g,7,2,1,6,THEMES.kitchen.panel);oval(g,7,12,5,4,color);rect(g,2,14,11,1,INK);
}));

const picture={
  init:()=>({a:0,v:0,to:0,touch:false}),
  step(s,dt,{cat},cue){
    const {x,y,w,h}=PICTURE,touch=grazes(cat,x,x+w,y,y+h);
    if(touch&&!s.touch&&Math.abs(s.v)<.2){
      const side=heading(cat);
      s.to=side*TILT;s.v+=side*1.6;
      cue('frameTap');
    }
    s.touch=touch;
    spring(s,dt,210,9,s.to);
  },
  draw(g,s,calm){
    const {x,y,w}=PICTURE;
    turned(g,pictureArt(),x+w/2,y,3+w/2,3,calm?s.to:s.a);
  },
};

function swept(from,L){
  const n=Math.max(1,Math.ceil(Math.hypot(L.x-from.x,L.y-from.y)/SWEEP));
  return Array.from({length:n},(_,i)=>({x:from.x+(L.x-from.x)*(i+1)/n,y:from.y+(L.y-from.y)*(i+1)/n}));
}
const onPot=(pot,p)=>p.x>=pot.x-4&&p.x<=pot.x+10&&p.y>=-191&&p.y<=-173;

const pots={
  init:()=>({last:null,list:POTS.map(()=>({a:0,v:0,on:false}))}),
  step(s,dt,{laser:L},cue){
    const lit=L.on&&!L.memory,from=s.last??L,path=lit?swept(from,L):[];
    s.list.forEach((o,i)=>{
      if(!o.on&&path.some(p=>onPot(POTS[i],p))){
        o.v+=(Math.sign(L.x-from.x)||1)*-3.4;
        cue('clink',i);
      }
      o.on=lit&&onPot(POTS[i],L);
      spring(o,dt,90,2.4);
    });
    s.last=lit?{x:L.x,y:L.y}:null;
  },
  draw(g,s,calm){
    s.list.forEach((o,i)=>turned(g,potArts[i](),POTS[i].x+3.5,-190,7.5,2,calm?0:o.a));
  },
};

function drawFolds(g,side,level,s){
  const cx=side<0?4:W-4,top=level.top-6,bottom=-2,moving=Math.abs(s.a)>.02;
  const y0=moving?clamp(Math.round(s.y-CLOTH.reach),top,bottom):bottom,y1=moving?clamp(y0+2*CLOTH.reach,top,bottom):bottom;
  const fold=(i,y,h,shift)=>{
    const x=cx-side*i*7+side*shift*i*CLOTH.fold-4;
    rect(g,x,y,7,h,i%2?'#e45b78':'#f0738e');rect(g,x,y,1,h,'#c23f5e');
  };
  for(let i=0;i<5;i++){fold(i,top,y0-top,0);fold(i,y1,bottom-y1,0);}
  for(let y=y0;y<y1;y+=2){
    const shift=s.a*Math.exp(-(((y-s.y)/CLOTH.spread)**2));
    for(let i=0;i<5;i++)fold(i,y,2,shift);
  }
}

const curtains={
  init:()=>[-1,1].map(side=>({side,a:0,v:0,y:0,t:9,near:false})),
  step(s,dt,{cat},cue){
    for(const c of s){
      const near=cat.air&&(c.side<0?cat.x<CLOTH.edge:cat.x>W-CLOTH.edge);
      c.t+=dt;
      if(near&&!c.near&&c.t>CLOTH.rest){c.t=0;c.y=cat.y-12;cue('cloth');}
      c.near=near;
      spring(c,dt,130,12,c.t<CLOTH.open?1:0);
    }
  },
  draw(g,s,calm,level){
    for(const c of s)drawFolds(g,c.side,level,calm?{a:0,y:0}:c);
  },
};

const sprigs=level=>{
  const list=[];
  PLANT.columns.forEach((x,column)=>{
    for(let y=PLANT.first,row=0;y>level.top;y-=PLANT.step,row++)list.push({x,y,column,row,a:0,v:0,wait:0,kick:0,touch:false});
  });
  return list;
};
function shake(s,from,dir){
  for(const q of s.list){
    const far=Math.abs(q.row-from.row);
    if(q.column!==from.column||far>PLANT.links)continue;
    q.wait=far*PLANT.lag+.001;q.kick=dir*(84-far*18);
  }
  s.petals.push({x:from.x+1,y:from.y-16,x0:from.x+1,dir:from.column?-1:1,t:0});
}
function stepPetals(s,dt){
  for(const p of s.petals){p.t+=dt;p.y+=PETAL.speed*dt;p.x=p.x0+p.dir*(p.t*7+5*Math.sin(p.t*3.4));}
  s.petals=s.petals.filter(p=>p.t<PETAL.life&&p.y<-1);
}
function stepSprig(q,dt){
  if(q.wait>0&&(q.wait-=dt)<=0)q.v+=q.kick;
  spring(q,dt,170,5);
}

const plants={
  init:level=>({list:sprigs(level),petals:[],rest:[0,0]}),
  step(s,dt,{cat},cue){
    s.rest=s.rest.map(t=>t-dt);
    for(const q of s.list){
      const touch=grazes(cat,q.x-9,q.x+10,q.y-19,q.y+3);
      if(touch&&!q.touch&&s.rest[q.column]<=0){
        s.rest[q.column]=PLANT.rest;
        shake(s,q,heading(cat));
        cue('leaves');
      }
      q.touch=touch;
      stepSprig(q,dt);
    }
    stepPetals(s,dt);
  },
  draw(g,s,calm,level){
    for(const x of PLANT.columns)rect(g,x,level.top,2,-level.top,THEMES.sunroom.panel);
    for(const {x,y,a} of s.list){
      const k=calm?0:a;
      oval(g,x-5+k,y-k*.5,6,3,'#bcdfbd');oval(g,x+6+k,y-9+k*.5,6,4,'#c8e4b8');oval(g,x+1+k*.7,y-16,3,3,'#f8cfbd');
    }
  },
  over(g,s,calm){
    if(calm)return;
    for(const p of s.petals){
      const flat=Math.sin(p.t*7)>0;
      g.globalAlpha=Math.min(1,(PETAL.life-p.t)*2.5);
      rect(g,p.x-2,p.y,flat?5:3,flat?3:4,PETAL.color);rect(g,p.x-1,p.y+1,2,1,PETAL.lite);
    }
    g.globalAlpha=1;
  },
};

const DECOR={living:picture,kitchen:pots,curtain:curtains,sunroom:plants};

export function tubePose(it,calm){
  if(it.tubeT===undefined)return null;
  const k=Math.min(1,it.tubeT/TUBE.time),shrink=clamp((k-.7)/.3,0,1);
  if(calm)return {dx:0,dy:0,rot:0,scale:1,alpha:1-k};
  return {dx:it.tubeDir*TUBE.drift*k,dy:-TUBE.rise*Math.sin(Math.PI*Math.min(1,k*.8)),rot:it.tubeDir*k*Math.PI*3,scale:1-shrink*.8,alpha:1-shrink*.6};
}

function stepTubes(dt,{items,plats,cat},cue){
  for(const it of items){
    if(it.kind!=='roll'||it.state!=='used')continue;
    if(it.tubeT===undefined){
      if(it.unrolls.some(id=>plats.find(p=>p.id===id).state==='gone'))continue;
      it.tubeT=0;it.tubeDir=cat.x>it.x?-1:1;
      cue('tube');
    }
    it.tubeT+=dt;
    if(it.tubeT>=TUBE.time)it.state='gone';
  }
}

export class LivingWorld{
  constructor(){this.world=null;this.decor=null;this.state=null;this.cues=[];}
  enter(world){
    this.world=world;
    this.decor=DECOR[world.level.theme]??null;
    this.state=this.decor?.init(world.level);
  }
  step(dt,world){
    if(this.world!==world)this.enter(world);
    this.cues=[];
    const cue=(name,n)=>this.cues.push([name,n]);
    this.decor?.step(this.state,dt,world,cue);
    stepTubes(dt,world,cue);
  }
  draw(g,world,calm){
    if(this.world!==world)this.enter(world);
    if(!this.decor)return;
    this.decor.draw(g,this.state,calm,world.level);
    drawStaticPlats(g,world.level);
    this.decor.over?.(g,this.state,calm);
  }
}
