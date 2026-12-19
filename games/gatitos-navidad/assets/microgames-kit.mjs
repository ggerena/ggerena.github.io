export const rnd=(a,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const TAU=Math.PI*2;
export function shuffle(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}

export function challenge(env,order,icon,hint,lv,seconds){
  const {group,sprite,sparks,squash}=env;
  const g=group();
  return {
    group:g,order,icon,hint,result:null,duration:Math.max(5,seconds-.35*lv),
    add(key,w,x,y,z=3){
      const m=sprite(key,w,w,z);
      m.position.set(x,y);
      g.add(m);
      return m;
    },
    onTimeout:()=>'lose',
    end(result){
      if(result==='win')sparks(0,-.5,17);
      else squash(g.children.find(m=>m.visible),-.1,.4);
    }
  };
}

export function silhouette(env,m){
  const {mkCanvas}=env;
  const frame=env.stacks.get(m.key)(m.turn);
  const ink=mkCanvas(frame.width,frame.height),pen=ink.getContext('2d');
  pen.drawImage(frame,0,0);
  pen.globalCompositeOperation='source-in';
  pen.fillStyle='#53232a';
  pen.fillRect(0,0,ink.width,ink.height);
  m.silhouette=ink;
}

export function cord(env,order){
  const {C}=env;
  return {order,visible:true,points:[],sag:0,paint(g){
    const dots=[];
    for(let i=1;i<this.points.length;i++){
      const [x0,y0]=this.points[i-1],[x1,y1]=this.points[i];
      const count=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/.1));
      for(let j=0;j<=count;j++){
        const k=j/count;
        dots.push([lerp(x0,x1,k),this.sag*4*k*(1-k)-lerp(y0,y1,k)]);
      }
    }
    g.fillStyle=C.ink;
    for(const [x,y] of dots)g.fillRect(x-.15,y-.15,.3,.3);
    dots.forEach(([x,y],i)=>{g.fillStyle=i%4<2?'#ecca8e':'#a9793f';g.fillRect(x-.09,y-.09,.18,.18);});
  }};
}
