import {oval,rect,blit} from './pixel.mjs';
import {fishShape} from './fish-art.mjs';

const INK='#2b1d2e';
const BROKEN_COLOR={mug:'#f6f1e7',plant:'#c96a3f',books:'#4f7fd0',vase:'#5b9bd5',clock:'#ee3b48',frame:'#d9a560',bottle:'#7fd4b8'};

export function itemBob(it,t){
  if(it.state!=='rest')return 0;
  return it.kind==='treat'?Math.sin(t*4):it.kind==='goal'&&it.look!=='trophy'?Math.sin(t*3)*1.5:0;
}

function drawBrokenYarn(g,it){
  const back=it.vx<0?1:-1;
  for(let i=1;i<6;i++)rect(g,back*(3+i*2),-1-(i&1),2,1,'#9b7be0');
  oval(g,0,-4,5,4,INK);oval(g,0,-4,4,3,'#9b7be0');rect(g,-2,-5,4,1,'#c7b2ff');rect(g,-1,-3,3,1,'#7d5cc4');
}

function drawBrokenShards(g,kind){
  const c=BROKEN_COLOR[kind];
  for(const [dx,dy] of [[-6,-1],[-3,-2],[1,-1],[4,-2],[7,-1]]){rect(g,dx-1,dy-1,3,3,'#3a2418');rect(g,dx,dy,1+(dx&1),1,c);}
}

const ITEM_DRAW={
  mug(g){
    rect(g,3,-6,4,5,INK);rect(g,4,-5,2,3,'#f6f1e7');rect(g,5,-4,1,1,INK);
    rect(g,-4,-8,8,8,INK);rect(g,-3,-7,6,6,'#f6f1e7');rect(g,-3,-5,6,2,'#ee3b48');rect(g,-3,-7,6,1,'#ffffff');
  },
  plant(g){
    oval(g,0,-11,5,4,INK);oval(g,-3,-13,3,3,INK);oval(g,3,-14,3,3,INK);
    oval(g,0,-11,4,3,'#4fb56a');oval(g,-3,-13,2,2,'#9be084');oval(g,3,-14,2,2,'#4fb56a');
    rect(g,-5,-7,10,3,INK);rect(g,-4,-6,8,1,'#e88b58');rect(g,-4,-5,8,6,INK);rect(g,-3,-5,6,4,'#c96a3f');
  },
  books(g){
    rect(g,-6,-10,12,10,INK);rect(g,-5,-3,10,2,'#4f7fd0');rect(g,-4,-6,9,2,'#ee3b48');rect(g,-5,-9,9,2,'#4fb56a');
    rect(g,-5,-9,1,2,'#fff6e2');rect(g,4,-3,1,2,'#fff6e2');
  },
  vase(g){
    oval(g,0,-5,4,5,INK);rect(g,-2,-12,4,4,INK);oval(g,0,-5,3,4,'#5b9bd5');rect(g,-1,-11,2,3,'#5b9bd5');rect(g,-2,-6,1,2,'#bde3ff');
    rect(g,-1,-15,3,3,INK);rect(g,0,-14,1,1,'#ffc63f');
  },
  clock(g,it,t){
    rect(g,-5,-2,3,2,INK);rect(g,3,-2,3,2,INK);
    rect(g,0,-15,1,2,INK);oval(g,-3,-12,3,2,INK);oval(g,4,-12,3,2,INK);
    oval(g,-3,-12,2,1,'#ffc63f');oval(g,4,-12,2,1,'#ffc63f');
    oval(g,0,-6,6,6,INK);oval(g,0,-6,5,5,'#ee3b48');oval(g,0,-6,3,3,'#fff6e2');
    rect(g,0,-8,1,3,INK);rect(g,0,-6,2,1,INK);rect(g,-3,-9,1,1,'#ff8f98');
    if(it.state==='rest'&&Math.sin(t*2.5)>.85)rect(g,-7,-12,1,2,INK),rect(g,7,-12,1,2,INK);
  },
  yarn(g){
    rect(g,3,-1,4,1,'#9b7be0');
    oval(g,0,-5,5,5,INK);oval(g,0,-5,4,4,'#9b7be0');
    rect(g,-3,-7,6,1,'#c7b2ff');rect(g,-3,-4,5,1,'#c7b2ff');rect(g,-1,-9,1,8,'#7d5cc4');rect(g,2,-8,1,6,'#7d5cc4');
    rect(g,-6,-12,1,6,'#3a2418');rect(g,-6,-12,1,1,'#ffc63f');rect(g,5,-13,1,6,'#3a2418');rect(g,5,-13,1,1,'#ffc63f');
  },
  frame(g){
    rect(g,1,-3,4,3,INK);
    rect(g,-5,-13,10,12,INK);rect(g,-4,-12,8,10,'#d9a560');rect(g,-4,-12,8,1,'#f1c98a');
    rect(g,-3,-11,6,8,'#bfe6f5');rect(g,-3,-5,6,2,'#9be084');
    oval(g,0,-7,2,2,'#646c90');rect(g,-2,-10,1,1,'#646c90');rect(g,1,-10,1,1,'#646c90');rect(g,2,-11,1,1,'#ffffff');
  },
  bottle(g){
    rect(g,-2,-15,4,3,INK);rect(g,-1,-14,2,1,'#c98b4f');
    rect(g,-2,-12,4,4,INK);rect(g,-1,-12,2,4,'#9fe0c8');
    rect(g,-4,-9,8,9,INK);rect(g,-3,-8,6,7,'#7fd4b8');rect(g,-3,-5,6,2,'#fff6e2');rect(g,-2,-8,1,2,'#e8fff6');
  },
  roll(g,it,t){
    const used=it.state==='used';
    rect(g,-9,-8,18,4,INK);
    rect(g,-8,-7,16,2,'#b7a3b5');
    rect(g,5,-5,4,used?7:15,INK);
    rect(g,6,-5,2,used?6:14,'#fff');
    if(!used){
      oval(g,0,-20+Math.sin(t*4),1,1,'#fff09a');
      rect(g,-1,-19+Math.round(Math.sin(t*4)),2,3,'#fff09a');
    }
    oval(g,0,-6,used?4:7,used?4:7,INK);oval(g,0,-6,used?3:6,used?3:6,'#ffffff');
    oval(g,0,-6,2,2,'#a8743a');oval(g,0,-6,1,1,INK);
    rect(g,4,-6,4,7,INK);rect(g,5,-6,2,6,'#ffffff');
  },
  treat(g,it,t){
    if(it.look==='fish')return fishShape(g,1,-5,t+it.x0,!t);
    blit(g,'cookie',-4,-9);
    if(Math.sin(t*5)>.6)rect(g,4,-11,1,1,'#ffffff');
  },
  goal(g,it,t){
    const flying=it.state==='fly'||it.state==='flit';
    g.save();
    if(it.flyDir<0)g.scale(-1,1);
    g.globalAlpha=.35+.12*Math.sin(t*4);
    oval(g,0,-9,13,12,'#bdeaf7');
    g.globalAlpha=1;
    if(!flying){
      rect(g,-2,-2,2,2,'#d85c6a');rect(g,2,-2,2,2,'#d85c6a');
    }
    rect(g,-13,-9,7,5,INK);rect(g,-12,-8,6,3,'#2d5f9e');rect(g,-12,-8,2,3,'#1e3f6e');rect(g,-10,-8,4,1,'#6fb0f2');
    oval(g,-1,-7,8,5,INK);rect(g,1,-12,6,5,INK);oval(g,4,-13,5,5,INK);
    oval(g,-1,-7,7,4,'#4a8bd6');oval(g,2,-6,4,3,'#d9eefc');
    rect(g,2,-12,4,5,'#4a8bd6');oval(g,4,-13,4,4,'#6fb0f2');
    rect(g,2,-10,5,1,'#5ad2c4');rect(g,3,-9,4,1,'#8ec5fa');
    rect(g,8,-14,5,3,INK);rect(g,8,-14,1,1,'#e6f4ff');rect(g,8,-13,1,1,'#d97b29');rect(g,9,-13,3,1,'#f2a649');
    rect(g,5,-15,2,2,INK);rect(g,5,-15,1,1,'#fff');
    const lift=flying&&t?Math.round(5*Math.sin(it.flyT*46)):0;
    oval(g,-3,-7-lift,6,3.5,INK);oval(g,-3,-7-lift,5,2.5,'#2d5f9e');
    rect(g,-6,-8-lift,6,1,'#8ec5fa');rect(g,-6,-6-lift,5,1,'#1e3f6e');
    if(it.look==='trophy'){
      rect(g,0,-21,8,4,INK);rect(g,1,-20,6,2,'#ffc63f');
      for(const x of [0,3,6]){
        rect(g,x,-23,2,3,INK);rect(g,x,-22,1,2,'#fff09a');
      }
      rect(g,3,-19,2,1,'#ed3854');
    }
    g.restore();
  },
};

export function itemArt(g,it,t){
  if(it.state==='broken'||it.state==='suck'){
    if(it.kind==='yarn')drawBrokenYarn(g,it);
    else drawBrokenShards(g,it.kind);
    return;
  }
  ITEM_DRAW[it.kind]?.(g,it,t);
}

export function drawItem(g,it,t){
  g.save();
  g.translate(Math.round(it.x),Math.round(it.y)+Math.round(itemBob(it,t)));
  if(it.state==='fall'||it.state==='roll')g.rotate(Math.round(it.angle/(Math.PI/2))*(Math.PI/2));
  itemArt(g,it,t);
  g.restore();
}
