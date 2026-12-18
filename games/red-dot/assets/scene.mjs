// © Gery Gerena — https://ggerena.cl
import {W} from './levels.mjs';
import {surface,oval,rect,line,blit,ICON} from './pixel.mjs';

const TAU=Math.PI*2;
export const CAT={o:'#20172b',fur:'#5d6382',dark:'#444963',lite:'#8189ad',white:'#f6f1e7',eye:'#c8ef5a',pupil:'#1b142c',nose:'#ff8fa3',ear:'#f4a6b8'};
const WOOD={o:'#3a2418',top:'#f2c48a',mid:'#c98b4f',low:'#8f5a32'};
const THEMES={
  living:{wall:'#f7ead5',stripe:'#f2e2c8',low:'#ecd7b8',panel:'#e0c7a1',side:'#e8d5b8',ceil:'#fbf4e6'},
  books:{wall:'#eef0df',stripe:'#e6e9d3',low:'#dfe3c8',panel:'#cdd3b3',side:'#dcdcc4',ceil:'#f6f7ec'},
  night:{wall:'#e8e6f3',stripe:'#e0ddef',low:'#d9d5ea',panel:'#c6c1dc',side:'#d6d2e6',ceil:'#f2f0f8'},
};

function head(hx,hy,{eyes='open',up=false}={}){
  const sil=[['r',hx-3,hy-5,2,2],['r',hx-3,hy-6,1,1],['r',hx+2,hy-5,2,2],['r',hx+3,hy-6,1,1],['o',hx,hy,4.5,4]];
  const det=[['r',hx-2,hy-4,1,1,'ear'],['r',hx+2,hy-4,1,1,'ear'],['r',hx+2,hy+2,3,1,'white'],['r',hx+4,hy+1,1,1,'nose']];
  if(eyes==='open')det.push(['r',hx+1,hy-1,2,2,'eye'],['r',hx+2,up?hy-1:hy-1,1,up?1:2,'pupil']);
  else if(eyes==='wide')det.push(['r',hx,hy-2,3,3,'eye'],['r',hx+1,hy-2,2,2,'pupil']);
  else if(eyes==='mad')det.push(['r',hx+1,hy-1,2,1,'eye'],['r',hx+1,hy-2,3,1,'pupil']);
  else if(eyes==='happy')det.push(['r',hx+1,hy-1,1,1,'pupil'],['r',hx+2,hy-2,1,1,'pupil'],['r',hx+3,hy-1,1,1,'pupil']);
  else det.push(['r',hx+1,hy,3,1,'pupil']);
  return {sil,det};
}

function pose(name,t){
  const sil=[],det=[];
  const add=part=>{sil.push(...part.sil);det.push(...part.det);};
  const stripes=(x,y)=>det.push(['r',x-3,y-3,1,2,'dark'],['r',x-1,y-4,1,2,'dark'],['r',x+1,y-3,1,2,'dark']);
  if(name==='run'){
    const k=Math.floor(t*12)%2,bob=k?-1:0;
    sil.push(['o',0,-7+bob,7,3.5]);
    sil.push(...(k?[['r',-9,-5,3,2],['r',-6,-4,2,4],['r',5,-4,2,4],['r',8,-5,3,2]]:[['r',-5,-4,2,4],['r',-3,-4,2,4],['r',3,-4,2,4],['r',5,-4,2,4]]));
    sil.push(['r',-11,-9+bob,4,2],['r',-13,-10+bob,2,2]);
    add(head(8,-11+bob));stripes(0,-7+bob);
    det.push(['o',5,-6+bob,2,1.5,'white']);
  }else if(name==='crouch'){
    const w=Math.round(Math.sin(t*36));
    sil.push(['o',w*.5,-5,8,3.5],['r',-6+w,-2,2,2],['r',-3+w,-2,2,2],['r',4,-2,2,2],['r',7,-2,2,2]);
    sil.push(['r',-11+w,-4,3,2],['r',-13+w,-6+Math.round(Math.sin(t*20)),2,2]);
    add(head(9,-8,{eyes:'wide'}));stripes(w,-5);
  }else if(name==='jump'){
    sil.push(['o',1,-9,9,3.5],['r',8,-9,4,2],['r',9,-7,4,2],['r',-12,-7,4,2],['r',-11,-5,4,2],['r',-14,-11,4,2],['r',-17,-12,3,2]);
    add(head(10,-13,{eyes:'wide'}));stripes(1,-9);
    det.push(['r',11,-8,2,1,'white'],['r',12,-6,2,1,'white']);
  }else if(name==='fall'){
    sil.push(['o',0,-8,7.5,4],['r',-6,-5,2,5],['r',-3,-5,2,5],['r',4,-5,2,5],['r',7,-5,2,5],['r',-9,-12,2,3],['r',-10,-15,2,3]);
    add(head(8,-12,{eyes:'wide'}));stripes(0,-8);
  }else if(name==='swipe'){
    sil.push(['o',0,-7,7,4],['r',-6,-4,2,4],['r',-3,-4,2,4],['r',3,-4,2,4],['r',8,-12,2,4],['r',9,-14,3,2]);
    sil.push(['r',-9,-9,2,2],['r',-10,-12,2,3],['r',-9,-14,2,2]);
    add(head(6,-12,{eyes:'wide'}));stripes(0,-7);
    det.push(['r',10,-14,2,1,'white'],['o',4,-7,2,2,'white']);
  }else if(name==='angry'){
    const s=Math.round(Math.sin(t*40)*.6);
    sil.push(['o',0+s,-10,7,4.5],['o',-1+s,-13,4,2.5],['r',-6,-7,2,7],['r',-3,-7,2,7],['r',3,-7,2,7],['r',6,-7,2,7]);
    sil.push(['r',-12,-15,4,4],['r',-13,-19,4,4],['r',-12,-22,3,3]);
    for(let i=-4;i<=3;i+=2)sil.push(['r',i+s,-17,1,1]);
    const h=head(8,-11,{eyes:'mad'});
    h.sil.splice(0,4,['r',4,-15,3,1],['r',9,-15,3,1]);
    h.det.splice(0,2);
    add(h);stripes(s,-10);
    det.push(['r',9,-8,2,1,'white'],['r',10,-8,1,1,'pupil']);
  }else if(name==='sleep'){
    sil.push(['o',0,-4,8,4],['r',-7,-2,13,2]);
    add(head(7,-6,{eyes:'closed'}));stripes(-1,-5);
  }else{
    const happy=name==='happy',bob=happy?Math.round(Math.abs(Math.sin(t*8))):0;
    sil.push(['o',-2,-6-bob,5.5,5.5],['o',-4,-3,5,3],['r',1,-6,2,6],['r',3,-6,2,6]);
    if(happy)sil.push(['r',-9,-11,2,4],['r',-8,-15,2,4],['r',-7,-17,2,2]);
    else sil.push(['r',-11,-2,7,2],['r',-12,-4,2,2]);
    add(head(3,-14-bob,{eyes:happy?'happy':'open',up:name==='look'}));
    det.push(['o',1,-6-bob,2,2.5,'white'],['r',1,-1,2,1,'white'],['r',3,-1,2,1,'white']);
  }
  return {sil,det};
}

function shape(g,s,dx,dy,color){
  if(s[0]==='o')oval(g,s[1]+dx,s[2]+dy,s[3],s[4],color);
  else rect(g,s[1]+dx,s[2]+dy,s[3],s[4],color);
}
export function drawCat(g,x,y,face,name,t){
  const {sil,det}=pose(name,t);
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(face<0)g.scale(-1,1);
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])for(const s of sil)shape(g,s,dx,dy,CAT.o);
  for(const s of sil)shape(g,s,0,0,CAT.fur);
  rect(g,-4,-10,6,1,CAT.lite);
  for(const s of det)shape(g,s,0,0,CAT[s[5]]);
  g.restore();
}

export function drawDot(g,x,y,t,size=1){
  x=Math.round(x);y=Math.round(y);
  const p=.5+.5*Math.sin(t*14);
  g.globalAlpha=.22+.16*p;oval(g,x,y,(4.5+p)*size,(4.5+p)*size,'#ff3b4e');
  g.globalAlpha=.5;oval(g,x,y,3*size,3*size,'#ff5a68');
  g.globalAlpha=1;oval(g,x,y,2*size,2*size,'#ff1f3a');
  rect(g,x-1,y-1,1,1,'#ffe3e6');
}
export function drawShelf(g,x,y,w){
  rect(g,x-1,y-1,w+2,6,WOOD.o);
  rect(g,x,y,w,1,WOOD.top);rect(g,x,y+1,w,2,WOOD.mid);rect(g,x,y+3,w,1,WOOD.low);
  for(const bx of [x+3,x+w-7])for(let i=0;i<4;i++){rect(g,bx-1+i,y+5+i,5-i,1,WOOD.o);rect(g,bx+i,y+5+i,Math.max(1,3-i),1,WOOD.low);}
}
function couch(g,p,color,dark,light){
  const {x,w,y}=p;
  rect(g,x-1,y-15,w+2,16,'#5a3340');rect(g,x,y-14,w,14,dark);rect(g,x+2,y-12,w-4,1,color);
  for(const ax of [x-6,x+w])rect(g,ax-1,y-9,8,10-y,'#5a3340'),rect(g,ax,y-8,6,9-y-1,dark),rect(g,ax,y-8,6,1,color);
  rect(g,x-1,y-1,w+2,8,'#5a3340');rect(g,x,y,w,6,color);rect(g,x,y,w,1,light);
  for(let i=1;i<3;i++)rect(g,x+Math.round(w*i/3),y+1,1,5,dark);
  rect(g,x-6,y+6,w+12,-y-8,'#5a3340');rect(g,x-5,y+7,w+10,-y-10,dark);
  for(const lx of [x-4,x+w+2])rect(g,lx,-2,2,2,'#3a2418');
}
export function drawPlat(g,p,t){
  if(p.kind==='shelf')drawShelf(g,p.x,p.y,p.w);
  else if(p.kind==='sofa')couch(g,p,'#ef8a74','#c8604f','#ffc0ac');
  else if(p.kind==='armchair')couch(g,p,'#f0c050','#c8902c','#ffe49a');
  else if(p.kind==='table'){
    rect(g,p.x-1,p.y-1,p.w+2,5,WOOD.o);rect(g,p.x,p.y,p.w,1,WOOD.top);rect(g,p.x,p.y+1,p.w,2,'#a86b3c');
    for(const lx of [p.x+3,p.x+p.w-6]){rect(g,lx-1,p.y+4,4,-p.y-4,WOOD.o);rect(g,lx,p.y+4,2,-p.y-4,WOOD.low);}
  }
}
export function drawLamp(g,p,top,t){
  const cx=p.base+p.w/2,lx=Math.round(p.x+p.w/2);
  g.globalAlpha=.8;line(g,cx,top,lx,p.y-1,'#6f5a6c',2);g.globalAlpha=1;
  rect(g,cx-3,top,7,3,'#6f5a6c');
  g.globalAlpha=.28;oval(g,lx,p.y+16,p.w*.7,8,'#fff3b0');g.globalAlpha=1;
  for(let i=0;i<10;i++){
    const half=p.w/2+i*.5;
    rect(g,lx-half-1,p.y+i-1,half*2+2,2,'#3a2418');
  }
  for(let i=0;i<9;i++){const half=p.w/2+i*.5-1;rect(g,lx-half,p.y+i,half*2,1,i<2?'#ffe9a8':i>6?'#e39a3a':'#ffc85a');}
  oval(g,lx,p.y+11,3,2,'#fff7d0');
}

export function drawItem(g,it,t){
  const x=Math.round(it.x),y=Math.round(it.y);
  if(it.state==='broken'){
    const c={mug:'#f6f1e7',plant:'#c96a3f',books:'#4f7fd0',vase:'#5b9bd5'}[it.kind];
    for(const [dx,dy] of [[-6,-1],[-3,-2],[1,-1],[4,-2],[7,-1]]){rect(g,x+dx-1,y+dy-1,3,3,'#3a2418');rect(g,x+dx,y+dy,1+(dx&1),1,c);}
    return;
  }
  g.save();
  g.translate(x,y);
  if(it.state==='fall')g.rotate(Math.round(it.angle/(Math.PI/2))*(Math.PI/2));
  const o='#2b1d2e';
  if(it.kind==='mug'){
    rect(g,3,-6,4,5,o);rect(g,4,-5,2,3,'#f6f1e7');rect(g,5,-4,1,1,o);
    rect(g,-4,-8,8,8,o);rect(g,-3,-7,6,6,'#f6f1e7');rect(g,-3,-5,6,2,'#ee3b48');rect(g,-3,-7,6,1,'#ffffff');
  }else if(it.kind==='plant'){
    oval(g,0,-11,5,4,o);oval(g,-3,-13,3,3,o);oval(g,3,-14,3,3,o);
    oval(g,0,-11,4,3,'#4fb56a');oval(g,-3,-13,2,2,'#9be084');oval(g,3,-14,2,2,'#4fb56a');
    rect(g,-5,-7,10,3,o);rect(g,-4,-6,8,1,'#e88b58');rect(g,-4,-5,8,6,o);rect(g,-3,-5,6,4,'#c96a3f');
  }else if(it.kind==='books'){
    rect(g,-6,-10,12,10,o);rect(g,-5,-3,10,2,'#4f7fd0');rect(g,-4,-6,9,2,'#ee3b48');rect(g,-5,-9,9,2,'#4fb56a');
    rect(g,-5,-9,1,2,'#fff6e2');rect(g,4,-3,1,2,'#fff6e2');
  }else if(it.kind==='vase'){
    oval(g,0,-5,4,5,o);rect(g,-2,-12,4,4,o);oval(g,0,-5,3,4,'#5b9bd5');rect(g,-1,-11,2,3,'#5b9bd5');rect(g,-2,-6,1,2,'#bde3ff');
    rect(g,-1,-15,3,3,o);rect(g,0,-14,1,1,'#ffc63f');
  }else if(it.kind==='treat'){
    const bob=Math.round(Math.sin(t*4)*1);
    blit(g,'cookie',-4,-9+bob);
    if(Math.sin(t*5)>.6)rect(g,4,-11+bob,1,1,'#ffffff');
  }else if(it.kind==='goal'&&it.look==='trophy'){
    const glow=.25+.15*Math.sin(t*4);
    g.globalAlpha=glow;oval(g,0,-8,11,10,'#fff3a0');g.globalAlpha=1;
    rect(g,-7,-16,14,8,o);rect(g,-9,-15,3,4,o);rect(g,6,-15,3,4,o);rect(g,-2,-9,4,5,o);rect(g,-5,-5,10,5,o);
    rect(g,-6,-15,12,6,'#ffc63f');rect(g,-6,-15,12,1,'#fff09a');rect(g,-8,-14,1,2,'#ffc63f');rect(g,7,-14,1,2,'#ffc63f');
    rect(g,-1,-9,2,4,'#d2801f');rect(g,-4,-4,8,3,'#ffc63f');rect(g,-4,-2,8,1,'#d2801f');
    oval(g,0,-12,2,2,'#ff1f3a');rect(g,-1,-13,1,1,'#ffe3e6');
    if(Math.sin(t*3)>.3)rect(g,5,-18,1,3,'#ffffff'),rect(g,4,-17,3,1,'#ffffff');
  }else if(it.kind==='goal'){
    const bob=Math.round(Math.sin(t*3)*1.5),glow=.25+.15*Math.sin(t*4);
    g.globalAlpha=glow;oval(g,0,-7+bob,10,9,'#fff3a0');g.globalAlpha=1;
    oval(g,0,-6+bob,6,6,o);oval(g,0,-6+bob,5,5,'#ffc63f');oval(g,-1,-7+bob,3,3,'#fff09a');
    for(const [dx,dy] of [[-2,-4],[2,-8],[2,-3],[-3,-8]])rect(g,dx,dy+bob,1,1,'#b0601a');
    if(Math.sin(t*3)>.3)rect(g,6,-14+bob,1,3,'#ffffff'),rect(g,5,-13+bob,3,1,'#ffffff');
  }
  g.restore();
}

export function wallStrip(g,x0,y0,w,h,theme='living'){
  const T=THEMES[theme];
  rect(g,x0,y0,w,h,T.wall);
  for(let x=Math.floor(x0/12)*12;x<x0+w;x+=12)rect(g,x,y0,5,h,T.stripe);
}
export function floorStrip(g,x0,y,w,h){
  rect(g,x0,y,w,h,'#c08a58');
  for(let row=0;row*5<h;row++){
    rect(g,x0,y+row*5,w,1,'#a97543');
    for(let x=Math.floor(x0/28)*28+(row&1)*14;x<x0+w;x+=28)rect(g,x,y+row*5,1,5,'#a97543'),rect(g,x+2,y+row*5+1,6,1,'#cd9967');
  }
}

function backdrop(level,ext,y0,height){
  const T=THEMES[level.theme],w=W+2*ext,c=surface(w,height),g=c.getContext('2d');
  g.translate(ext,-y0);
  const top=level.top-34;
  wallStrip(g,-ext,y0,w,-y0,level.theme);
  rect(g,-ext,y0,w,top-y0,T.ceil);
  rect(g,-ext,top-3,w,3,'#fffaf0');rect(g,-ext,top,w,1,T.panel);
  for(const side of [-1,1]){
    const sx=side<0?-ext:W,sw=ext;
    rect(g,sx,top,sw,-top,T.side);
    if(level.theme==='books')for(let y=top+30;y<-30;y+=26){
      rect(g,side<0?-ext+6:W+12,y,ext-18,2,T.panel);
      for(let bx=0;bx<ext-22;bx+=5)rect(g,(side<0?-ext+8:W+14)+bx,y-10+((bx*7)%5),3,10-((bx*7)%5),bx%3?T.panel:T.low);
    }
    const px=side<0?-7:W;
    rect(g,px,top,7,-top,T.low);rect(g,side<0?-1:W,top,1,-top,T.panel);
  }
  rect(g,-ext,-26,w,22,T.low);
  for(let x=Math.floor(-ext/40)*40;x<W+ext;x+=40){rect(g,x+4,-22,32,1,T.panel);rect(g,x+4,-22,1,15,T.panel);rect(g,x+35,-22,1,15,T.panel);rect(g,x+4,-8,32,1,T.panel);}
  rect(g,-ext,-4,w,4,'#d9b48a');rect(g,-ext,-4,w,1,'#c79e70');
  const frame=(x,y,fw,fh,inner)=>{rect(g,x-1,y-1,fw+2,fh+2,T.panel);rect(g,x,y,fw,fh,'#f9f1e2');rect(g,x+2,y+2,fw-4,fh-4,inner);};
  if(level.theme==='living'){
    frame(14,-112,44,40,'#d4e8ee');rect(g,35,-110,2,36,'#f9f1e2');rect(g,16,-93,40,2,'#f9f1e2');
    oval(g,24,-102,4,2,'#f4f8f8');oval(g,46,-84,5,2,'#f4f8f8');
    frame(140,-150,26,20,'#e7d3c7');oval(g,153,-140,6,4,'#d9b9a7');
  }else if(level.theme==='books'){
    frame(170,-150,22,22,'#f3ecd8');oval(g,181,-139,7,7,'#e8dcc4');rect(g,180,-144,1,5,'#b7a888');rect(g,181,-139,4,1,'#b7a888');
    frame(8,-200,26,32,'#dfe8d8');rect(g,14,-186,14,12,'#cbd9c4');
  }else{
    frame(152,-162,38,34,'#c9cde6');oval(g,180,-152,4,4,'#fdf6d8');for(const [sx,sy] of [[158,-156],[166,-140],[172,-158],[160,-134]])rect(g,sx,sy,1,1,'#ffffff');
    frame(12,-236,48,26,'#d5dcef');
    rect(g,20,-224,28,6,'#8f9cc4');rect(g,28,-228,10,4,'#8f9cc4');rect(g,33,-233,1,5,'#8f9cc4');oval(g,33,-234,2,2,'#ff6b7a');rect(g,48,-222,3,3,'#8f9cc4');
  }
  floorStrip(g,-ext,0,w,height+y0);
  if(level.theme==='living'){rect(g,72,1,84,4,'#d9b2c8');rect(g,72,1,84,1,'#e8c8da');}
  for(const p of level.plats)if(p.kind!=='lamp'&&p.kind!=='floor')drawPlat(g,p,0);
  return c;
}

export class Scene{
  constructor(){
    this.buf=surface(8,8);this.g=this.buf.getContext('2d');
    this.s=1;this.vw=W;this.vh=200;this.camX=0;this.camY=-200;
    this.bg=null;this.bgKey='';this.trail=[];this.bits=[];this.pops=[];
  }
  resize(cw,ch){
    const exact=Math.min(cw/150,ch/230),whole=Math.floor(exact);
    this.s=whole>=2&&whole/exact>.88?whole:exact;
    this.cw=cw;this.ch=ch;this.vw=cw/this.s;this.vh=ch/this.s;
    this.buf.width=Math.ceil(this.vw)+2;this.buf.height=Math.ceil(this.vh)+2;
    this.g=this.buf.getContext('2d');
    this.bgKey='';
  }
  span(world){return {top:world.level.top-24,bottom:34};}
  follow(world,dt,snap=false){
    const {top,bottom}=this.span(world),k=snap?1:Math.min(1,dt*3.2);
    const wantY=this.vh>=bottom-top?(top+bottom)/2-this.vh/2:Math.max(top,Math.min(bottom-this.vh,world.cat.y-8-this.vh*.6));
    const wantX=this.vw>=W+16?W/2-this.vw/2:Math.max(-8,Math.min(W+8-this.vw,world.cat.x-this.vw/2));
    this.camY+=(wantY-this.camY)*k;
    this.camX+=(wantX-this.camX)*(snap?1:Math.min(1,dt*2.4));
  }
  toWorld(px,py){return {x:this.camX+px/this.s,y:this.camY+py/this.s};}
  toScreen(x,y){return [(x-this.camX)*this.s,(y-this.camY)*this.s];}
  spark(x,y,colors,n=8,force=1){
    for(let i=0;i<n;i++){
      const a=Math.random()*TAU,v=(30+Math.random()*60)*force;
      this.bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40*force,life:.5+Math.random()*.4,color:colors[i%colors.length]});
    }
  }
  pop(x,y,text,color){this.pops.push({x,y,text,color,life:1.1});}
  update(dt,world){
    for(const b of this.bits){b.vy+=260*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;}
    this.bits=this.bits.filter(b=>b.life>0);
    for(const p of this.pops){p.life-=dt;p.y-=18*dt;}
    this.pops=this.pops.filter(p=>p.life>0);
    const L=world.laser;
    if(L.on){this.trail.push({x:L.x,y:L.y});if(this.trail.length>7)this.trail.shift();}
    else this.trail.length=0;
  }
  background(world){
    const ext=Math.ceil(Math.max(0,(this.vw-W)/2))+8;
    const {top,bottom}=this.span(world),mid=(top+bottom)/2;
    const y0=Math.floor(Math.min(top-20,mid-this.vh/2-4)),y1=Math.ceil(Math.max(bottom+6,mid+this.vh/2+4));
    const key=world.level.code+'|'+ext+'|'+y0+'|'+y1;
    if(key!==this.bgKey){this.bg=backdrop(world.level,ext,y0,y1-y0);this.bgKey=key;this.bgAt=[-ext,y0];}
    return this.bg;
  }
  catPose(world,t,{mood}={}){
    const c=world.cat;
    if(c.air)return c.vy<0?'jump':'fall';
    if(c.crouch>0)return 'crouch';
    if(c.swipe>0)return 'swipe';
    if(c.run)return 'run';
    if(world.status==='won'||c.happy>0||mood==='happy')return 'happy';
    const m=world.mood;
    if(world.status==='lost'||m==='far'||m==='angry')return 'angry';
    if(m==='bored')return 'sleep';
    if(m==='confused')return 'look';
    if(m==='wait')return world.touched?'look':'sleep';
    return 'stand';
  }
  draw(ctx,world,t,{calm=false,hints=true,mood}={}){
    const g=this.g,ox=Math.floor(this.camX),oy=Math.floor(this.camY);
    g.setTransform(1,0,0,1,0,0);
    g.imageSmoothingEnabled=false;
    const bg=this.background(world);
    g.fillStyle=THEMES[world.level.theme].ceil;g.fillRect(0,0,this.buf.width,this.buf.height);
    g.setTransform(1,0,0,1,-ox,-oy);
    g.drawImage(bg,this.bgAt[0],this.bgAt[1]);
    const cat=world.cat,ft=calm?0:t;
    for(const p of world.plats)if(p.kind==='lamp')drawLamp(g,p,world.level.top-34,ft);
    if(hints&&!cat.air&&world.status==='play'){
      const pulse=calm?.7:.45+.35*Math.sin(t*5);
      for(const q of world.reachableFrom(cat.plat)){
        if(q.kind==='floor'||q.y>=cat.plat.y)continue;
        g.globalAlpha=pulse;
        const shift=calm?0:Math.floor(t*10)%6;
        for(let x=q.x+shift;x<q.x+q.w-1;x+=6)rect(g,x,q.y-2,3,1,'#fffbd0');
        g.globalAlpha=1;
      }
    }
    for(const it of world.items)if(it.state!=='gone')drawItem(g,it,ft);
    const name=this.catPose(world,t,{mood});
    drawCat(g,cat.x,cat.y,cat.face,name,ft);
    const emote=world.status==='won'?'heart':name==='angry'?'anger':name==='sleep'&&(world.touched||world.mood==='bored')?'zz':name==='look'&&world.mood==='confused'?'ask':cat.happy>0?'heart':'';
    if(emote){
      const bx=Math.round(cat.x+cat.face*2),by=Math.round(cat.y-30+(calm?0:Math.sin(t*6)));
      rect(g,bx-7,by-6,14,12,CAT.o);rect(g,bx-6,by-5,12,10,'#ffffff');rect(g,bx-1,by+6,3,2,CAT.o);rect(g,bx,by+5,1,2,'#ffffff');
      const icon=ICON[emote];
      g.drawImage(icon,Math.round(bx-icon.width/2),Math.round(by-icon.height/2));
    }
    for(const b of this.bits){g.globalAlpha=Math.min(1,b.life*2);rect(g,b.x,b.y,2,2,b.color);}
    g.globalAlpha=1;
    const L=world.laser;
    if(L.on){
      g.globalAlpha=.13;line(g,this.camX+this.vw+16,this.camY+this.vh+16,L.x,L.y,'#ff3b4e',2);
      this.trail.forEach((p,i)=>{g.globalAlpha=(i+1)/this.trail.length*.45;rect(g,p.x-1,p.y-1,2,2,'#ff3b4e');});
      g.globalAlpha=1;
      drawDot(g,L.x,L.y,ft);
    }
    g.setTransform(1,0,0,1,0,0);
    ctx.imageSmoothingEnabled=false;
    const s=this.s;
    ctx.drawImage(this.buf,-(this.camX-ox)*s,-(this.camY-oy)*s,this.buf.width*s,this.buf.height*s);
  }
}
