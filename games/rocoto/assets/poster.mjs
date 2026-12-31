import {C,blit,label,measure} from './pixel.mjs?v=36';

export function paintTitle(g,cx,y,size,time,calm){
  const colors=['#ff6b6b','#5cc4e6','#8fdc7a','#ffc845','#b48cf0','#ff9d5c'];
  const widths=[...'ROCOTO'].map(letter=>measure(g,letter,size)+1),total=widths.reduce((a,b)=>a+b);
  let x=cx-total/2;
  [...'ROCOTO'].forEach((letter,i)=>{
    const hop=calm?0:Math.round(Math.max(0,Math.sin(time*2.4-i*.55))*5);
    label(g,letter,x+widths[i]/2,y-hop,size,colors[i],{edge:C.ink,line:7,drop:3});
    x+=widths[i];
  });
}
export function drawShareBackdrop(g){
  [['#9fd8f4',0,95],['#b9e5f7',95,85],['#d3f0f8',180,80],['#eaf8f0',260,80]].forEach(([color,y,h])=>{g.fillStyle=color;g.fillRect(0,y,270,h);});
  g.fillStyle='#fff3c488';g.beginPath();g.arc(216,58,28,0,Math.PI*2);g.fill();
  g.fillStyle='#fff0b0';g.beginPath();g.arc(216,58,19,0,Math.PI*2);g.fill();
  g.save();g.lineWidth=6;
  ['#ff6b6b','#ff9d5c','#ffc845','#8fdc7a','#5cc4e6','#b48cf0'].forEach((color,i)=>{
    g.strokeStyle=color;g.globalAlpha=.42;g.beginPath();g.arc(135,342,154-i*6,Math.PI,0);g.stroke();
  });
  g.restore();
  g.fillStyle='#c3e8dc';g.beginPath();g.arc(54,368,94,Math.PI,0);g.arc(218,376,104,Math.PI,0);g.fill();
  g.fillStyle='#83d46c';g.fillRect(0,334,270,18);
  g.fillStyle='#b5ec85';g.fillRect(0,334,270,5);
  g.fillStyle='#f4dcab';g.fillRect(0,352,270,128);
  g.fillStyle='#eccf98';g.fillRect(0,382,270,98);
  g.fillStyle='#e5c389';g.fillRect(0,432,270,48);
}
function drawShareFallback(g){
  g.save();
  g.beginPath();g.rect(19,107,232,232);g.clip();
  g.fillStyle='#b9e5f7';g.fillRect(19,107,232,232);
  g.lineWidth=8;
  ['#ff6b6b','#ffc845','#8fdc7a','#5cc4e6','#b48cf0'].forEach((color,i)=>{
    g.strokeStyle=color;g.beginPath();g.arc(135,304,116-i*8,Math.PI,0);g.stroke();
  });
  g.fillStyle='#83d46c';g.fillRect(19,276,232,63);
  g.fillStyle='#b5ec85';g.fillRect(19,276,232,8);
  g.fillStyle='#4fb56a';g.beginPath();g.ellipse(135,174,18,9,-.45,0,Math.PI*2);g.fill();
  g.strokeStyle=C.ink;g.lineWidth=3;g.stroke();
  g.fillStyle=C.red;g.beginPath();g.arc(135,236,54,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle=C.redL;g.beginPath();g.ellipse(116,214,18,11,-.5,0,Math.PI*2);g.fill();
  g.fillStyle='#ffffff';
  for(const ex of [118,152]){g.beginPath();g.arc(ex,228,11,0,Math.PI*2);g.fill();g.stroke();}
  g.fillStyle=C.ink;
  for(const ex of [120,154]){g.beginPath();g.arc(ex,229,5,0,Math.PI*2);g.fill();}
  g.strokeStyle=C.ink;g.lineWidth=3.5;g.beginPath();g.arc(135,243,12,.15,Math.PI-.15);g.stroke();
  blit(g,'ball',64,264,{scale:3,center:true});
  blit(g,'ball',206,264,{scale:3,flip:true,center:true});
  g.restore();
}
export function drawShareFrame(g,shareArt){
  g.save();
  g.shadowColor='#43213f66';g.shadowBlur=18;g.shadowOffsetY=6;
  g.fillStyle=C.ink;g.fillRect(16,104,238,238);
  g.restore();
  if(shareArt){
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(shareArt,19,107,232,232);
    g.imageSmoothingEnabled=false;
  }else drawShareFallback(g);
}
