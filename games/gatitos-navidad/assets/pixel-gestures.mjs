import {TAU,lerp,C,SKIN} from './pixel-base.mjs?v=1';
import {ICON} from './pixel-icons.mjs?v=1';
import {blit,box,label,hand} from './pixel-draw.mjs?v=1';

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
