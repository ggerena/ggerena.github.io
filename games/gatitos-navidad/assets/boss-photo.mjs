import {clamp,lerp} from './microgames-kit.mjs?v=1';

function moveBell(env,bell,state,dt){
  const {input,keys,view,app}=env;
  if(input.stamp!==state.stamp){
    state.stamp=input.stamp;
    if(input.type==='mouse'||input.held){
      state.tx=clamp(input.x,-4.1,4.1);
      state.ty=clamp(input.y,-5.2,1.8);
    }
  }
  const dx=(keys.right?1:0)-(keys.left?1:0);
  const dy=(keys.up?1:0)-(keys.down?1:0);
  if(dx||dy){
    state.tx=clamp(state.tx+dx*10.5*dt,-4.1,4.1);
    state.ty=clamp(state.ty+dy*10.5*dt,-5.2,1.8);
  }
  bell.position.x=lerp(bell.position.x,state.tx,1-Math.exp(-16*dt));
  bell.position.y=lerp(bell.position.y,state.ty,1-Math.exp(-16*dt));
  if(state.spaceHeld!==keys.space){
    state.spaceHeld=keys.space;
    if(keys.space)state.pulse=0.45;
  }
  state.pulse=Math.max(0,state.pulse-dt);
  const scale=view.playUnit/Math.max(1,app.clientWidth);
  return scale;
}

function updateCats(env,cats,bell,state,dt){
  const {swap,squash,sparks,sfx,reduced}=env;
  let focused=0;
  for(const c of cats){
    const dist=Math.hypot(bell.position.x-c.x,bell.position.y-(-4.2));
    const hit=dist<1.75||(state.pulse>0.35&&dist<2.1);
    if(hit){
      if(c.focus<=0){
        swap(c.m,'catHatHappy');
        squash(c.m,0.22,0.35);
        sparks(c.x,-4.2,8);
        sfx.one();
      }
      c.focus=3.4;
    }else if(c.focus>0){
      c.focus=Math.max(0,c.focus-dt);
      if(c.focus===0)swap(c.m,c.idle);
    }
    if(c.focus>0){
      focused++;
      c.m.turn=lerp(c.m.turn,0,1-Math.exp(-14*dt));
      c.m.position.y=-5.35+(reduced()?0:Math.abs(Math.sin(state.age*8+c.i))*0.16);
    }else{
      c.m.turn=lerp(c.m.turn,c.away,1-Math.exp(-8*dt));
      c.m.position.y=-5.45;
    }
  }
  return focused;
}

function shutterFx(env,state){
  const {tone,meowSound,reduced}=env;
  state.flash=reduced()?0:1;
  tone(1600,0.045,{type:'square',vol:0.18});
  tone(900,0.06,{delay:0.04,type:'triangle',vol:0.16});
  meowSound(560,0.26,0.12);
}

export function makeBossPhoto(env){
  const {group,sprite,swap,ctx,view,reduced}=env;
  const g=group(),api={result:null,boss:true,noLoseLife:true,duration:7};
  const ground=sprite('ground',12,0.75,1);ground.position.set(0,-7.2,0);g.add(ground);
  const fir=sprite('fir',4.4,4.4,2);fir.position.set(0,-2.6,0);fir.shadow={y:-7.1,r:1.4};g.add(fir);
  const cam=sprite('camera',1.4,1.4,8);cam.position.set(0,-6.7,0);g.add(cam);
  const bell=sprite('bell',1.45,1.45,9);bell.position.set(0,-3.4,0);g.add(bell);
  const specs=[
    {i:0,x:-2.75,away:-1.15,idle:'catSleep'},
    {i:1,x:0,away:1.25,idle:'catHat'},
    {i:2,x:2.75,away:1.1,idle:'catHatSad'}
  ];
  const cats=specs.map(s=>{
    const m=sprite(s.idle,2.65,2.65,6);
    m.position.set(s.x,-5.45,0);
    m.turn=s.away;
    m.shadow={y:-7.15,r:0.9};
    g.add(m);
    return {...s,m,focus:0};
  });
  const state={tx:0,ty:-3.4,stamp:env.input.stamp,spaceHeld:env.keys.space,pulse:0,age:0,flash:0};

  api.group=g;
  api.order=env.T.boss.order;
  api.hint=env.T.boss.hint;
  api.goal=env.T.boss.goal;
  api.icon='swipe';
  api.yay=env.T.boss.yay;
  api.cue=t=>({x:2.7*Math.sin(t*3.2),y:-3.4});

  api.update=dt=>{
    state.age+=dt;
    if(state.flash>0)state.flash=Math.max(0,state.flash-dt*2.4);
    if(!api.result){
      moveBell(env,bell,state,dt);
      if(!reduced())bell.rotation.z=Math.sin(state.age*12)*0.22;
      const focused=updateCats(env,cats,bell,state,dt);
      if(focused===cats.length){
        shutterFx(env,state);
        api.result='win';
      }
    }
  };

  api.onTimeout=()=>{
    shutterFx(env,state);
    api.why=env.T.boss.chaos;
    return 'boss_chaos';
  };

  api.end=r=>{
    bell.visible=false;
    if(r==='win')cats.forEach(c=>{swap(c.m,'catHatHappy');c.m.turn=0;});
  };

  api.resultOverlay=()=>{
    if(state.flash<=0||reduced())return;
    ctx.save();
    ctx.fillStyle='rgba(255,252,238,'+(state.flash*0.85).toFixed(3)+')';
    ctx.fillRect(0,0,view.page.w,view.page.h);
    ctx.restore();
  };
  return api;
}
