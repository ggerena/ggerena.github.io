// © Gery Gerena — https://ggerena.cl
export const WEAR_COLORS={straw:'#ee3b48',seed:'#fff09a',leafG:'#4fb56a',mask:'#2b1d2e',cape:'#e8384a',capeD:'#a3203a',cap:'#3f5fb8',capD:'#243a80',star:'#fff09a',pom:'#ffffff'};

function cape(add,P,flap){
  const tx=P.bx-P.brx-4,ty=P.by-3+flap;
  add(['t',P.hx-1,P.hy+4,P.hx+2,P.hy+7,tx,ty,'cape']);
  add(['t',P.hx+2,P.hy+7,tx,ty,tx+3,P.by+1+flap*.6,'capeD']);
}

function bandana(add,det,hx,hy){
  add(['t',hx-3.2,hy+4.6,hx+4.4,hy+4.6,hx+.6,hy+9.6,'straw']);
  add(['o',hx-3.4,hy+4.6,1.2,.9,'leafG']);
  det.push(['r',hx-1,hy+5.6,.6,.6,'seed'],['r',hx+1.6,hy+5.8,.6,.6,'seed'],['r',hx+.4,hy+7.4,.6,.6,'seed']);
}

function mask(add,hx,hy){
  add(['r',hx-5.2,hy-1.4,11.8,3,'mask'],false);
  add(['t',hx-5.6,hy-.8,hx-9,hy-2.2,hx-8.6,hy+1.2,'mask']);
}

function nightcap(add,det,hx,hy,bob){
  add(['o',hx+.4,hy-4.6,6.4,2,'capD']);
  add(['t',hx-5.6,hy-4.4,hx+6.2,hy-5,hx-7,hy-13,'cap']);
  add(['o',hx-7,hy-13-bob,1.9,1.9,'pom']);
  det.push(['r',hx-1,hy-7,.8,.8,'star'],['r',hx-4,hy-9.5,.8,.8,'star'],['r',hx+2.4,hy-5.8,.8,.8,'star']);
}

export const wearBack=(add,P,wear)=>{if(wear?.kind==='hero')cape(add,P,wear.flap);};

export function wearNeck(add,det,P,wear){
  if(wear?.kind!=='straw')return false;
  bandana(add,det,P.hx+.5,P.hy);
  return true;
}

export function wearTop(add,det,hx,hy,wear){
  if(wear?.kind==='hero')mask(add,hx,hy);
  else if(wear?.kind==='nightcap')nightcap(add,det,hx,hy,wear.bob);
}
