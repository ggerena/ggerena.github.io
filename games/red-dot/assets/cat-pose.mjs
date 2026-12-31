// © Gery Gerena — https://ggerena.cl
import {lerp} from './util.mjs';

const PI=Math.PI;

const LEGS=list=>Object.fromEntries(list.flatMap(([hx,hy,fx,fy],i)=>[['l'+i+'x',hx],['l'+i+'y',hy],['f'+i+'x',fx],['f'+i+'y',fy]]));
const BASE={hux:-4,huy:-3,hurx:0,hury:0,cx:4,cy:-6,crx:0,cry:0,fluff:0,ear:0,hump:0,spike:0,tamp:.1,tf:2,tc:0};
const SIT=LEGS([[-5,-3,-4,-1],[4,-5,4,-1],[-3,-3,-2,-1],[2,-5,2,-1]]);
const POSE={
  sit:c=>({...BASE,bx:-2,by:-6-c.br*.15,brx:5.5,bry:5.5+c.br*.25,hx:3,hy:-14-c.br*.2,hurx:5,hury:3,cx:1,cy:-6,crx:2,cry:2.5,
    trx:-6,try:-2,ta:PI-.05,tc:.3,tamp:.12,tf:2.2,...SIT}),
  happy:c=>({...BASE,bx:-2,by:-6-c.hop,brx:5.5,bry:5.5,hx:3,hy:-14-c.hop,hurx:5,hury:3,cx:1,cy:-6-c.hop,crx:2,cry:2.5,
    trx:-7,try:-7-c.hop,ta:PI+1.45,tc:.16,tamp:.22,tf:5,...SIT}),
  run:c=>{
    const g=c.gait,ph=c.ph,bob=-(.5-.5*Math.cos(ph))*1.2*g,reach=Math.sin(ph)*.7*g;
    const foot=(hx,off)=>{const a=ph+off;return [hx,-4+bob,hx+4*Math.cos(a)*g,-1-2.4*Math.max(0,-Math.sin(a))*g];};
    return {...BASE,bx:0,by:-7+bob,brx:7+reach,bry:4.2,hx:8+reach*.5,hy:-11+bob*.7,huy:-6+bob,cx:5,cy:-6+bob,crx:2,cry:1.5,
      trx:-7,try:-8+bob,ta:PI+.2,tc:.06,tamp:.18+.17*g,tf:3+7*g,...LEGS([foot(-4,0),foot(6,PI),foot(-2,.55),foot(4,PI+.55)])};
  },
  crouch:c=>{const w=c.wig*(c.amague>0?2.2:1);return {...BASE,bx:w*.5,by:-5.2,brx:8,bry:4,hx:9,hy:-8,hux:-4+w*.5,huy:-4,cx:6,cy:-4,crx:1.5,cry:1.2,
    trx:-8+w,try:-5,ta:PI-.1,tc:.14,tamp:.3,tf:12,...LEGS([[-5+w,-3,-6+w,-1],[8,-3,8,-1],[-2+w,-3,-3+w,-1],[5,-3,5,-1]])};},
  air:c=>{
    const u=(c.rise+1)/2,m=(a,b)=>lerp(b,a,u);
    return {...BASE,bx:m(1,0),by:m(-9,-8),brx:m(9,7.5),bry:m(4.2,4.6),hx:m(10,8),hy:m(-13,-12),huy:-8,cx:m(6,5),cy:-7,crx:1.6,cry:1.3,
      trx:m(-8,-7),try:m(-10,-9),ta:m(PI+.3,PI+1.2),tc:m(.05,.1),tamp:.1,tf:3,
      ...LEGS([[m(-7,-5),m(-6,-5),m(-11,-5),m(-6,-1)],[m(7,8),m(-8,-5),m(11,8),m(-8,-1)],[m(-6,-2),m(-4,-5),m(-10,-2),m(-4,-1)],[m(8,5),m(-6,-5),m(12,5),m(-6,-1)]])};
  },
  swipe:()=>({...BASE,bx:0,by:-7,brx:7,bry:4.6,hx:4.5,hy:-12.5,huy:-6,cx:4,cy:-7,crx:2,cry:2,
    trx:-7,try:-8,ta:PI+1.1,tc:.2,tamp:.3,tf:8,...LEGS([[-5,-4,-5,-1],[4,-4,4,-1],[-2,-4,-2,-1],[7,-6,13.5,-9.5]])}),
  angry:c=>({...BASE,bx:c.vib,by:-10,brx:7,bry:5,hx:8,hy:-11,huy:-8,cx:5,cy:-9,
    trx:-8,try:-12,ta:PI+1.4,tc:.03,tamp:.06,tf:32,fluff:1,ear:1,hump:1,spike:1,...LEGS([[-5,-7,-5,-1],[7,-7,7,-1],[-2,-7,-2,-1],[4,-7,4,-1]])}),
  knead:c=>{const a=Math.sin(c.t*9),l=Math.max(0,a)*3,r=Math.max(0,-a)*3;return {...BASE,bx:-1,by:-6,brx:6.5,bry:4.8,hx:5,hy:-12+Math.abs(a),huy:-4,hurx:4,hury:3,cx:3,cy:-6,crx:2,cry:2,
    trx:-7,try:-7,ta:PI+1.3,tc:.18,tamp:.2,tf:4,...LEGS([[-5,-3,-4,-1],[4,-5,5,-1-l],[-3,-3,-2,-1],[6,-5,9,-1-r]])};},
  sleep:c=>({...BASE,bx:0,by:-4.4-c.br*.15,brx:8,bry:4.4+c.br*.3,hx:7,hy:-6.6,hux:-1,huy:-1,hurx:6.5,hury:1,cx:4,cy:-3,
    trx:-7,try:-2,ta:PI-.25,tc:.2,tamp:.05,tf:1,...LEGS([[-4,-2,-4,-1],[4,-2,4,-1],[-2,-2,-2,-1],[2,-2,2,-1]])}),
};
export const POSES=Object.keys(POSE);
const KEYS=Object.keys(POSE.run({gait:0,ph:0}));
export const RATE={sit:7,happy:9,run:16,crouch:24,air:20,swipe:28,angry:12,knead:14,sleep:3.5};
export const EYES={sit:'open',happy:'happy',run:'open',crouch:'wide',air:'wide',swipe:'wide',angry:'mad',knead:'happy',sleep:'closed'};
export const ALIAS={stand:'sit',look:'sit',jump:'air',fall:'air'};

export function blend(w,c){
  const out=Object.fromEntries(KEYS.map(k=>[k,0]));
  let sum=0;
  for(const name of POSES){
    const a=w[name];
    if(a<1e-3)continue;
    const p=POSE[name](c);sum+=a;
    for(const k of KEYS)out[k]+=p[k]*a;
  }
  for(const k of KEYS)out[k]/=sum||1;
  return out;
}

export function tailAim(P,phase){
  return Array.from({length:6},(_,i)=>P.ta+P.tc*i+P.tamp*Math.sin(phase-i*.8)*(.4+.12*i));
}
