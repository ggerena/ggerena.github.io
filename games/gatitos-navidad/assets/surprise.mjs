export const LEVELS=['shake','roll','blow'];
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

export function mountSurprise({$,sense,can,text,host}){
  const card=$('surprise'),end=$('surpriseEnd'),go=$('sensGo');
  let results=[];
  const names=()=>LEVELS.map(slug=>text()[slug].order);
  const activation=createActivation({sense,can,paint,start(missing){
    begin();
    if(missing.length)host.notice(text().sensMiss(missing.map(key=>text()[key]).join(', ')));
  }});
  const tour=createTour(host.play,list=>{
    results=list;
    host.menu();
    paint();
    open(end,$('surpriseAgain'));
  });
  function paint(){
    const T=text();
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
    host.lock(true);
    section.hidden=false;
    section.scrollTop=0;
    host.focus(button);
  }
  function hide(){
    activation.cancel();
    card.hidden=end.hidden=true;
    host.lock(false);
  }
  function close(){
    hide();
    paint();
    host.focus($('surpriseOpen'));
  }
  function begin(){
    hide();
    host.audio();
    tour.begin();
  }
  $('surpriseOpen').addEventListener('click',()=>{host.audio();paint();open(card,go.hidden?$('sensSkip'):go);});
  go.addEventListener('click',()=>{host.audio();activation.run();});
  $('sensSkip').addEventListener('click',()=>{disableSensors(sense);begin();});
  $('surpriseAgain').addEventListener('click',begin);
  for(const id of ['surpriseBack','surpriseMenu'])$(id).addEventListener('click',close);
  return {paint,close,next:tour.next,get isOpen(){return !card.hidden||!end.hidden;}};
}
