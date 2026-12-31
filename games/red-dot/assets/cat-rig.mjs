// © Gery Gerena — https://ggerena.cl
import {ALIAS,POSES} from './cat-pose.mjs';
import {staying} from './celebrate.mjs';
import {clamp,ease} from './util.mjs';

const PI=Math.PI;
export const ending=world=>world.status==='won'&&typeof world.goal?.endT==='number';

function endPose(world){
  const et=world.goal.endT;
  if(staying(world))return 'happy';
  if(world.goal.look==='bigbox')return et<.3?'crouch':'sleep';
  if(et<.18)return 'crouch';
  return et<.38?'swipe':'look';
}

function actionPose(c){
  if(c.air)return c.vy<0?'jump':'fall';
  if(c.amague>0||c.crouch>0)return 'crouch';
  if(c.swipe>0)return 'swipe';
  if(c.run)return 'run';
  return c.kneading?'knead':'';
}

const MOOD_POSE={far:'angry',angry:'angry',bored:'sleep',confused:'look'};
function moodPose(world,mood){
  if(world.status==='won'||world.cat.happy>0||mood==='happy')return 'happy';
  if(world.status==='lost')return 'angry';
  if(world.mood==='wait')return world.touched?'look':'sleep';
  return MOOD_POSE[world.mood]??'stand';
}

const catPose=(world,mood)=>ending(world)?endPose(world):actionPose(world.cat)||moodPose(world,mood);

export function rigPose(world,idle,mood){
  const name=catPose(world,mood);
  if(name==='stand')return idle<.45?'run':'sit';
  return ALIAS[name]??name;
}

export function emoteOf(world,mood){
  if(staying(world))return 'heart';
  if(ending(world))return world.goal.look==='bigbox'&&world.goal.endT>.5?'zz':'';
  const name=catPose(world,mood),c=world.cat;
  if(world.status==='won'||c.happy>0||c.kneading)return 'heart';
  if(name==='angry')return 'anger';
  if(world.tempt)return 'tempt';
  if(name==='sleep'&&(world.touched||world.mood==='bored'))return 'zz';
  return name==='look'&&world.mood==='confused'?'ask':'';
}

export function newRig(world,pose){
  const c=world.cat;
  return {world,pose,w:Object.fromEntries(POSES.map(p=>[p,p===pose?1:0])),clock:0,idle:1,ph:0,gait:0,rise:1,tph:0,wph:0,vph:0,
    sx:1,sy:1,vsx:0,vsy:0,tilt:0,lx:.6,ly:0,air:c.air,face:c.face,land:0,skid:-9,vy:0,ang:null,P:null,emote:'',pop:1,vpop:0};
}

function gaze(r,world,P){
  const c=world.cat,L=world.laser,at=(x,y)=>[clamp((x-(c.x+c.face*P.hx))*c.face/22,-1,1),clamp((y-(c.y+P.hy))/22,-1,1)];
  if(ending(world))return world.goal.state==='gone'?[.7,-1]:at(world.goal.x,world.goal.y-8);
  if(L.on)return at(L.x,L.y);
  return [r.pose==='sleep'?0:.5,0];
}

export function aimEyes(r,world,P,dt){
  const [lx,ly]=gaze(r,world,P);
  r.lx+=(lx-r.lx)*ease(12,dt);r.ly+=(ly-r.ly)*ease(12,dt);
}

export function stepSprings(r,calm,tx,ty,dt){
  const n=Math.max(1,Math.ceil(dt*240)),h=dt/n,K=calm?300:420,D=calm?2*Math.sqrt(300):13;
  for(let i=0;i<n;i++){
    r.vsx+=((tx-r.sx)*K-r.vsx*D)*h;r.sx+=r.vsx*h;
    r.vsy+=((ty-r.sy)*K-r.vsy*D)*h;r.sy+=r.vsy*h;
    r.vpop+=((1-r.pop)*260-r.vpop*(calm?32:11))*h;r.pop+=r.vpop*h;
  }
}

export function wearOf(r,c,kind,calm){
  if(!kind)return null;
  const fast=c.air?1:0;
  return {kind,flap:calm?0:Math.sin(r.clock*(5+9*fast))*(.8+1.7*fast),bob:calm?0:Math.abs(Math.sin(r.clock*(4+6*fast)))*(1+fast)};
}

export function endShift(world,c,x0,calm){
  const goal=world.goal;
  if(!ending(world))return [0,0];
  if(goal.look==='bigbox'){
    const u=calm?1:clamp((goal.endT-.05)/.25,0,1);
    return [(goal.x-x0)*u,4*u-8*Math.sin(PI*u)];
  }
  if(staying(world)){
    const u=calm?1:clamp(goal.endT/.3,0,1);
    return [(goal.x-c.face*17-x0)*u,-5*Math.sin(PI*u)];
  }
  if(calm)return [0,0];
  const u=clamp((goal.endT-.18)/.20,0,1),arc=Math.sin(PI*u);
  return [clamp(x0+c.face*3*arc,c.plat.x+1,c.plat.x+c.plat.w-1)-x0,-4*arc];
}
