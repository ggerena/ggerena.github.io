export const LEVELS=['shake','roll','blow'];
const DAYS=[{date:22,levels:LEVELS},{date:23},{date:24},{date:25}];
const SAVED='gatitosDia1';
const LOCK='M3 0h4v1H3zM2 1h2v3H2zM6 1h2v3H6zM1 4h8v6H1z';
const MARKS={win:'M8 1h2v2H8zM6 3h2v2H6zM4 5h2v2H4zM2 7h2v2H2zM0 5h2v2H0z',lose:'M0 0h2v2H0zM8 0h2v2H8zM2 2h2v2H2zM6 2h2v2H6zM4 4h2v2H4zM2 6h2v2H2zM6 6h2v2H6zM0 8h2v2H0zM8 8h2v2H8z'};

export function disableSensors(sense){
  if(sense.motion)sense.toggleMotion();
  if(sense.micLive)sense.toggleMic();
}

export async function enableSensors(sense,can,wanted){
  const missing=[];
  if(can.motion&&!sense.motion&&await sense.toggleMotion()!=='motionOn')missing.push('motion');
  if(wanted()&&can.mic&&!sense.micLive&&await sense.toggleMic()!=='micOn')missing.push('mic');
  return missing;
}

export function createTour(play,done){
  let results=[];
  const step=()=>results.length<LEVELS.length?play(LEVELS[results.length],results):done(results);
  return {
    begin(){results=[];step();},
    next(result){results=[...results,result];step();}
  };
}

export function createActivation({sense,can,start,paint}){
  let wanted=false,busy=false;
  return {
    get busy(){return busy&&wanted;},
    cancel(){wanted=false;},
    async run(){
      wanted=true;
      const waiting=busy;
      busy=true;
      paint();
      if(waiting)return;
      let missing=[];
      try{missing=await enableSensors(sense,can,()=>wanted);}
      finally{busy=false;}
      if(wanted){wanted=false;start(missing);}
      else disableSensors(sense);
      paint();
    }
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
  let on=false;
  try{on=store().getItem(SAVED)==='1';}catch(_){}
  return {
    get on(){return on;},
    activate(){
      on=true;
      try{store().setItem(SAVED,'1');}catch(_){}
    }
  };
}

function dayState(day,on,T){
  if(!day.levels)return ['locked',T.daySoon,LOCK];
  return on?['on',T.dayOn,MARKS.win]:['open',T.dayOpen,''];
}

function dayButton(day,i,on,T){
  const button=document.createElement('button');
  const [state,text,icon]=dayState(day,on,T);
  button.type='button';
  button.disabled=!day.levels;
  button.dataset.state=state;
  for(const [tag,value] of [['b',T.dayName(i+1)],['small',T.dayDate(day.date)],['span',text]]){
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
  let results=[];
  const names=()=>LEVELS.map(slug=>text()[slug].order);
  const activation=createActivation({sense,can,paint,start(missing){
    activate();
    if(missing.length)host.notice(text().sensMiss(missing.map(key=>text()[key]).join(', ')));
  }});
  const tour=createTour(host.play,list=>{
    results=list;
    host.menu();
    paint();
    open(end,$('surpriseAgain'));
  });
  function paintDays(T){
    $('days').replaceChildren(...DAYS.map((day,i)=>dayButton(day,i,unlock.on,T)));
    $('surpriseSub').textContent=unlock.on?T.surpriseOn:T.surpriseSub;
    $('dayPlay').hidden=$('dayTry').hidden=!unlock.on;
    host.count(unlock.on);
  }
  function paint(){
    const T=text();
    paintDays(T);
    $('surpriseSteps').replaceChildren(...names().map(name=>chip(name)));
    $('surpriseResults').replaceChildren(...results.map((result,i)=>{
      const item=chip(names()[i],result);
      item.setAttribute('aria-label',names()[i]+' '+(result==='win'?T.nice:T.oops));
      return item;
    }));
    $('surpriseWins').textContent=T.surpriseWins(results.filter(result=>result==='win').length);
    $('needMotion').hidden=can.motion;
    $('needMic').hidden=can.mic;
    go.hidden=!can.motion&&!can.mic;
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
    hide();
    paint();
    host.focus($('surpriseOpen'));
  }
  function openCalendar(){
    paint();
    open(calendar,unlock.on?$('dayPlay'):$('days').firstChild);
  }
  function activate(){
    unlock.activate();
    openCalendar();
  }
  function begin(){
    hide();
    host.audio();
    tour.begin();
  }
  $('surpriseOpen').addEventListener('click',()=>{host.audio();openCalendar();});
  $('days').addEventListener('click',e=>{if(e.target.closest('button:enabled'))open(card,go.hidden?$('sensSkip'):go);});
  go.addEventListener('click',()=>{host.audio();activation.run();});
  $('sensSkip').addEventListener('click',()=>{disableSensors(sense);activate();});
  $('dayBack').addEventListener('click',openCalendar);
  $('dayPlay').addEventListener('click',()=>{hide();host.start();});
  for(const id of ['dayTry','surpriseAgain'])$(id).addEventListener('click',begin);
  for(const id of ['surpriseBack','surpriseMenu'])$(id).addEventListener('click',close);
  return {paint,close,next:tour.next,get unlocked(){return unlock.on;},get isOpen(){return !calendar.hidden||!card.hidden||!end.hidden;}};
}
