// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {quakes} from './world.mjs';
import {surface,oval,rect,ICON} from './pixel.mjs';
import {FINE} from './shapes.mjs';
import {pawArt} from './medals.mjs';
import {THEMES,backdrop,wallStrip,floorStrip} from './backdrop.mjs';
import {itemBob,itemArt,itemScale,drawItem,tubeArt} from './items.mjs';
import {goalCueArt,goalCueInfo} from './goal-cue.mjs';
import {drawShelf,drawSlip,drawRoomba,drawDog,drawPlat,lampArt,drawTray,drawCushion,drawBox} from './props.mjs';
import {drawSecretBox} from './secret-art.mjs';
import {withBox} from './things.mjs';
import {drawHum} from './vacuum-art.mjs';
import {dashed,drawRugGoal,NIGHT_KINDS,drawNightPlat,drawNightFront,makeWave,stepWaves,drawWaves} from './night-art.mjs';
import {drawMirrorBack,drawMirrorFront} from './mirror-art.mjs';
import {drawFish,drawHeart,PINK_BANG} from './fish-art.mjs';
import {magicDot,drawMarks,LASER_STYLE} from './laser-art.mjs';
import {POSES,RATE,EYES,blend,tailAim} from './cat-pose.mjs';
import {CAT,catShapes,paint,drawCat,dotArt,drawDot} from './cat-art.mjs';
import {ending,rigPose,emoteOf,newRig,aimEyes,stepSprings,wearOf,endShift} from './cat-rig.mjs';
import {clamp,lerp,ease} from './util.mjs';
import {drawPillow,drawSkyFish,bigBoxBack,bigBoxFront} from './dream-art.mjs';
import {drawSecretHint} from './bonus-scene.mjs';
import {AirFX} from './air-fx.mjs';
import {LivingWorld,tubePose} from './living-world.mjs';
import {drawDark} from './dark-art.mjs';
import {HopCue} from './hop-cue.mjs';
import {drawHopCue,drawEcho} from './hop-art.mjs';
import {drawRoofSky,drawPawStars} from './roof-art.mjs';
import {endTime,staying} from './celebrate.mjs';

export {paint,drawCat,drawDot,drawShelf,drawSlip,drawRoomba,drawDog,drawPlat,drawTray,drawCushion,drawBox,drawSecretBox,itemBob,drawItem,wallStrip,floorStrip};

const TAU=Math.PI*2,PI=Math.PI,G_FALL=720,R=FINE,SW=60,SH=50,OX=30,OY=38,TRAIL=.18,SHAKE=.24,MAX_BITS=160;
const PAW_MARK=pawArt('#fffbd0');

function boxArt(p,t){
  if(p.kind==='box')return p.secret?(g,x,y,w)=>drawSecretBox(g,x,y,w,t):drawBox;
  return p.kind==='slip'?(g,x,y,w)=>drawSlip(g,x,y,w,p.dir??1,t):drawShelf;
}

export class Scene{
  constructor(){
    this.buf=surface(8,8);this.g=this.buf.getContext('2d');
    this.s=1;this.vw=W;this.vh=200;this.camX=0;this.camY=-200;
    this.bg=null;this.bgKey='';this.trail=[];this.bits=[];this.pops=[];this.puffs=[];
    this.calm=false;this.mood='';this.rig=null;this.pool=[];this.at=0;this.air=new AirFX();this.living=new LivingWorld();
    this.catBuf=surface(SW*R,SH*R);this.hop=new HopCue();
    this.shakeT=0;this.shakeF=0;
    this.look={cat:'',laser:''};this.hearts=[];this.waves=[];this.fishOwned=false;this.shooting=false;this.bitPool=[];this.prev={x:0,y:0,camX:0,camY:0};this.catPos=[0,0];
  }
  mark(world){const c=world.cat,prev=this.prev;prev.x=c.x;prev.y=c.y;prev.camX=this.camX;prev.camY=this.camY;}
  cheer(x,y){
    if(this.calm)return;
    for(let i=0;i<3;i++)this.hearts.push({x:x+(i-1)*7,y:y-i*2,vx:(i-1)*6,life:1.1+i*.15});
    if(this.rig)this.rig.vsy+=3;
  }
  heal(x,y){this.hearts.push({x,y,vx:0,life:1.2});}
  wave(x,y,amount){this.waves.push(makeWave(x,y,amount));}
  jolt(force){
    if(this.calm)return;
    this.shakeT=SHAKE;this.shakeF=force;
  }
  shakeShift(){
    if(this.calm||this.shakeT<=0)return [0,0];
    const a=this.shakeF*this.shakeT/SHAKE;
    return [Math.sin(this.shakeT*95)*a,Math.cos(this.shakeT*73)*a*.7];
  }
  stepHearts(dt){
    for(const h of this.hearts){h.x+=h.vx*dt;h.y-=16*dt;h.life-=dt;}
    this.hearts=this.hearts.filter(h=>h.life>0);
  }
  resize(cw,ch){
    const exact=Math.min(cw/150,ch/230),whole=Math.floor(exact);
    this.s=whole>=2&&whole/exact>.88?whole:exact;
    this.cw=cw;this.ch=ch;this.vw=cw/this.s;this.vh=ch/this.s;
    this.buf.width=Math.ceil(this.vw)+2;this.buf.height=Math.ceil(this.vh)+2;
    this.g=this.buf.getContext('2d');
    this.bgKey='';
  }
  span(world){return {top:world.level.top-52,bottom:34};}
  follow(world,dt,snap=false){
    const {top,bottom}=this.span(world);
    const wantY=this.vh>=bottom-top?(top+bottom)/2-this.vh/2:Math.max(top,Math.min(bottom-this.vh,world.cat.y-8-this.vh*.6));
    const wantX=this.vw>=W+16?W/2-this.vw/2:Math.max(-8,Math.min(W+8-this.vw,world.cat.x-this.vw/2));
    this.camY+=(wantY-this.camY)*(snap?1:ease(5.5,dt));
    this.camX+=(wantX-this.camX)*(snap?1:ease(4.5,dt));
    this.air.view(this.camY,this.vh);
  }
  toWorld(px,py){return {x:this.camX+px/this.s,y:this.camY+py/this.s};}
  toScreen(x,y){return [(x-this.camX)*this.s,(y-this.camY)*this.s];}
  addBit(x,y,vx,vy,life,color){
    if(this.bits.length>=MAX_BITS)return;
    const b=this.bitPool.pop()??{};Object.assign(b,{x,y,vx,vy,life,color});this.bits.push(b);
  }
  spark(x,y,colors,n=8,force=1){
    if(this.calm)return;
    for(let i=0;i<n;i++){const a=Math.random()*TAU,v=(30+Math.random()*60)*force;this.addBit(x,y,Math.cos(a)*v,Math.sin(a)*v-40*force,.5+Math.random()*.4,colors[i%colors.length]);}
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
  stepTrail(dt,L){
    for(const p of this.trail)p.life-=dt;
    if(L.on&&!L.memory){
      const last=this.trail[this.trail.length-1];
      if(last){
        const d=Math.hypot(L.x-last.x,L.y-last.y),n=Math.min(10,Math.floor(d/2.5));
        for(let i=1;i<n;i++)this.trail.push({x:lerp(last.x,L.x,i/n),y:lerp(last.y,L.y,i/n),life:TRAIL-(n-i)/n*dt});
      }
      this.trail.push({x:L.x,y:L.y,life:TRAIL});
    }
    this.trail=this.trail.filter(p=>p.life>0).slice(-48);
  }
  stepFrameSparks(dt,items){
    if(this.calm)return;
    for(const it of items){
      if(it.kind!=='frame'||it.state!=='fall'||Math.random()>=dt*24)continue;
      this.addBit(it.x+(Math.random()*2-1)*5,it.y-6+(Math.random()*2-1)*5,(Math.random()*2-1)*20,-20-Math.random()*20,.35+Math.random()*.2,Math.random()<.5?'#ffffff':'#fff09a');
    }
  }
  update(dt,world){
    this.shakeT=Math.max(0,this.shakeT-dt);
    for(const b of this.bits){b.vy+=260*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;}
    this.bitPool.push(...this.bits.filter(b=>b.life<=0));this.bits=this.bits.filter(b=>b.life>0);
    for(const p of this.puffs){const k=ease(5,dt);p.vx-=p.vx*k;p.vy-=p.vy*k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
    this.puffs=this.puffs.filter(p=>p.life>0);
    for(const p of this.pops){p.life-=dt;p.y-=18*dt;}
    this.pops=this.pops.filter(p=>p.life>0);
    this.stepTrail(dt,world.laser);
    this.stepFrameSparks(dt,world.items);
    this.stepHearts(dt);
    this.waves=stepWaves(this.waves,dt);
    this.stepBird(dt,world);
    this.animate(dt,world);
    this.air.update(dt,world,this.calm);
    this.living.step(dt,world);
    this.hop.step(dt,world);
  }
  stepBird(dt,world){
    const bird=world.goal;
    if(ending(world))this.stepFarewell(dt,world,bird);
    if(bird.state==='fly')this.flyBird(dt,bird);
  }
  stepFarewell(dt,world,bird){
    const prev=bird.endT;
    bird.endT=Math.min(endTime(world.level),prev+dt);
    if(prev>=.22||bird.endT<.22||bird.look==='bigbox'||staying(world))return;
    bird.state='fly';
    bird.flyT=0;
    if(!this.calm)this.sparkTakeoff(world.cat,bird);
  }
  sparkTakeoff(cat,bird){
    this.spark(bird.x,bird.y-5,['#6fb0f2','#d9eefc','#ffffff'],6,.55);
    this.spark(cat.x,cat.y-20,['#ffc63f','#fff09a','#ff3b4e','#ffffff'],8,1.2);
    if(bird.look==='trophy')this.spark(bird.x+(bird.flyDir<0?-4:4),bird.y-21,['#ffc63f','#fff09a','#ffffff'],3,.6);
  }
  flyBird(dt,bird){
    const prev=bird.flyT,t=prev+dt;
    bird.flyT=t;
    if(this.calm){
      if(t>.3)bird.state='gone';
      return;
    }
    bird.x=bird.flyX+bird.flyDir*36*(1-Math.exp(-3*t));
    bird.y=bird.flyY-40*t-Math.max(64,bird.flyY-this.camY)*t*t;
    if(Math.floor(t*16)>Math.floor(prev*16))this.spark(bird.x,bird.y-5,['#6fb0f2','#d9eefc','#ffffff'],2,.35);
    if(bird.y<this.camY-4)bird.state='gone';
  }
  rigFor(world){
    if(this.rig?.world===world)return this.rig;
        this.rig=newRig(world,rigPose(world,1,this.mood));
    return this.rig;
  }
  triggerImpulses(r,c){
    if(this.calm)return;
    if(c.land>r.land+1e-6){const hit=clamp(r.vy/380,.35,1);r.vsy-=3.2*hit;r.vsx+=2.4*hit;this.dust(c.x,c.y,hit);}
    if(!r.air&&c.air){const boing=c.jump?.from?.kind==='cushion'&&!c.jump.pounce;r.vsy+=boing?4.4:2.6;r.vsx-=boing?2.6:1.4;this.dust(c.x,c.y,boing?.6:.3);}
    if(r.face!==c.face&&!c.air){
      r.vsx-=3.5;
      if(r.clock-r.skid>=.18){r.skid=r.clock;this.dust(c.x,c.y,.2);}
    }
  }
  animate(dt,world){
    const r=this.rigFor(world),c=world.cat,calm=this.calm;
    r.clock+=dt;
    r.idle=c.air||c.run?0:r.idle+dt;
    r.pose=rigPose(world,r.idle,this.mood);
    const k=ease(RATE[r.pose],dt);
    for(const p of POSES)r.w[p]+=((p===r.pose?1:0)-r.w[p])*k;
    const speed=c.air?0:Math.abs(c.vx);
    if(!calm){r.ph+=speed*dt*TAU/16;r.wph+=(c.amague>0?74:36)*dt;r.vph+=40*dt;}
    r.gait+=(clamp(speed/50,0,1)-r.gait)*ease(10,dt);
    if(c.air){r.rise=clamp(-c.vy/260,-1,1);r.vy=c.vy;}
    const P=r.P=blend(r.w,{t:r.clock,br:calm?0:Math.sin(r.clock*1.8),hop:calm?0:Math.abs(Math.sin(r.clock*8)),gait:r.gait,ph:r.ph,rise:r.rise,wig:calm?0:Math.sin(r.wph),vib:calm?0:Math.sin(r.vph)*.6});
    const endSeq=ending(world);
    if(!calm)r.tph+=(endSeq?Math.max(P.tf,5):P.tf)*dt;
    const aim=tailAim(calm?{...P,tamp:0}:endSeq?{...P,tamp:Math.max(P.tamp,.24)}:P,r.tph);
    r.ang=r.ang?r.ang.map((a,i)=>a+(aim[i]-a)*ease(20-i*2.4,dt)):aim;
    aimEyes(r,world,P,dt);
    const tilt=calm?0:c.air?clamp(c.vy/560,-.42,.42):.04*r.gait;
    r.tilt+=(tilt-r.tilt)*ease(c.air?9:12,dt);
    const st=c.air?clamp(Math.abs(c.vy)/420,0,1)*.14:0;
    this.triggerImpulses(r,c);
    r.land=c.land;r.air=c.air;r.face=c.face;
    stepSprings(r,calm,1-st*.7+.1*r.w.crouch,1+st-.12*r.w.crouch,dt);
    const emote=emoteOf(world,this.mood);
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
  boxStamp(ctx,p,art,x,y,pose){
    this.stamp(ctx,g=>art(g,-p.w/2,-11,p.w),x,y,{w:p.w+12,h:20,ox:p.w/2+6,oy:16,...pose});
  }
  boxRest(ctx,p,art,now,age,calm,demo){
    const pop=calm||age>.3?1:clamp(age/.3,0,1);
    if(pop<1){this.boxStamp(ctx,p,art,p.x+p.w/2,p.y+11,{scale:.4+.6*pop+Math.sin(pop*PI)*.15});return;}
    if(!demo||calm){art(ctx,p.x,p.y,p.w);return;}
    ctx.save();ctx.translate(Math.sin(now*45)*1.4,0);art(ctx,p.x,p.y,p.w);ctx.restore();
  }
  boxShake(ctx,p,art,age,calm){
    const k=clamp(age/p.shakeFor,0,1),j=calm?0:Math.round(Math.sin(age*(30+40*k))*(.6+1.4*k));
    this.boxStamp(ctx,p,art,p.x+p.w/2+j,p.y+11,{rot:calm?0:Math.sin(age*25)*.05*k});
  }
  box(ctx,p,world,calm,t){
    const now=world.time,age=now-p.changed,art=boxArt(p,t);
    if(p.state==='rest')this.boxRest(ctx,p,art,now,age,calm,world.dog?.state==='demo'&&quakes(world.level,p));
    else if(p.state==='shake')this.boxShake(ctx,p,art,age,calm);
    else if(!calm&&age<.6)this.boxStamp(ctx,p,art,p.x+p.w/2,p.y+11+.5*G_FALL*age*age,{rot:age*3,alpha:1-age/.6,pivot:-5});
    if(p.secret)drawSecretHint(ctx,p,now,!world.cat.air&&world.cat.plat===p,calm);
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
    const heed=this.hop.ears(c),perk=world.tempt?.4:(heed?.perk??0)*.3;
    const P=perk?{...r.P,ear:Math.min(r.P.ear,-perk),turn:heed?.turn??0}:r.P;
    paint(g,catShapes(P,{eyes,lx:r.lx,ly:r.ly,blink:!this.calm&&r.clock%3.6<.11,angles:r.ang,claw:r.w.swipe>.5,wear:wearOf(r,c,this.look.cat,this.calm)}),R);
    const [px,py]=this.catPos,[dx,dy]=endShift(world,c,px,this.calm);
    const into=c.air?0:c.plat?.openK??0;
    ctx.save();
    if(into){ctx.beginPath();ctx.rect(px-60,py-90,120,91);ctx.clip();}
    ctx.translate(px+dx,py+dy-6+into*30);
    ctx.rotate(c.face*r.tilt);
    ctx.translate(0,6);
    ctx.scale(c.face*r.sx,r.sy);
    ctx.drawImage(this.catBuf,-OX,-OY,SW,SH);
    ctx.restore();
  }
  drawWorldPlats(ctx,world,ft,calm,top){
    for(const p of world.plats){
      if(NIGHT_KINDS.has(p.kind))drawNightPlat(ctx,p,world,ft,calm);
      else if(p.kind==='pillow')drawPillow(ctx,p,world.level.theme);
      else if(p.kind==='lamp')this.lamp(ctx,p,top);
      else if(p.kind==='slide')drawTray(ctx,p.x,p.y,p.w);
      else if(p.kind==='cushion')drawCushion(ctx,p.x,p.y,p.w,ft,calm?9:world.time-p.hitT);
      else if(p.kind==='box'||p.kind==='slip'||quakes(world.level,p))this.box(ctx,p,world,calm,ft);
    }
  }
  drawTarget(ctx,world){
    const q=world.target;
    if(!q||q===world.cat.plat||q.kind==='floor')return;
    if(world.reach&&!world.short){
      rect(ctx,q.x,q.y-2,q.w,2,'#fffbd0');
      for(const x of [q.x-9,q.x+q.w+2])ctx.drawImage(PAW_MARK,Math.round(x),Math.round(q.y-6));
      return;
    }
    const am=world.amague;
    ctx.globalAlpha=am?.55+.3*Math.sin(world.time*14):.6;
    dashed(ctx,q,am?'#ffc63f':'#ee3b48',am?[2,2]:[3,3]);
  }
  drawHints(ctx,world,t,calm){
    ctx.globalAlpha=calm?.3:.24+.1*Math.sin(t*5);
    ctx.fillStyle='#fffbd0';
    const shift=calm?0:(t*10)%6;
    for(const q of world.reachableFrom(world.cat.plat)){
      if(q===world.target||q.kind==='floor'||q.y>=world.cat.plat.y)continue;
      const end=q.x+q.w-1;
      for(let x=q.x+shift-6;x<end;x+=6){
        const a=Math.max(x,q.x),b=Math.min(x+3,end);
        if(b>a)ctx.fillRect(a,q.y-2,b-a,1);
      }
    }
    ctx.globalAlpha=1;
    drawRugGoal(ctx,world);
    this.drawTarget(ctx,world);
  }
  drawEmote(ctx,cat,t,calm){
    const r=this.rig;
    if(!r.emote)return;
    const [px,py]=this.catPos,icon=r.emote==='tempt'?PINK_BANG:ICON[r.emote];
    this.stamp(ctx,g=>{
      rect(g,-7,-6,14,12,CAT.o);rect(g,-6,-5,12,10,'#ffffff');rect(g,-1,6,3,2,CAT.o);rect(g,0,5,1,2,'#ffffff');
      g.drawImage(icon,Math.round(-icon.width/2),Math.round(-icon.height/2));
    },px+cat.face*2,py-34+(calm?0:Math.sin(t*6)),{w:20,h:20,ox:10,oy:9,scale:Math.max(0,r.pop),pivot:8});
  }
  drawLaser(ctx,world,ft,touchOrigin){
    const L=world.laser;
    if(!L.on||L.memory)return;
    const end=L.raw??L,from=touchOrigin??{x:this.camX+this.vw+16,y:this.camY+this.vh+16};
    ctx.globalAlpha=touchOrigin?.22:.13;ctx.strokeStyle='#ff3b4e';ctx.lineWidth=1;ctx.setLineDash([1,1]);
    ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(end.x,end.y);ctx.stroke();
    ctx.setLineDash([]);
    if(touchOrigin){
      ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(from.x,from.y,9,0,TAU);ctx.stroke();
      ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(from.x,from.y,11,0,TAU);ctx.stroke();
    }
    const style=LASER_STYLE[this.look.laser]?this.look.laser:'';
    if(style)return this.drawMagic(ctx,world,ft,style);
    ctx.fillStyle='#ff3b4e';
    for(const p of this.trail){
      const q=Math.max(0,p.life/TRAIL),z=.6+q*1.6;
      ctx.globalAlpha=.45*q;ctx.fillRect(p.x-z/2,p.y-z/2,z,z);
    }
    ctx.globalAlpha=1;
    this.air.drawBloom(ctx,L.x,L.y,ft,this.calm);
    this.stamp(ctx,g=>dotArt(g,ft,R),L.x,L.y,{w:26,h:26,ox:13,oy:13,k:R});
  }
  drawMagic(ctx,world,ft,style){
    const L=world.laser,still=world.stillT>.4;
    drawMarks(ctx,this.trail,style,TRAIL);
    this.stamp(ctx,g=>magicDot(g,ft,R,style,still),L.x,L.y,{w:30,h:30,ox:15,oy:15,k:R});
  }
  drawGoalBox(ctx,world,front){
    const goal=world.goal;
    if(goal?.look!=='bigbox')return;
    (front?bigBoxFront:bigBoxBack)(ctx,goal.x,goal.y);
  }
  drawTubes(ctx,world,calm){
    for(const it of world.items){
      const pose=it.state==='used'&&tubePose(it,calm);
      if(pose)this.stamp(ctx,tubeArt,it.x+pose.dx,it.y+pose.dy,{w:18,h:18,ox:9,oy:14,pivot:-5,...pose});
    }
  }
  drawGoalCue(ctx,world,t,calm){
    const cue=goalCueInfo(world,this.camX,this.camY,this.vw,this.vh);
    if(!cue)return;
    const y=cue.y+(calm?0:Math.sin(t*TAU/1.2));
    this.stamp(ctx,g=>goalCueArt(g,cue.above,cue.dark),cue.x,y,{w:14,h:18,ox:7,oy:9,alpha:cue.dark?.65:1});
  }
  draw(ctx,world,t,{calm=false,hints=true,mood,touchOrigin=null,alpha=1}={}){
    this.calm=calm;this.mood=mood;this.at=0;
    const cat=world.cat,camX=this.camX,camY=this.camY,[dx,dy]=this.shakeShift(),p=this.prev,a=clamp(alpha,0,1);
    this.catPos=[lerp(p.x,cat.x,a),lerp(p.y,cat.y,a)];this.camX=lerp(p.camX,camX,a)+dx;this.camY=lerp(p.camY,camY,a)+dy;
    this.paintWorld(ctx,world,t,{calm,hints,touchOrigin});
    this.camX=camX;this.camY=camY;
  }
  paintRoom(ctx,world,calm){
    const g=this.g,ox=Math.floor(this.camX),oy=Math.floor(this.camY),s=this.s;
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
    const bg=this.background(world);
    g.fillStyle=THEMES[world.level.theme].ceil;g.fillRect(0,0,this.buf.width,this.buf.height);
    g.drawImage(bg,this.bgAt[0]-ox,this.bgAt[1]-oy);
    g.translate(-ox,-oy);
    this.living.draw(g,world,calm);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(this.buf,-(this.camX-ox)*s,-(this.camY-oy)*s,this.buf.width*s,this.buf.height*s);
    ctx.setTransform(s,0,0,s,-this.camX*s,-this.camY*s);
  }
  paintStage(ctx,world,ft,calm){
    if(world.level.dream!==undefined)drawSkyFish(ctx,world.level,ft,calm);
    if(world.level.theme==='moonroof')drawRoofSky(ctx,world.level,ft,calm,this);
    drawHum(ctx,world,ft,calm);
    this.drawWorldPlats(ctx,world,ft,calm,world.level.top-34);
    drawMirrorBack(ctx,world,ft,calm);
    if(world.roomba)drawRoomba(ctx,world.roomba,ft,calm,world.time);
    if(world.dog)drawDog(ctx,world.dog,ft,calm,world.time);
    this.air.drawMotes(ctx,ft);
  }
  stampItem(ctx,it,ft,rot=0){
    const k=itemScale(it);
    this.stamp(ctx,g=>itemArt(g,it,ft,k),it.x,it.y+itemBob(it,ft),{w:36,h:36,ox:18,oy:28,k,rot,pivot:-5});
  }
  drawItems(ctx,world,ft,endSeq){
    for(const it of world.items){
      if(it.state==='gone'||withBox(it)||endSeq&&it.kind==='goal'||it.look==='bigbox'||it.tubeT!==undefined)continue;
      this.stampItem(ctx,it,ft,it.state==='fall'||it.state==='roll'?it.angle:0);
    }
  }
  drawPuffs(ctx){
    for(const p of this.puffs){
      const q=p.life/p.max,rad=p.r*(1.8-q*.8);
      this.stamp(ctx,g=>oval(g,0,0,rad*R,rad*R*.75,'#fff4e2'),p.x,p.y,{w:12,h:10,ox:6,oy:5,k:R,alpha:Math.min(1,q*1.6)*.7});
    }
  }
  drawBits(ctx){
    for(const h of this.hearts){ctx.globalAlpha=Math.min(1,h.life*2);drawHeart(ctx,h.x,h.y);}
    for(const b of this.bits){ctx.globalAlpha=Math.min(1,b.life*2);ctx.fillStyle=b.color;ctx.fillRect(b.x,b.y,2,2);}
    ctx.globalAlpha=1;
  }
  paintActors(ctx,world,ft,calm){
    const endSeq=ending(world),goal=world.goal;
    if(world.fish?.state==='rest')drawFish(ctx,world.fish,ft,{calm,owned:this.fishOwned});
    this.drawGoalBox(ctx,world,false);
    this.drawItems(ctx,world,ft,endSeq);
    this.drawPuffs(ctx);
    this.drawCatRig(ctx,world);
    this.drawTubes(ctx,world,calm);
    drawNightFront(ctx,world,ft,calm);
    drawMirrorFront(ctx,world);
    this.drawGoalBox(ctx,world,true);
    if(endSeq&&goal.state!=='gone'&&goal.look!=='bigbox')this.stampItem(ctx,goal,ft);
  }
  paintWorld(ctx,world,t,{calm,hints,touchOrigin}){
    const ft=calm?0:t,guide=hints&&world.status==='play';
    this.paintRoom(ctx,world,calm);
    this.paintStage(ctx,world,ft,calm);
    if(guide&&!world.cat.air)this.drawHints(ctx,world,t,calm);
    this.paintActors(ctx,world,ft,calm);
    drawDark(ctx,world,this);
    drawPawStars(ctx,world,calm);
    if(guide){
      drawEcho(ctx,this.hop,world,this);
      drawHopCue(ctx,this.hop,ft);
    }
    drawWaves(ctx,this.waves,calm);
    this.drawEmote(ctx,world.cat,t,calm);
    this.drawBits(ctx);
    this.drawLaser(ctx,world,ft,touchOrigin);
    this.drawGoalCue(ctx,world,ft,calm);
    ctx.globalAlpha=1;
    ctx.setTransform(1,0,0,1,0,0);
  }
}
