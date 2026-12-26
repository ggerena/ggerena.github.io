// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';

const TEAL={o:'#0a3d44',fill:'#22bfc7',lite:'#7ff2ef',dark:'#0e8f9c',white:'#ffffff'};

export function drawSecretBox(g,x,y,w,t=0){
  const cx=Math.round(x+w/2);
  g.save();
  g.globalAlpha=.16+.1*Math.sin(t*4);
  oval(g,x+w/2,y+3,w/2+5,8,TEAL.lite);
  g.restore();
  rect(g,x-1,y+2,w+2,10,TEAL.o);
  rect(g,x+2,y-4,w-4,1,TEAL.o);rect(g,x+1,y-3,w-2,1,TEAL.o);rect(g,x,y-2,w,4,TEAL.o);
  rect(g,x+2,y-3,w-4,1,TEAL.lite);
  rect(g,x+1,y-2,w-2,1,TEAL.fill);
  rect(g,x,y-1,w,2,TEAL.fill);
  rect(g,x,y+1,w,1,TEAL.dark);
  rect(g,x,y+2,w,1,TEAL.lite);
  rect(g,x,y+3,w,6,TEAL.fill);
  rect(g,x,y+9,w,2,TEAL.dark);
  rect(g,x+3,y+4,2,1,TEAL.lite);rect(g,x+w-6,y+8,2,1,TEAL.lite);
  oval(g,cx-4,y+3.5,1.7,1.6,TEAL.white);oval(g,cx+3,y+3.5,1.7,1.6,TEAL.white);
  oval(g,cx,y+5,2.4,2.3,TEAL.white);
  oval(g,cx-1,y+7,4.2,2.1,TEAL.white);
  rect(g,cx-7,y+8,3,1,TEAL.white);rect(g,cx-8,y+7,1,1,TEAL.white);rect(g,cx-8,y+5,1,2,TEAL.white);
  rect(g,cx+1,y+4,1,1,TEAL.dark);
  rect(g,cx-5,y+3,1,1,TEAL.fill);rect(g,cx+3,y+3,1,1,TEAL.fill);
}
