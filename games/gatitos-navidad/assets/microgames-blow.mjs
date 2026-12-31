import {rnd,clamp,lerp,challenge} from './microgames-kit.mjs?v=1';

function blowFlame(st,f,i){
  const m=f.fire,h=st.FH,reduced=st.env.reduced(),age=st.age;
  m.visible=!f.out;
  if(f.out)return;
  const life=Math.max(.18,f.life),lean=reduced?0:(f===st.lit?st.power*.55:st.power*.25)+.05*Math.sin(age*13+i*2);
  m.scale.set(.62*(1-.25*st.power),.62*life);
  m.rotation.z=lean;
  m.position.set(f.x-Math.sin(lean)*h*life*.5,f.y+1.62+h*life*.5);
  if(!reduced)m.turn=age*2+i;
}
function blowOverlay(env,st){
  const {api,ctx,toUi,input,keys,C,SKIN,box,label}=st;
  if(api.result)return;
  const [x,y]=toUi(0,-5.9),w=96;
  const held=input.held||keys.space;
  box(ctx,Math.round(x-w/2),Math.round(y-12),w,24,held?SKIN.gold:SKIN.cream,{drop:3,line:2,lip:held?1:3});
  label(ctx,env.T.blow.hold,x,y+4,13,C.ink,{max:w-10});
  ctx.fillStyle=C.ink;ctx.fillRect(Math.round(x-w/2),Math.round(y+15),w,6);
  ctx.fillStyle=st.power>.05?C.lime:C.creamD;ctx.fillRect(Math.round(x-w/2)+1,Math.round(y+16),Math.round((w-2)*st.power),4);
}
function blowUpdate(env,st,dt){
  const {api,flames,sense,input,keys,cat}=st;
  st.age+=dt;
  const heard=sense.blow(dt);
  const want=api.result?0:Math.max(input.held||keys.space?1:0,clamp((heard-.08)/.4,0,1));
  st.power=lerp(st.power,want,1-Math.exp(-14*dt));
  const lit=flames.find(f=>!f.out);
  st.lit=lit;
  if(!api.result&&lit){
    if(want>.05)lit.life-=want*st.rate*dt;
    else lit.life=Math.min(1,lit.life+.6*dt);
    if(lit.life<=0){
      lit.out=true;lit.life=0;
      for(let i=0;i<(env.reduced()?1:3);i++){
        const m=env.sprite('soot',.45,.45,21);
        m.position.set(lit.x,lit.y+1.9);
        env.addPart(m,{vx:rnd(-.3,.3),vy:rnd(.8,1.3),life:rnd(.7,1),grow:.8,spin:rnd(-1,1)});
        env.parts[env.parts.length-1].max=env.parts[env.parts.length-1].life;
      }
      if(flames.every(f=>f.out))api.result='win';
      else env.sfx.one();
    }
  }
  flames.forEach((f,i)=>blowFlame(st,f,i));
  if(!env.reduced()){
    cat.turn=.15*Math.sin(st.age*2.5);
    if(api.result==='win')cat.position.y=-3.1+Math.abs(Math.sin(st.age*9))*.35;
  }
}
function blowEnd(env,st,r){
  env.swap(st.cat,r==='win'?'catHatHappy':'catHatSad');
  if(r==='win')env.sparks(st.CX,st.TOPY+1.5,16);
  else env.squash(st.cat,-.16,.6);
}

export function makeBlow(env,lv){
  const {sfx,ctx,sense,input,keys,reduced,sprite,swap,face,sparks,squash,addPart,parts,toUi,C,SKIN,box,label}=env;
  const n=lv===0?1:lv===1?2:3,rate=lv===0?1/.75:lv===1?1/.65:1/.55;
  const api=challenge(env,env.T.blow.order,'blow',sense.micLive?env.T.blow.mic:env.T.blow.hint,lv,7);
  api.signal='micLive';
  api.alt=env.T.blow.hint;
  api.duration=Math.max(6,7-.25*lv);
  api.goal=env.T.blow.goal;
  api.yay=env.T.blow.yay;
  api.mic=true;
  const CX=-.75,TOPY=-1.5,FH=1.41;
  const cake=api.add('cake',5.4,CX,-2.75,3);
  cake.shadow={y:-4.62,r:2.5};
  const cat=api.add('catHat',2.6,3.05,-3.1,4);
  face(cat,-1);
  cat.shadow={y:-4.45,r:.95};
  const xs=n===1?[0]:n===2?[-.75,.75]:[-1.05,0,1.05];
  const flames=xs.map((dx,i)=>{
    const back=n===3&&i===1,x=CX+dx,y=TOPY+(back?.22:0),z=back?-.05:i*.01;
    const candle=api.add('candle',.5,x,y+.85,5+z);
    const fire=api.add('flame',.62,x,y+2.3,6+z);
    return {x,y,candle,fire,life:1,out:false};
  });
  const st={env,api,lv,CX,TOPY,FH,rate,cat,flames,lit:null,ctx,toUi,input,keys,sense:env.sense,C,SKIN,box,label,age:0,power:0};
  api.cue=t=>({x:0,y:-5.9,down:true});
  api.overlay=()=>blowOverlay(env,st);
  api.update=dt=>blowUpdate(env,st,dt);
  api.onTimeout=()=>{api.why=env.T.blow.late;return 'lose';};
  api.end=r=>blowEnd(env,st,r);
  api.update(0);
  return api;
}
