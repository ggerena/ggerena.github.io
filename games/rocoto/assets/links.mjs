import {C,label,measure} from './pixel.mjs?v=36';

export function drawLink(g,item,y){
  const cx=item.x+item.w/2,base=y+item.h/2+item.size*.36,wide=Math.min(item.w-8,measure(g,item.title,item.size));
  label(g,item.title,cx,base,item.size,C.redD,{max:item.w-8});
  g.fillStyle=C.redD;g.fillRect(cx-wide/2,base+2,wide,1);
}
export function drawSelect(g,item,cx,y){
  const size=Math.min(item.size,item.h*.65);
  label(g,item.title,cx-item.w*.14,y+item.h/2+size*.36-1,size,C.ink,{max:item.w*.5});
  const ax=item.x+item.w*.75,ay=y+item.h/2-2,r=item.w*.1;
  g.fillStyle=C.ink;g.beginPath();g.moveTo(ax-r,ay);g.lineTo(ax+r,ay);g.lineTo(ax,ay+r*1.3);g.closePath();g.fill();
}
