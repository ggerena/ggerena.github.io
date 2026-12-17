const SCALE=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51];
const VOWEL={a:[820,1250],o:[480,900],i:[330,2200],u:[360,800]};
const TUNE=[0,2,4,2,5,4,2,null,1,3,4,3,2,1,0,null];
const BASS=[130.81,174.61,196,130.81];

let audio=null,master=null,muted=false,next=0,beat=0;

export function wake(){
  if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{
      audio=new Audio();
      master=audio.createGain();
      master.gain.value=muted?0:.7;
      master.connect(audio.destination);
    }catch{audio=null;return;}
  }
  if(audio.state==='suspended')audio.resume();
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
function sing(pitch,length,{vowel='a',volume=.16,delay=0,bend=.94}={}){
  if(!audio||muted)return;
  const start=audio.currentTime+delay,osc=audio.createOscillator(),out=envelope(start,length,volume,.03);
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

export const sfx={
  tap(){tone(620,.09,{to:880,volume:.14});},
  start(){[0,2,4].forEach((n,i)=>sing(SCALE[n],.16,{vowel:'a',delay:i*.1}));},
  wall(force){tone(190+force*90,.16,{to:90,volume:.1+.12*force});},
  cushion(){tone(220,.26,{to:620,type:'triangle',volume:.24});tone(330,.2,{to:930,volume:.1,delay:.03});},
  bop(force){tone(520+force*160,.08,{to:300,type:'triangle',volume:.13});},
  giggle(id){const p=SCALE[3+id%4];[1,1.12,1].forEach((k,i)=>sing(p*k,.075,{vowel:'i',volume:.09,delay:i*.085}));},
  hop(){tone(500,.12,{to:900,volume:.06});},
  squeeze(){sing(980,.24,{vowel:'i',volume:.14,bend:.6});},
  wake(){sing(440,.22,{vowel:'o',volume:.12,bend:.7});},
  stuck(){sing(230,.16,{vowel:'u',volume:.22});sing(190,.24,{vowel:'u',volume:.22,delay:.17});},
  goal(count){
    [0,2,4].forEach((n,i)=>tone(SCALE[Math.min(7,count-1+n)],.34,{type:'triangle',volume:.15,delay:i*.06}));
    sing(SCALE[Math.min(7,count+1)],.3,{vowel:'a',volume:.17,delay:.12});
  },
  warn(){tone(700,.1,{type:'triangle',volume:.16});tone(700,.1,{type:'triangle',volume:.16,delay:.16});},
  flip(up){tone(up?300:900,.5,{to:up?900:300,type:'triangle',volume:.18});},
  tick(){tone(1500,.04,{type:'square',volume:.04});},
  win(){
    [[4,.16],[4,.16],[5,.16],[4,.2],[6,.2],[7,.6]].reduce((at,[n,long])=>{
      sing(SCALE[n],long+.06,{vowel:'a',delay:at});
      sing(SCALE[Math.max(0,n-2)],long+.06,{vowel:'o',volume:.1,delay:at});
      return at+long;
    },.1);
  },
  lose(){[4,2,1,0].forEach((n,i)=>sing(SCALE[n]/2,i===3?.6:.2,{vowel:'o',volume:.18,delay:i*.2}));},
};

export function music(playing,urgent){
  if(!audio||muted||!playing||audio.state!=='running'){next=0;return;}
  const now=audio.currentTime;
  if(next<now-.3)next=now+.08;
  while(next<now+.2){
    const note=TUNE[beat%TUNE.length],bar=Math.floor(beat/4)%BASS.length;
    if(note!==null)tone(SCALE[note]/2,.2,{type:'triangle',volume:.05,at:next});
    if(beat%2===0)tone(BASS[bar],.24,{volume:.075,at:next});
    beat++;
    next+=urgent?.17:.23;
  }
}
