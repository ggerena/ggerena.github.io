export const TICKLE=545, HEAVY=310, SNEEZE=3.5, WAKING=.6;
const NOSE=80;

export const padPower=(pad,n)=>!pad.ticklish?pad.power:n>1?HEAVY:TICKLE;
export const pollenReach=n=>n>=8?230:n>=4?190:150;

export function makeQuirks(level,field){
  const spot=(x,from)=>({x,y:field.floor(x,from),hit:0});
  return {
    mushrooms:(level.mushrooms??[]).map(([x,angle,from])=>({...spot(x,from),angle,ticklish:true,light:false})),
    winds:(level.winds??[]).map(wind=>{
      const x=wind.x+wind.w/2;
      return {...wind,awake:!wind.sleeping,nose:{x,y:field.floor(x,wind.y+wind.h-140)}};
    }),
  };
}

function clearPath(field,a,b){
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/16);
  for(let i=1;i<steps;i++)if(field.at(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps)<=0)return false;
  return true;
}
export function pollinate(world,body){
  if(!world.level.pollen)return;
  const reach=pollenReach(body.n);
  const hit=world.urchins.filter(m=>!m.dead&&Math.hypot(m.x-body.x,m.y-body.y)<reach&&clearPath(world.field,body,m));
  for(const m of hit)m.sneeze=SNEEZE;
  world.say('pollen',{x:body.x,y:body.y,reach,hit});
}
export function tickleVents(world){
  for(const wind of world.winds){
    if(wind.awake)continue;
    const low=wind.y+wind.h;
    if(!world.bodies.some(b=>b.n===1&&!b.fly&&b.x>wind.x&&b.x<wind.x+wind.w&&b.y>low-NOSE&&b.y<low))continue;
    wind.awake=true;
    world.say('wake',{x:wind.nose.x,y:wind.nose.y});
  }
}
