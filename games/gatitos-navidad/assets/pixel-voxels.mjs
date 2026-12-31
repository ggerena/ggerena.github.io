import {TAU,C} from './pixel-base.mjs?v=1';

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
