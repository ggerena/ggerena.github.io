import {W} from './levels.mjs';
import {quakes} from './world.mjs';
import {surface,oval,rect} from './pixel.mjs';
import {WOOD,LIVE,drawPlat,drawShelf,rail} from './props.mjs';
import {NIGHT_KINDS} from './night-art.mjs';
import {DREAM_THEMES,DREAM_ART} from './dream-art.mjs';
import {ROOF_THEME,roofBackdrop} from './roof-art.mjs';

export const THEMES={
  hall:{wall:'#e9eef7',stripe:'#dfe6f2',low:'#d5deee',panel:'#b2c2de',side:'#dce3ee',ceil:'#f7faff'},
  pantry:{wall:'#fbefd9',stripe:'#f5e6ca',low:'#efdbb7',panel:'#d8bd96',side:'#f0dec1',ceil:'#fff8eb'},
  attic:{wall:'#f2e5e0',stripe:'#ebdcd6',low:'#e2cdc5',panel:'#cdaea2',side:'#e7d5ce',ceil:'#fbf3ef'},
  sunroom:{wall:'#e6f5e8',stripe:'#ddefdf',low:'#cde6d2',panel:'#a9cfb4',side:'#d6ebd9',ceil:'#f6fff8'},
  rooftop:{wall:'#e6e6fa',stripe:'#e2e2f8',low:'#cfcfea',panel:'#b2b5d7',side:'#d8d9ef',ceil:'#fff2e3'},
  living:{wall:'#f7ead5',stripe:'#f2e2c8',low:'#ecd7b8',panel:'#e0c7a1',side:'#e8d5b8',ceil:'#fbf4e6'},
  books:{wall:'#eef0df',stripe:'#e6e9d3',low:'#dfe3c8',panel:'#cdd3b3',side:'#dcdcc4',ceil:'#f6f7ec'},
  night:{wall:'#e8e6f3',stripe:'#e0ddef',low:'#d9d5ea',panel:'#c6c1dc',side:'#d6d2e6',ceil:'#f2f0f8'},
  kitchen:{wall:'#fbe9d8',stripe:'#f6dcc4',low:'#f3d0b0',panel:'#e2b48a',side:'#efd6bd',ceil:'#fff5ea'},
  window:{wall:'#e4f1f3',stripe:'#d8eaee',low:'#cfe3e8',panel:'#a9cbd3',side:'#d4e6ea',ceil:'#f2fafb'},
  tree:{wall:'#f3ecf7',stripe:'#ebe1f2',low:'#e2d5ec',panel:'#c9b6da',side:'#e5dbee',ceil:'#faf6fc'},
  curtain:{wall:'#f9e6ea',stripe:'#f3d9df',low:'#edcdd5',panel:'#d7a8b4',side:'#f0d6dc',ceil:'#fdf3f5'},
  final:{wall:'#e3e1f1',stripe:'#d9d6ec',low:'#d0cce6',panel:'#b3acd6',side:'#d2cee6',ceil:'#efedf8'},
  moving:{wall:'#f4ecdf',stripe:'#ede2d0',low:'#e6d6bd',panel:'#cdb48e',side:'#e8dcc6',ceil:'#fbf6ee'},
  wax:{wall:'#e8f3f0',stripe:'#ddece8',low:'#d2e5e0',panel:'#a7c9c0',side:'#d7e8e4',ceil:'#f4faf8'},
  threeam:{wall:'#8d93bd',stripe:'#868cb6',low:'#777dab',panel:'#5d628f',side:'#7f85b0',ceil:'#4a4e78'},
  alert:{wall:'#f8ead9',stripe:'#f2dfc8',low:'#ebd2b4',panel:'#d4ad83',side:'#eedcc4',ceil:'#fdf5ea'},
  ...DREAM_THEMES,
  ...ROOF_THEME,
};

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

function drawFrame(g,T,x,y,fw,fh,inner){
  rect(g,x-1,y-1,fw+2,fh+2,T.panel);
  rect(g,x,y,fw,fh,'#f9f1e2');
  rect(g,x+2,y+2,fw-4,fh-4,inner);
}

function drawSideBooks(g,T,side,ext,top){
  for(let y=top+30;y<-30;y+=26){
    rect(g,side<0?-ext+6:W+12,y,ext-18,2,T.panel);
    for(let bx=0;bx<ext-22;bx+=5){
      const h=10-((bx*7)%5);
      rect(g,(side<0?-ext+8:W+14)+bx,y-h,3,h,bx%3?T.panel:T.low);
    }
  }
}

function drawSideWalls(g,T,level,ext,top){
  for(const side of [-1,1]){
    const sx=side<0?-ext:W;
    rect(g,sx,top,ext,-top,T.side);
    if(level.theme==='books')drawSideBooks(g,T,side,ext,top);
    rect(g,side<0?-7:W,top,7,-top,T.low);
    rect(g,side<0?-1:W,top,1,-top,T.panel);
  }
}

function drawBaseboard(g,T,ext,w){
  rect(g,-ext,-26,w,22,T.low);
  for(let x=Math.floor(-ext/40)*40;x<W+ext;x+=40){
    rect(g,x+4,-22,32,1,T.panel);
    rect(g,x+4,-22,1,15,T.panel);
    rect(g,x+35,-22,1,15,T.panel);
    rect(g,x+4,-8,32,1,T.panel);
  }
  rect(g,-ext,-4,w,4,'#d9b48a');
  rect(g,-ext,-4,w,1,'#c79e70');
}

const THEME_ART={
  hall({g,T,frame}){
    for(let y=-100;y>-500;y-=150){
      for(const x of [10,152]){
        frame(x,y,38,76,T.low);
        rect(g,x+6,y+6,26,42,T.wall);oval(g,x+30,y+52,2,2,T.panel);
      }
    }
  },
  pantry({g,T}){
    for(let y=-84;y>-510;y-=128){
      for(const x of [8,144]){
        rect(g,x,y,48,3,T.panel);
        for(let i=0;i<3;i++){
          const a=x+3+15*i,h=16+i%2*6;
          rect(g,a,y-h,12,h,['#eed6bd','#e1dfb7','#efd0c0'][i]);
          rect(g,a+1,y-h-2,10,3,T.panel);rect(g,a+2,y-11,8,6,T.ceil);
        }
      }
    }
  },
  attic({g,T,level}){
    for(let y=-120;y>level.top;y-=160){
      for(let i=0;i<100;i+=4)for(const x of [i,196-i])rect(g,x,y-i/2,4,7,T.low);
      oval(g,100,y-16,19,19,T.panel);oval(g,100,y-16,17,17,'#e5edf2');
      rect(g,99,y-33,2,34,T.low);rect(g,83,y-17,34,2,T.low);
    }
  },
  sunroom({g,T,level}){
    for(const x of [16,180]){
      rect(g,x,level.top,2,-level.top,T.panel);
      for(let y=-36;y>level.top;y-=28){
        oval(g,x-5,y,6,3,'#bcdfbd');oval(g,x+6,y-9,6,4,'#c8e4b8');
        oval(g,x+1,y-16,3,3,'#f8cfbd');
      }
    }
  },
  rooftop({g,T,level}){
    oval(g,48,level.top+54,25,25,'#fff1d8');
    for(let y=-90;y>level.top;y-=124){
      const x=y%8===-2?46:154;
      oval(g,x,y,30,6,T.ceil);oval(g,x-6,y-5,14,9,T.ceil);
    }
    for(let x=0;x<W;x+=26){
      const h=46+(x*3)%76;
      rect(g,x,-h,24,h,T.low);
      for(let y=8;y<h;y+=12)for(const dx of [4,14])rect(g,x+dx,y-h,5,6,T.wall);
    }
  },
  living({g,frame}){
    frame(14,-112,44,40,'#d4e8ee');rect(g,35,-110,2,36,'#f9f1e2');rect(g,16,-93,40,2,'#f9f1e2');
    oval(g,24,-102,4,2,'#f4f8f8');oval(g,46,-84,5,2,'#f4f8f8');
    frame(140,-150,26,20,'#e7d3c7');oval(g,153,-140,6,4,'#d9b9a7');
  },
  books({g,frame}){
    frame(170,-150,22,22,'#f3ecd8');oval(g,181,-139,7,7,'#e8dcc4');rect(g,180,-144,1,5,'#b7a888');rect(g,181,-139,4,1,'#b7a888');
    frame(8,-200,26,32,'#dfe8d8');rect(g,14,-186,14,12,'#cbd9c4');
  },
  kitchen({g,T,ext,frame}){
    for(let y=-74;y<-34;y+=8)for(let x=Math.floor(-ext/8)*8+((y/8)&1)*4;x<W+ext;x+=8)rect(g,x,y,7,7,'#fff8ef'),rect(g,x,y+7,8,1,T.stripe);
    frame(14,-150,30,30,'#d4ecf2');rect(g,28,-148,2,26,'#f9f1e2');
    for(const [hx,c] of [[120,'#ee3b48'],[136,'#f0c050'],[152,'#5cc4e6']]){rect(g,hx+3,-190,1,6,T.panel);oval(g,hx+3,-180,5,4,c);rect(g,hx-2,-178,11,1,'#3a2418');}
  },
  window({g,T,level}){
    const wx=24,wy=level.top+60,ww=152,wh=-wy-70;
    rect(g,wx-4,wy-4,ww+8,wh+8,T.panel);rect(g,wx,wy,ww,wh,'#bfe6f5');
    for(let i=0;i<6;i++)oval(g,wx+20+i*26,wy+18+(i%3)*30,8,3,'#f4fbff');
    rect(g,wx+ww/2-1,wy,3,wh,'#f9f1e2');
    for(let y=wy+50;y<wy+wh;y+=60)rect(g,wx,y,ww,3,'#f9f1e2');
    oval(g,wx+ww-24,wy+26,8,8,'#fff3a0');
  },
  tree({g,level,frame}){
    for(const px of [34,164]){
      rect(g,px-5,level.top+30,10,-level.top-30,'#3a2418');
      rect(g,px-4,level.top+30,8,-level.top-30,'#e7cf9f');
      for(let y=level.top+34;y<0;y+=4)rect(g,px-4,y,8,1,'#cdae78');
    }
    frame(80,-110,40,26,'#f3e3f7');oval(g,100,-97,6,5,'#c9b6da');
  },
  curtain({g,level,ext,w,frame}){
    for(const side of [-1,1]){
      const cx=side<0?4:W-4;
      for(let i=0;i<5;i++){
        const fx=cx+side*(-i*7);
        rect(g,fx-4,level.top-6,7,-level.top+4,i%2?'#e45b78':'#f0738e');
        rect(g,fx-4,level.top-6,1,-level.top+4,'#c23f5e');
      }
    }
    rect(g,-ext,level.top-10,w,4,'#8f5a32');
    frame(70,-150,60,34,'#e6dcf2');oval(g,100,-133,10,6,'#d5c6ea');
  },
  final({g,frame}){
    frame(14,-140,40,30,'#c9cde6');oval(g,34,-125,6,6,'#fdf6d8');
    for(const [sx,sy] of [[146,-300],[160,-420],[30,-380],[176,-210],[22,-480],[120,-500]])rect(g,sx,sy,1,1,'#ffffff'),rect(g,sx-1,sy+1,3,1,'#fff3a0');
    frame(140,-372,44,30,'#d5dcef');oval(g,162,-357,7,7,'#ff6b7a');oval(g,162,-357,3,3,'#ff1f3a');
  },
  moving({g,T,ext,frame}){
    frame(96,-150,34,26,'#e6dcc8');oval(g,113,-138,6,4,'#d9cbb0');
    for(const [bx,by,bw,bh] of [[-ext+6,-36,26,20],[-ext+12,-54,18,18],[W+6,-30,24,16]]){
      rect(g,bx-1,by-1,bw+2,bh+2,T.panel);rect(g,bx,by,bw,bh,T.low);rect(g,bx+bw/2-1,by,2,bh,'#f6efe0');
    }
  },
  wax({g,frame}){
    frame(150,-140,36,30,'#d4ecf2');rect(g,167,-138,2,26,'#f9f1e2');
    frame(10,-210,28,22,'#e3f1ee');oval(g,24,-199,5,5,'#cfe6e0');
  },
  threeam({g,T,level,frame}){
    frame(14,-120,44,40,'#2a2f57');oval(g,44,-106,7,7,'#fff3b0');oval(g,48,-109,6,6,'#2a2f57');
    for(const [sx,sy] of [[22,-110],[30,-92],[50,-88]])rect(g,sx,sy,1,1,'#ffffff');
    frame(150,-190,32,30,'#fff6e2');rect(g,165,-184,2,10,'#2b1d2e');rect(g,166,-176,8,2,'#2b1d2e');
    for(const [cx,cy] of [[166,-186],[173,-175],[166,-165],[156,-175]])rect(g,cx,cy,1,2,'#5d628f');
    for(let y=-260;y>level.top;y-=120){rect(g,20,y,2,2,'#fff3b0');rect(g,178,y-50,2,2,'#fff3b0');oval(g,100,y-30,14,8,T.stripe);}
  },
  alert({g,T,frame}){
    frame(150,-150,34,28,'#f3e3cc');
    for(const [px,py] of [[160,-140],[170,-134],[164,-130]])oval(g,px,py,2,2,T.panel);
    frame(14,-260,30,24,'#e7d8c4');oval(g,29,-249,6,4,'#d9b88e');
  },
};

function drawNightArt({g,frame}){
  frame(152,-162,38,34,'#c9cde6');oval(g,180,-152,4,4,'#fdf6d8');
  for(const [sx,sy] of [[158,-156],[166,-140],[172,-158],[160,-134]])rect(g,sx,sy,1,1,'#ffffff');
  frame(12,-236,48,26,'#d5dcef');
  rect(g,20,-224,28,6,'#8f9cc4');rect(g,28,-228,10,4,'#8f9cc4');rect(g,33,-233,1,5,'#8f9cc4');oval(g,33,-234,2,2,'#ff6b7a');rect(g,48,-222,3,3,'#8f9cc4');
}

function drawFloorAccents(g,T,theme,ext){
  if(theme==='living'){rect(g,72,1,84,4,'#d9b2c8');rect(g,72,1,84,1,'#e8c8da');}
  else if(theme==='wax'){
    g.globalAlpha=.45;
    for(let x=Math.floor(-ext/30)*30;x<W+ext;x+=30){rect(g,x+4,2,12,1,'#ffffff');rect(g,x+18,4,6,1,'#ffffff');}
    g.globalAlpha=1;
  }else if(theme==='alert'){
    rect(g,180,-5,16,5,T.panel);rect(g,181,-4,14,3,'#ecd7b8');rect(g,183,-5,10,1,'#c9a37a');
  }
}

function drawStaticPlats(g,level){
  for(const p of level.plats){
    if(!LIVE.has(p.kind)&&!NIGHT_KINDS.has(p.kind)&&!quakes(level,p))drawPlat(g,p,0);
    if(p.slide&&p.y<-16&&(p.kind==='slide'||p.kind==='robot'))rail(g,p);
    if(p.kind==='ambush')drawShelf(g,p.x-2,p.y+13,p.w+4);
    if(p.kind==='box')for(const bx of [p.x+5,p.x+p.w-8]){rect(g,bx-1,p.y+11,5,3,WOOD.o);rect(g,bx,p.y+11,3,2,WOOD.low);}
  }
}

function roomBackdrop(g,{level,ext,y0,w,height}){
  const T=THEMES[level.theme],top=level.top-34;
  wallStrip(g,-ext,y0,w,-y0,level.theme);
  rect(g,-ext,y0,w,top-y0,T.ceil);
  rect(g,-ext,top-3,w,3,'#fffaf0');
  rect(g,-ext,top,w,1,T.panel);
  drawSideWalls(g,T,level,ext,top);
  drawBaseboard(g,T,ext,w);
  const frame=(x,y,fw,fh,inner)=>drawFrame(g,T,x,y,fw,fh,inner);
  (THEME_ART[level.theme]??DREAM_ART[level.theme]??drawNightArt)({g,T,level,ext,w,frame});
  floorStrip(g,-ext,0,w,height+y0);
  drawFloorAccents(g,T,level.theme,ext);
}

export function backdrop(level,ext,y0,height){
  const w=W+2*ext,c=surface(w,height),g=c.getContext('2d');
  g.translate(ext,-y0);
  (level.theme==='moonroof'?roofBackdrop:roomBackdrop)(g,{level,ext,y0,w,height});
  drawStaticPlats(g,level);
  return c;
}
