const KEYS={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const RANGE=18, QUIET=1.5;
const limit=v=>Math.max(-1,Math.min(1,v));

export class Input{
  constructor(canvas,ready){
    this.held=new Set();
    this.soft={x:0,y:0};
    this.stick=null;
    this.gyro={on:false,seen:false,beta:0,gamma:0,zero:null};
    this.onOrientation=event=>{
      if(event.beta===null||event.gamma===null)return;
      Object.assign(this.gyro,{seen:true,beta:event.beta,gamma:event.gamma});
      this.gyro.zero??={beta:event.beta,gamma:event.gamma};
    };
    canvas.addEventListener('pointerdown',event=>{
      if(!ready()||this.stick)return;
      event.preventDefault();
      canvas.setPointerCapture?.(event.pointerId);
      this.stick={id:event.pointerId,x0:event.clientX,y0:event.clientY,x:event.clientX,y:event.clientY};
    });
    canvas.addEventListener('pointermove',event=>{
      if(event.pointerId===this.stick?.id){this.stick.x=event.clientX;this.stick.y=event.clientY;}
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      canvas.addEventListener(type,event=>{if(event.pointerId===this.stick?.id)this.stick=null;});
    }
    window.addEventListener('keydown',event=>{
      if(!KEYS[event.code]||event.ctrlKey||event.metaKey||event.altKey)return;
      if(ready())event.preventDefault();
      this.held.add(event.code);
    });
    window.addEventListener('keyup',event=>this.held.delete(event.code));
    window.addEventListener('blur',()=>this.release());
    window.addEventListener('orientationchange',()=>this.center());
  }
  release(){this.held.clear();this.stick=null;this.soft={x:0,y:0};}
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
      if(answer!=='granted')return 'Falta el permiso de movimiento. Puedes jugar con el dedo.';
    }
    window.addEventListener('deviceorientation',this.onOrientation);
    for(let i=0;i<15&&!this.gyro.seen;i++)await new Promise(done=>setTimeout(done,100));
    if(!this.gyro.seen){
      window.removeEventListener('deviceorientation',this.onOrientation);
      return 'No llegó señal del giroscopio. Puedes jugar con el dedo.';
    }
    this.gyro.on=true;
    this.center();
    return '';
  }
  read(dt,radius){
    const {stick,gyro,held,soft}=this;
    if(stick){
      let dx=stick.x-stick.x0,dy=stick.y-stick.y0;
      const size=Math.hypot(dx,dy);
      if(size>radius){
        stick.x0+=dx*(1-radius/size);stick.y0+=dy*(1-radius/size);
        dx*=radius/size;dy*=radius/size;
      }
      const power=Math.hypot(dx,dy)/radius;
      return power<.14?{x:0,y:0}:{x:dx/radius,y:dy/radius};
    }
    let kx=0,ky=0;
    for(const code of held){kx+=KEYS[code][0];ky+=KEYS[code][1];}
    const size=Math.hypot(kx,ky)||1,ease=1-Math.exp(-14*dt);
    soft.x+=(kx/size-soft.x)*ease;soft.y+=(ky/size-soft.y)*ease;
    if(kx||ky||Math.hypot(soft.x,soft.y)>.05)return {...soft};
    if(!gyro.on||!gyro.zero)return {x:0,y:0};
    const beta=gyro.beta-gyro.zero.beta,gamma=gyro.gamma-gyro.zero.gamma;
    const angle=((screen.orientation?.angle??window.orientation??0)+360)%360;
    const [x,y]=angle===90?[beta,-gamma]:angle===270?[-beta,gamma]:angle===180?[-gamma,-beta]:[gamma,beta];
    const trim=v=>Math.abs(v)<QUIET?0:limit((v-Math.sign(v)*QUIET)/RANGE);
    return {x:trim(x),y:trim(y)};
  }
}
