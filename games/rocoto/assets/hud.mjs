import {C,SKIN,blit,box,label,measure} from './pixel.mjs?v=36';
import {MOST,NEED} from './world.mjs?v=41';

function hudItem(icon,have,need,rest=need){
  const done=have>=need;
  return {icon,have,need,rest:done?rest:need,done};
}
function drawItem(ctx,item,x,y,wide){
  const value=`${item.have}`,color=item.done?C.leafD:C.ink;
  blit(ctx,item.icon,x+8,y+14,{center:true});
  label(ctx,value,x+16,y+19,13,color,{align:'left'});
  label(ctx,`/${item.rest}`,x+16.5+measure(ctx,value,13),y+19,9.5,C.inkL,{align:'left'});
  if(item.icon==='pal')return;
  const barX=x+4,barY=y+23,barW=Math.max(16,Math.floor(wide)-12);
  ctx.fillStyle='#43213f28';ctx.fillRect(barX,barY,barW,2);
  ctx.fillStyle=item.done?C.leaf:C.sun;ctx.fillRect(barX,barY,Math.round(barW*Math.min(1,item.have/item.need)),2);
  blit(ctx,item.done?'starMini':'starMiniOff',barX+barW+1,barY-1);
}
export function drawHud(ctx,hud,world){
  const wide=(hud.w-60)/3;
  box(ctx,hud.x,hud.y,hud.w,hud.h,SKIN.cream,{r:4,line:2,drop:3});
  const items=[hudItem('ball',world.count,NEED,MOST),hudItem('gold',world.notesGot,Math.ceil(world.notes.length*.6)),hudItem('pal',world.palsGot,world.pals.length)];
  items.forEach((item,i)=>drawItem(ctx,item,hud.x+30+wide*i,hud.y,wide));
}
