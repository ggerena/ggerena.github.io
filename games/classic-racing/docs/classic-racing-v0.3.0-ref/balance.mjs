import {createGame} from './assets/engine.mjs';
import {createRoad,changeRoad,stepRoad,COAST_CFG} from './assets/road-sim.mjs';
const C={};
const rnd=a=>()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const LOOK=Number(process.env.LOOK||26);
function road(g,pads){const {sim}=g.state;const w=sim.cfg===COAST_CFG;const cap=w?LOOK:16,hw=w?.24:.3;
 const cars=sim.objects.filter(o=>o.kind==='car'&&!o.done&&o.z>-1.6);
 const sc=x=>{const n=sim.objects.filter(o=>!o.done&&o.z>-1.6&&Math.abs(o.x-x)<hw);
 const lo=Math.min(x,sim.playerX),hi=Math.max(x,sim.playerX);
 const blocked=w&&cars.some(o=>o.z<8&&o.x>lo-.2&&o.x<hi+.2&&Math.abs(o.x-sim.playerX)>.26);
 return Math.min(cap,...n.filter(o=>o.kind==='car').map(o=>o.z))+(n.some(o=>o.kind==='coin')?.5:0)+(pads&&n.some(o=>o.kind==='pad')?pads:0)-Math.abs(x-sim.playerX)-(blocked?20:0)};
 const t=[...sim.cfg.LANE_X].sort((a,b)=>sc(b)-sc(a))[0];const d=t-sim.playerX;g.steer(Math.abs(d)>(w?.05:.07)?Math.sign(d):0)}
function lcd(g){const s=g.state;const c=(r,l)=>s.grid[r][l]?.kind==='car';if(!c(3,s.playerLane))return;
 const o=[0,1,2].filter(l=>!c(3,l)&&!c(4,l)&&(Math.abs(l-s.playerLane)===1||!c(4,1))).sort((a,b)=>Math.abs(a-s.playerLane)-Math.abs(b-s.playerLane))[0];
 let k=0;while(o!==undefined&&s.playerLane!==o&&k++<3)g.move(Math.sign(o-s.playerLane))}
function run(seed,{pads=1,every=1,bot=true,from=0}={}){const g=createGame(rnd(seed));g.start();if(from)g.state.passed=from;let t=0,T={},cr=0,f=0;
 while(t<260&&g.state.phase!=='over'){const s=g.state;if(s.phase==='play'&&(bot||!(s.sim.cfg===COAST_CFG))&&f++%every===0)s.sim.active?road(g,pads):lcd(g);else if(!bot&&s.sim.cfg===COAST_CFG)g.steer(0);
 for(const e of g.update(1/60)){if(e.type==='evolve_done')T[e.era]=t;if(e.type==='win')T.win=t;if(e.type==='crash'){cr++;C[s.era]=(C[s.era]||0)+1}}t+=1/60}
 return {won:g.state.won,T,t,cr,b:g.state.boosts,p:g.state.passed,ev:g.state.evolutions,score:g.state.score}}
const mm=a=>a.length?Math.min(...a).toFixed(1)+'-'+Math.max(...a).toFixed(1):'none';
for(const o of [{pads:1},{pads:0},{pads:12},{pads:1,every:15}]){const r=Array.from({length:60},(_,i)=>run(i+1,o));const w=r.filter(x=>x.won);
console.log(JSON.stringify(C));for(const k in C)delete C[k];console.log(JSON.stringify(o),'wins',w.length,'/60 first30',r.slice(0,30).filter(x=>x.won).length,'crashes',r.reduce((a,x)=>a+x.cr,0),'8b',mm(w.map(x=>x.T['sixteen-bit']-x.T['eight-bit'])),'16b',mm(w.map(x=>x.T.win-x.T['sixteen-bit'])),'tot',mm(w.map(x=>x.t)),'boosts',mm(r.map(x=>x.b)),'score',mm(w.map(x=>x.score)))}
const a=Array.from({length:30},(_,i)=>run(i+1,{bot:false}));console.log('AFK16 wins',a.filter(x=>x.won).length,'maxpassed',Math.max(...a.map(x=>x.p)),'reached16',a.filter(x=>x.ev==2).length);
for(const hz of [30,60,120]){const r=createRoad();r.active=true;changeRoad(r,COAST_CFG);const g=rnd(7);let p=24,b=0;for(let f=0;f<hz*12;f++){const t=f/hz;r.invulnerable=9;const x=stepRoad(r,1/hz,t%2<.25?1:t%2>=1&&t%2<1.25?-1:0,p,g);p+=x.filter(e=>e.type==='passed').length;b+=x.filter(e=>e.type==='boost').length}console.log(hz,r.playerX.toFixed(3),r.distance.toFixed(1),r.speed.toFixed(1),p,b)}
{const q=a=>{a.sort((x,y)=>x-y);return a.map(x=>x.toFixed(0)).filter((_,i)=>[0,a.length>>1,a.length-1].includes(i)).join('/')};const r=Array.from({length:30},(_,i)=>run(i+1,{pads:1}));console.log('min/med/max 16b',q(r.map(x=>x.T.win-x.T['sixteen-bit'])),'total',q(r.map(x=>x.t)));const z=Array.from({length:30},(_,i)=>run(i+1,{pads:-9}));console.log('avoid pads: wins',z.filter(x=>x.won).length,'16b',q(z.map(x=>x.T.win-x.T['sixteen-bit'])),'boosts',q(z.map(x=>x.b)))}
