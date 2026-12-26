const NARROW=12;

function awning([x0,y0,x1,y1]){
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
  return {x0,y0,x1,y1,dx,dy,len,nx:dy/len,ny:-dx/len,hit:0,kick:0};
}
function fanSpots(fans,field){
  if(!fans)return null;
  return {pass:fans.pass,cheer:0,look:{x:fans.pass,y:field.floor(fans.pass)-60},spots:fans.spots.map(x=>({x,y:field.floor(x)}))};
}
export function makeProps(level,field){
  return {
    awnings:(level.awnings??[]).map(awning),
    fans:fanSpots(level.fans,field),
    narrow:level.tubes.filter(tube=>tube[0][2]<NARROW).map(tube=>({mouth:tube[0],mid:tube[tube.length>>1],last:-9,passed:0})),
    chef:level.kitchen?{mode:'late',at:0,banged:false}:null,
  };
}

function cheer(world){
  const {fans,lead}=world;
  if(!fans||fans.cheer||lead.x<fans.pass||lead.ground>.1)return;
  fans.cheer=world.time;
  world.say('cheer',{x:lead.x,y:lead.y,spots:fans.spots});
}
function squeeze(world,tube){
  const {lead}=world,[mx,my]=tube.mouth,[cx]=tube.mid;
  if(world.bodies.length>1||lead.n<2||world.time-tube.last<2||Math.hypot(lead.x-mx,lead.y-my)>lead.r+24)return;
  tube.last=world.time;
  world.say('squeeze',{x:lead.x,y:lead.y-lead.r-18,body:lead,nx:-Math.sign(cx-mx)});
}
function tickle(world,tube){
  const [cx,cy]=tube.mid;
  for(const b of world.bodies){
    if(b.n>1||b.px===undefined||(b.px<cx)===(b.x<cx)||Math.abs(b.y-cy)>24)continue;
    world.say('tickle',{x:b.x,y:b.y,body:b,index:tube.passed++});
  }
}
function chefMood(world){
  const {chef,lead,level:{kitchen}}=world;
  if(!chef)return;
  const since=world.time-chef.at,door=kitchen.x+kitchen.w;
  if(chef.mode==='late')return chefLate(world,chef,since);
  if(chef.mode==='gone'&&since>1&&!world.escaping&&lead.x<door+20)return chefPeek(world,chef,world.count>=4?'scared':'angry');
  if(chef.mode!=='gone'&&since>1.5&&lead.x>door+160)Object.assign(chef,{mode:'gone',at:world.time});
}
function chefLate(world,chef,since){
  if(!chef.banged&&since>.8){chef.banged=true;world.say('chef',{mode:'bang'});}
  if(since>4.5)Object.assign(chef,{mode:'gone',at:world.time});
}
function chefPeek(world,chef,mode){
  Object.assign(chef,{mode,at:world.time});
  world.say('chef',{mode});
}

export function watchProps(world,dt){
  for(const aw of world.awnings)aw.hit=Math.max(0,aw.hit-dt);
  cheer(world);
  for(const tube of world.narrow){squeeze(world,tube);tickle(world,tube);}
  chefMood(world);
  for(const b of world.bodies)b.px=b.x;
}
