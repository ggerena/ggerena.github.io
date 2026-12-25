// © Gery Gerena — https://ggerena.cl
const TOES=[[-21,-6],[-8,-18],[8,-18],[21,-6]],TOE=[[0,-4],[-3,2],[3,2]],PAD=10;

export const PAW_STARS=[
  ...TOES.flatMap(([x,y])=>TOE.map(([dx,dy])=>[x+dx,y+dy])),
  ...Array.from({length:PAD},(_,i)=>{const a=i/PAD*2*Math.PI;return [Math.sin(a)*14,12-Math.cos(a)*10];}),
];

export const endTime=level=>level.stay?1.8:1.3;
export const staying=world=>!!world.level.stay&&world.status==='won';

export function skipEnding(world){
  if(staying(world))world.goal.endT=endTime(world.level);
}
