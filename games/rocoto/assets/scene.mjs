import {SIN,COS,IDENTITY,multiply,rotation,picture} from './voxel.mjs?v=1';
import {FIELD} from './world.mjs?v=1';
import {C,ICON,surface,noise,blit,bitmap} from './pixel.mjs?v=1';

export const P=20;
const FLOOR=P*SIN, RISE=P*COS;
const THEMES=[
  {sky:['#aadcf3','#bfe6f5','#d3eff5','#e6f6ee'],cloud:'#ffffff',shade:'#e3f3fa',floor:['#d4efbc','#cbeab2'],detail:['#bfe3a5','#e2f5cf'],petal:['#f3dfb9','#efcfcf'],rim:'#4fb07a',edge:'#b9dfa0',soil:['#d9a877','#c48f63','#e6bd8d'],tint:null},
  {sky:['#c9b0ee','#d6c2f3','#e6d4f5','#f6e4f1'],cloud:'#fff4fb',shade:'#f0ddf3',floor:['#e7dbf7','#ded0f2'],detail:['#d0bfea','#f2eafc'],petal:['#f6e3f3','#d9c6f5'],rim:'#8d76c9',edge:'#cbb8e8',soil:['#b99ad6','#a181c2','#cdb2e4'],tint:'#8a5ad0'},
];
const inside=(x,y,grow)=>{
  const r=FIELD.corner+grow,dx=Math.max(0,Math.abs(x)-FIELD.w+FIELD.corner),dy=Math.max(0,Math.abs(y)-FIELD.d+FIELD.corner);
  return Math.hypot(dx,dy)<=r;
};

export class Scene{
  constructor(sprites){
    this.sprites=sprites;
    this.still=new Map();
    this.canvas=surface(1,1);
    this.sparks=[];
    this.reveal=1;
    this.flipped=false;
    this.reset();
  }
  reset(){
    this.ball={m:IDENTITY,size:[1,1,1],speed:[0,0,0],look:[0,0],canvas:surface(1,1),x:0,y:0,mood:'',until:0};
    this.minis=new Map();
    this.pads=new Map();
    this.leaving=[];
    this.sparks=[];
    this.doorAngle=0;
    this.rattle=0;
  }
  get(key,turn=0,sz=1){
    const id=key+'|'+turn.toFixed(2)+'|'+sz.toFixed(2);
    if(!this.still.has(id))this.still.set(id,picture(this.sprites[key],turn?rotation(0,0,1,turn):IDENTITY,[2-sz,2-sz,sz].map((v,i)=>i<2?1+(v-1)*.5:v)));
    return this.still.get(id);
  }
  resize(w,h,ox,oy){
    if(this.w===w&&this.h===h&&this.ox===ox&&this.oy===oy)return;
    this.w=w;this.h=h;this.ox=ox;this.oy=oy;
    this.canvas.width=w;this.canvas.height=h;
    this.stages=THEMES.map(theme=>this.paint(theme));
  }
  at(x,y,z=0){return [this.ox+x*P,this.oy+y*FLOOR-z*RISE];}
  paint(theme){
    const {w,h,ox,oy}=this,random=noise(11);
    const sky=surface(w,h),g=sky.getContext('2d'),bands=theme.sky;
    for(let y=0;y<h;y++){
      const k=y/h*(bands.length-1),i=Math.min(bands.length-2,Math.floor(k)),part=k-i;
      for(let x=0;x<w;x+=2){
        const grain=((x>>1)%2+(y%2)*2)/4*.7+.15;
        g.fillStyle=bands[part>grain?i+1:i];g.fillRect(x,y,2,1);
      }
    }
    const island=surface(w,h),s=island.getContext('2d');
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const fx=(x-ox+.5)/P,fy=(y-oy+.5)/FLOOR;
      let fill=null;
      if(inside(fx,fy,0)){
        const wave=Math.floor((fy+.42*Math.sin(fx*1.25+.6)+20)/1.7)%2;
        fill=inside(fx,fy,-.16)?theme.floor[wave]:theme.edge;
      }else if(inside(fx,fy,1))fill=theme.rim;
      else for(let k=1;k<=17;k++)if(inside(fx,fy-k/FLOOR,1)){
        const wave=k+Math.round(2*Math.sin(x*.22)+1.2*Math.sin(x*.5));
        fill=k>=17||k===1?theme.soil[1]:wave<6?theme.soil[2]:wave<12?theme.soil[0]:theme.soil[1];
        break;
      }
      if(fill){s.fillStyle=fill;s.fillRect(x,y,1,1);}
    }
    const tuft=bitmap('.x...x.\nx.x.x.x\n..x.x..',{x:theme.detail[0]}),dot=bitmap('xx\nxx',{x:theme.detail[1]});
    const petals=theme.petal.map(x=>bitmap('.x.\nx.x\n.x.',{x}));
    for(let i=0;i<46;i++){
      const x=(random()*2-1)*FIELD.w,y=(random()*2-1)*FIELD.d,pick=random();
      if(inside(x,y,-.7))blit(s,pick<.34?tuft:pick<.7?dot:petals[i%2],...this.at(x,y),{center:true});
    }
    const front=surface(w,h),f=front.getContext('2d'),bushes=[];
    const ring=(grow,step,kinds,test)=>{
      const R=FIELD.corner+grow,ix=FIELD.w-FIELD.corner,iy=FIELD.d-FIELD.corner,arc=R*Math.PI/2;
      const total=4*(ix+iy)+4*arc,count=Math.round(total/step);
      for(let i=0;i<count;i++){
        let at=i/count*total;
        const parts=[[2*ix,k=>[-ix+k,-iy-R]],[arc,k=>[ix+R*Math.sin(k/R),-iy-R*Math.cos(k/R)]],[2*iy,k=>[ix+R,-iy+k]],[arc,k=>[ix+R*Math.cos(k/R),iy+R*Math.sin(k/R)]],
          [2*ix,k=>[ix-k,iy+R]],[arc,k=>[-ix-R*Math.sin(k/R),iy+R*Math.cos(k/R)]],[2*iy,k=>[-ix-R,iy-k]],[arc,k=>[-ix-R*Math.cos(k/R),-iy-R*Math.sin(k/R)]]];
        for(const [length,place] of parts){
          if(at<=length){const [x,y]=place(at);if(test(y))bushes.push({x,y,kind:kinds(i),turn:(random()-.5)*.8});break;}
          at-=length;
        }
      }
    };
    ring(.95,.9,()=>0,y=>y<-6.4);
    ring(.48,.92,i=>i%4===1?1:i%7===3?2:0,()=>true);
    bushes.sort((a,b)=>a.y-b.y);
    for(const {x,y,kind,turn} of bushes){
      const image=this.get('bush'+kind,turn);
      blit(y>6.2?f:s,image,...this.at(x,y),{center:true});
    }
    if(theme.tint){
      const veil=layer=>{
        layer.globalCompositeOperation='source-atop';layer.globalAlpha=.3;layer.fillStyle=theme.tint;
        layer.fillRect(0,0,w,h);layer.globalAlpha=1;layer.globalCompositeOperation='source-over';
      };
      veil(f);
      const hedge=surface(w,h),q=hedge.getContext('2d');
      for(const {x,y,kind,turn} of bushes)if(y<=6.2)blit(q,this.get('bush'+kind,turn),...this.at(x,y),{center:true});
      veil(q);
      s.drawImage(hedge,0,0);
    }
    const cloud=surface(62,26),c=cloud.getContext('2d');
    for(const [color,down] of [[theme.shade,2],[theme.cloud,0]])for(const [x,y,r] of [[14,16,8],[27,11,10],[40,13,9],[49,17,7]]){
      c.fillStyle=color;
      for(let k=-r;k<=r;k++){const half=Math.round(Math.sqrt(r*r-k*k));if(y+k+down<24)c.fillRect(x-half,y+k+down,half*2,1);}
    }
    return {sky,island,front,cloud};
  }
  backdrop(g,stage,t){
    g.drawImage(stage.sky,0,0);
    [[.12,.2,3.1],[.62,.06,2.2],[.3,.93,2.7],[.8,.97,1.8]].forEach(([x,y,pace])=>{
      const span=this.w+80;
      g.drawImage(stage.cloud,Math.round((x*span+t*pace)%span-70),Math.round(this.h*y-10));
    });
    g.drawImage(stage.island,0,0);
  }
  shade(g,x,y,r,alpha=.24){
    const [cx,cy]=this.at(x,y),ry=r*SIN;
    g.fillStyle=`rgba(67,33,63,${alpha})`;
    for(let k=-Math.round(ry);k<=ry;k++){
      const half=Math.round(r*Math.sqrt(Math.max(0,1-(k/ry)**2)));
      if(half)g.fillRect(Math.round(cx)-half,Math.round(cy)+k,half*2,1);
    }
  }
  spark(x,y,z,kind,count,color){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2,v=1+Math.random()*2.4;
      this.sparks.push({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:3+Math.random()*4,life:.6+Math.random()*.5,kind,color:Array.isArray(color)?color[i%color.length]:color});
    }
  }
  nudge(nx,ny,force){
    const s=this.ball.speed,k=Math.min(1,force)*5.2;
    s[0]+=k*(.5*Math.abs(ny)-Math.abs(nx));
    s[1]+=k*(.5*Math.abs(nx)-Math.abs(ny));
    s[2]+=k*.45;
  }
  mood(name,seconds,t){this.ball.mood=name;this.ball.until=t+seconds;}
  flip(flipped,instant){
    if(flipped===this.flipped)return;
    this.flipped=flipped;
    this.reveal=instant?1:0;
  }
  roll(state,body,dt){
    const dx=body.x-state.x,dy=body.y-state.y,path=Math.hypot(dx,dy);
    state.x=body.x;state.y=body.y;
    if(path>1e-4&&path<1)state.m=multiply(rotation(-dy/path,dx/path,0,path/body.r),state.m);
    const speed=dt?path/dt:0;
    if(speed<.7){
      const [ux,uy,uz]=[state.m[2],state.m[5],state.m[8]],side=Math.hypot(ux,uy);
      if(uz<.9999){
        const angle=Math.atan2(side,uz)*(1-Math.exp(-7*dt));
        state.m=multiply(side>1e-4?rotation(uy/side,-ux/side,0,angle):rotation(1,0,0,angle+.01),state.m);
      }
    }
    const ease=1-Math.exp(-9*dt),power=Math.min(1,speed/3.5);
    state.look[0]+=((path?dx/path:0)*power-state.look[0])*ease;
    state.look[1]+=((path?dy/path:0)*power-state.look[1])*ease;
    return speed;
  }
  update(dt,world,t,show){
    const {ball}=this;
    this.reveal=Math.min(1,this.reveal+dt*1.5);
    const speed=this.roll(ball,world.rocoto,dt);
    for(let i=0;i<3;i++){
      const rest=i===2?1+.018*Math.sin(t*2.8)*(speed<1?1:0):1;
      ball.speed[i]+=((rest-ball.size[i])*230-ball.speed[i]*13)*dt;
      ball.size[i]=Math.max(.6,Math.min(1.4,ball.size[i]+ball.speed[i]*dt));
    }
    for(const seed of world.seeds){
      if(!this.minis.has(seed.id))this.minis.set(seed.id,{m:IDENTITY,look:[0,0],canvas:surface(1,1),x:seed.x,y:seed.y,blink:Math.random()*4});
      this.roll(this.minis.get(seed.id),seed,dt);
    }
    for(const cushion of world.cushions){
      if(!this.pads.has(cushion))this.pads.set(cushion,{size:1,speed:0,awake:0});
      const pad=this.pads.get(cushion);
      pad.speed+=((1-pad.size)*260-pad.speed*11)*dt;
      pad.size=Math.max(.6,Math.min(1.35,pad.size+pad.speed*dt));
      pad.awake=Math.max(0,pad.awake-dt);
    }
    for(const gone of this.leaving)gone.life-=dt;
    this.leaving=this.leaving.filter(gone=>gone.life>0);
    this.doorAngle+=((show.open?1.75:0)-this.doorAngle)*(1-Math.exp(-7*dt));
    this.rattle=Math.max(0,this.rattle-dt);
    for(const s of this.sparks){
      s.life-=dt;s.vz-=14*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z=Math.max(0,s.z+s.vz*dt);
    }
    this.sparks=this.sparks.filter(s=>s.life>0);
  }
  hit(cushion){
    const pad=this.pads.get(cushion);
    if(pad){pad.speed=-7;pad.awake=.7;}
  }
  leave(seed,door){
    const mini=this.minis.get(seed.id);
    if(mini)this.leaving.push({seed:{...seed},mini,life:.42,x0:seed.x,y0:seed.y,door});
  }
  draw(world,t,show){
    const g=this.canvas.getContext('2d');
    g.imageSmoothingEnabled=false;
    const now=this.stages[+this.flipped],before=this.stages[+!this.flipped];
    if(this.reveal<1){
      const [cx,cy]=this.at(world.rocoto.x,world.rocoto.y),far=Math.hypot(this.w,this.h)*this.reveal**1.4;
      this.backdrop(g,before,t);
      g.save();g.beginPath();g.arc(cx,cy,far,0,7);g.clip();
      this.backdrop(g,now,t);
      g.restore();
    }else this.backdrop(g,now,t);

    const door=world.door.x;
    if(show.goal){
      const pulse=show.calm?.5:.5+.5*Math.sin(t*4);
      const [gx,gy]=this.at(door,-7.4);
      for(const [r,color] of [[18+pulse*2,'#fff3b066'],[12+pulse*2,'#ffe88a99']]){
        g.fillStyle=color;
        for(let k=-Math.round(r*.6);k<=r*.6;k++){const half=Math.round(r*Math.sqrt(Math.max(0,1-(k/(r*.6))**2)));g.fillRect(Math.round(gx)-half,Math.round(gy)+k,half*2,1);}
      }
    }
    const [fx,fy]=this.at(door,-FIELD.d-.1);
    blit(g,this.get('frame'),fx,fy,{center:true});
    for(const {seed,mini,life,x0,y0} of this.leaving){
      const k=1-life/.42;
      this.mini(g,{...seed,x:x0+(door-x0)*k,y:y0+(-FIELD.d-.35-y0)*k,z:Math.sin(k*Math.PI)*.35,brave:1},mini,t,1-k*.45);
    }
    const swing=Math.round((this.doorAngle+(this.rattle?Math.sin(t*50)*.12*this.rattle:0))*14)/14;
    blit(g,this.get('panel',Math.max(0,swing)),...this.at(door-.62,-FIELD.d+.16),{center:true});

    const items=[];
    for(const cushion of world.cushions)items.push([cushion.y,()=>this.cushion(g,cushion)]);
    for(const seed of world.seeds)items.push([seed.y,()=>this.mini(g,seed,this.minis.get(seed.id),t)]);
    items.push([world.rocoto.y,()=>this.rocoto(g,world,t,show)]);
    items.sort((a,b)=>a[0]-b[0]).forEach(([,paint])=>paint());
    if(this.reveal<1){
      g.drawImage(before.front,0,0);
      const [cx,cy]=this.at(world.rocoto.x,world.rocoto.y);
      g.save();g.beginPath();g.arc(cx,cy,Math.hypot(this.w,this.h)*this.reveal**1.4,0,7);g.clip();
      g.drawImage(now.front,0,0);g.restore();
    }else g.drawImage(now.front,0,0);
    for(const s of this.sparks){
      const [x,y]=this.at(s.x,s.y,s.z);
      g.globalAlpha=Math.min(1,s.life*4);
      if(s.kind==='bit'){g.fillStyle=s.color;g.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);}
      else blit(g,s.kind,x,y,{center:true});
    }
    g.globalAlpha=1;
  }
  cushion(g,cushion){
    const pad=this.pads.get(cushion)??{size:1,awake:0};
    this.shade(g,cushion.x+.08,cushion.y+.12,19);
    const image=this.get('cushion',0,Math.round(pad.size*25)/25),[x,y]=this.at(cushion.x,cushion.y);
    blit(g,image,x,y,{center:true});
    const face=y-5*pad.size;
    for(const side of [-1,1])blit(g,pad.awake?'awake':'nap',x+side*6,face,{center:true});
    blit(g,'miniMouth',x,face+5,{center:true});
  }
  project(look,r,size,reach){
    let [x,y,z]=[look[0]*reach,COS+look[1]*reach,SIN];
    const length=Math.hypot(x,y,z);
    return (side,up)=>{
      const tx=x/length+side,ty=y/length-up*SIN,tz=z/length+up*COS,n=Math.hypot(tx,ty,tz);
      return [tx/n*r*size[0],ty/n*r*size[1]*SIN-tz/n*r*size[2]*COS];
    };
  }
  mini(g,seed,state,t,zoom=1){
    if(!state)return;
    const lift=seed.z,r=seed.r*P*zoom;
    this.shade(g,seed.x+.04,seed.y+.05,Math.max(3,8*zoom-lift*1.5),.26);
    const key='seed'+seed.trait.tuft;
    picture(this.sprites[key],state.m,[zoom,zoom,zoom],state.canvas);
    const [x,y]=this.at(seed.x,seed.y,lift+seed.r*zoom);
    blit(g,state.canvas,x,y,{center:true});
    const face=this.project(state.look,r*.86,[1,1,1],.8);
    const blink=(t+state.blink)%3.6<.12,happy=seed.brave>0&&!seed.asleep;
    for(const side of [-1,1]){
      const [ex,ey]=face(side*.42,.06);
      if(seed.asleep||blink)blit(g,'miniShut',x+ex,y+ey,{center:true});
      else{
        blit(g,'miniEye',x+ex,y+ey,{center:true});
        g.fillStyle=C.ink;
        g.fillRect(Math.round(x+ex-1+state.look[0]*1.4),Math.round(y+ey-1.5+state.look[1]*1.4),2,3);
      }
    }
    const [mx,my]=face(0,-.5);
    if(happy)blit(g,'miniMouth',x+mx,y+my,{center:true});
    if(seed.asleep)for(let i=0;i<2;i++){
      const k=(t*.6+i*.5)%1;
      g.globalAlpha=1-k;blit(g,'zed',x+7+k*7,y-8-k*13);g.globalAlpha=1;
    }
  }
  rocoto(g,world,t,show){
    const body=world.rocoto,state=this.ball,{size}=state,lift=show.jump??0;
    this.shade(g,body.x+.08,body.y+.1,19-lift*3,.26);
    if(world.pull&&show.arrow){
      const {x:px,y:py}=world.pull,power=Math.hypot(px,py);
      if(power>.15)for(let i=0;i<3;i++){
        const far=1.4+i*.36+.6*Math.max(0,-py/power),[dx,dy]=this.at(body.x+px/power*far,body.y+py/power*far),s=4-i;
        g.fillStyle=C.ink;g.fillRect(Math.round(dx)-s/2-1|0,Math.round(dy)-s/2-1|0,s+2,s+2);
        g.fillStyle=world.flipped?C.lilac:C.sunL;g.fillRect(Math.round(dx)-s/2|0,Math.round(dy)-s/2|0,s,s);
      }
    }
    picture(this.sprites.rocoto,state.m,size,state.canvas);
    const [x,y]=this.at(body.x,body.y,lift+body.r*size[2]);
    blit(g,state.canvas,x,y,{center:true});
    const face=this.project(state.look,18.4,size,.62),mood=t<state.until?state.mood:show.mood;
    const blink=t%3.9<.13,shut=mood==='happy'?'eyeHappy':mood==='ouch'?'eyeOuch':mood==='dizzy'?'eyeDizzy':blink?'eyeShut':null;
    for(const side of [-1,1]){
      const [ex,ey]=face(side*.36,.06);
      if(shut)blit(g,shut,x+ex,y+ey,{center:true,flip:side>0&&shut==='eyeOuch'});
      else{
        blit(g,'eye',x+ex,y+ey,{center:true});
        blit(g,'pupil',x+ex+state.look[0]*2,y+ey+.5+state.look[1]*2.4,{center:true});
        if(mood==='worry'||mood==='sad')blit(g,'brow',x+ex,y+ey-7,{center:true,flip:side<0});
      }
      const [cx,cy]=face(side*.72,-.26);
      blit(g,'cheek',x+cx,y+cy,{center:true});
    }
    const [mx,my]=face(0,-.42);
    blit(g,mood==='happy'?'grin':mood==='ouch'||mood==='dizzy'||mood==='worry'?'oh':mood==='sad'?'sad':'smile',x+mx,y+my,{center:true});
  }
}
