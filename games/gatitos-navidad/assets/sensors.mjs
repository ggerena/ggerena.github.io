const D=Math.PI/180,RANGE=26,QUIET=2.5,CALM=14,STALE=1500;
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

export function clapMeter({gate=.14,ratio=5,drop=.35,brief=.2,rest=.18,ceil=.05}={}){
  let floor=.01,last=0,top=0,held=0,wait=0,state='idle';
  const strikes=(peak,rms)=>!wait&&peak>Math.max(gate,floor*ratio)&&rms>last*2;
  function follow(rms,dt){
    top=Math.max(top,rms);held+=dt;
    if(held>brief)state='noise';
    if(rms>top*drop)return false;
    const clean=state==='strike';
    state='idle';wait=clean?rest:0;
    return clean;
  }
  return {
    feed(samples,dt){
      if(!samples?.length||!(dt>0))return false;
      let sum=0,peak=0,clap=false;
      for(const s of samples){sum+=s*s;peak=Math.max(peak,Math.abs(s));}
      const rms=Math.sqrt(sum/samples.length);
      wait=Math.max(0,wait-dt);
      if(state!=='idle')clap=follow(rms,dt);
      else if(strikes(peak,rms)){state='strike';top=rms;held=0;}
      else floor=Math.min(ceil,floor+(rms-floor)*ease(rms<floor?8:.6,dt));
      last=rms;
      return clap;
    }
  };
}

const tracks=stream=>stream?.getTracks?.()||[];
const close=stream=>{for(const track of tracks(stream))track.stop();};
function flowing(stream){
  return tracks(stream).some(track=>track.readyState!=='ended'&&!track.muted);
}
function ask(S){
  try{return Promise.resolve(S.requestPermission()).catch(()=>'denied');}
  catch(_){return Promise.resolve('denied');}
}
async function allowMotion(sensors){
  const asks=sensors.filter(S=>typeof S.requestPermission==='function');
  if(!asks.length)return true;
  const results=await Promise.all(asks.map(ask));
  return results.some(res=>res==='granted');
}
function reading(event){
  const bare=event.acceleration,full=event.accelerationIncludingGravity;
  if(bare&&bare.x!=null)return {use:bare,full:false};
  return full&&full.x!=null?{use:full,full:true}:null;
}
const interval=event=>event.interval>1?event.interval/1000:event.interval>0?event.interval:1/60;
function analyse(win,context,stream){
  let audio=typeof context==='function'?context():context,own=null;
  if(!audio){
    const Context=win.AudioContext||win.webkitAudioContext;
    audio=own=new Context();
  }
  if(audio.state&&audio.state!=='running')audio.resume?.().catch?.(()=>{});
  const source=audio.createMediaStreamSource(stream),analyser=audio.createAnalyser();
  analyser.fftSize=1024;
  source.connect(analyser);
  const bytes=analyser.getFloatTimeDomainData?null:new Uint8Array(analyser.fftSize);
  return {own,source,analyser,bytes,buffer:new Float32Array(analyser.fftSize),meter:blowMeter(),claps:clapMeter()};
}
function sample({analyser,bytes,buffer}){
  if(!bytes){analyser.getFloatTimeDomainData(buffer);return buffer;}
  analyser.getByteTimeDomainData(bytes);
  for(let i=0;i<bytes.length;i++)buffer[i]=(bytes[i]-128)/128;
  return buffer;
}
function unplug(graph){
  try{graph?.source.disconnect();}catch(_){}
  graph?.own?.close?.().catch?.(()=>{});
}

function motionSensor(win,wait){
  const gyro={seen:false,roll:0,calm:null};
  const shaker=shakeMeter();
  const now=()=>win.performance?.now?.()??Date.now();
  let motionOn=false,accelAt=null,orientAt=null,shaken=0;
  const fresh=at=>at!==null&&now()-at<STALE;
  const onOrientation=event=>{
    if(event.beta==null||event.gamma==null)return;
    gyro.seen=true;orientAt=now();
    gyro.roll=roll(event.beta,event.gamma,turned(win));
  };
  const onMotion=event=>{
    const got=reading(event);
    if(!got)return;
    accelAt=now();
    const added=shaker.feed(got.use.x,got.use.y??0,got.use.z??0,interval(event),got.full);
    if(motionOn)shaken+=added;
  };
  function unlisten(){
    win.removeEventListener?.('deviceorientation',onOrientation);
    win.removeEventListener?.('devicemotion',onMotion);
  }
  function stopMotion(){
    unlisten();
    motionOn=false;accelAt=orientAt=null;shaken=0;
    Object.assign(gyro,{seen:false,roll:0,calm:null});
    shaker.reset();
  }
  async function toggleMotion(){
    if(motionOn){stopMotion();return 'motionOff';}
    if(!win.isSecureContext)return 'motionHttps';
    const sensors=[win.DeviceMotionEvent,win.DeviceOrientationEvent].filter(Boolean);
    if(!sensors.length)return 'motionNone';
    if(!await allowMotion(sensors))return 'motionDenied';
    stopMotion();
    win.addEventListener('deviceorientation',onOrientation);
    win.addEventListener('devicemotion',onMotion);
    for(let i=0;i<wait/100&&accelAt===null&&orientAt===null;i++)await new Promise(done=>setTimeout(done,100));
    if(accelAt===null&&orientAt===null){stopMotion();return 'motionSilent';}
    motionOn=true;shaken=0;gyro.calm=null;gyro.base=0;
    return 'motionOn';
  }
  function tilt(dt){
    if(!motionOn||!gyro.seen||!fresh(orientAt))return 0;
    gyro.calm=gyro.calm===null?gyro.roll:gyro.calm+(gyro.roll-gyro.calm)*ease(CALM,dt);
    return lean(gyro.calm-(gyro.base||0));
  }
  function zeroTilt(){gyro.base=gyro.seen?gyro.roll:0;gyro.calm=gyro.base;}
  function takeShake(){
    const amount=motionOn?shaken:0;
    shaken=0;
    return amount;
  }
  return {
    get on(){return motionOn;},
    get accel(){return motionOn&&fresh(accelAt);},
    get orient(){return motionOn&&gyro.seen&&fresh(orientAt);},
    toggleMotion,tilt,zeroTilt,takeShake
  };
}

function session(nav,type){
  try{if(nav?.audioSession)nav.audioSession.type=type;}catch(_){}
}

function micSensor(win,nav){
  let micOn=false,broken=false,live=null,token=0,pending=0,graph=null;
  function stopBlow(){
    token++;pending=0;
    close(live);live=null;
    unplug(graph);graph=null;
    session(nav,'playback');
  }
  function fail(error){
    broken=true;
    if(/NotAllowed|Security/.test(error?.name||''))micOn=false;
  }
  async function toggleMic(){
    if(micOn&&!broken){stopBlow();micOn=false;return 'micOff';}
    stopBlow();micOn=broken=false;
    if(!win.isSecureContext)return 'micHttps';
    if(!nav?.mediaDevices?.getUserMedia)return 'micNone';
    let stream;
    session(nav,'play-and-record');
    try{stream=await nav.mediaDevices.getUserMedia(AUDIO);}
    catch(error){session(nav,'playback');return /NotFound|Overconstrained|NotReadable/.test(error?.name||'')?'micNone':'micDenied';}
    const ok=flowing(stream);
    close(stream);
    session(nav,'playback');
    if(!ok)return 'micNone';
    micOn=true;
    return 'micOn';
  }
  async function startBlow(context){
    if(!micOn||broken||live||pending)return false;
    const mine=pending=++token;
    let stream;
    session(nav,'play-and-record');
    try{stream=await nav.mediaDevices.getUserMedia(AUDIO);}
    catch(error){session(nav,'playback');if(pending===mine){pending=0;fail(error);}return false;}
    if(mine!==token||win.document?.hidden){close(stream);session(nav,'playback');if(pending===mine)pending=0;return false;}
    pending=0;
    if(!flowing(stream)){close(stream);session(nav,'playback');fail();return false;}
    try{graph=analyse(win,context,stream);}
    catch(_){close(stream);session(nav,'playback');fail();return false;}
    live=stream;
    const lost=()=>{if(live===stream){stopBlow();fail();}};
    for(const track of tracks(stream)){track.addEventListener?.('ended',lost);track.addEventListener?.('mute',lost);}
    return true;
  }
  function blow(dt){
    return graph?graph.meter.feed(sample(graph),dt):0;
  }
  function clap(dt){
    return !!graph&&graph.claps.feed(sample(graph),dt);
  }
  return {
    get on(){return micOn;},
    get live(){return micOn&&!broken;},
    get open(){return !!live;},
    toggleMic,startBlow,stopBlow,blow,clap
  };
}

function support(win,nav){
  if(!win.isSecureContext)return {motion:false,mic:false};
  return {motion:!!(win.DeviceMotionEvent||win.DeviceOrientationEvent),mic:!!nav?.mediaDevices?.getUserMedia};
}

export function createSensors({win=globalThis,nav=globalThis.navigator,wait=1500}={}){
  const motion=motionSensor(win,wait),mic=micSensor(win,nav);
  const {toggleMotion,tilt,zeroTilt,takeShake}=motion,{toggleMic,startBlow,stopBlow,blow,clap}=mic;
  const api={
    quiet:false,
    can:support(win,nav),
    get motion(){return motion.on;},
    get accelOn(){return motion.accel;},
    get orientOn(){return motion.orient;},
    get mic(){return mic.on;},
    get micLive(){return mic.live;},
    get micOpen(){return mic.open;},
    toggleMotion,toggleMic,startBlow,stopBlow,tilt,zeroTilt,takeShake,blow,clap,
    buzz(pattern){
      if(api.quiet)return false;
      try{return !!nav?.vibrate?.(pattern);}catch(_){return false;}
    },
    stop(){stopBlow();}
  };
  return api;
}
