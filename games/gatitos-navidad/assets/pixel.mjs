const TAU=Math.PI*2;
const lerp=(a,b,t)=>a+(b-a)*t;
export const C={
  ink:'#2b1420',wine:'#4d1a2a',
  pine:'#1d6650',pineD:'#0f3b31',pineL:'#46a17f',
  red:'#c52c36',redD:'#821d32',redL:'#fc5849',
  gold:'#ffb12c',goldD:'#c0661b',goldL:'#fff189',
  cream:'#fff6d8',creamD:'#eec68a',paper:'#ffe9bd',
  lime:'#7fdc4c',limeD:'#3a9440',limeL:'#d2ff9a',
  orange:'#ff8a1c',orangeD:'#c24f12',orangeL:'#ffd07a',
  hot:'#ff3040',hotD:'#a80f2c',hotL:'#ff9a8c',
  kraft:'#dcb683'
};
export const SKIN={
  pine:[C.pine,C.pineL,C.pineD],red:[C.red,C.redL,C.redD],gold:[C.gold,C.goldL,C.goldD],
  cream:[C.cream,'#ffffff',C.creamD],dark:[C.pineD,'#0b2c25','#0b2c25'],wine:[C.wine,'#35101e','#35101e']
};
const INKS={o:C.ink,W:'#fffdf2',C:C.creamD,R:C.red,L:C.redL,D:C.redD,G:C.gold,Y:C.goldL,B:C.goldD,
  F:'#e5a75e',P:C.pine,Q:C.pineL,T:'#8a4a2c',S:'#dfe6ea'};

export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function bitmap(text,swap={}){
  const rows=text.trim().split(/\s+/),c=mkCanvas(rows[0].length,rows.length),g=c.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k==='.')return;
    g.fillStyle=swap[k]||INKS[k];g.fillRect(x,y,1,1);
  }));
  return c;
}
function plot(w,h,color){
  const c=mkCanvas(w,h),g=c.getContext('2d');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const fill=color(x-(w-1)/2,y-(h-1)/2,x,y);
    if(fill){g.fillStyle=fill;g.fillRect(x,y,1,1);}
  }
  return c;
}
export function tint(source,color){
  const c=mkCanvas(source.width,source.height),g=c.getContext('2d');
  g.drawImage(source,0,0);
  g.globalCompositeOperation='source-in';
  g.fillStyle=color;g.fillRect(0,0,c.width,c.height);
  return c;
}
function outlined(source,color=C.ink){
  const c=mkCanvas(source.width+2,source.height+2),g=c.getContext('2d'),edge=tint(source,color);
  for(const [x,y] of [[0,1],[2,1],[1,0],[1,2]])g.drawImage(edge,x,y);
  g.drawImage(source,1,1);
  return c;
}
function noise(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}

const HEART=`
..oo...oo..
.oLLo.oRRo.
oLWLRoRRRRo
oLWRRRRRRRo
oLRRRRRRRDo
.oRRRRRRDo.
..oRRRRDo..
...oRRDo...
....oDo....
.....o.....`;
const FLAKE=`
...X...X...
....X.X....
.....X.....
X..X.X.X..X
.X..XXX..X.
..XXX.XXX..
.X..XXX..X.
X..X.X.X..X
.....X.....
....X.X....
...X...X...`;
export const ICON={
  heart:bitmap(HEART),
  heartOff:bitmap(HEART,{L:C.pineD,R:C.pineD,D:C.pineD,W:C.pineD,o:'#7fae9c'}),
  star:bitmap(`
.....o.....
....oYo....
....oGo....
ooooYGGoooo
oYYGGGGGGBo
.oYGGGGGBo.
..oGGGGBo..
..oGGGGGo..
.oGGBoGGBo.
.oGBo.oGBo.
.ooo...ooo.`),
  clock:bitmap(`
...ooooo...
..oWWWWWo..
.oWWWoWWWo.
oWWWWoWWWCo
oWWWWoWWWCo
oWWWWoooWCo
oWWWWWWWWCo
oWWWWWWWWCo
.oWWWWWWCo.
..oCCCCCo..
...ooooo...`),
  sound:bitmap(`
....W....W..
...WW..W..W.
WWWWW...W.W.
WWWWW...W.W.
WWWWW...W.W.
WWWWW...W.W.
...WW..W..W.
....W....W..`),
  silent:bitmap(`
....W.......
...WW.L...L.
WWWWW..L.L..
WWWWW...L...
WWWWW...L...
WWWWW..L.L..
...WW.L...L.
....W.......`),
  hand:bitmap(`
....oo.......
...oWWo......
...oWWo......
...oWWo......
...oWWooo....
...oWWoWWoo..
...oWWoWWoWo.
.oooWWoWWoWWo
oWWoWWWWWWoWo
oWWWWWWWWWWSo
.oWWWWWWWWWSo
..oWWWWWWWSSo
..oSWWWWWSSo.
...oooooooo..
..oRLLRRRRDo.
..oRLRRRRRDo.
...oooooooo..`),
  arrow:bitmap(`
......oo....
......oYo...
oooooooYGo..
oYYYYYYYGGo.
oGGGGGGGGGGo
oGGGGGGGGGGo
oBBBBBBBGBo.
oooooooGBo..
......oBo...
......oo....`),
  chevron:bitmap(`
WWW......
WWWW.....
.WWWW....
..WWWW...
...WWWW..
....WWWW.
.....WWWW
....WWWW.
...WWWW..
..WWWW...
.WWWW....
WWWW.....
WWW......`),
  ball:bitmap(`
..ooooo..
.oLLRRDo.
oLLRRDRRo
oLRRDRRDo
oRRDRRDRo
oRDRRDRRo
oDRRDRRDo
.oRDRRDo.
..ooooo..`),
  cat:bitmap(`
oo.......oo
oFo.....oFo
oFFoooooFFo
oFFFFFFFFFo
oFFoFFFoFFo
oFFoFFFoFFo
oFFWWoWWFFo
.oFWWWWWFo.
..ooooooo..`),
  gift:bitmap(`
..oo...oo..
.oLLo.oRRo.
..oRRoRDo..
ooooLRDoooo
oWWWLRDWWCo
oWWWLRDWWCo
ooooooooooo
.oWWLRDWCo.
.oWWLRDWCo.
.oWWLRDCCo.
.ooooooooo.`),
  box:bitmap(`
ooooooooooooooo
oWWWWWLRDWWWWCo
ooooooooooooooo
.oWWWWLRDWWWCo.
.oWWWWLRDWWWCo.
.oWWWWLRDWWCCo.
.ooooooooooooo.`),
  tree:bitmap(`
......o......
.....oYo.....
....oYGYo....
.....oGo.....
....oQPPo....
...oQQPPPo...
..oQQPPPPPo..
...oWWWWWo...
..oQQPPPPPo..
.oQQQPPPPPPo.
oQQQPPPPPPPPo
.oWWWWWWWWWo.
..oooTTTooo..
....oTTTo....
....ooooo....`),
  ring:bitmap(`
..ooooo..
.oWWWWWo.
oWWRRRWWo
oWRRWRRWo
oWRWWWRWo
oWRRWRRWo
oWWRRRWWo
.oWWWWWo.
..ooooo..`),
  flame:bitmap(`
....Y....
.Y..Y..Y.
..Y.W.Y..
...WWW...
YYWWWWWYY
...WWW...
..Y.W.Y..
.Y..Y..Y.
....Y....`),
  flame2:bitmap(`
.........
....G....
..Y.Y.Y..
...YWY...
.GYWWWYG.
...YWY...
..Y.Y.Y..
....G....
.........`)
};
[`..o..
.oo..
..o..
..o..
..o..
..o..
.ooo.`,`.ooo.
o...o
....o
...o.
..o..
.o...
ooooo`,`oooo.
....o
....o
.ooo.
....o
....o
oooo.`,`...o.
..oo.
.o.o.
o..o.
ooooo
...o.
...o.`].forEach((rows,i)=>{ICON['d'+(i+1)]=bitmap(rows);});
ICON.flake=outlined(bitmap(FLAKE,{X:'#ffffff'}));

ICON.snowball=bitmap(`
....ooooo....
..ooWWWWWoo..
.oWWWWWWWWSo.
.oWWWWWWWWSo.
oWWWWWWWWWWSo
oWWWWWSWWWWSo
oWWWWWWWWWWSo
oWWSWWWWWWSSo
oWWWWWWWSWSSo
.oWWWWWWWSSo.
.oSWWWWWSSSo.
..ooSSSSSoo..
....ooooo....`);

export function blit(g,key,x,y,scale=1,flip=false){
  const image=ICON[key];
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(flip)g.scale(-1,1);
  g.drawImage(image,flip?-image.width*scale:0,0,image.width*scale,image.height*scale);
  g.restore();
}
function slab(g,x,y,w,h,r,color){
  g.fillStyle=color;
  g.fillRect(x+r,y,w-2*r,h);
  for(let i=1;i<=r;i++)g.fillRect(x+r-i,y+i,i,h-2*i);
  for(let i=1;i<=r;i++)g.fillRect(x+w-r+i-1,y+i,1,h-2*i);
}
export function box(g,x,y,w,h,[fill,light,dark],{edge=C.ink,r=2,line=1,drop=0,lip=2}={}){
  if(drop)slab(g,x,y+drop,w,h,r,'#2b142066');
  slab(g,x,y,w,h,r,edge);
  x+=line;y+=line;w-=2*line;h-=2*line;
  slab(g,x,y,w,h,r,dark);
  slab(g,x,y,w,h-lip,r,light);
  slab(g,x,y+1,w,h-lip-1,r,fill);
}
let fontLang='es';
export function setFontLang(lang){fontLang=lang;}
const fontOf=size=>fontLang==='ja'?'400 '+size+'px "DotGothic16","Hiragino Maru Gothic ProN","Yu Gothic UI","Meiryo",sans-serif':fontLang==='zh'?'400 '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans SC","Hiragino Sans GB",sans-serif':fontLang==='ko'?'400 '+size+'px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif':'400 '+size*1.34+'px "Jersey 10",system-ui,sans-serif';
export function measure(g,text,size){g.font=fontOf(size);return g.measureText(text).width;}
export function label(g,text,x,y,size,color,{align='center',edge,drop=0,max=0,line=3}={}){
  g.font=fontOf(size);
  if(max){
    const width=g.measureText(text).width;
    if(width>max)g.font=fontOf(size*max/width);
  }
  g.textAlign=align;g.textBaseline='alphabetic';
  if(edge){
    g.strokeStyle=edge;g.lineWidth=line;g.lineJoin='miter';g.miterLimit=3;
    if(drop)g.strokeText(text,x,y+drop);
    g.strokeText(text,x,y);
  }
  g.fillStyle=color;g.fillText(text,x,y);
}
export function wrap(g,text,size,max){
  g.font=fontOf(size);
  const lines=[];
  for(const word of text.split(' ')){
    const last=lines[lines.length-1];
    if(last!==undefined&&g.measureText(last+' '+word).width<=max)lines[lines.length-1]=last+' '+word;
    else lines.push(word);
  }
  return lines;
}

export function hand(g,x,y,scale=1,down=true,rays=down){
  const lift=down?0:3*scale;
  if(rays){
    for(const [dx,dy,w,h] of [[-1,-7,2,4],[-8,-1,4,2],[4,-1,4,2],[-6,-5,2,2],[4,-5,2,2]]){
      g.fillStyle=C.ink;g.fillRect(Math.round(x)+(dx-.5)*scale,Math.round(y)+(dy-.5)*scale,(w+1)*scale,(h+1)*scale);
      g.fillStyle=C.goldL;g.fillRect(Math.round(x)+dx*scale,Math.round(y)+dy*scale,w*scale,h*scale);
    }
  }
  blit(g,'hand',x-5*scale,y+lift-scale,scale);
}
export function trail(g,x0,y0,x1,y1,t,color=C.goldL,bow=0){
  const length=Math.hypot(x1-x0,y1-y0),count=Math.max(2,Math.floor(length/9));
  for(let i=0;i<count;i++){
    const k=((i+t*2.4)%count)/count;
    const x=Math.round(x0+(x1-x0)*k),y=Math.round(y0+(y1-y0)*k-Math.sin(k*Math.PI)*bow);
    g.fillStyle=C.ink;g.fillRect(x-3,y-2,6,4);g.fillRect(x-2,y-3,4,6);
    g.fillStyle=color;g.fillRect(x-2,y-1,4,2);g.fillRect(x-1,y-2,2,4);
  }
}

const GESTURE={
  swipe(g,t){
    blit(g,'arrow',1,5,1,true);blit(g,'arrow',35,5);
    hand(g,24+11*Math.sin(t*4),12,1,true,false);
  },
  sides(g,t){
    const right=t%1.3>.65,down=t%.65>.25;
    [0,1].forEach(i=>{
      const on=down&&right===!!i,x=i?29:3;
      box(g,x,3+on,16,17,on?SKIN.gold:SKIN.red,{lip:on?1:2});
      blit(g,'chevron',x+4,5+on,1,!i);
    });
    hand(g,right?37:11,14,1,down);
  },
  drag(g,t){
    const p=t%2.4/2.4,a=Math.min(1,p/.32),b=Math.min(1,Math.max(0,(p-.45)/.35));
    blit(g,'box',3,19);
    blit(g,'cat',5+b*18,11+(b>.55?Math.min(8,(b-.55)*24):0));
    const x=40-a*17+b*17,y=19-a*9+b*9;
    if(a<1)for(let i=1;i<4;i++){g.fillStyle=C.goldL;g.fillRect(Math.round(40-i*5),Math.round(19-i*2.6),2,2);}
    blit(g,'ball',x-4,y-5);
    hand(g,x,y,1,p>.05&&p<.9,false);
  },
  spin(g,t){
    const a=t*2.6,x=24+17*Math.sin(a),y=12+4*Math.cos(a);
    const dots=()=>{for(let i=0;i<14;i++){const b=i/14*TAU;if(Math.cos(b)>0){g.fillStyle=C.goldL;g.fillRect(Math.round(24+17*Math.sin(b)),Math.round(12+4*Math.cos(b)),2,1);}}};
    if(Math.cos(a)<0)blit(g,'ring',x-4,y-4);
    blit(g,'tree',17,1);dots();
    if(Math.cos(a)>=0)blit(g,'ring',x-4,y-4);
    hand(g,24+13*Math.sin(a),18,1,true,false);
  },
  circle(g,t){
    const a=t*4.4;
    for(let i=0;i<18;i++){
      const b=a-i/18*TAU;
      g.fillStyle=i<9?C.goldL:C.pineL;
      g.fillRect(Math.round(23+13*Math.cos(b)),Math.round(13+10*Math.sin(b)),2,2);
    }
    hand(g,24+13*Math.cos(a),13+10*Math.sin(a),1,true,false);
  },
  choose(g,t){
    const p=t%2.4,first=p<1.2,down=p%.4>.16;
    blit(g,'gift',2+(first&&down?Math.sign(Math.sin(t*40)):0),8);
    [0,1,2].forEach(i=>{
      const on=!first&&down&&i===1;
      box(g,17+i*10,9,9,9,on?SKIN.gold:SKIN.cream,{r:1,lip:1});
    });
    hand(g,first?8:31,first?14:15,1,down);
  },
  targets(g,t){
    const p=t%2.1,i=Math.floor(p/.7),down=p%.7>.3;
    const spots=[[7,16],[24,6],[40,16]];
    spots.forEach(([x,y],n)=>blit(g,n<i||n===i&&down?'star':'ring',x-4,y-4));
    hand(g,spots[i][0],spots[i][1],1,down);
  },
  pick(g,t){
    const p=t%2,done=p>1.1,down=p>.8&&p<1.3;
    box(g,12,-1,22,13,SKIN.cream,{r:1,lip:1});
    if(done)blit(g,'heart',18,0);
    else{g.fillStyle=C.redD;for(const [x,y,w,h] of [[18,2,3,1],[25,2,3,1],[18,9,3,1],[25,9,3,1],[18,2,1,3],[27,2,1,3],[18,7,1,3],[27,7,1,3]])g.fillRect(x,y,w,h);}
    [0,1,2].forEach(i=>box(g,5+i*13,14,11,10,down&&i===1?SKIN.gold:SKIN.red,{r:1,lip:1}));
    hand(g,lerp(38,23,Math.min(1,p/.7)),14,1,down,false);
  },
  pose(g,t){
    const p=t%2.1,i=Math.floor(p/.7),down=p%.7>.3;
    [0,1,2].forEach(n=>{
      const on=n<i||n===i&&down;
      blit(g,'cat',2+n*16,10-(n===i&&down?1:0));
      if(on)blit(g,'star',2+n*16,-2);
    });
    hand(g,8+i*16,14,1,down,false);
  },
  link(g,t){
    const spots=[[8,18],[23,5],[39,18]],p=Math.min(2,t%2.2*1.25),i=Math.min(1,Math.floor(p)),k=p-i;
    const x=lerp(spots[i][0],spots[i+1][0],k),y=lerp(spots[i][1],spots[i+1][1],k);
    const line=(a,b)=>{for(let s=0;s<=12;s++){g.fillStyle=s%2?C.creamD:C.goldD;g.fillRect(Math.round(lerp(a[0],b[0],s/12))-1,Math.round(lerp(a[1],b[1],s/12))-1,2,2);}};
    if(i)line(spots[0],spots[1]);
    line(spots[i],[x,y]);
    spots.forEach(([a,b],n)=>{box(g,a-5,b-5,11,11,p>=n?SKIN.gold:SKIN.cream,{r:1,lip:1});g.drawImage(ICON['d'+(n+1)],a-2,b-3);});
    hand(g,x,y+2,1,true,false);
  },
  shake(g,t){
    const off=Math.round(4*Math.sin(t*22)),on=t*4%1<.5;
    g.fillStyle=C.goldL;
    for(const y of [6,12,18]){g.fillRect(on?6:8,y,4,1);g.fillRect(on?36:34,y,4,1);}
    box(g,16+off,1,14,24,SKIN.cream,{r:1,lip:1});
    g.fillStyle=C.ink;g.fillRect(18+off,3,10,17);
    g.fillStyle=C.pine;g.fillRect(19+off,4,8,15);
    g.fillStyle='#fffdf2';
    for(let i=0;i<5;i++){const k=(i*7+Math.floor(t*9))%15;g.fillRect(19+off+(i*3+k)%8,4+k,1,1);}
    g.fillRect(19+off,15,8,4);
    blit(g,'cat',18+off,12,.75);
  },
  roll(g,t){
    const a=.3*Math.sin(t*2.2),s=13*Math.sin(t*2.2-1.1),cx=23,cy=19;
    for(let i=-20;i<=20;i+=2){
      const x=Math.round(cx+Math.cos(a)*i),y=Math.round(cy+Math.sin(a)*i);
      g.fillStyle=C.ink;g.fillRect(x-1,y-1,4,5);
      g.fillStyle=i%4?C.red:C.redL;g.fillRect(x,y,2,3);
    }
    blit(g,'ball',Math.round(cx+Math.cos(a)*s-4+Math.sin(a)*5),Math.round(cy+Math.sin(a)*s-10));
    blit(g,'chevron',a>0?38:1,2,.6,a<0);
  },
  blow(g,t){
    const p=t%1.8,puff=p<1.1,size=puff?Math.max(.25,1-p/1.1):Math.min(1,(p-1.1)/.5);
    blit(g,'cat',1,10);
    if(puff){
      g.fillStyle=C.goldL;
      for(let i=0;i<3;i++){const x=13+Math.floor((t*36+i*7)%14);g.fillRect(x,8+i*5,4,1);}
    }
    g.fillStyle=C.ink;g.fillRect(30,13,7,14);
    for(let y=14;y<26;y++){g.fillStyle=(y>>1)%2?C.red:'#fffdf2';g.fillRect(31,y,5,1);}
    g.save();
    g.translate(33,13);
    g.scale(puff?.8:1,size);
    blit(g,'flame',-4+(puff?2:0),-9);
    g.restore();
  },
  hold(g,t){
    blit(g,'gift',33,8-Math.round(5*Math.abs(Math.sin(t*5))));
    blit(g,'cat',3,1,1.7);
    hand(g,13,14,1,true,false);
  },
  follow(g,t){
    const x=14+9*Math.sin(t*2.2);
    blit(g,'gift',35,8-Math.round(4*Math.abs(Math.sin(t*5))));
    blit(g,'cat',x-9,1,1.7);
    hand(g,x,14,1,true,false);
  },
  stopclock(g,t){
    const p=t%2/2,k=Math.min(1,p/.6),out=p>.6,x=lerp(40,27,k),y=lerp(20,5,k);
    box(g,2,0,40,9,SKIN.wine,{r:1,lip:0});
    g.fillStyle=C.orange;g.fillRect(4,2,22,5);
    if(out){blit(g,'flake',20,-2);return;}
    blit(g,t*9%1<.5?'flame':'flame2',23,0);
    blit(g,'snowball',x-6,y-6);
    hand(g,x,y+2,1,true,false);
  },
  clap(g,t){
    const p=t%1.6,on=p>.35&&p<1.2,gap=on?0:Math.round(6*Math.min(1,Math.abs(p-.35)/.3));
    blit(g,'hand',3-gap/2,8);
    blit(g,'hand',14+gap/2,8,1,true);
    if(p>.35&&p<.65){g.fillStyle=C.goldL;for(const [x,y] of [[14,1],[8,3],[20,3]])g.fillRect(x,y,2,3);}
    g.save();
    g.globalAlpha=on?1:.3;
    blit(g,'tree',31,6);
    g.restore();
  }
};
GESTURE.link4=GESTURE.link;
GESTURE.pose4=GESTURE.pose;
export function inputIcon(g,kind,x,y,scale,t){
  g.save();
  g.translate(x,y);g.scale(scale,scale);
  box(g,0,0,50,32,SKIN.dark,{lip:0});
  g.beginPath();g.rect(2,2,46,28);g.clip();
  g.translate(1,2);
  GESTURE[kind](g,t);
  g.restore();
}
export const KEYS={shake:'←_→',roll:'←→',blow:'_',swipe:'←→',sides:'←→',drag:'←↑→',spin:'←→',circle:'_',choose:'←_→',targets:'_',pick:'←_→',pose:'123',pose4:'1234',link:'123',link4:'1234',hold:'_',follow:'←_→',stopclock:'←→_',clap:'_'};
export function keycaps(g,kind,x,y,t,space){
  let left=x;
  [...KEYS[kind]].forEach((key,i,all)=>{
    const w=key==='_'?44:15,on=Math.floor(t*2.4)%all.length===i&&t*2.4%1<.6;
    box(g,left,y+on,w,15-on,on?SKIN.gold:SKIN.cream,{lip:on?1:2});
    if(key==='_')label(g,space,left+w/2,y+9.5+on,8,C.ink,{max:w-4});
    else if(key>'0'&&key<'9')label(g,key,left+7.5,y+11+on,11,C.ink);
    else{
      g.save();g.translate(left+7.5,y+6.5+on);
      g.rotate(key==='←'?Math.PI:key==='↑'?-Math.PI/2:0);
      g.fillStyle=C.ink;g.fillRect(-4,-1,5,2);
      for(let k=0;k<4;k++)g.fillRect(k,k-3,1,6-2*k);
      g.restore();
    }
    left+=w+2;
  });
}
export const keysWidth=kind=>[...KEYS[kind]].reduce((sum,key)=>sum+(key==='_'?46:17),-2);

export function meterBar(g,x,y,fraction,icon){
  const w=96,left=Math.round(x-w/2),top=Math.round(y-6),size=Math.round((w-4)*fraction);
  box(g,left,top,w,13,SKIN.wine,{drop:2,line:2,lip:0});
  g.fillStyle=C.gold;g.fillRect(left+2,top+2,size,9);
  g.fillStyle=C.goldL;g.fillRect(left+2,top+3,size,2);
  blit(g,icon,left-6,top+1);
}
export const fuseTip=(x,w,fraction)=>x+15+Math.round((w-36)*fraction);
export function fuse(g,x,y,w,fraction,seconds,t,calm,cold=false){
  const urgent=fraction<=.25,flash=urgent&&!calm&&t*2.6%1<.5;
  const [fill,light,dark]=fraction>.6?[C.lime,C.limeL,C.limeD]:fraction>.42?[C.gold,C.goldL,C.goldD]:
    !urgent?[C.orange,C.orangeL,C.orangeD]:flash?['#fff3c4','#ffffff',C.hot]:[C.hot,C.hotL,C.hotD];
  blit(g,'clock',x,y+2);
  const bx=x+13,bw=w-32;
  box(g,bx,y,bw,15,SKIN.wine,{edge:C.ink,line:2,r:1,lip:0});
  const inner=bw-4,size=Math.round(inner*fraction);
  g.fillStyle=fill;g.fillRect(bx+2,y+2,size,11);
  g.fillStyle=light;g.fillRect(bx+2,y+3,size,2);
  g.fillStyle=dark;g.fillRect(bx+2,y+10,size,3);
  g.fillStyle='#2b14204d';
  for(let i=10;i<inner;i+=11)g.fillRect(bx+2+i,y+2,1,11);
  if(cold)blit(g,'flake',bx+size-4,y+1);
  else if(size>0)blit(g,!calm&&t*9%1<.5?'flame':'flame2',bx+size-3,y+3);
  box(g,x+w-17,y-1,17,17,urgent?SKIN.red:SKIN.cream,{r:1});
  label(g,String(seconds),x+w-8.5,y+11.5,13,urgent?C.cream:C.ink);
}

function kraft(){
  const T=256,c=mkCanvas(T,T),g=c.getContext('2d'),R=noise(7);
  g.fillStyle=C.kraft;g.fillRect(0,0,T,T);
  for(let i=0;i<900;i++){
    g.fillStyle=R()<.5?'#e2bf8f':'#d5ad79';
    g.fillRect(Math.floor(R()*T),Math.floor(R()*T),R()<.3?3:1,1);
  }
  const flake=bitmap(FLAKE,{X:'#e9cb9f'});
  for(const [x,y,s] of [[22,30,1],[112,14,1],[196,52,2],[64,96,2],[150,120,1],[232,142,1],[18,176,1],[112,190,2],[196,214,1]])g.drawImage(flake,x,y,11*s,11*s);
  g.fillStyle='#e9cb9f';
  for(const [x,y] of [[70,40],[160,78],[30,120],[214,108],[84,164],[168,180],[60,222],[150,240],[236,20]]){
    g.fillRect(x,y-2,1,5);g.fillRect(x-2,y,5,1);
  }
  return c;
}
function button(skin){
  const c=mkCanvas(32,32),g=c.getContext('2d');
  box(g,0,0,32,32,skin,{r:3,line:2,lip:4});
  g.drawImage(tint(ICON.chevron,C.redD),12,10);
  g.drawImage(ICON.chevron,12,8);
  return c;
}
function plate(skin){
  const c=mkCanvas(48,48),g=c.getContext('2d');
  box(g,0,0,48,48,skin,{r:3,line:2,lip:4});
  return c;
}
function dashes(on,off,w){
  return plot(w,128,(dx,dy,x,y)=>{
    const k=y%16;
    if(k>=11)return off;
    return x===0||x===w-1||k===0||k===10?C.ink:on;
  });
}
function badge(n,skin,ink){
  const c=mkCanvas(17,17),g=c.getContext('2d');
  box(g,0,0,17,17,skin,{r:3,lip:2});
  g.drawImage(tint(ICON['d'+n],ink),6,4);
  return c;
}
function stitched(w,h,skin,thread){
  const c=mkCanvas(w,h),g=c.getContext('2d');
  box(g,0,0,w,h,skin,{r:3,line:2,lip:3});
  g.fillStyle=thread;
  for(let x=8;x<w-9;x+=7){g.fillRect(x,5,4,1);g.fillRect(x,h-8,4,1);}
  for(let y=9;y<h-11;y+=7){g.fillRect(5,y,1,4);g.fillRect(w-6,y,1,4);}
  return c;
}
export function greetingCard(top,bottom,k){
  const c=mkCanvas(120*k,88*k),g=c.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.drawImage(stitched(120,88,SKIN.red,C.creamD),0,0,c.width,c.height);
  g.scale(k,k);
  box(g,8,8,104,70,SKIN.cream,{r:2,lip:3});
  blit(g,'flake',13,33);blit(g,'flake',94,33);
  g.fillStyle='#ffdf9c';g.fillRect(40,25,40,36);
  g.fillStyle=C.red;
  for(let i=0;i<40;i+=6){g.fillRect(40+i,24,4,1);g.fillRect(40+i,61,4,1);}
  for(let i=0;i<36;i+=6){g.fillRect(39,25+i,1,4);g.fillRect(80,25+i,1,4);}
  label(g,top,60,20.5,11,C.red,{max:94});
  label(g,bottom,60,73,11,C.pine,{max:94});
  return c;
}
const digits=(name,skin,ink)=>Object.fromEntries([1,2,3,4].map(n=>[name+n,()=>badge(n,skin,ink)]));
const pawPrint=ink=>plot(26,24,(dx,dy)=>{
  const toe=[[-9,-3],[-3.4,-8],[3.4,-8],[9,-3]].some(([x,y])=>((dx-x)/2.9)**2+((dy-y)/3.6)**2<=1);
  const pad=(dx/7.4)**2+((dy-4.6)/5.6)**2<=1;
  return toe||pad?ink:null;
});

const ring=(dx,dy)=>Math.hypot(dx,dy);
const side=(dx,dy,a,b,c)=>dx+dy*.4<-4?a:dx+dy*.4>5?c:b;
export const VOXELS={
  globeBase:{w:35,h:35,count:12,squash:.26,paint(dx,dy,z){
    const r=ring(dx,dy);
    if(z<4)return r>16.8?null:r>15.8?C.wine:z===3?C.goldD:C.redD;
    if(z<10)return r>15.2-(z-4)*.4?null:z===6||z===7?side(dx,dy,C.goldL,C.gold,C.goldD):side(dx,dy,C.redL,C.red,C.redD);
    return r>12.6?null:z===11?C.goldL:C.gold;
  }},
  snow:{w:31,h:31,count:11,squash:.42,paint(dx,dy,z){
    const r=ring(dx,dy*1.08),R=14.6*Math.sqrt(Math.max(0,1-(z/11)**2))+1.1*Math.sin(Math.atan2(dy,dx)*5+z*.7);
    if(r>R)return null;
    if((Math.round(dx)*7+Math.round(dy)*13+z*5)%29===0)return C.goldL;
    return side(dx,dy,'#ffffff','#eef4f7','#bcd3e6');
  }},
  cake:{w:47,h:47,count:25,squash:.36,paint(dx,dy,z){
    const r=ring(dx,dy),a=Math.atan2(dy,dx);
    if(z<2)return r>22.6?null:r>21.6?'#bcd3e6':'#dfe6ea';
    if(z<13){
      if(r>20)return null;
      if(z===12)return Math.hypot(dx-16*Math.cos(Math.round(a/(Math.PI/4))*Math.PI/4),dy-16*Math.sin(Math.round(a/(Math.PI/4))*Math.PI/4))<1.6?C.red:'#fffdf2';
      if(z>=9&&(z>=11||Math.sin(a*9)>.2-(z-9)*.5))return '#fffdf2';
      if(z===5||z===6)return side(dx,dy,C.redL,C.red,C.redD);
      return side(dx,dy,'#f2c27a','#e5a75e',C.goldD);
    }
    if(z<24){
      if(r>13.4)return null;
      if(z===23)return r<3&&(dx+dy)%3===0?C.pine:'#fffdf2';
      if(z>=20&&(z>=22||Math.sin(a*7+1)>.2-(z-20)*.5))return '#fffdf2';
      if(z===16)return side(dx,dy,C.pineL,C.pine,C.pineD);
      return side(dx,dy,'#f2c27a','#e5a75e',C.goldD);
    }
    return r<2.2?(Math.round(dx)===0?C.red:C.pine):null;
  }},
  candle:{w:7,h:7,count:20,squash:.3,paint(dx,dy,z){
    const r=ring(dx,dy);
    if(z>=17)return r<1?C.ink:null;
    if(r>2.9)return null;
    return Math.floor(z/2+(Math.atan2(dy,dx)+Math.PI)/TAU*4)%2?C.red:'#fffdf2';
  }},
  flame:{w:11,h:11,count:18,squash:.3,paint(dx,dy,z){
    const R=z<5?2.4+z*.5:4.9*Math.max(0,1-(z-5)/13)**.85,r=ring(dx,dy);
    if(r>R)return null;
    if(z<2&&r>R*.6)return '#7fd0ff';
    if(r<R*.42&&z<10)return '#ffffff';
    if(r<R*.72&&z<13)return C.goldL;
    return z>11||r>R-.8&&z>7?C.redL:C.gold;
  }}
};
export const ART={
  ...digits('badge',SKIN.cream,C.ink),
  ...digits('badgeOn',SKIN.gold,C.ink),
  ...digits('badgeOk',SKIN.pine,C.cream),
  card:()=>stitched(120,88,SKIN.red,C.creamD),
  sheet:()=>{
    const c=stitched(172,52,SKIN.cream,'#e58f74'),g=c.getContext('2d');
    g.fillStyle=C.creamD;
    for(let i=-2;i<=2;i++)g.fillRect(85+i*33,24,3,3);
    return c;
  },
  slot:()=>{
    const c=plot(34,34,(dx,dy)=>{
      const r=Math.hypot(dx,dy);
      if(r>16.6)return null;
      if(r>15.2||r<12.4&&r>11.2)return C.ink;
      if(r>12)return Math.floor((Math.atan2(dy,dx)+Math.PI)/TAU*16)%2?C.goldL:C.red;
      return C.goldL;
    });
    c.getContext('2d').drawImage(pawPrint('#d98a3f'),7,8,20,18);
    return c;
  },
  print:()=>{
    const c=mkCanvas(34,34);
    c.getContext('2d').drawImage(pawPrint(C.red),4,5);
    return c;
  },
  photo:()=>{
    const c=mkCanvas(128,78),g=c.getContext('2d');
    box(g,0,0,128,78,SKIN.cream,{r:2,line:2,lip:3});
    g.fillStyle=C.ink;g.fillRect(6,6,116,56);
    g.fillStyle=C.pine;g.fillRect(7,7,114,54);
    g.fillStyle=C.pineL;
    for(const [x,y] of [[14,12],[42,10],[84,11],[112,14],[62,8],[26,24],[102,26]])g.fillRect(x,y,2,2);
    g.fillStyle='#fffbef';g.fillRect(7,50,114,11);
    g.fillStyle='#e3cfae';g.fillRect(7,58,114,3);
    return c;
  },
  bg:kraft,
  arrow:()=>button(SKIN.red),
  pointer:()=>ICON.arrow,
  plate:()=>plate(SKIN.cream),
  plateOn:()=>plate(SKIN.gold),
  flake:()=>ICON.flake,
  twine:()=>plot(6,48,(dx,dy,x,y)=>x===0||x===5?C.ink:(x+y)%6<2?'#a9793f':'#ecca8e'),
  limit:()=>dashes('#e58f74',null,5),
  limitHot:()=>dashes(C.hot,C.goldL,7),
  ground:()=>plot(192,12,(dx,dy,x,y)=>{
    const top=2+Math.round(1.1*Math.sin(x*.16)+.8*Math.sin(x*.37)),side=Math.max(0,Math.abs(dx)-88);
    const end=11-side;
    if(y<top+side||y>end)return null;
    return y===top+side||y>=end?C.ink:y>7?'#e3cfae':'#fffbef';
  }),
  zone:()=>plot(52,16,(dx,dy)=>{
    const r=Math.hypot(dx/26,dy/8),a=Math.atan2(dy*3,dx);
    if(r>1)return null;
    if(r>.86)return C.ink;
    if(r>.56)return Math.floor((a+Math.PI)/TAU*14)%2?C.goldL:C.gold;
    return r>.46?C.ink:'#ffb12c66';
  }),
  zzz(){
    const c=mkCanvas(26,26),g=c.getContext('2d');
    g.fillStyle='#ffffff';
    for(const [x,y,s] of [[1,16,8],[10,8,7],[18,1,6]]){
      g.fillRect(x,y,s,2);g.fillRect(x,y+s-1,s,2);
      for(let i=0;i<s-2;i++)g.fillRect(x+s-2-i,y+1+i,2,1);
    }
    return outlined(c,C.wine);
  },
  soot:()=>plot(20,20,(dx,dy)=>{
    const r=Math.hypot(dx,dy)+1.3*Math.cos(Math.atan2(dy,dx)*5);
    return r>9?null:r>7.6?'#1d1620':dx+dy<-5?'#6d5f6b':'#3c323d';
  }),
  spark:()=>bitmap(`
....W....
....W....
...WWW...
..WWWWW..
WWWWWWWWW
..WWWWW..
...WWW...
....W....
....W....`),
  mark:()=>plot(44,44,(dx,dy)=>{
    const r=Math.hypot(dx,dy),u=Math.min(Math.abs(dx),Math.abs(dy)),v=Math.max(Math.abs(dx),Math.abs(dy));
    if(u<2.6&&v>10&&v<21.6)return u<1.6&&v>11&&v<20.6?C.goldL:C.ink;
    if(r>19.6||r<12.6)return null;
    return r>18.2||r<13.8?C.ink:C.hot;
  }),
  swirl:()=>plot(96,96,(dx,dy)=>{
    const r=Math.hypot(dx,dy);
    if(r>47.5)return null;
    if(r>45)return C.ink;
    if(r>40.5)return Math.floor((Math.atan2(dy,dx)+Math.PI)/TAU*24)%2?C.goldL:C.red;
    if(r>38.5)return C.ink;
    const arm=((r/34*2.5-Math.atan2(dy,dx)/TAU)%1+1)%1;
    return r<35&&arm<.26?C.cream:r<36&&arm<.36?C.pineD:C.pine;
  })
};
