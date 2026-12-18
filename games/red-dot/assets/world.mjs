// © Gery Gerena — https://ggerena.cl
import {LEVELS,W} from './levels.mjs';
export {LEVELS,W};

export const G=720,RUN=86,ACCEL=900,JUMP_H=44,JUMP_H_BOOST=64,JUMP_X=44,BAND=30,REACH_X=6,START_HP=80,MAX_HP=100;
export const BOX={shake:1.8,gone:2.5};
export const RULES={offGrace:1,stillGrace:2.5,angryAfter:3,farGrace:.7,drainBored:8,drainAngry:14,drainFar:14,regen:1.5,catchMove:18,comboWindow:4,stillMove:5};
export const POINTS={catch:50,shelf:100,knock:150,treat:300,goal:1000,chaos:400};
const HEAL={catch:3,shelf:8,knock:6,treat:20,goal:0};
export const ORNAMENTS=new Set(['mug','plant','books','vase','clock','yarn','frame','bottle']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export class World{
  constructor(index,{demo=false}={}){
    const level=this.level=LEVELS[index];
    this.index=index;this.demo=demo;this.time=0;
    this.plats=level.plats.map((p,i)=>({...p,i,base:p.x,dx:0,visited:p.kind==='floor',state:'rest',timer:0,hitT:-9,changed:-9}));
    this.floor=this.plats[0];
    this.items=level.items.map(it=>{
      const plat=this.plats.find(p=>p.id===it.on);
      return {...it,plat,x0:it.x,x:plat.x+it.x,y:plat.y,state:'rest',vx:0,vy:0,spin:0,angle:0,bounces:0};
    });
    this.ornaments=this.items.filter(it=>ORNAMENTS.has(it.kind));
    this.goal=this.items.find(it=>it.kind==='goal');
    this.cat={x:level.start,y:0,vx:0,vy:0,face:-1,plat:this.floor,air:false,jump:null,plan:null,goal:null,crouch:0,swipe:0,happy:0,run:false,land:0,hit:0};
    this.hp=START_HP;this.score=0;this.combo=0;this.comboT=-99;
    this.status='play';this.reason='';this.mood='wait';
    this.laser={on:false,x:level.start,y:-12};
    this.anchor=null;this.stillT=0;this.offT=-3;this.farT=0;this.lastCatch=null;this.touched=false;
    this.target=null;this.reach=false;
    this.stats={shelves:0,knocks:0,treats:0,catches:0,maxCombo:0,chaos:false};
    this.swing(0);
  }

  xAt(p,t){const amp=p.swing??p.slide;return amp?p.base+amp*Math.sin(2*Math.PI*t/p.period+(p.phase??0)):p.x;}
  swing(t){
    for(const p of this.plats){
      if(!p.swing&&!p.slide)continue;
      const x=this.xAt(p,t);
      p.dx=x-p.x;p.x=x;
    }
  }

  canReach(from,to,{fixed=false}={}){
    if(!from||!to)return false;
    if(from===to)return true;
    if(!fixed&&(from.state==='gone'||to.state==='gone'))return false;
    const fx=fixed?from.base:from.x,tx=fixed?to.base:to.x,span=fixed?Math.abs(from.swing??from.slide??0)+Math.abs(to.swing??to.slide??0):0;
    const rise=from.y-to.y,gap=Math.max(0,tx-(fx+from.w),fx-(tx+to.w))-span;
    return rise<=0?gap<=JUMP_X+30:rise<=(from.kind==='cushion'?JUMP_H_BOOST:JUMP_H)&&gap<=JUMP_X;
  }

  surfaceUnder(x,y){
    let best=null,gap=Infinity;
    for(const p of this.plats){
      if(p.state==='gone'||x<p.x-REACH_X||x>p.x+p.w+REACH_X)continue;
      const d=p.y-y;
      if(d>=-3&&d<=BAND&&d<gap){gap=d;best=p;}
    }
    return best;
  }

  reachableFrom(p){return p?this.plats.filter(q=>q!==p&&this.canReach(p,q)):[];}

  step(dt,input){
    const events=[];
    if(this.status!=='play')return events;
    this.time+=dt;
    this.swing(this.time);
    this.readLaser(input,dt);
    this.boxes(dt,events);
    const cat=this.cat;
    if(!cat.air&&cat.plat.dx)cat.x+=cat.plat.dx;
    for(const it of this.items)if(it.state==='rest'){it.x=it.plat.x+it.x0;it.y=it.plat.y;}
    this.think(dt,events);
    this.move(dt,events);
    this.touch(events);
    this.fall(dt,events);
    this.humans(dt,events);
    return events;
  }

  boxes(dt,events){
    for(const p of this.plats){
      if(p.kind!=='box'||p.state==='rest')continue;
      p.timer-=dt;
      if(p.timer>0)continue;
      if(p.state==='shake'){
        p.state='gone';p.timer=BOX.gone;p.changed=this.time;
        events.push({type:'collapse',x:p.x+p.w/2,y:p.y});
        const cat=this.cat;
        if(!cat.air&&cat.plat===p){
          cat.air=true;cat.plat=null;cat.vy=0;cat.vx=0;cat.crouch=0;cat.plan=null;cat.goal=null;
          cat.jump={to:p,from:p,drop:true};
          events.push({type:'drop',x:cat.x,y:cat.y});
        }
      }else{p.state='rest';p.timer=0;p.changed=this.time;events.push({type:'respawn',x:p.x+p.w/2,y:p.y});}
    }
  }

  readLaser(input,dt){
    const L=this.laser;
    if(input&&input.on){
      const x=clamp(input.x,1,W-1),y=clamp(input.y,this.level.top+4,0);
      L.on=true;L.x=x;L.y=y;this.touched=true;this.offT=0;
      if(!this.anchor||Math.hypot(x-this.anchor.x,y-this.anchor.y)>=RULES.stillMove){this.anchor={x,y};this.stillT=0;}
      else this.stillT+=dt;
    }else{
      L.on=false;this.offT+=dt;this.anchor=null;this.stillT=0;
    }
  }

  canCatch(){
    const c=this.lastCatch,L=this.laser;
    return !c||Math.hypot(L.x-c.x,L.y-c.y)>=RULES.catchMove;
  }

  think(dt,events){
    const cat=this.cat,L=this.laser;
    this.target=L.on?this.surfaceUnder(L.x,L.y):null;
    if(cat.swipe>0)cat.swipe-=dt;
    if(cat.happy>0)cat.happy-=dt;
    if(cat.land>0)cat.land-=dt;
    cat.goal=null;
    if(cat.air)return;
    const P=cat.plat,T=this.target;
    this.reach=!!(L.on&&T&&this.canReach(P,T));
    if(cat.crouch>0){
      cat.crouch-=dt;
      if(cat.crouch<=0)this.launch(events);
      return;
    }
    if(!this.reach)return;
    if(T===P){
      const gx=clamp(L.x,P.x+3,P.x+P.w-3),high=L.y<P.y-14;
      if(Math.abs(gx-cat.x)>2)cat.goal=gx;
      else if(high&&Math.abs(L.x-cat.x)<12&&this.canCatch()){
        cat.plan={to:P,x:clamp(L.x,P.x+3,P.x+P.w-3)-P.x,pounce:P.y-L.y};
        cat.crouch=.14;
      }
      if(!high&&Math.abs(L.x-cat.x)<8)this.tryCatch(events);
      return;
    }
    let land=clamp(L.x,T.x+6,T.x+T.w-6),launch;
    if(T.y>P.y&&land>P.x-6&&land<P.x+P.w+6){
      const left=land-P.x<P.x+P.w-land;
      launch=left?P.x+2:P.x+P.w-2;
      land=clamp(left?P.x-12:P.x+P.w+12,T.x+4,T.x+T.w-4);
    }else launch=clamp(land,P.x+3,P.x+P.w-3);
    if(Math.abs(launch-cat.x)>2)cat.goal=launch;
    else{cat.plan={to:T,x:land-T.x};cat.crouch=.16;}
  }

  launch(events){
    const cat=this.cat,plan=cat.plan,from=cat.plat;
    cat.plan=null;
    if(!plan)return;
    const T=plan.to;
    if(plan.pounce===undefined&&!this.canReach(from,T))return;
    let vy0,flight;
    if(plan.pounce!==undefined){
      const h=clamp(plan.pounce-8,4,BAND);
      vy0=Math.sqrt(2*G*h);flight=2*vy0/G;
    }else{
      const rise=from.y-T.y;
      if(rise>0){const h=rise+(from.kind==='cushion'?16:12);vy0=Math.sqrt(2*G*h);flight=vy0/G+Math.sqrt(2*12/G);}
      else{const h=8;vy0=Math.sqrt(2*G*h);flight=vy0/G+Math.sqrt(2*(h-rise)/G);}
    }
    const landX=this.xAt(T,this.time+flight)+plan.x;
    cat.vx=clamp((landX-cat.x)/flight,-170,170);cat.vy=-vy0;
    if(Math.abs(cat.vx)>5)cat.face=cat.vx>0?1:-1;
    cat.air=true;cat.jump={to:T,from,pounce:plan.pounce!==undefined};cat.plat=null;
    const boing=from.kind==='cushion'&&!cat.jump.pounce;
    if(boing)from.hitT=this.time;
    events.push({type:'jump',x:cat.x,y:cat.y,pounce:cat.jump.pounce,boing});
  }

  tryCatch(events){
    if(!this.canCatch())return;
    const L=this.laser;
    this.lastCatch={x:L.x,y:L.y};
    this.cat.swipe=.25;this.stats.catches++;
    this.reward(events,'catch',L.x,L.y);
  }

  move(dt,events){
    const cat=this.cat,L=this.laser;
    if(!cat.air){
      const P=cat.plat;
      if(cat.goal!==null){
        const d=cat.goal-cat.x,want=Math.sign(d)*Math.min(RUN,Math.sqrt(2*ACCEL*Math.abs(d))+4);
        cat.vx+=clamp(want-cat.vx,-ACCEL*dt,ACCEL*dt);
        cat.face=d>0?1:-1;
        const step=cat.vx*dt;
        cat.x=step*d>0&&Math.abs(step)>=Math.abs(d)?cat.goal:cat.x+step;
      }else{
        cat.vx-=Math.sign(cat.vx)*Math.min(Math.abs(cat.vx),ACCEL*dt);
        cat.x+=cat.vx*dt;
        if(L.on&&cat.crouch<=0&&Math.abs(cat.vx)<20&&Math.abs(L.x-cat.x)>3)cat.face=L.x>cat.x?1:-1;
      }
      const x=clamp(cat.x,P.x+1,P.x+P.w-1);
      if(x!==cat.x){cat.x=x;cat.vx=0;}
      cat.y=P.y;cat.run=cat.goal!==null||Math.abs(cat.vx)>10;
      return;
    }
    const y0=cat.y;
    cat.vy+=G*dt;cat.x+=cat.vx*dt;cat.y+=cat.vy*dt;
    if(cat.x<4||cat.x>W-4){cat.x=clamp(cat.x,4,W-4);cat.vx=0;}
    if(L.on&&Math.hypot(cat.x+cat.face*6-L.x,cat.y-12-L.y)<10)this.tryCatch(events);
    if(cat.vy<=0)return;
    const J=cat.jump;
    const drop=J.drop||J.to.state==='gone';
    const hits=this.plats.filter(p=>p.state!=='gone'&&p.y>=y0-.01&&p.y<=cat.y&&cat.x>=p.x-2&&cat.x<=p.x+p.w+2&&(drop||p===J.to||p.kind==='floor'||y0>J.to.y+2)).sort((a,b)=>a.y-b.y);
    const p=hits[0]??(cat.y>0?this.floor:null);
    if(!p)return;
    cat.air=false;cat.plat=p;cat.y=p.y;cat.hit=cat.vy;cat.land=.18;cat.vx=clamp(cat.vx*.25,-25,25);cat.vy=0;cat.jump=null;
    events.push({type:'land',x:cat.x,y:p.y,vy:cat.hit,kind:p.kind});
    if(p.kind==='cushion')p.hitT=this.time;
    if(p.kind==='box'&&p.state==='rest'){p.state='shake';p.timer=BOX.shake;p.changed=this.time;events.push({type:'creak',x:cat.x,y:p.y});}
    if(!p.visited){p.visited=true;this.stats.shelves++;this.reward(events,'shelf',cat.x,p.y-12);}
  }

  touch(events){
    const cat=this.cat;
    for(const it of this.items){
      if(it.state!=='rest'||Math.abs(cat.x-it.x)>(it.kind==='goal'?8:7)||cat.y-it.y<-16||cat.y-it.y>2)continue;
      if(ORNAMENTS.has(it.kind)){
        it.state='fall';it.vx=(cat.face||1)*48;it.vy=-80;it.spin=(cat.face||1)*(it.kind==='frame'?15:9);
        this.stats.knocks++;
        events.push({type:'tip',x:it.x,y:it.y,kind:it.kind});
        this.reward(events,'knock',it.x,it.y-10);
        this.chaos(events,it);
      }else if(it.kind==='treat'){
        it.state='gone';this.stats.treats++;
        this.reward(events,'treat',it.x,it.y-10);
      }else if(it.kind==='goal'&&!this.demo){
        it.state='gone';
        this.reward(events,'goal',it.x,it.y-12);
        this.score+=Math.round(this.hp)*5;
        this.status='won';this.reason='win';
        events.push({type:'win'});
        return;
      }
    }
  }

  chaos(events,it){
    const list=this.ornaments;
    if(this.stats.chaos||list.length<3||list.some(o=>o.state==='rest'))return;
    this.stats.chaos=true;
    if(!this.demo){this.score+=POINTS.chaos;this.hp=Math.min(MAX_HP,this.hp+10);}
    events.push({type:'chaos',x:it.x,y:it.y-16,pts:POINTS.chaos,count:list.length});
  }

  fall(dt,events){
    for(const it of this.items){
      if(it.state==='roll'){
        it.vx-=Math.sign(it.vx)*Math.min(Math.abs(it.vx),40*dt);
        it.x+=it.vx*dt;it.angle+=it.vx/4*dt;
        if(it.x<3||it.x>W-3){it.x=clamp(it.x,3,W-3);it.vx*=-.6;}
        if(Math.abs(it.vx)<3){it.state='broken';events.push({type:'crash',x:it.x,y:0,kind:it.kind});}
        continue;
      }
      if(it.state!=='fall')continue;
      it.vy+=G*dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.angle+=it.spin*dt;
      if(it.x<3||it.x>W-3){it.x=clamp(it.x,3,W-3);it.vx*=-.4;}
      if(it.y<0)continue;
      it.y=0;
      if(it.kind==='yarn'&&it.bounces<2&&it.vy>60){
        it.bounces++;it.vy=-it.vy*.45;it.vx=(it.vx||1)*1.1;it.spin*=-.8;
        events.push({type:'bounce',x:it.x,y:0,kind:it.kind,n:it.bounces});
      }else if(it.kind==='yarn'){
        it.state='roll';it.vy=0;it.vx=Math.sign(it.vx||1)*Math.max(26,Math.abs(it.vx));
        events.push({type:'bounce',x:it.x,y:0,kind:it.kind,n:it.bounces+1});
      }else{it.state='broken';events.push({type:'crash',x:it.x,y:0,kind:it.kind});}
    }
  }

  reward(events,kind,x,y){
    this.combo=this.time-this.comboT<=RULES.comboWindow?this.combo+1:1;
    this.comboT=this.time;
    this.stats.maxCombo=Math.max(this.stats.maxCombo,this.combo);
    const mult=Math.min(5,this.combo),pts=POINTS[kind]*mult;
    if(!this.demo){this.score+=pts;this.hp=Math.min(MAX_HP,this.hp+HEAL[kind]);}
    this.cat.happy=.7;
    events.push({type:kind,x,y,pts,mult});
  }

  comboLive(){return this.combo>1&&this.time-this.comboT<=RULES.comboWindow;}

  humans(dt,events){
    const cat=this.cat,L=this.laser,R=RULES;
    const idle=L.on?this.stillT-R.stillGrace:this.offT-R.offGrace;
    if(!L.on||this.reach)this.farT=0;
    else if(!cat.air)this.farT+=dt;
    let mood=L.on?'chase':'wait',drain=0,why='';
    if(this.farT>0){
      mood=this.farT>R.farGrace?'far':'confused';
      if(mood==='far'){drain=R.drainFar;why='far';}
    }else if(idle>0){
      const angry=idle>R.angryAfter;
      mood=angry?'angry':'bored';drain=angry?R.drainAngry:R.drainBored;why='bored';
    }
    if(mood!==this.mood){events.push({type:'mood',mood,prev:this.mood});this.mood=mood;}
    if(this.demo)return;
    if(drain){this.hp-=drain*dt;this.reason=why;}
    else if(mood==='chase')this.hp=Math.min(MAX_HP,this.hp+R.regen*dt);
    if(this.hp<=0){this.hp=0;this.status='lost';events.push({type:'lose',reason:this.reason});}
  }
}
