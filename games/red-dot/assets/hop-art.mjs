// © Gery Gerena — https://ggerena.cl
import {oval,rect} from './pixel.mjs';
import {pawArt} from './medals.mjs';

const GLOW='#fffbd0',MARK=pawArt(GLOW),PRINT=pawArt('#dcc2ff');
const HUD_ROOM=46;

const stampPaw=(g,art,x,y)=>g.drawImage(art,Math.round(x-art.width/2),Math.round(y-art.height));

export function drawHopCue(g,cue,t){
  const {k,spot}=cue;
  if(!k||!spot)return;
  g.globalAlpha=.4*k;oval(g,spot.x,spot.y-1,13,4,GLOW);
  g.globalAlpha=.6*k;oval(g,spot.x,spot.y-1,8,2.5,GLOW);
  g.globalAlpha=k;stampPaw(g,MARK,spot.x,spot.y-5+Math.sin(t*9));
  g.globalAlpha=1;
}

export function drawEcho(g,cue,world,view){
  const at=cue.echoAt(world);
  if(!at)return;
  const top=view.camY+HUD_ROOM,above=at.y<top,y=above?top:at.y;
  g.globalAlpha=.55*cue.echo;
  stampPaw(g,PRINT,at.x,y-2);
  if(above)for(let i=0;i<3;i++)rect(g,at.x-i,y-16+i,i*2+1,1,'#dcc2ff');
  else rect(g,at.x-6,y-1,12,1,'#dcc2ff');
  g.globalAlpha=1;
}
