import {rnd,clamp,lerp,TAU,challenge} from './microgames-kit.mjs?v=1';

export function makeShake(env,lv){
  const {sfx,sense,reduced,group,sprite,swap,sparks,squash,C}=env;
  const api=challenge(env,env.T.shake.order,'shake',sense.accelOn?env.T.shake.motion:env.T.shake.hint,lv,7);
  api.signal='accelOn';
  api.alt=env.T.shake.hint;
  api.duration=Math.max(6,7-.25*lv);
  api.goal=env.T.shake.goal;
  api.yay=env.T.shake.yay;
  api.taps=true;
  api.begin=()=>sense.takeShake();
  sense.takeShake();
  const L=lv===0?3:lv===1?4:5,need=lv===0?2.1:lv===1?2.8:3.5,R=3.05,CY=-.55;
  const base=api.add('globeBase',4.6,0,-4.3,1);
  base.shadow={y:-6.05,r:2.1};
  const dome=group();
  dome.position.set(0,CY);
  dome.order=2;
  api.group.add(dome);
  const put=(key,w,x,y,order)=>{const m=sprite(key,w,w,order);m.position.set(x,y);dome.add(m);return m;};
  dome.add({order:0,visible:true,paint(g){
    g.fillStyle='#dff3ff38';
    g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
  }});
  const cat=put('catSad',2.35,0,-1.75,2);
  const HEAPS=[[0,-1.95,4.3],[-.35,-1.35,3.4],[.4,-.85,2.7],[-.2,-.4,2.1],[.15,0,1.6]].slice(0,L);
  const heaps=HEAPS.map(([x,y,w],i)=>({x,y,w,gone:0,m:null,i})).reverse();
  heaps.forEach(h=>{h.m=put('snow',h.w,h.x,h.y,3);});
  heaps.reverse();
  const flakes=Array.from({length:12},(_,i)=>{
    const m=put('flake',.42,0,0,i%2?4:1);
    return {m,a:rnd(TAU),r:rnd(.6,2.5),y:rnd(-2.3,1.6),spin:rnd(TAU),dir:i%3?1:-1};
  });
  dome.add({order:6,visible:true,paint(g){
    for(let i=0;i<120;i++){
      const a=i/120*TAU,x=Math.cos(a)*R,y=Math.sin(a)*R;
      g.fillStyle=C.ink;g.fillRect(x-.12,y-.12,.24,.24);
    }
    for(let i=0;i<120;i++){
      const a=i/120*TAU,x=Math.cos(a)*R,y=Math.sin(a)*R;
      g.fillStyle=a>3.4&&a<4.4?'#ffffff':'#bfe3f2';g.fillRect(x-.07,y-.07,.14,.14);
    }
    g.fillStyle='#ffffffb0';
    for(const [x,y] of [[-1.9,-1.6],[-1.6,-2],[-1.25,-2.3],[-2.15,-1.15]])g.fillRect(x-.08,y-.08,.16,.16);
  }});
  let p=0,idle=0,energy=0,age=0,lastX=null,shown=L,wobble=0;
  function push(amount){
    if(api.result||amount<=0)return;
    p+=amount;idle=0;
    energy=Math.min(1,energy+amount*.9);
    wobble=Math.min(1,wobble+amount*.8);
  }
  api.cue=t=>({x:1.7*Math.sin(t*9),y:CY-.4,down:t%.36>.18});
  api.press=x=>{lastX=x;push(.7);sfx.tap();};
  api.drag=x=>{if(lastX!==null)push(Math.min(.45,Math.abs(x-lastX)*.25));lastX=x;};
  api.key=k=>{if(k!=='up'&&k!=='down'){push(.7);sfx.tap();}};
  api.update=dt=>{
    age+=dt;
    if(!api.result){
      push(sense.takeShake());
      idle+=dt;
      if(lv>=2&&idle>1&&p>0)p=Math.max(0,p-.3*dt);
      const left=clamp(Math.ceil(L*(1-p/need)-1e-9),0,L);
      while(left<shown){
        const h=heaps[--shown];
        h.gone=1;
        sparks(h.x,CY+h.y,10,['#ffffff','#eef4f7','#bcd3e6']);
        if(shown)sfx.one();
      }
      while(left>shown){
        const h=heaps[shown++];
        h.gone=0;h.m.visible=true;h.m.position.y=h.y+1.2;
      }
      if(p>=need)api.result='win';
    }
    energy=Math.max(0,energy-dt*.9);
    wobble=Math.max(0,wobble-dt*2.4);
    dome.rotation.z=reduced()?0:Math.sin(age*26)*.08*wobble;
    heaps.forEach(h=>{
      const m=h.m;
      if(h.gone){
        h.gone=Math.max(0,h.gone-dt*3.5);
        m.visible=h.gone>0;
        m.position.y=h.y+(1-h.gone)*1.4;
        m.scale.set(h.w*h.gone,h.w*h.gone);
        return;
      }
      m.scale.set(h.w,h.w);
      m.position.y=lerp(m.position.y,h.y,1-Math.exp(-10*dt));
      m.turn=reduced()?0:Math.sin(age*3+h.i)*.2+wobble*Math.sin(age*20+h.i)*.5;
    });
    flakes.forEach(f=>{
      if(energy>.08&&!reduced()){
        f.a+=f.dir*(1.5+5*energy)*dt;
        f.y=lerp(f.y,Math.sin(f.a*1.3+f.r)*1.6,1-Math.exp(-3*dt));
      }else f.y=Math.max(-2.2,f.y-.5*dt);
      f.spin+=(1.2+9*energy)*dt;
      const r=Math.min(f.r,Math.sqrt(Math.max(0,R*R-f.y*f.y))-.35);
      f.m.position.set(Math.cos(f.a)*r,f.y);
      f.m.scale.x=reduced()?.42:.42*Math.cos(f.spin);
      f.m.rotation.z=reduced()?0:f.spin*.3;
      f.m.order=Math.sin(f.a)>0?1:4;
    });
    dome.children.sort((a,b)=>a.order-b.order);
    if(api.result==='win'&&!reduced())cat.position.y=-1.75+Math.abs(Math.sin(age*9))*.35;
  };
  api.onTimeout=()=>{api.why=env.T.shake.late;return 'lose';};
  api.end=r=>{
    swap(cat,r==='win'?'catHappy':'catSad');
    if(r==='win'){sparks(0,CY-1,16);squash(cat,.25,.5);}
    else squash(base,-.12,.5);
  };
  api.update(0);
  return api;
}

export function makeRoll(env,lv){
  const {S,ctx,sense,input,keys,reduced,speedMul,sprite,swap,sparks,soot,squash,toUi,C,trail}=env;
  const coal=lv>=2,sp=Math.min(1.35,speedMul(lv));
  const api=challenge(env,env.T.roll.order,'roll',sense.orientOn?env.T.roll.motion:env.T.roll.hint,lv,7);
  api.signal='orientOn';
  api.alt=env.T.roll.hint;
  api.goal=coal?env.T.roll.goalCoal:env.T.roll.goal;
  api.yay=env.T.roll.yay;
  const tol=lv===0?.36:lv===1?.3:.25,TOP=3.6,BOTTOM=-4.4,CATY=BOTTOM-1.5;
  const Y=v=>lerp(TOP,BOTTOM,v),HW=v=>lerp(2.3,4.1,v),X=(u,v)=>u*HW(v),size=v=>lerp(.8,1.4,v);
  const cu=rnd(-.7,.7);
  let u0;
  do{u0=rnd(-.85,.85);}while(Math.abs(u0-cu)<tol+.3);
  api.group.add({order:0,visible:true,paint(g){
    const top=Y(-.09),bottom=Y(1.06),step=.12;
    for(let y=top;y>bottom;y-=step){
      const v=(TOP-y)/(TOP-BOTTOM),hw=HW(v)+.75,row=Math.floor((v+.09)*9);
      g.fillStyle=C.ink;g.fillRect(-hw-.15,-y,2*hw+.3,step+.01);
      g.fillStyle=v<-.02?'#fffdf2':v>1?C.gold:(v*9+.09*9)%1<.16?C.redL:C.red;
      g.fillRect(-hw,-y,2*hw,step+.01);
      if(v>=-.02&&v<=1){
        g.fillStyle=C.redD;
        const cols=7,shift=row%2?.5:0;
        for(let k=-cols;k<=cols;k++){const x=(k+shift)/cols*hw;if(Math.abs(x)<hw-.1)g.fillRect(x-.05,-y,.1,step+.01);}
      }
    }
    g.fillStyle='#fffdf2';
    for(let k=-9;k<=9;k++){const x=k/9*(HW(-.09)+.7);g.fillRect(x-.2,-top-.18-(k%2?.08:0),.4,.25);}
  }});
  const zw=2*tol*HW(1);
  const zone=sprite('zone',zw,zw*16/52,1);
  zone.position.set(X(cu,1),BOTTOM+.05);
  api.group.add(zone);
  const cat=api.add('catHat',2.5,X(cu,1),CATY,5);
  cat.shadow={y:CATY-1.05,r:.95};
  const coals=(coal?[{v:.55,u:lerp(u0,cu,.22)}].concat(lv>=4?[{v:.82,u:clamp(cu+Math.sign(u0-cu)*.34,-.95,.95)}]:[]):[]).map(c=>{
    const s=size(c.v)*.9,m=api.add('coal',s,X(c.u,c.v),Y(c.v)+s*.38,3);
    m.turn=rnd(TAU);
    return Object.assign(c,{m});
  });
  const yarn=api.add('yarn',size(0),X(u0,0),Y(0),6);
  let u=u0,v=0,vu=0,wait=.8,age=0,hop=0;
  function place(){
    const s=size(v);
    yarn.scale.set(s,s);yarn.userData.w=yarn.userData.h=s;
    yarn.position.set(X(u,v),Y(v)+s*.42);
    yarn.shadow={y:Y(v)-.02,r:s*.45};
  }
  api.cue=t=>({x:(cu>u?1:-1)*3,y:BOTTOM-1.9,down:t%.7>.3});
  api.overlay=t=>{
    if(api.result||lv>=2)return;
    const a=toUi(yarn.position.x,yarn.position.y),b=toUi(X(cu,1),BOTTOM+.4);
    trail(ctx,a[0],a[1],b[0],b[1],t);
  };
  api.update=dt=>{
    age+=dt;
    if(api.result){
      hop=Math.min(1,hop+dt*3);
      if(api.result==='win'){
        yarn.position.set(lerp(yarn.position.x,cat.position.x,hop),lerp(yarn.position.y,cat.position.y+.3,hop));
        if(!reduced())cat.position.y=CATY+Math.abs(Math.sin(age*9))*.35;
      }
      return;
    }
    const want=(keys.right?1:0)-(keys.left?1:0);
    const lean=sense.tilt(dt);
    const steer=input.held?clamp((input.x/HW(v)-u)*4,-1,1):want||lean;
    vu+=(steer*.95-vu)*(1-Math.exp(-7*dt));
    const before=u;
    u=clamp(u+vu*dt,-1,1);
    if(Math.abs(u)===1)vu=0;
    if(v>.8&&Math.abs(u-cu)<tol*1.4)u+=(cu-u)*(1-Math.exp(-2.5*dt));
    const pv=v;
    if(wait>0)wait-=dt;
    else v=Math.min(1,v+dt*sp/4.4);
    if(!reduced()){
      yarn.rotation.z-=(u-before)*HW(v)/(size(v)*.5);
      yarn.turn+=(v-pv)*14;
      cat.turn=clamp((X(u,v)-cat.position.x)*-.25,-.5,.5);
    }
    place();
    for(const c of coals){
      if(Math.abs(v-c.v)<.04&&Math.abs(u-c.u)<.15){
        api.result='lose';api.why=env.T.roll.coal;
        soot(c.m.position.x,c.m.position.y);S.jolt=.25;
        return;
      }
    }
    if(v>=1){
      if(Math.abs(u-cu)<tol)api.result='win';
      else{api.result='lose';api.why=env.T.roll.miss;}
    }
    if(!reduced())zone.opacity=.72+.28*Math.sin(age*8);
  };
  api.onTimeout=()=>{api.why=env.T.roll.miss;return 'lose';};
  api.end=r=>{
    swap(cat,r==='win'?'catHatHappy':'catHatSad');
    if(r==='win')sparks(cat.position.x,cat.position.y+.6,16);
    else squash(cat,-.16,.6);
  };
  place();
  return api;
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
  let age=0,power=0;
  api.cue=t=>({x:0,y:-5.9,down:true});
  api.overlay=t=>{
    if(api.result)return;
    const [x,y]=toUi(0,-5.9),w=96;
    const held=input.held||keys.space;
    box(ctx,Math.round(x-w/2),Math.round(y-12),w,24,held?SKIN.gold:SKIN.cream,{drop:3,line:2,lip:held?1:3});
    label(ctx,env.T.blow.hold,x,y+4,13,C.ink,{max:w-10});
    ctx.fillStyle=C.ink;ctx.fillRect(Math.round(x-w/2),Math.round(y+15),w,6);
    ctx.fillStyle=power>.05?C.lime:C.creamD;ctx.fillRect(Math.round(x-w/2)+1,Math.round(y+16),Math.round((w-2)*power),4);
  };
  api.update=dt=>{
    age+=dt;
    const heard=sense.blow(dt);
    const want=api.result?0:Math.max(input.held||keys.space?1:0,clamp((heard-.08)/.4,0,1));
    power=lerp(power,want,1-Math.exp(-14*dt));
    const lit=flames.find(f=>!f.out);
    if(!api.result&&lit){
      if(want>.05)lit.life-=want*rate*dt;
      else lit.life=Math.min(1,lit.life+.6*dt);
      if(lit.life<=0){
        lit.out=true;lit.life=0;
        for(let i=0;i<(reduced()?1:3);i++){
          const m=sprite('soot',.45,.45,21);
          m.position.set(lit.x,lit.y+1.9);
          addPart(m,{vx:rnd(-.3,.3),vy:rnd(.8,1.3),life:rnd(.7,1),grow:.8,spin:rnd(-1,1)});
          parts[parts.length-1].max=parts[parts.length-1].life;
        }
        if(flames.every(f=>f.out))api.result='win';
        else sfx.one();
      }
    }
    flames.forEach((f,i)=>{
      const m=f.fire,h=FH;
      m.visible=!f.out;
      if(f.out)return;
      const life=Math.max(.18,f.life),lean=reduced()?0:(f===lit?power*.55:power*.25)+.05*Math.sin(age*13+i*2);
      m.scale.set(.62*(1-.25*power),.62*life);
      m.rotation.z=lean;
      m.position.set(f.x-Math.sin(lean)*h*life*.5,f.y+1.62+h*life*.5);
      if(!reduced())m.turn=age*2+i;
    });
    if(!reduced()){
      cat.turn=.15*Math.sin(age*2.5);
      if(api.result==='win')cat.position.y=-3.1+Math.abs(Math.sin(age*9))*.35;
    }
  };
  api.onTimeout=()=>{api.why=env.T.blow.late;return 'lose';};
  api.end=r=>{
    swap(cat,r==='win'?'catHatHappy':'catHatSad');
    if(r==='win')sparks(CX,TOPY+1.5,16);
    else squash(cat,-.16,.6);
  };
  api.update(0);
  return api;
}
