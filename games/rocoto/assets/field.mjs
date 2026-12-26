export const CELL=4, REACH=64;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function hills(points){
  const n=points.length,slope=[],lean=[],out=[];
  for(let i=0;i<n-1;i++)slope.push((points[i+1][1]-points[i][1])/(points[i+1][0]-points[i][0]));
  for(let i=0;i<n;i++){
    const a=slope[i-1]??slope[i],b=slope[i]??slope[i-1];
    lean.push(a*b<=0?0:2*a*b/(a+b));
  }
  for(let i=0;i<n-1;i++){
    const [x0,y0]=points[i],[x1,y1]=points[i+1],w=x1-x0,steps=Math.max(2,Math.ceil(Math.hypot(w,y1-y0)/8));
    for(let k=0;k<steps;k++){
      const t=k/steps,u=t*t,c=u*t;
      out.push([x0+w*t,(2*c-3*u+1)*y0+(c-2*u+t)*w*lean[i]+(3*u-2*c)*y1+(c-u)*w*lean[i+1]]);
    }
  }
  out.push(points[n-1].slice(0,2));
  return out;
}
export function rounded(points,times=3){
  let list=points;
  for(let k=0;k<times;k++)list=list.flatMap((a,i)=>{
    const b=list[(i+1)%list.length];
    return [[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]];
  });
  return list;
}
export function path(points){
  const out=[];
  for(let i=0;i<points.length-1;i++){
    const p=k=>points[clamp(k,0,points.length-1)],[a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)];
    for(let k=0;k<10;k++){
      const t=k/10;
      out.push([0,1,2].map(j=>j===2?b[2]+(c[2]-b[2])*t:
        .5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));
    }
  }
  out.push(points[points.length-1]);
  return out;
}

export class Field{
  constructor(w,h,from){
    this.w=w;this.h=h;
    this.cols=Math.ceil(w/CELL)+1;this.rows=Math.ceil(h/CELL)+1;
    this.data=from?from.data.slice():new Float32Array(this.cols*this.rows).fill(REACH);
  }
  span(points,far){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const [x,y] of points){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    return [clamp(Math.floor((x0-far)/CELL),0,this.cols-1),clamp(Math.ceil((x1+far)/CELL),0,this.cols-1),
      clamp(Math.floor((y0-far)/CELL),0,this.rows-1),clamp(Math.ceil((y1+far)/CELL),0,this.rows-1)];
  }
  measure(points,closed,extra){
    const far=REACH+extra,[c0,c1,r0,r1]=this.span(points,far),wide=c1-c0+1;
    const dist=new Float32Array(wide*(r1-r0+1)).fill(far);
    const total=points.length-(closed?0:1);
    for(let i=0;i<total;i++){
      const a=points[i],b=points[(i+1)%points.length],ex=b[0]-a[0],ey=b[1]-a[1],size=ex*ex+ey*ey||1;
      const [s0,s1,t0,t1]=this.span([a,b],far);
      for(let r=t0;r<=t1;r++)for(let c=s0;c<=s1;c++){
        const px=c*CELL-a[0],py=r*CELL-a[1],t=clamp((px*ex+py*ey)/size,0,1);
        const d=Math.hypot(px-ex*t,py-ey*t)-(closed?0:a[2]+(b[2]-a[2])*t),k=(r-r0)*wide+c-c0;
        if(d<dist[k])dist[k]=d;
      }
    }
    return {dist,c0,c1,r0,r1,wide};
  }
  fill(points){
    const {dist,c0,c1,r0,r1,wide}=this.measure(points,true,0);
    for(let r=r0;r<=r1;r++){
      const y=r*CELL+.01,cuts=[];
      points.forEach((a,i)=>{
        const b=points[(i+1)%points.length];
        if((a[1]>y)!==(b[1]>y))cuts.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]));
      });
      cuts.sort((a,b)=>a-b);
      let inside=0;
      for(let c=c0;c<=c1;c++){
        while(inside<cuts.length&&cuts[inside]<=c*CELL)inside++;
        const d=dist[(r-r0)*wide+c-c0],k=r*this.cols+c;
        this.data[k]=Math.min(this.data[k],inside%2?-Math.min(d,REACH):Math.min(d,REACH));
      }
    }
  }
  carve(points){
    const most=Math.max(...points.map(p=>p[2])),{dist,c0,c1,r0,r1,wide}=this.measure(points,false,most);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const k=r*this.cols+c;
      this.data[k]=Math.max(this.data[k],-Math.min(REACH,dist[(r-r0)*wide+c-c0]));
    }
  }
  at(x,y){
    const fx=clamp(x/CELL,0,this.cols-1.001),fy=clamp(y/CELL,0,this.rows-1.001);
    const c=fx|0,r=fy|0,u=fx-c,v=fy-r,k=r*this.cols+c,{data,cols}=this;
    return (data[k]*(1-u)+data[k+1]*u)*(1-v)+(data[k+cols]*(1-u)+data[k+cols+1]*u)*v;
  }
  normal(x,y,e=3){
    const nx=this.at(x+e,y)-this.at(x-e,y),ny=this.at(x,y+e)-this.at(x,y-e),size=Math.hypot(nx,ny);
    return size>1e-5?[nx/size,ny/size]:[0,-1];
  }
  floor(x,from=0){
    let y=from;
    while(y<this.h&&this.at(x,y)<=3)y+=2;
    while(y<this.h){
      const d=this.at(x,y);
      if(d<=.05)break;
      y+=Math.max(.5,d*.6);
    }
    return y;
  }
}
