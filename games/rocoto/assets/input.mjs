const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyS:'merge',ArrowDown:'merge',ShiftLeft:'merge',ShiftRight:'merge',KeyX:'merge'};
const RANGE=26, QUIET=2.5, NEAR=30, CALM=14, D=Math.PI/180;
const limit=v=>Math.max(-1,Math.min(1,v));
const safeCapture=(el,id)=>{try{el.setPointerCapture?.(id);}catch(_){}};
const steer=id=>id==='left'||id==='right';
const turned=()=>((screen.orientation?.angle??window.orientation??0)%360+360)%360;
export const roll=(beta,gamma,angle=0)=>{
  const b=beta*D,g=gamma*D,a=angle*D;
  return Math.asin(limit(Math.cos(b)*Math.sin(g)*Math.cos(a)+Math.sin(b)*Math.sin(a)))/D;
};
export const lean=deg=>Math.abs(deg)<QUIET?0:limit((deg-Math.sign(deg)*QUIET)/(RANGE-QUIET));

export class Input{
  constructor(canvas,ready){
    this.held=new Map();
    this.touches=new Map();
    this.zones=[];
    this.soft=0;
    this.used='';
    this.gyro={on:false,seen:false,roll:0,calm:null,zero:0};
    this.onOrientation=event=>{
      if(event.beta==null||event.gamma==null)return;
      Object.assign(this.gyro,{seen:true,roll:roll(event.beta,event.gamma,turned())});
    };
    const spot=event=>{const box=canvas.getBoundingClientRect();return [event.clientX-box.left,event.clientY-box.top];};
    canvas.addEventListener('pointerdown',event=>{
      if(!ready())return;
      event.preventDefault();
      this.used='touch';
      const id=this.find(...spot(event));
      if(!id)return;
      this.touches.set(event.pointerId,id);
      safeCapture(canvas,event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      const now=this.touches.get(event.pointerId);
      if(!now||!steer(now))return;
      const id=this.find(...spot(event),steer);
      if(id)this.touches.set(event.pointerId,id);
    });
    canvas.addEventListener('lostpointercapture',event=>this.touches.delete(event.pointerId));
    window.addEventListener('pointerup',event=>this.touches.delete(event.pointerId),true);
    window.addEventListener('pointercancel',event=>this.touches.delete(event.pointerId),true);
    window.addEventListener('keydown',event=>{
      const id=KEYS[event.code];
      if(!id||event.ctrlKey||event.metaKey||event.altKey||!ready())return;
      if(event.code==='Space'&&event.target?.tagName==='BUTTON')return;
      event.preventDefault();
      this.used='keys';
      this.held.set(event.code,id);
    });
    window.addEventListener('keyup',event=>this.held.delete(event.code));
    window.addEventListener('blur',()=>this.release());
    window.addEventListener('pagehide',()=>this.release());
    document.addEventListener('visibilitychange',()=>this.release());
    window.addEventListener('orientationchange',()=>{this.gyro.zero=0;this.gyro.calm=null;});
  }
  find(x,y,only=()=>true){
    let best='',least=NEAR;
    for(const zone of this.zones){
      if(!only(zone.id))continue;
      const far=Math.hypot(Math.max(zone.x-x,0,x-zone.x-zone.w),Math.max(zone.y-y,0,y-zone.y-zone.h));
      if(far<least){least=far;best=zone.id;}
    }
    return best;
  }
  release(){this.held.clear();this.touches.clear();this.soft=0;}
  center(){
    this.gyro.zero=this.gyro.seen?this.gyro.roll:0;
    this.gyro.calm=null;
  }
  async toggleGyro(){
    if(this.gyro.on){
      window.removeEventListener('deviceorientation',this.onOrientation);
      this.gyro={on:false,seen:false,roll:0,calm:null,zero:0};
      return '';
    }
    if(!window.isSecureContext)return 'gyroHttps';
    const Sensor=window.DeviceOrientationEvent;
    if(!Sensor)return 'gyroNone';
    if(typeof Sensor.requestPermission==='function'){
      const answer=await Sensor.requestPermission().catch(()=>'denied');
      if(answer!=='granted')return 'gyroDenied';
    }
    window.addEventListener('deviceorientation',this.onOrientation);
    for(let i=0;i<15&&!this.gyro.seen;i++)await new Promise(done=>setTimeout(done,100));
    if(!this.gyro.seen){
      window.removeEventListener('deviceorientation',this.onOrientation);
      return 'gyroSilent';
    }
    this.gyro.on=true;
    this.center();
    return '';
  }
  lean(dt){
    const {gyro}=this;
    if(!gyro.on||!gyro.seen)return 0;
    const rel=gyro.roll-gyro.zero;
    gyro.calm=gyro.calm===null?rel:gyro.calm+(rel-gyro.calm)*(1-Math.exp(-CALM*dt));
    return lean(gyro.calm);
  }
  read(dt){
    const down=new Set([...this.held.values(),...this.touches.values()]),both=down.has('left')&&down.has('right');
    const want=both?0:down.has('right')-down.has('left');
    this.soft+=(want-this.soft)*(1-Math.exp(-16*dt));
    if(!want&&Math.abs(this.soft)<.04)this.soft=0;
    this.down=down;
    const gyro=this.lean(dt);
    return {tilt:want||this.soft?this.soft:gyro,jump:both||down.has('jump'),merge:down.has('merge')};
  }
}
