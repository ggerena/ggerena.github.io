export const FIELD={w:4,d:8,corner:2};
export const ROCOTO_R=.95, SEED_R=.42, CUSHION_R=.9;
export const DOOR_HALF=.62;
const STEP=1/120;
const PUSH=17, DRAG=2.5, SEED_DRAG=2.3, GRAVITY=26;

export const LEVELS=[
  {name:'A la puerta',goal:'Rocoto no cabe por la puerta. ¡Empuja tú a las semillitas!',time:45,help:.6,
    door:{x:0},cushions:[],
    seeds:[[-1.7,.2,'calma'],[.1,-2.2,'calma'],[1.8,-.6,'curiosa']]},
  {name:'Cojines saltarines',goal:'Los cojines rosados rebotan. Úsalos o esquívalos.',time:50,help:.55,
    door:{x:1.2},cushions:[[-.8,-2.8],[.8,1]],
    seeds:[[-2.6,-.6,'curiosa'],[.4,-4.6,'calma'],[2.7,-1.6,'saltarina'],[-1.6,1.4,'dormilona']]},
  {name:'Gravedad al revés',goal:'Aquí todo rueda al lado contrario de donde inclinas.',time:50,help:.6,flipped:true,
    door:{x:0},cushions:[],
    seeds:[[-2,-1,'calma'],[.3,-3,'curiosa'],[2,-.2,'calma']]},
  {name:'La puerta inquieta',goal:'La puerta se pasea. ¡Síguela!',time:60,help:.6,
    door:{x:0,sweep:1.5,pace:.55},cushions:[[0,-1.2]],
    seeds:[[-2.4,-2,'calma'],[2.4,-2.6,'saltarina'],[-2.2,1.6,'dormilona'],[2.3,1.4,'curiosa'],[.2,-4.4,'calma']]},
  {name:'La gran fiesta',goal:'La gravedad se da vuelta cada tanto. Mira el aviso.',time:80,help:.65,flips:{first:12,every:10,warn:3},
    door:{x:-1},cushions:[[.8,-3],[-.8,.8]],
    seeds:[[-2.7,-2,'calma'],[2.6,-1.2,'saltarina'],[0,-1.1,'curiosa'],[.6,-4.9,'calma'],[2.6,2.2,'dormilona'],[-2.8,2.4,'saltarina']]},
];

const TRAITS={
  calma:{roam:2,flee:1,tuft:1},
  curiosa:{roam:2.4,flee:.85,follow:2.2,tuft:2},
  saltarina:{roam:2.4,flee:1.15,hops:true,tuft:0},
  dormilona:{roam:1.4,flee:.9,sleeps:true,tuft:3},
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function starsFor(level,left){
  const share=left/level.time;
  return share>=.6?3:share>=.3?2:1;
}

export class World{
  constructor(index,random=Math.random){
    this.level=LEVELS[index];
    this.random=random;
    this.events=[];
    this.time=0;
    this.left=this.level.time;
    this.flipped=!!this.level.flipped;
    this.nextFlip=this.level.flips?.first??Infinity;
    this.warned=false;
    this.touched=false;
    this.travel=0;
    this.status='play';
    this.spare=0;
    this.door={x:this.level.door.x,open:1};
    this.rocoto={x:0,y:3.6,z:0,vx:0,vy:0,r:ROCOTO_R,mass:5,lively:0,stuck:0};
    this.cushions=this.level.cushions.map(([x,y])=>({x,y,r:CUSHION_R,hit:0}));
    this.seeds=this.level.seeds.map(([x,y,trait],i)=>({
      id:i,x,y,z:0,vx:0,vy:0,vz:0,r:SEED_R,mass:1,trait:TRAITS[trait],asleep:!!TRAITS[trait].sleeps,
      angle:random()*Math.PI*2,turn:random(),brave:0,squeeze:0,wall:null,pressed:false,rest:1+random()*3,giggle:0,
    }));
    this.total=this.seeds.length;
  }
  get saved(){return this.total-this.seeds.length;}
  emit(type,data={}){this.events.push({type,...data});}
  advance(dt,tilt){
    this.spare=Math.min(this.spare+dt,.1);
    while(this.spare>=STEP){
      this.spare-=STEP;
      if(this.status!=='play')break;
      this.step(STEP,tilt);
    }
    const events=this.events;
    this.events=[];
    return events;
  }
  step(dt,tilt){
    this.time+=dt;
    this.left=Math.max(0,this.left-dt);
    const {flips,door}=this.level;
    if(flips){
      const wait=this.nextFlip-this.time;
      if(!this.warned&&wait<=flips.warn){this.warned=true;this.emit('warn',{next:!this.flipped});}
      if(wait<=0){
        this.flipped=!this.flipped;
        this.warned=false;
        this.nextFlip+=flips.every;
        this.emit('flip',{flipped:this.flipped});
      }
    }
    if(door.sweep)this.door.x=door.x+door.sweep*Math.sin(this.time*door.pace);

    const size=Math.hypot(tilt.x,tilt.y),sign=this.flipped?-1:1,over=size>1?1/size:1;
    const pull={x:tilt.x*over*sign,y:tilt.y*over*sign};
    this.pull=pull;
    const ball=this.rocoto;
    if(size>.12){this.touched=true;if(Math.hypot(ball.vx,ball.vy)>.8)ball.lively=.6;}
    ball.lively=Math.max(0,ball.lively-dt);
    ball.stuck=Math.max(0,ball.stuck-dt);
    const drag=Math.exp(-DRAG*dt);
    ball.vx=(ball.vx+pull.x*PUSH*dt)*drag;
    ball.vy=(ball.vy+pull.y*PUSH*dt)*drag;
    const bx=ball.x,by=ball.y;
    ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
    this.bounceWall(ball,.45);
    for(const cushion of this.cushions)this.bounceCushion(ball,cushion);
    this.travel+=Math.hypot(ball.x-bx,ball.y-by);

    for(const seed of this.seeds)this.think(seed,pull,dt);
    for(let i=0;i<this.seeds.length;i++){
      const seed=this.seeds[i];
      for(let j=i+1;j<this.seeds.length;j++)this.collide(seed,this.seeds[j],.4);
      this.touchRocoto(seed);
      for(const cushion of this.cushions)if(seed.z<.4)this.bounceCushion(seed,cushion);
      seed.wall=this.bounceWall(seed,.35);
      this.squeeze(seed,dt);
    }
    this.seeds=this.seeds.filter(seed=>!this.enter(seed));
    if(!this.seeds.length){this.status='win';this.emit('win');}
    else if(this.left<=0){this.status='lose';this.emit('lose');}
  }
  think(seed,pull,dt){
    const {trait}=seed,ball=this.rocoto,door=this.door;
    seed.brave=Math.max(0,seed.brave-dt);
    seed.giggle=Math.max(0,seed.giggle-dt);
    if(seed.z>0||seed.vz>0){
      seed.vz-=GRAVITY*dt;
      seed.z+=seed.vz*dt;
      if(seed.z<=0){seed.z=0;seed.vz=0;this.emit('land',{seed});}
    }
    const away={x:seed.x-ball.x,y:seed.y-ball.y},gap=Math.hypot(away.x,away.y)||1;
    let ax=pull.x*1.6,ay=pull.y*1.6;
    const near=gap<2.9&&ball.lively>0;
    if(near&&!seed.asleep){
      if(!seed.brave&&seed.giggle<=0){seed.giggle=1.4;this.emit('giggle',{seed});}
      seed.brave=2.6;
    }
    const dx=door.x-seed.x,dy=-FIELD.d-seed.y,reach=Math.hypot(dx,dy)||1;
    if(!seed.asleep&&seed.z<=0){
      if(near){
        const force=13*trait.flee*(1-gap/3.4),help=this.level.help;
        const hx=away.x/gap+dx/reach*help,hy=away.y/gap+dy/reach*help,h=Math.hypot(hx,hy)||1;
        ax+=hx/h*force;ay+=hy/h*force;
      }else{
        seed.turn-=dt;
        if(seed.turn<=0){seed.turn=.7+this.random()*1.4;seed.angle+=(this.random()-.5)*2.6;}
        ax+=Math.cos(seed.angle)*trait.roam;ay+=Math.sin(seed.angle)*trait.roam;
        if(trait.follow&&gap>2.6&&gap<7){ax-=away.x/gap*trait.follow;ay-=away.y/gap*trait.follow;}
        if(trait.hops){
          seed.rest-=dt;
          if(seed.rest<=0){seed.rest=1.6+this.random()*2.4;seed.vz=5;this.emit('hop',{seed});}
        }
        const mx=FIELD.w-Math.abs(seed.x),my=FIELD.d-Math.abs(seed.y);
        if(mx<1.3){ax-=Math.sign(seed.x)*(1.3-mx)*5;seed.angle=Math.atan2(Math.sin(seed.angle),-Math.sign(seed.x)*Math.abs(Math.cos(seed.angle)));}
        if(my<1.5){ay-=Math.sign(seed.y)*(1.5-my)*5;seed.angle=Math.atan2(-Math.sign(seed.y)*Math.abs(Math.sin(seed.angle)),Math.cos(seed.angle));}
      }
      if(reach<2.3){
        const lure=seed.brave>0?15:-7;
        ax+=dx/reach*lure;ay+=dy/reach*lure;
      }
    }
    const drag=Math.exp(-(seed.z>0?.6:SEED_DRAG)*dt);
    seed.vx=(seed.vx+ax*dt)*drag;
    seed.vy=(seed.vy+ay*dt)*drag;
    seed.x+=seed.vx*dt;seed.y+=seed.vy*dt;
  }
  collide(a,b,bounce){
    const dx=b.x-a.x,dy=b.y-a.y,gap=Math.hypot(dx,dy)||.001,overlap=a.r+b.r-gap;
    if(overlap<=0||Math.abs(a.z-b.z)>.5)return 0;
    const nx=dx/gap,ny=dy/gap,sum=a.mass+b.mass;
    a.x-=nx*overlap*b.mass/sum;a.y-=ny*overlap*b.mass/sum;
    b.x+=nx*overlap*a.mass/sum;b.y+=ny*overlap*a.mass/sum;
    const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
    if(speed<=0)return .01;
    const impulse=(1+bounce)*speed/(1/a.mass+1/b.mass);
    a.vx-=impulse/a.mass*nx;a.vy-=impulse/a.mass*ny;
    b.vx+=impulse/b.mass*nx;b.vy+=impulse/b.mass*ny;
    return speed;
  }
  touchRocoto(seed){
    const speed=this.collide(this.rocoto,seed,.3);
    seed.pressed=speed>0;
    if(!speed||!this.rocoto.lively)return;
    if(seed.asleep){seed.asleep=false;this.emit('wake',{seed});}
    seed.brave=2.6;
    if(speed>1.6)this.emit('bop',{seed,speed});
  }
  squeeze(seed,dt){
    const ball=this.rocoto;
    if(!seed.wall||!seed.pressed||seed.z>0||!ball.lively){seed.squeeze=Math.max(0,seed.squeeze-dt);return;}
    seed.squeeze+=dt;
    if(seed.squeeze<.14)return;
    seed.squeeze=0;
    seed.vz=7.6;
    const dx=this.door.x-seed.x;
    if(seed.y<-FIELD.d+1.7){
      seed.vx=Math.sign(dx)*Math.min(5,Math.abs(dx)/.5);
      seed.vy=.4;
    }else{
      const tx=-seed.x*.5,ty=-3-seed.y,size=Math.hypot(tx,ty)||1;
      seed.vx=tx/size*4.6;seed.vy=ty/size*4.6;
    }
    seed.brave=2.6;
    this.emit('squeeze',{seed});
  }
  bounceWall(body,bounce){
    const R=FIELD.corner,cx=clamp(body.x,-FIELD.w+R,FIELD.w-R),cy=clamp(body.y,-FIELD.d+R,FIELD.d-R);
    const dx=body.x-cx,dy=body.y-cy,gap=Math.hypot(dx,dy),room=R-body.r;
    if(gap<=room)return null;
    const nx=-dx/gap,ny=-dy/gap;
    body.x=cx-nx*room;body.y=cy-ny*room;
    const speed=-(body.vx*nx+body.vy*ny);
    if(speed>0){
      body.vx+=(1+bounce)*speed*nx;body.vy+=(1+bounce)*speed*ny;
      if(body===this.rocoto){
        if(speed>1.4)this.emit('wall',{speed,nx,ny});
        if(ny>.9&&Math.abs(body.x-this.door.x)<.8&&!body.stuck){body.stuck=4;this.emit('stuck');}
      }
    }
    return {nx,ny};
  }
  bounceCushion(body,cushion){
    const dx=body.x-cushion.x,dy=body.y-cushion.y,gap=Math.hypot(dx,dy)||.001,overlap=body.r+cushion.r-gap;
    if(overlap<=0)return;
    const nx=dx/gap,ny=dy/gap,speed=-(body.vx*nx+body.vy*ny);
    body.x+=nx*overlap;body.y+=ny*overlap;
    if(speed<=0)return;
    const kick=Math.max(speed*.95,body===this.rocoto?4.4:3.4);
    body.vx+=(speed+kick)*nx;body.vy+=(speed+kick)*ny;
    this.emit('cushion',{cushion,speed,nx,ny,body});
  }
  enter(seed){
    if(seed.brave<=0||seed.z>.7||seed.y>-FIELD.d+seed.r+.22||Math.abs(seed.x-this.door.x)>DOOR_HALF)return false;
    this.emit('goal',{seed,count:this.saved+1});
    return true;
  }
  reason(){
    const {level}=this,missing=this.seeds.length;
    if(this.status==='win'){
      const left=Math.floor(this.left);
      return `¡Las ${this.total} semillitas cruzaron! ${left===0?'Fue justo a tiempo.':left===1?'Sobró 1 segundo.':`Sobraron ${left} segundos.`}`;
    }
    if(!this.touched)return 'Se acabó el tiempo y Rocoto no se movió.';
    if(missing===this.total)return 'Se acabó el tiempo y ninguna semillita cruzó la puerta.';
    return `Se acabó el tiempo. ${missing===1?'Faltó 1 semillita':`Faltaron ${missing} semillitas`} por cruzar.`;
  }
}
