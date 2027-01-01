const SCALE=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51];
const VOWEL={a:[820,1250],o:[480,900],i:[330,2200],u:[360,800]};
const TUNE_A=[0,null,2,4,4,null,5,4,2,null,4,2,0,1,2,null,3,null,5,3,5,null,6,5,4,3,2,1,0,null,null,1];
const TUNE_B=[4,null,5,7,6,null,5,4,3,null,2,4,5,null,3,2,4,null,6,7,5,null,4,2,3,4,2,1,0,null,2,null];
const PHRASES=[TUNE_A,TUNE_B];
const ROOTS=[130.81,130.81,174.61,196];
const CHORDS=[[0,2,4],[0,2,4],[3,5,7],[1,4,6]];
const MOODS=[{key:1,beat:.215},{key:1.3348,beat:.2},{key:.8409,beat:.235},{key:1.1225,beat:.195},{key:.9439,beat:.225}];

let audio=null,master=null,muted=false,next=0,beat=0;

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
  if(audio.state==='running')return;
  audio.resume?.().catch?.(()=>{});
  if(/iPad|iPhone|iPod/.test(navigator.userAgent))try{const src=audio.createBufferSource();src.buffer=audio.createBuffer(1,1,22050);src.connect(audio.destination);src.start(0);}catch{}
}
export function sleep(){if(audio?.state==='running')audio.suspend();}
export function setMuted(value){muted=value;if(master)master.gain.value=value?0:.7;}

function envelope(start,length,volume,attack=.008){
  const gain=audio.createGain();
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(volume,start+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  gain.connect(master);
  return gain;
}
function tone(pitch,length,{to,type='sine',volume=.2,delay=0,at}={}){
  if(!audio||muted)return;
  const start=at??audio.currentTime+delay,osc=audio.createOscillator();
  osc.type=type;
  osc.frequency.setValueAtTime(pitch,start);
  if(to)osc.frequency.exponentialRampToValueAtTime(to,start+length);
  osc.connect(envelope(start,length,volume));
  osc.start(start);osc.stop(start+length+.04);
}
function sing(pitch,length,{vowel='a',volume=.16,delay=0,bend=.94,at}={}){
  if(!audio||muted)return;
  const start=at??audio.currentTime+delay,osc=audio.createOscillator(),out=envelope(start,length,volume,.03);
  osc.type='sawtooth';
  osc.frequency.setValueAtTime(pitch*bend,start);
  osc.frequency.exponentialRampToValueAtTime(pitch,start+Math.min(.07,length*.4));
  const wave=audio.createOscillator(),depth=audio.createGain();
  wave.frequency.value=6;depth.gain.value=pitch*.014;
  wave.connect(depth);depth.connect(osc.frequency);
  for(const formant of VOWEL[vowel]){
    const filter=audio.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=formant;filter.Q.value=5;
    osc.connect(filter);filter.connect(out);
  }
  osc.start(start);wave.start(start);
  osc.stop(start+length+.04);wave.stop(start+length+.04);
}

const rung=n=>SCALE[n%7]*2**Math.floor(n/7);
export const sfx={
  tap(){tone(620,.09,{to:880,volume:.14});},
  start(){[0,2,4].forEach((n,i)=>sing(SCALE[n],.16,{vowel:'a',delay:i*.1}));},
  bump(force,size){tone(250-size*4+force*60,.14,{to:90,volume:.05+.1*force});},
  jump(size){tone(300-size*3,.2,{to:640-size*6,type:'triangle',volume:.16});sing(760-size*9,.12,{vowel:'i',volume:.07,bend:.7});},
  boing(){tone(200,.34,{to:780,type:'triangle',volume:.24});tone(300,.26,{to:1180,volume:.1,delay:.04});sing(880,.3,{vowel:'i',volume:.1,bend:.5,delay:.06});},
  giggle(i){for(let k=0;k<3;k++)sing(rung(5+i%4+k*2),.09,{vowel:'i',volume:.09,delay:k*.07});tone(260,.24,{to:900,type:'triangle',volume:.14});},
  pof(){tone(210,.16,{to:95,volume:.18});sing(300,.18,{vowel:'u',volume:.09,bend:1.3});},
  pollen(count){[7,9,11].forEach((n,i)=>tone(rung(n),.12,{type:'triangle',volume:.06,delay:i*.05}));if(!count)return;sing(520,.2,{vowel:'a',volume:.12,bend:.7,delay:.05});sing(980,.16,{vowel:'i',volume:.16,bend:1.6,delay:.27});},
  yawn(){sing(170,.7,{vowel:'o',volume:.2,bend:1.5});tone(120,.8,{to:420,volume:.14,delay:.3});sing(rung(4),.4,{vowel:'a',volume:.11,delay:.7});},
  split(count){for(let i=0;i<Math.min(6,count);i++){tone(420+i*90,.09,{to:700+i*90,type:'triangle',volume:.1,delay:i*.035});}sing(1046,.16,{vowel:'i',volume:.1,delay:.1});},
  call(){[0,2,4].forEach(n=>sing(SCALE[n]/2,.7,{vowel:'o',volume:.11}));},
  join(count){tone(rung(count%8),.12,{type:'triangle',volume:.12});},
  whole(){[0,2,4,7].forEach((n,i)=>sing(rung(n),.6,{vowel:'a',volume:.12,delay:i*.05}));tone(130,.3,{to:260,volume:.2});},
  tight(){sing(230,.16,{vowel:'u',volume:.18});sing(190,.22,{vowel:'u',volume:.18,delay:.17});},
  fruit(count){tone(rung(count%9),.1,{type:'triangle',volume:.14});sing(rung((count+2)%9),.2,{vowel:'a',volume:.13,delay:.08});},
  note(run){tone(rung(run%12)*2,.12,{type:'triangle',volume:.08});},
  pal(count=1){
    const lift=(count-1)%3;
    [0,4,7,9].forEach((n,i)=>sing(rung(n+lift),.16,{vowel:'i',volume:.12,delay:i*.09}));
    [7,9,11].forEach((n,i)=>tone(rung(n+lift)*1.5,.11,{type:'triangle',volume:.07,delay:.18+i*.06}));
  },
  flag(){[2,4,7].forEach((n,i)=>tone(rung(n),.24,{type:'triangle',volume:.12,delay:i*.08}));},
  gate(count=1){
    const chord=count>=8?[0,2,4,5,7,9,11]:count>=4?[0,2,4,5,7,9]:[0,2,4,5,7];
    chord.forEach((n,i)=>{
      sing(rung(n),.28+(count>=8?.1:0),{vowel:i%2?'o':'a',volume:.11,delay:i*.09});
      if(count>=4&&i%2===0)tone(rung(n+2)*1.5,.18,{type:'triangle',volume:.05,delay:i*.09+.04});
    });
    if(count>=8)tone(rung(12),.45,{type:'triangle',volume:.08,delay:.25});
  },
  wind(){tone(340,.5,{to:900,volume:.05});},
  squash(run){tone(160,.16,{to:60,type:'square',volume:.1});tone(520+run*60,.2,{to:1200+run*80,type:'triangle',volume:.2,delay:.05});sing(rung(4+run%5),.22,{vowel:'a',volume:.14,delay:.1});},
  hurt(){sing(620,.22,{vowel:'u',volume:.2,bend:1.4});tone(280,.2,{to:120,volume:.16});},
  win(){
    [[4,.16],[4,.16],[5,.16],[4,.2],[6,.2],[7,.6]].reduce((at,[n,long])=>{
      sing(SCALE[n],long+.06,{vowel:'a',delay:at});
      sing(SCALE[Math.max(0,n-2)],long+.06,{vowel:'o',volume:.1,delay:at});
      return at+long;
    },.1);
  },
  lose(){[4,2,1,0].forEach((n,i)=>sing(SCALE[n]/2,i===3?.5:.18,{vowel:'o',volume:.16,delay:i*.17}));},
  star(i){tone(rung(2+i*2)*2,.3,{type:'triangle',volume:.14});},
  awning(speed){const k=Math.min(1,speed/320);tone(170,.3,{to:480+k*200,type:'triangle',volume:.12+k*.1});tone(250,.22,{to:760,volume:.07,delay:.03});},
  plop(){tone(880,.09,{to:260,volume:.18});sing(rung(4),.16,{vowel:'o',volume:.12,delay:.07});sing(rung(7),.26,{vowel:'a',volume:.11,delay:.17});},
  duet(){
    [0,2,4].forEach((n,i)=>sing(rung(n),.14,{vowel:'a',volume:.12,delay:i*.11}));
    [4,6,9].forEach((n,i)=>sing(rung(n),.14,{vowel:'i',volume:.1,delay:.42+i*.11}));
    [4,7].forEach(n=>sing(rung(n),.4,{vowel:'o',volume:.08,delay:.8}));
  },
  cheer(){[4,7,9,11].forEach((n,i)=>tone(rung(n)*2,.1,{type:'triangle',volume:.08,delay:i*.06}));sing(rung(7),.3,{vowel:'a',volume:.1,delay:.12});sing(rung(9),.3,{vowel:'i',volume:.08,delay:.12});},
  squeeze(){sing(430,.2,{vowel:'u',volume:.14,bend:1.3});[9,8,7].forEach((n,i)=>sing(rung(n),.07,{vowel:'i',volume:.07,delay:.22+i*.07}));},
  tickle(i){sing(rung(4+i%8),.1,{vowel:'i',volume:.09});tone(rung(4+i%8)*2,.06,{type:'triangle',volume:.05,delay:.03});},
  arc(){[0,4,7,11].forEach((n,i)=>tone(rung(n+7),.14,{type:'triangle',volume:.07,delay:i*.045}));},
  chef(mode){
    if(mode==='scared'){sing(900,.16,{vowel:'i',volume:.12,bend:.7});tone(120,.1,{to:50,type:'square',volume:.16,delay:.35});return;}
    if(mode==='bang')tone(110,.12,{to:55,type:'square',volume:.13});
    sing(260,.32,{vowel:'u',volume:.13,bend:1.25,delay:.05});
  },
};

export function layers(count){return 1+(count>=2)+(count>=4)+(count>=7)+(count>=10);}
function backing(step,{key,at,many}){
  const bar=Math.floor(step/8);
  if(many>3&&step%4===2)for(const n of CHORDS[bar])tone(rung(n)*key,.09,{type:'triangle',volume:.028,at});
  if(many>3&&step%2)tone(5200,.025,{type:'square',volume:.006,at});
  if(many>4&&step%8===7)sing(rung(CHORDS[bar][2])*key,.36,{vowel:'i',volume:.05,at});
}
function melody(note,step,phrase,{key,at,many,apart}){
  tone(rung(note)*key/2,.2,{type:'triangle',volume:.045,at});
  const vowel=(step%8<4)!==Boolean(phrase)?'a':'o';
  if(many>1)sing(rung(note)*key/2,apart?.1:.24,{vowel:apart?'i':vowel,volume:apart?.06:.075,at});
  if(many>2)sing(rung(note+2)*key/2,apart?.08:.22,{vowel:'o',volume:.045,at});
  if(phrase===1&&many>2&&step%8===0)tone(rung(note)*key,.14,{type:'triangle',volume:.022,at});
}
function playStep(pace,singing,voice){
  const {key,at}=voice,pos=beat%(TUNE_A.length*PHRASES.length),phrase=Math.floor(pos/TUNE_A.length),step=pos%TUNE_A.length;
  const bar=Math.floor(step/8),note=PHRASES[phrase][step],strong=step%4===0;
  if(strong)tone(ROOTS[bar]*key*(step%8?1.5:1),.34,{volume:.075,at});
  if(note!==null)melody(note,step,phrase,voice);
  backing(step,voice);
  if(singing&&strong)for(const n of CHORDS[bar])sing(rung(n)*key/2,pace*4,{vowel:'a',volume:.06,at});
}
export function music({playing,count=1,apart=false,singing=false,mood=0}){
  if(!audio||muted||!playing||audio.state!=='running'){next=0;return;}
  const now=audio.currentTime,{key,beat:pace}=MOODS[mood],many=layers(count);
  if(next<now-.3)next=now+.08;
  while(next<now+.2){
    playStep(pace,singing,{key,at:next,many,apart});
    beat++;
    next+=pace;
  }
}
