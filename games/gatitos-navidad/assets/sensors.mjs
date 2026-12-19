const D=Math.PI/180,RANGE=26,QUIET=2.5,CALM=14;
const AUDIO={audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}};
const limit=v=>Math.max(-1,Math.min(1,v));
const ease=(rate,dt)=>1-Math.exp(-rate*dt);

export const roll=(beta,gamma,angle=0)=>{
  const b=beta*D,g=gamma*D,a=angle*D;
  return Math.asin(limit(Math.cos(b)*Math.sin(g)*Math.cos(a)+Math.sin(b)*Math.sin(a)))/D;
};
export const lean=deg=>Math.abs(deg)<QUIET?0:limit((deg-Math.sign(deg)*QUIET)/(RANGE-QUIET));
export const turned=(win=globalThis)=>((win.screen?.orientation?.angle??win.orientation??0)%360+360)%360;

export function shakeMeter({rest=3.2,unit=1.5,calm=18,settle=2.5}={}){
  let gravity=null,smooth=0;
  return {
    feed(x,y,z,dt,withGravity=false){
      if(![x,y,z].every(Number.isFinite)||!(dt>0))return 0;
      dt=Math.min(dt,.1);
      let dx=x,dy=y,dz=z;
      if(withGravity){
        if(!gravity)gravity=[x,y,z];
        const k=ease(settle,dt);
        gravity[0]+=(x-gravity[0])*k;gravity[1]+=(y-gravity[1])*k;gravity[2]+=(z-gravity[2])*k;
        dx-=gravity[0];dy-=gravity[1];dz-=gravity[2];
      }
      smooth+=(Math.hypot(dx,dy,dz)-smooth)*ease(calm,dt);
      return Math.max(0,smooth-rest)*dt/unit;
    },
    reset(){gravity=null;smooth=0;}
  };
}

export function blowMeter({gate=.035,span=.16,ratio=3,rise=.03,fall=8,attack=10,release=6,ceil=.05}={}){
  let floor=null,level=0;
  return {
    feed(samples,dt){
      if(!samples?.length||!(dt>0))return level;
      let sum=0;
      for(const s of samples)sum+=s*s;
      const rms=Math.sqrt(sum/samples.length);
      if(floor===null)floor=Math.min(rms,ceil);
      else floor=Math.min(ceil,floor+(rms-floor)*ease(rms<floor?fall:rise,dt));
      const raw=Math.max(0,Math.min(1,(rms-Math.max(gate,floor*ratio))/span));
      level+=(raw-level)*ease(raw>level?attack:release,dt);
      return level;
    },
    get floor(){return floor??0;},
    get level(){return level;}
  };
}

const close=stream=>{for(const track of stream?.getTracks?.()||[])track.stop();};

function motionSensor(win,wait){
  const gyro={seen:false,roll:0,calm:null};
  const shaker=shakeMeter();
  let motionOn=false,motionSeen=false,shaken=0;
  const onOrientation=event=>{
    if(event.beta==null||event.gamma==null)return;
    gyro.seen=true;
    gyro.roll=roll(event.beta,event.gamma,turned(win));
  };
  const onMotion=event=>{
    const bare=event.acceleration,full=event.accelerationIncludingGravity;
    const use=bare&&bare.x!=null?bare:full&&full.x!=null?full:null;
    if(!use)return;
    motionSeen=true;
    const step=event.interval>1?event.interval/1000:event.interval>0?event.interval:1/60;
    const added=shaker.feed(use.x,use.y??0,use.z??0,step,use===full);
    if(motionOn)shaken+=added;
  };
  function unlisten(){
    win.removeEventListener?.('deviceorientation',onOrientation);
    win.removeEventListener?.('devicemotion',onMotion);
  }
  function stopMotion(){
    unlisten();
    motionOn=motionSeen=false;shaken=0;
    Object.assign(gyro,{seen:false,roll:0,calm:null});
    shaker.reset();
  }
  async function toggleMotion(){
    if(motionOn){stopMotion();return 'motionOff';}
    if(!win.isSecureContext)return 'motionHttps';
    const sensors=[win.DeviceMotionEvent,win.DeviceOrientationEvent].filter(Boolean);
    if(!sensors.length)return 'motionNone';
    const asks=sensors.filter(S=>typeof S.requestPermission==='function').map(S=>{try{return Promise.resolve(S.requestPermission()).catch(()=>'denied');}catch(_){return 'denied';}});
    if(asks.length&&(await Promise.all(asks)).some(answer=>answer!=='granted'))return 'motionDenied';
    win.addEventListener('deviceorientation',onOrientation);
    win.addEventListener('devicemotion',onMotion);
    for(let i=0;i<wait/100&&!gyro.seen&&!motionSeen;i++)await new Promise(done=>setTimeout(done,100));
    if(!gyro.seen&&!motionSeen){stopMotion();return 'motionSilent';}
    motionOn=true;shaken=0;gyro.calm=null;
    return 'motionOn';
  }
  function tilt(dt){
    if(!motionOn||!gyro.seen)return 0;
    gyro.calm=gyro.calm===null?gyro.roll:gyro.calm+(gyro.roll-gyro.calm)*ease(CALM,dt);
    return lean(gyro.calm);
  }
  function takeShake(){
    const amount=motionOn?shaken:0;
    shaken=0;
    return amount;
  }
  return {
    get on(){return motionOn;},
    toggleMotion,tilt,takeShake
  };
}

function micSensor(win,nav){
  let micOn=false,live=null,token=0,pending=0,source=null,analyser=null,buffer=null,bytes=null,meter=null,own=null;
  function release(){
    try{source?.disconnect();}catch(_){}
    source=analyser=buffer=bytes=meter=null;
    if(own){own.close?.().catch?.(()=>{});own=null;}
  }
  function stopBlow(){
    token++;pending=0;
    if(live){close(live);live=null;}
    release();
  }
  async function toggleMic(){
    if(micOn){stopBlow();micOn=false;return 'micOff';}
    if(!win.isSecureContext)return 'micHttps';
    if(!nav?.mediaDevices?.getUserMedia)return 'micNone';
    try{close(await nav.mediaDevices.getUserMedia(AUDIO));}
    catch(error){return /NotFound|Overconstrained|NotReadable/.test(error?.name||'')?'micNone':'micDenied';}
    micOn=true;
    return 'micOn';
  }
  async function startBlow(context){
    if(!micOn||live||pending)return false;
    const mine=pending=++token;
    let stream;
    try{stream=await nav.mediaDevices.getUserMedia(AUDIO);}
    catch(_){if(pending===mine)pending=0;return false;}
    if(mine!==token||win.document?.hidden){close(stream);if(pending===mine)pending=0;return false;}
    pending=0;
    try{
      let audio=typeof context==='function'?context():context;
      if(!audio){
        const Context=win.AudioContext||win.webkitAudioContext;
        audio=own=new Context();
      }
      if(audio.state&&audio.state!=='running')audio.resume?.().catch?.(()=>{});
      source=audio.createMediaStreamSource(stream);
      analyser=audio.createAnalyser();
      analyser.fftSize=1024;
      source.connect(analyser);
      buffer=new Float32Array(analyser.fftSize);
      if(!analyser.getFloatTimeDomainData)bytes=new Uint8Array(analyser.fftSize);
      meter=blowMeter();
      live=stream;
      for(const track of stream.getTracks?.()||[])track.addEventListener?.('ended',()=>{if(live===stream)stopBlow();});
      return true;
    }catch(_){
      close(stream);release();
      return false;
    }
  }
  function blow(dt){
    if(!live||!analyser)return 0;
    if(bytes){
      analyser.getByteTimeDomainData(bytes);
      for(let i=0;i<bytes.length;i++)buffer[i]=(bytes[i]-128)/128;
    }else analyser.getFloatTimeDomainData(buffer);
    return meter.feed(buffer,dt);
  }
  return {
    get on(){return micOn;},
    get live(){return !!live;},
    toggleMic,startBlow,stopBlow,blow
  };
}

export function createSensors({win=globalThis,nav=globalThis.navigator,wait=1500}={}){
  const motion=motionSensor(win,wait),mic=micSensor(win,nav);
  const {toggleMotion,tilt,takeShake}=motion,{toggleMic,startBlow,stopBlow,blow}=mic;
  const api={
    quiet:false,
    get motion(){return motion.on;},
    get mic(){return mic.on;},
    get micLive(){return mic.live;},
    toggleMotion,toggleMic,startBlow,stopBlow,tilt,takeShake,blow,
    buzz(pattern){
      if(api.quiet)return false;
      try{return !!nav?.vibrate?.(pattern);}catch(_){return false;}
    },
    stop(){stopBlow();}
  };
  return api;
}
