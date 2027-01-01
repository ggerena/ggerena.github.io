// © Gery Gerena — https://ggerena.cl
const SCALE=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51];
const FLOOR=.0001;
const TUNE=[0,null,4,null,2,4,null,7,5,null,4,2,null,0,1,null,2,null,4,null,5,4,2,null,4,null,2,1,0,null,null,null];
const ROOTS=[130.81,174.61,146.83,196];
const NIGHT_TUNE=[4,null,null,2,null,null,1,null,0,null,null,null,2,null,null,null,1,null,null,0,null,null,2,null,4,null,null,null,null,null,null,null];
const DAY={tune:TUNE,roots:ROOTS,pace:.22,lead:{length:.14,type:'triangle',volume:.04},tick:2};
const NIGHT={tune:NIGHT_TUNE,roots:[220,174.61,146.83,164.81],pace:.34,lead:{length:.7,type:'sine',volume:.05},tick:4};

let audio=null,master=null,muted=false,next=0,beat=0,noiseBuf=null;
const live=()=>audio&&!muted&&audio.state==='running';
const safe=v=>Math.max(FLOOR,Number.isFinite(v)?v:FLOOR);

export function wake(){
  if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback';}catch{}
    try{
      audio=new Audio();
      master=audio.createGain();
      master.gain.value=muted?0:.7;
      master.connect(audio.destination);
    }catch{audio=null;return;}
  }
  if(audio.state==='running'||audio.state==='closed')return;
  audio.resume().catch(()=>{});
  if(/iPad|iPhone|iPod/.test(navigator.userAgent))try{const src=audio.createBufferSource();src.buffer=audio.createBuffer(1,1,22050);src.connect(audio.destination);src.start(0);}catch{}
}
export function sleep(){if(audio?.state==='running')audio.suspend().catch(()=>{});}
export function setMuted(value){muted=value;if(master)master.gain.value=value?0:.7;}
export const isMuted=()=>muted;

function envelope(start,length,volume,attack=.008){
  const gain=audio.createGain(),peak=safe(volume);
  gain.gain.setValueAtTime(FLOOR,start);
  gain.gain.exponentialRampToValueAtTime(peak,start+Math.max(.002,attack));
  gain.gain.exponentialRampToValueAtTime(FLOOR,start+Math.max(attack+.01,length));
  gain.connect(master);
  return gain;
}
function tone(pitch,length,{to,type='sine',volume=.2,delay=0,at}={}){
  if(!live())return;
  const start=at??audio.currentTime+delay,osc=audio.createOscillator();
  osc.type=type;
  osc.frequency.setValueAtTime(safe(pitch),start);
  if(to)osc.frequency.exponentialRampToValueAtTime(safe(to),start+length);
  osc.connect(envelope(start,length,volume));
  osc.start(start);osc.stop(start+length+.05);
}
function meow(pitch,length,{volume=.14,delay=0,bend=1.25,end=.8}={}){
  if(!live())return;
  const start=audio.currentTime+delay,osc=audio.createOscillator(),out=envelope(start,length,volume,.03);
  osc.type='sawtooth';
  osc.frequency.setValueAtTime(safe(pitch*.85),start);
  osc.frequency.exponentialRampToValueAtTime(safe(pitch*bend),start+length*.35);
  osc.frequency.exponentialRampToValueAtTime(safe(pitch*end),start+length);
  for(const [from,to] of [[700,1400],[1800,2600]]){
    const filter=audio.createBiquadFilter();
    filter.type='bandpass';filter.Q.value=4;
    filter.frequency.setValueAtTime(from,start);
    filter.frequency.exponentialRampToValueAtTime(to,start+length*.4);
    filter.frequency.exponentialRampToValueAtTime(from,start+length);
    osc.connect(filter);filter.connect(out);
  }
  osc.start(start);osc.stop(start+length+.05);
}
function noise(length,{volume=.2,delay=0,freq=1800,attack=.004}={}){
  if(!live())return;
  if(!noiseBuf){
    noiseBuf=audio.createBuffer(1,audio.sampleRate*.5,audio.sampleRate);
    const data=noiseBuf.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  const start=audio.currentTime+delay,src=audio.createBufferSource(),filter=audio.createBiquadFilter();
  src.buffer=noiseBuf;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.9;
  src.connect(filter);filter.connect(envelope(start,length,volume,attack));
  src.start(start);src.stop(start+length+.05);
}

const rung=n=>SCALE[n%7]*2**Math.floor(n/7);
export const sfx={
  tap(){tone(620,.08,{to:880,volume:.12});},
  squeak(n=0){const f=1180+n*140;tone(f,.09,{to:f*1.32,type:'sine',volume:.13});},
  cardboard(){noise(.12,{volume:.14,freq:480});tone(140,.1,{to:88,type:'triangle',volume:.1});},
  start(){[0,2,4,7].forEach((n,i)=>tone(rung(n),.12,{type:'triangle',volume:.12,delay:i*.08}));},
  laser(){tone(1800,.05,{to:2400,type:'square',volume:.025});},
  jump(){tone(320,.16,{to:720,type:'triangle',volume:.12});},
  amague(){for(let i=0;i<3;i++)tone(150-i*8,.06,{to:120,type:'triangle',volume:.05,delay:i*.07});},
  amagueJump(){tone(360,.2,{to:860,type:'triangle',volume:.13});},
  land(){tone(140,.07,{to:90,volume:.08});},
  pounce(){meow(700,.18,{volume:.07,bend:1.4,end:1.1});},
  catch(mult){tone(rung(2+mult),.1,{type:'triangle',volume:.13});tone(rung(4+mult),.12,{type:'triangle',volume:.1,delay:.06});},
  shelf(mult){[0,2,4].forEach((n,i)=>tone(rung(n+mult),.12,{type:'triangle',volume:.12,delay:i*.06}));},
  boing(){
    if(!live())return;
    const start=audio.currentTime,osc=audio.createOscillator(),wob=audio.createOscillator(),depth=audio.createGain();
    osc.type='triangle';
    osc.frequency.setValueAtTime(180,start);
    osc.frequency.exponentialRampToValueAtTime(520,start+.12);
    osc.frequency.exponentialRampToValueAtTime(300,start+.38);
    wob.frequency.setValueAtTime(18,start);wob.frequency.exponentialRampToValueAtTime(7,start+.38);
    depth.gain.setValueAtTime(60,start);depth.gain.exponentialRampToValueAtTime(8,start+.38);
    wob.connect(depth);depth.connect(osc.frequency);
    osc.connect(envelope(start,.4,.16,.01));
    osc.start(start);wob.start(start);osc.stop(start+.45);wob.stop(start+.45);
  },
  creak(){noise(.12,{volume:.08,freq:700});tone(220,.18,{to:160,type:'square',volume:.025,delay:.04});noise(.1,{volume:.06,freq:900,delay:.2});},
  collapse(){noise(.22,{volume:.18,freq:500});tone(160,.22,{to:70,type:'triangle',volume:.12,delay:.02});},
  respawn(){tone(rung(4),.08,{type:'triangle',volume:.06});tone(rung(7),.1,{type:'triangle',volume:.05,delay:.05});},
  tip(){tone(900,.12,{to:300,type:'square',volume:.05});},
  crash(){noise(.25,{volume:.26,freq:2600});noise(.18,{volume:.14,freq:5200,delay:.05});tone(1500,.18,{to:600,type:'triangle',volume:.05,delay:.02});},
  ring(){
    for(let i=0;i<9;i++)tone(i%2?2350:2050,.05,{type:'square',volume:.035,delay:i*.045});
    tone(1760,.35,{type:'sine',volume:.06,delay:.4});noise(.12,{volume:.1,freq:1800});
  },
  bounce(n=1){tone(240+n*40,.12,{to:420+n*60,type:'sine',volume:.1/n});tone(150,.06,{to:110,volume:.05});},
  plop(){noise(.08,{volume:.05,freq:600});tone(300,.1,{to:200,type:'sine',volume:.05});},
  shatter(){this.crash();[2637,3136,3951].forEach((f,i)=>tone(f,.08,{type:'sine',volume:.05,delay:.08+i*.05}));},
  tinkle(){
    noise(.12,{volume:.14,freq:4800});
    [2093,2794,2349,3136,2637].forEach((f,i)=>tone(f,.1,{type:'sine',volume:.07,delay:.03+i*.055}));
  },
  chaos(){
    [0,2,4,7,9,11,14].forEach((n,i)=>tone(rung(n),.1,{type:'square',volume:.05,delay:i*.05}));
    tone(rung(14),.4,{type:'triangle',volume:.12,delay:.38});
    meow(950,.3,{volume:.07,delay:.45,bend:1.35,end:1.15});
  },
  treat(){[4,7,9,11].forEach((n,i)=>tone(rung(n),.14,{type:'triangle',volume:.12,delay:i*.07}));meow(820,.22,{volume:.06,delay:.2,bend:1.2,end:1.05});},
  combo(n){tone(rung(6+n),.09,{type:'square',volume:.05});},
  bark(){
    for(const at of [0,.2]){
      tone(330,.13,{to:150,type:'sawtooth',volume:.12,delay:at});
      tone(165,.12,{to:90,type:'square',volume:.07,delay:at});
      noise(.09,{volume:.12,freq:900,delay:at});
    }
  },
  growl(){tone(96,.7,{to:82,type:'sawtooth',volume:.06});tone(101,.7,{to:86,type:'square',volume:.025});noise(.6,{volume:.05,freq:300});},
  dogStun(){
    tone(620,.22,{to:260,type:'triangle',volume:.1});
    [2093,2637,3136].forEach((f,i)=>tone(f,.09,{type:'sine',volume:.05,delay:.2+i*.09}));
  },
  scare(){meow(980,.2,{volume:.1,bend:1.6,end:1.3});noise(.07,{volume:.1,freq:1400});tone(180,.08,{to:110,volume:.06});},
  gulp(load=1){noise(.14,{volume:.12,freq:900+load*500});tone(170+load*50,.16,{to:420+load*130,type:'triangle',volume:.11});if(load===3)tone(rung(9),.1,{type:'square',volume:.05,delay:.14});},
  sneeze(load=1){noise(.09,{volume:.07,freq:3600});noise(.26+load*.05,{volume:.2+load*.03,freq:1500,delay:.03});tone(760,.24,{to:170,type:'sawtooth',volume:.07,delay:.03});tone(240,.34,{to:620+load*120,type:'triangle',volume:.13,delay:.08});},
  hum(){tone(118,.4,{to:104,type:'sawtooth',volume:.05});tone(121,.4,{to:108,type:'triangle',volume:.07});},
  slip(){tone(1500,.16,{to:2300,type:'sine',volume:.045});tone(2300,.12,{to:1300,type:'sine',volume:.035,delay:.12});},
  confused(){meow(560,.32,{volume:.12,bend:1.4,end:1.3});},
  angry(){meow(480,.5,{volume:.16,bend:1.1,end:.6});noise(.3,{volume:.06,freq:3200,delay:.05});},
  bored(){meow(380,.6,{volume:.08,bend:.95,end:.75});},
  win(){
    for(const [delay,hz,to] of [[.22,1550,2600],[.31,2200,1650],[.40,1750,2900]])tone(hz,.09,{to,volume:.055,delay});
    [[0,.14],[2,.14],[4,.14],[7,.22],[4,.14],[7,.5]].reduce((at,[n,long])=>{tone(rung(n),long+.04,{type:'triangle',volume:.14,delay:at});return at+long;},.05);
    meow(650,.30,{volume:.07,delay:.72,bend:1.18,end:.72});
  },
  purr(){for(let i=0;i<6;i++)tone(92,.06,{to:70,type:'triangle',volume:.13,delay:.25+i*.075});},
  click(){noise(.03,{volume:.16,freq:3200});tone(1250,.035,{to:620,type:'square',volume:.05,delay:.02});},
  mrrp(){
    if(!live())return;
    const start=audio.currentTime,osc=audio.createOscillator(),wob=audio.createOscillator(),depth=audio.createGain();
    osc.type='triangle';
    osc.frequency.setValueAtTime(380,start);osc.frequency.exponentialRampToValueAtTime(560,start+.28);
    wob.frequency.setValueAtTime(30,start);depth.gain.setValueAtTime(90,start);
    wob.connect(depth);depth.connect(osc.frequency);
    osc.connect(envelope(start,.32,.12,.02));
    osc.start(start);wob.start(start);osc.stop(start+.36);wob.stop(start+.36);
  },
  fish(){this.mrrp();tone(rung(4),.12,{type:'triangle',volume:.12,delay:.32});tone(rung(7),.18,{type:'triangle',volume:.12,delay:.44});},
  frameTap(){tone(230,.09,{to:150,type:'triangle',volume:.13});noise(.04,{volume:.06,freq:900});},
  clink(n=0){const f=[1046.5,1318.51,1567.98][n];tone(f,.5,{volume:.07});tone(f*2.76,.16,{volume:.018});},
  cloth(){noise(.3,{volume:.07,freq:1100,attack:.1});noise(.38,{volume:.05,freq:700,delay:.26,attack:.12});},
  leaves(){[0,.08,.16].forEach((delay,i)=>noise(.1,{volume:.05-i*.012,freq:3000+i*500,delay,attack:.02}));},
  tube(){tone(420,.14,{to:760,type:'triangle',volume:.08});tone(rung(9),.09,{volume:.04,delay:.6});},
  tempt(){tone(rung(9),.06,{type:'sine',volume:.05});},
  snore(){[0,1.1].forEach(at=>{noise(.6,{volume:.05,freq:320,delay:at});tone(118,.5,{to:92,volume:.04,delay:at});});},
  lose(){[4,2,1,0].forEach((n,i)=>tone(rung(n)/2,i===3?.45:.16,{type:'triangle',volume:.14,delay:i*.16}));meow(420,.6,{volume:.1,delay:.4,bend:1,end:.6});},
};

export function music(playing,night=false){
  if(!playing||!live()){next=0;return;}
  const {tune,roots,pace,lead,tick}=night?NIGHT:DAY,now=audio.currentTime;
  if(next<now-.3)next=now+.08;
  while(next<now+.2){
    const step=beat%tune.length,bar=Math.floor(step/8),note=tune[step],at=next;
    if(step%4===0)tone(roots[bar],.3,{type:'triangle',volume:.06,at});
    if(step%4===2)tone(roots[bar]*1.5,.18,{type:'triangle',volume:.035,at});
    if(note!==null)tone(rung(note),lead.length,{...lead,at});
    if(step%tick===tick-1)tone(4800,.02,{type:'square',volume:.004,at});
    beat++;next+=pace;
  }
}
