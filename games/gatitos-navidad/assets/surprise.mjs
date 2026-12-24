const DAYS=[
  {id:1,date:22,levels:['shake','roll','blow'],needs:['motion','mic']},
  {id:2,date:23,levels:['hold','stopclock','clap'],needs:['mic']},
  {id:3,date:24,levels:['shhh','stretch','pour'],needs:['motion','mic']},
  {id:4,date:25,levels:['thief','unwrap','everyone'],needs:[]}
];
const SAVED='gatitosDia';
const ready=(day,now=new Date())=>{
  if(!day.levels)return false;
  const y=now.getFullYear(),m=now.getMonth(),d=now.getDate();
  return y>2026||(y===2026&&m===11&&d>=day.date);
};
const LOCK='M3 0h4v1H3zM2 1h2v3H2zM6 1h2v3H6zM1 4h8v6H1z';
const MARKS={win:'M8 1h2v2H8zM6 3h2v2H6zM4 5h2v2H4zM2 7h2v2H2zM0 5h2v2H0z',lose:'M0 0h2v2H0zM8 0h2v2H8zM2 2h2v2H2zM6 2h2v2H6zM4 4h2v2H4zM2 6h2v2H2zM6 6h2v2H6zM0 8h2v2H0zM8 8h2v2H8z'};

export function disableSensors(sense,can={motion:true,mic:true}){
  if(can.motion&&sense.motion)sense.toggleMotion();
  if(can.mic&&sense.micLive)sense.toggleMic();
}

export async function enableSensors(sense,can,wanted){
  const missing=[];
  if(can.motion&&!sense.motion&&await sense.toggleMotion()!=='motionOn')missing.push('motion');
  if(wanted()&&can.mic&&!sense.micLive&&await sense.toggleMic()!=='micOn')missing.push('mic');
  return missing;
}

export function createTour(play,done){
  let results=[],levels=[];
  const step=()=>results.length<levels.length?play(levels[results.length],results):done(results);
  return {
    begin(list){levels=list;results=[];step();},
    next(result){results=[...results,result];step();}
  };
}

export function createActivation({sense,can,start,paint}){
  let wanted=false,busy=false;
  async function run(){
    wanted=true;
    const waiting=busy;
    busy=true;
    paint();
    if(waiting)return;
    let missing=[];
    try{missing=await enableSensors(sense,can(),()=>wanted);}
    finally{busy=false;}
    if(wanted){wanted=false;start(missing);}
    else disableSensors(sense,can());
    paint();
  }
  return {
    get busy(){return busy&&wanted;},
    cancel(){wanted=false;},
    run
  };
}

function chip(text,result){
  const item=document.createElement('li');
  item.textContent=text;
  if(!result)return item;
  item.dataset.result=result;
  item.insertAdjacentHTML('beforeend','<svg viewBox="0 0 10 10" aria-hidden="true"><path d="'+MARKS[result]+'"/></svg>');
  return item;
}

export function createUnlock(store){
  const on=new Set();
  try{for(const day of DAYS)if(ready(day)&&store().getItem(SAVED+day.id)==='1')on.add(day);}catch(_){}
  return {
    has:day=>on.has(day),
    get days(){return DAYS.filter(day=>on.has(day));},
    activate(day){
      on.add(day);
      try{store().setItem(SAVED+day.id,'1');}catch(_){}
    }
  };
}

function paintPending(button,unlock,T){
  const pending=DAYS.some(day=>ready(day)&&!unlock.has(day));
  button.toggleAttribute('data-new',pending);
  if(pending)button.setAttribute('aria-label',T.dayLink+' · '+T.newLevels);
  else button.removeAttribute('aria-label');
}

function dayState(day,on,T){
  if(!ready(day))return ['locked',T.daySoon,LOCK];
  return on?['on',T.dayOn,MARKS.win]:['open',T.dayOpen,''];
}

function dayButton(day,on,T){
  const button=document.createElement('button');
  const [state,text,icon]=dayState(day,on,T);
  button.type='button';
  button.disabled=!ready(day);
  button.dataset.day=day.id;
  button.dataset.state=state;
  for(const [tag,value] of [['b',T.dayName(day.id)],['small',T.dayDate(day.date)],['span',text]]){
    const part=document.createElement(tag);
    part.textContent=value;
    button.append(part);
  }
  if(icon)button.lastChild.insertAdjacentHTML('beforeend','<svg viewBox="0 0 10 10" aria-hidden="true"><path d="'+icon+'"/></svg>');
  return button;
}

export function mountSurprise({$,sense,can,text,host}){
  const calendar=$('surprise'),card=$('dayOne'),end=$('surpriseEnd'),go=$('sensGo');
  const unlock=createUnlock(()=>localStorage);
  let results=[],day=unlock.days.at(-1)||DAYS[0];
  const names=()=>day.levels.map(slug=>text()[slug].order);
  const extras=()=>unlock.days.flatMap(({levels})=>levels);
  const usable=()=>({motion:can.motion&&day.needs.includes('motion'),mic:can.mic&&day.needs.includes('mic')});
  const activation=createActivation({sense,can:usable,paint,start(missing){
    activate(true);
    if(missing.length)host.notice(text().sensMiss(missing.map(key=>text()[key]).join(', ')));
  }});
  const tour=createTour(host.play,list=>{
    results=list;
    host.menu();
    paint();
    open(end,$('surpriseAgain'));
  });
  function paintDays(T){
    const extra=extras().length,total=host.count(extra);
    $('days').replaceChildren(...DAYS.map(item=>dayButton(item,unlock.has(item),T)));
    $('surpriseSub').textContent=extra?T.surpriseOn(total):T.surpriseSub;
    $('dayPlay').hidden=$('dayTry').hidden=!extra;
    paintPending($('surpriseOpen'),unlock,T);
  }
  function paintNeeds(){
    const {motion,mic}=usable(),needs=day.needs,ask=needs.length>0;
    $('sensAsk').hidden=!ask;
    $('needsList').hidden=!ask;
    $('rowMotion').hidden=!needs.includes('motion');
    $('rowMic').hidden=!needs.includes('mic');
    $('needMotion').hidden=motion;
    $('needMic').hidden=mic;
    $('micNote').hidden=!needs.includes('mic');
    go.hidden=!motion&&!mic;
  }
  function paint(){
    const T=text();
    paintDays(T);
    paintNeeds();
    $('dayOneTitle').textContent=T.dayName(day.id);
    $('surpriseEndTitle').textContent=T.surpriseEnd(day.id);
    $('surpriseSteps').replaceChildren(...names().map(name=>chip(name)));
    $('surpriseResults').replaceChildren(...results.map((result,i)=>{
      const item=chip(names()[i],result);
      item.setAttribute('aria-label',names()[i]+' '+(result==='win'?T.nice:T.oops));
      return item;
    }));
    $('surpriseWins').textContent=T.surpriseWins(results.filter(result=>result==='win').length);
    go.disabled=activation.busy;
    go.textContent=activation.busy?T.sensWait:T.sensGo;
  }
  function open(section,button){
    hide();
    host.lock(true);
    section.hidden=false;
    section.scrollTop=0;
    host.focus(button);
  }
  function hide(){
    activation.cancel();
    calendar.hidden=card.hidden=end.hidden=true;
    host.lock(false);
  }
  function close(){
    resume=null;
    hide();
    paint();
    host.focus($('surpriseOpen'));
  }
  function openCalendar(){
    resume=null;
    paint();
    open(calendar,extras().length?$('dayPlay'):$('days').firstChild);
  }
  let resume=null;
  function activate(enabled){
    host.saveSensors(enabled);
    unlock.activate(day);
    paintPending($('surpriseOpen'),unlock,text());
    if(!resume)return openCalendar();
    const play=resume;
    resume=null;
    hide();
    play();
  }
  function showDay(item){
    day=item;
    results=[];
    paint();
    open(card,go.hidden?$('sensSkip'):go);
  }
  function offerSensors(play){
    const first=unlock.days[0];
    if(!first)return false;
    resume=play;
    showDay(first);
    return true;
  }
  function begin(){
    hide();
    host.audio();
    tour.begin(day.levels);
  }
  $('surpriseOpen').addEventListener('click',()=>{host.audio();openCalendar();});
  $('days').addEventListener('click',e=>{
    const button=e.target.closest('button:enabled');
    if(!button)return;
    showDay(DAYS.find(({id})=>id===Number(button.dataset.day)));
  });
  go.addEventListener('click',()=>{host.audio();activation.run();});
  $('sensSkip').addEventListener('click',()=>{disableSensors(sense,usable());activate(false);});
  $('dayBack').addEventListener('click',openCalendar);
  $('dayPlay').addEventListener('click',()=>{hide();host.start();});
  for(const id of ['dayTry','surpriseAgain'])$(id).addEventListener('click',begin);
  for(const id of ['surpriseBack','surpriseMenu'])$(id).addEventListener('click',close);
  return {paint,close,offerSensors,next:tour.next,get levels(){return extras();},get isOpen(){return !calendar.hidden||!card.hidden||!end.hidden;}};
}
