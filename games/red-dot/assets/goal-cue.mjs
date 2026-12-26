// © Gery Gerena — https://ggerena.cl
import {rect} from './pixel.mjs';

const INK='#20172b',BODY='#6fb0f2',LITE='#d9eefc';

function drawArrow(g,ay,above){
  const d=above?1:-1;
  for(let i=0;i<4;i++){
    const ry=ay+(above?i:3-i);
    rect(g,-i-1,ry-d,i*2+3,1,INK);
    rect(g,-i-1,ry,i*2+3,1,INK);
    rect(g,-i,ry,i*2+1,1,i?BODY:LITE);
  }
  rect(g,-4,ay+(above?4:-1),9,1,INK);
}

export function goalCueArt(g,above,dark){
  drawArrow(g,dark?-2:above?-7:3,above);
  if(dark)return;
  const by=above?0:-6;
  rect(g,-4,by,9,7,INK);
  rect(g,-3,by+1,7,5,BODY);
  rect(g,-2,by+1,4,2,LITE);
  rect(g,2,by+2,1,1,INK);
  rect(g,4,by+3,2,2,INK);
  rect(g,4,by+3,1,1,'#f2a649');
}

function cueBird(world){
  if(world.status!=='play'||!world.flights)return null;
  const b=world.goal;
  return b&&b.state!=='gone'&&b.look!=='bigbox'?b:null;
}

export function goalCueInfo(world,camX,camY,vw,vh){
  const bird=cueBird(world);
  if(!bird)return null;
  const above=bird.y-14<camY;
  if(!above&&bird.y<=camY+vh)return null;
  const dark=!!world.level.dark;
  const x=dark?camX+vw/2:Math.max(camX+8,Math.min(camX+vw-8,bird.x));
  return {above,dark,x,y:above?camY+28:camY+vh-10};
}
