// © Gery Gerena — https://ggerena.cl
export const G=720,RUN=86,ACCEL=900,JUMP_H=44,JUMP_H_BOOST=64,JUMP_X=44,BAND=30,UNDER=10,REACH_X=6,START_HP=80,MAX_HP=100;
export const BOX={shake:1.8,gone:2.5};
export const FALL={height:180,dmg:10,soft:{bed:0,cushion:0,sofa:5}};
export const SLIP={delay:1.2,acc:18,max:24,walk:6};
export const ROOMBA={w:16,hit:18,safe:1.4,hop:150};
export const DOG={warn:1.2,bark:.5,shake:1.2,wave:.004,stun:5,near:34,w:20,hit:13,safe:1.6,hop:130};
export const RULES={offGrace:1,stillGrace:2.5,angryAfter:3,farGrace:.7,drainBored:8,drainAngry:14,drainFar:14,regen:1.5,catchMove:18,comboWindow:4,stillMove:5};
export const AMAGUE={wait:.45,windup:.42,x:24,h:18,speed:300,minGap:5};
export const POINTS={catch:50,shelf:100,knock:150,treat:300,goal:1000,swat:200,chaos:400,stealth:400,sneeze:100,dare:300,loot:300};
export const HEAL={catch:3,shelf:8,knock:6,treat:20,goal:0,swat:10,sneeze:8,dare:10,loot:0};
export const ORNAMENTS=new Set(['mug','plant','books','vase','clock','yarn','frame','bottle']);
export const quakes=(level,p)=>!!level.dog&&p.y>=level.dog.reach&&(p.kind==='shelf'||p.kind==='slip');
export function reachLimit(maxH,rise,extra=0){
  if(rise>maxH+4)return -1;
  return JUMP_X+extra+(rise<=0?30:rise<=maxH?10*(1-rise/maxH):(maxH-rise)*8);
}
