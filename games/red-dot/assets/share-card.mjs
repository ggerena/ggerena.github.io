// © Gery Gerena — https://ggerena.cl
import {LEVELS} from './levels.mjs';
import {drawCat,drawDot,drawShelf,drawItem,drawPlat,wallStrip,floorStrip} from './scene.mjs';
import {t} from './i18n.mjs';
import {C,SKIN,box,label,measure,wrap,rect} from './pixel.mjs';

export function paintLogo(g,cx,y,size,time,calm,subSize=Math.max(12,Math.round(size*.34))){
  label(g,t('eyebrow'),cx,y-size*.88,subSize,C.sun,{edge:C.ink,line:4,max:size*4.4});
  const text='RED D',tw=measure(g,text,size),dotR=size*.3,total=tw+dotR*2+measure(g,'T',size)+2;
  let x=cx-total/2;
  const hop=i=>calm?0:Math.round(Math.max(0,Math.sin(time*2.4-i*.55))*3);
  [...text].forEach((ch,i)=>{const cw=measure(g,ch,size);label(g,ch,x+cw/2,y-hop(i),size,i<3?C.red:C.cream,{edge:C.ink,line:6});x+=cw;});
  const dx=x+dotR+1,dy=y-size*.33,p=calm?0:Math.sin(time*6)*.12;
  if(!calm){
    const ping=(time*.85)%1;
    g.save();
    g.globalAlpha=(1-ping)*.55;
    g.strokeStyle=C.laser;
    g.lineWidth=2;
    g.beginPath();
    g.arc(dx,dy,dotR*(1.3+ping*2.1),0,7);
    g.stroke();
    g.restore();
  }
  g.globalAlpha=.3;g.fillStyle=C.laser;g.beginPath();g.arc(dx,dy,dotR*(1.5+p),0,7);g.fill();g.globalAlpha=1;
  g.fillStyle=C.ink;g.beginPath();g.arc(dx,dy,dotR+2,0,7);g.fill();
  g.fillStyle=C.laser;g.beginPath();g.arc(dx,dy,dotR,0,7);g.fill();
  g.fillStyle=C.laserL;g.fillRect(Math.round(dx-dotR*.45),Math.round(dy-dotR*.45),Math.max(2,dotR*.35),Math.max(2,dotR*.35));
  x+=dotR*2+2;
  label(g,'T',x+measure(g,'T',size)/2,y-hop(6),size,C.cream,{edge:C.ink,line:6});
}

let shareArt=null;
export function loadShareArt(){
  const img=new Image();
  img.decoding='async';
  img.src='./assets/share-cat.jpg';
  img.decode().then(()=>{shareArt=img;}).catch(()=>{});
}
function drawShareArt(g){
  g.save();
  g.shadowColor='#2b1d2e73';g.shadowBlur=24;g.shadowOffsetY=8;
  rect(g,16,112,238,238,C.ink);
  g.restore();
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(shareArt,19,115,232,232);
  g.imageSmoothingEnabled=false;
}
function drawSharePixels(g){
  g.save();g.translate(0,330);g.scale(2,2);
  drawPlat(g,{kind:'sofa',x:12,w:52,y:-22},0);
  drawShelf(g,80,-48,44);
  drawItem(g,{kind:'plant',state:'rest',x:92,y:-48},0);
  drawItem(g,{kind:'mug',state:'rest',x:112,y:-48},0);
  g.restore();
  const dx=202,dy=152;
  g.strokeStyle=C.laser;g.lineWidth=2;
  [[18,.6],[29,.35],[40,.18]].forEach(([r,a])=>{g.globalAlpha=a;g.beginPath();g.arc(dx,dy,r,0,7);g.stroke();});
  g.globalAlpha=1;
  drawDot(g,dx,dy,0,3);
  g.save();g.translate(104,240);g.rotate(-.35);g.scale(4,4);drawCat(g,0,0,1,'jump',0);g.restore();
}
function storyCanvas({save,url}){
  const c=document.createElement('canvas');c.width=540;c.height=960;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;g.scale(2,2);
  wallStrip(g,0,0,270,330);
  rect(g,0,308,270,18,'#ecd7b8');rect(g,0,326,270,4,'#d9b48a');
  floorStrip(g,0,330,270,150);
  if(shareArt)drawShareArt(g);else drawSharePixels(g);
  paintLogo(g,135,100,46,0,true);
  box(g,14,362,242,96,SKIN.cream,{r:4,line:1,drop:3,lip:3});
  const lines=wrap(g,t('shareText'),11,218),done=save.done.filter(Boolean).length,best=Math.max(...save.best),stats=done>0||best>0;
  let y=381+(3-lines.length)*5+(stats?0:7);
  for(const line of lines){label(g,line,135,y,11,C.ink,{max:222});y+=15;}
  if(stats)label(g,t('shareStats',{done,total:LEVELS.length,best}),135,y+1,9,C.inkL,{max:222});
  label(g,url.replace('https://',''),135,446,15,C.red,{max:222});
  return c;
}
export function storyImage(source){
  return new Promise((resolve,reject)=>storyCanvas(source).toBlob(blob=>{
    try{if(blob)resolve(new File([blob],'red-dot-story.png',{type:'image/png'}));else reject(new Error('toBlob'));}
    catch(err){reject(err);}
  },'image/png'));
}
