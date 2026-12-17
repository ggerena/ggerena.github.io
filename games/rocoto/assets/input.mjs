const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyS:'merge',ArrowDown:'merge',ShiftLeft:'merge',ShiftRight:'merge',KeyX:'merge'};
const RANGE=20, QUIET=2, NEAR=30;
const limit=v=>Math.max(-1,Math.min(1,v));
const steer=id=>id==='left'||id==='right';

export class Input{
  constructor(canvas,ready){
    this.held=new Map();
    this.touches=new Map();
    this.zones=[];
    this.soft=0;
    this.used='';
    this.gyro={on:false,seen:false,beta:0,gamma:0,zero:null};
    this.onOrientation=event=>{
      if(event.beta===null||event.gamma===null)return;
      Object.assign(this.gyro,{seen:true,beta:event.beta,gamma:event.gamma});
      this.gyro.zero??={beta:event.beta,gamma:event.gamma};
    };
    const spot=event=>{const box=canvas.getBoundingClientRect();return [event.clientX-box.left,event.clientY-box.top];};
    canvas.addEventListener('pointerdown',event=>{
      if(!ready())return;
      event.preventDefault();
      this.used='touch';
      const id=this.find(...spot(event));
      if(!id)return;
      canvas.setPointerCapture?.(event.pointerId);
      this.touches.set(event.pointerId,id);
    });
    canvas.addEventListener('pointermove',event=>{
      const now=this.touches.get(event.pointerId);
      if(!now||!steer(now))return;
      const id=this.find(...spot(event),steer);
      if(id)this.touches.set(event.pointerId,id);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>this.touches.delete(event.pointerId));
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
    window.addEventListener('orientationchange',()=>this.center());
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
  center(){this.gyro.zero=this.gyro.seen?{beta:this.gyro.beta,gamma:this.gyro.gamma}:null;}
  async toggleGyro(){
    if(this.gyro.on){
      window.removeEventListener('deviceorientation',this.onOrientation);
      this.gyro={on:false,seen:false,beta:0,gamma:0,zero:null};
      return '';
    }
    if(!window.isSecureContext)return 'El giroscopio necesita una dirección https.';
    const Sensor=window.DeviceOrientationEvent;
    if(!Sensor)return 'Este equipo no tiene giroscopio.';
    if(typeof Sensor.requestPermission==='function'){
      const answer=await Sensor.requestPermission().catch(()=>'denied');
      if(answer!=='granted')return 'Falta el permiso de movimiento. Puedes jugar con los botones.';
    }
    window.addEventListener('deviceorientation',this.onOrientation);
    for(let i=0;i<15&&!this.gyro.seen;i++)await new Promise(done=>setTimeout(done,100));
    if(!this.gyro.seen){
      window.removeEventListener('deviceorientation',this.onOrientation);
      return 'No llegó señal del giroscopio. Puedes jugar con los botones.';
    }
    this.gyro.on=true;
    this.center();
    return '';
  }
  lean(){
    const {gyro}=this;
    if(!gyro.on||!gyro.zero)return 0;
    const beta=gyro.beta-gyro.zero.beta,gamma=gyro.gamma-gyro.zero.gamma;
    const angle=((screen.orientation?.angle??window.orientation??0)+360)%360;
    const side=angle===90?beta:angle===270?-beta:angle===180?-gamma:gamma;
    return Math.abs(side)<QUIET?0:limit((side-Math.sign(side)*QUIET)/RANGE);
  }
  read(dt){
    const down=new Set([...this.held.values(),...this.touches.values()]),both=down.has('left')&&down.has('right');
    const want=both?0:down.has('right')-down.has('left');
    this.soft+=(want-this.soft)*(1-Math.exp(-16*dt));
    if(!want&&Math.abs(this.soft)<.04)this.soft=0;
    this.down=down;
    return {tilt:want||this.soft?this.soft:this.lean(),jump:both||down.has('jump'),merge:down.has('merge')};
  }
}
