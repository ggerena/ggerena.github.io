import {t} from './i18n.mjs?v=45';
export const SIN=.34, COS=Math.sqrt(1-SIN*SIN);
const norm=Math.hypot(.45,.40,.80);
const LIGHT=[-.45/norm,.40/norm,.80/norm];

const hex=text=>(0xff000000|parseInt(text.slice(4,6),16)<<16|parseInt(text.slice(2,4),16)<<8|parseInt(text.slice(0,2),16))>>>0;

export const IDENTITY=[1,0,0,0,1,0,0,0,1];
export function multiply(a,b){
  const out=new Array(9);
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)out[r*3+c]=a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c];
  return out;
}
export function rotation(x,y,z,angle){
  const s=Math.sin(angle),c=Math.cos(angle),k=1-c;
  return [x*x*k+c,x*y*k-z*s,x*z*k+y*s,x*y*k+z*s,y*y*k+c,y*z*k-x*s,x*z*k-y*s,y*z*k+x*s,z*z*k+c];
}

function shadeBall(tones,color,u,wy,wz){
  const ramp=tones.get(color);
  if(!ramp)return color;
  const light=(u*LIGHT[0]+wy*LIGHT[1]+wz*LIGHT[2])/(Math.hypot(u,wy,wz)||1);
  return ramp[light<.12?0:light<.76?1:light<.965?2:3];
}
function raySteps(m,[sx,sy,sz]){
  const a=m[0]/sx,b=m[3]/sy,c=m[6]/sz,d=m[1]/sx,e=m[4]/sy,f=m[7]/sz,g=m[2]/sx,i=m[5]/sy,j=m[8]/sz;
  return {a,b,c,d,e,f,g,i,j,stepX:-b*COS-c*SIN,stepY:-e*COS-f*SIN,stepZ:-i*COS-j*SIN};
}
function castRay({w,h,count,pixels,pivot,ball,tones},ray,u,v,span){
  const {a,b,c,d,e,f,g,i,j,stepX,stepY,stepZ}=ray,area=w*h,py=v*SIN,pz=-v*COS,oy=py+span*COS,oz=pz+span*SIN;
  let x=a*u+b*oy+c*oz+pivot[0]+.5,y=d*u+e*oy+f*oz+pivot[1]+.5,z=g*u+i*oy+j*oz+pivot[2]+.5;
  for(let t=-span;t<=span;t++){
    const color=x>=0&&y>=0&&z>=0&&x<w&&y<h&&z<count?pixels[(z|0)*area+(y|0)*w+(x|0)]:0;
    if(color)return ball?shadeBall(tones,color,u,py-t*COS,pz-t*SIN):color;
    x+=stepX;y+=stepY;z+=stepZ;
  }
  return 0;
}
export function outlineFrame(frame,size,edge){
  const out=frame.slice();
  for(let k=size;k<frame.length-size;k++)if(!frame[k]&&(frame[k-1]||frame[k+1]||frame[k-size]||frame[k+size]))out[k]=edge;
  return out;
}
export function cast(spec,m,scale=[1,1,1],line=true){
  const reach=Math.ceil(spec.reach*Math.max(...scale)),half=reach+1,size=2*half+1,ray=raySteps(m,scale);
  const frame=new Uint32Array(size*size);
  for(let v=-reach;v<=reach;v++)for(let u=-reach;u<=reach;u++){
    const left=reach*reach-u*u-v*v;
    if(left>=0)frame[(v+half)*size+u+half]=castRay(spec,ray,u,v,Math.ceil(Math.sqrt(left)));
  }
  if(!line)return {size,half,frame};
  return {size,half,rgba:new Uint8ClampedArray(outlineFrame(frame,size,spec.edge).buffer)};
}

export function unpack(spec,data){
  const {w,h,count,cols}=spec;
  const pixels=new Uint32Array(w*h*count);
  for(let z=0;z<count;z++){
    const left=z%cols*w,top=Math.floor(z/cols)*h;
    for(let y=0;y<h;y++){
      const from=(top+y)*w*cols+left;
      pixels.set(data.subarray(from,from+w),(z*h+y)*w);
    }
  }
  const ready={...spec,pixels,edge:hex(spec.edge)};
  if(spec.ramps)ready.tones=new Map(Object.entries(spec.ramps).map(([key,ramp])=>[hex(key),ramp.map(hex)]));
  return ready;
}

const wait=ms=>new Promise(done=>setTimeout(done,ms));
async function retry(label,task){
  for(let attempt=0;;attempt++){
    try{return await task(attempt);}
    catch(error){
      if(attempt===2)throw new Error(t('openFailed',{file:label}),{cause:error});
      await wait(350*(attempt+1));
    }
  }
}

async function loadImage(label,url){
  return retry(label,async attempt=>{
    const target=new URL(url);
    if(attempt)target.searchParams.set('r',attempt);
    const img=new Image();
    img.src=target.href;
    await img.decode();
    return img;
  });
}

function unpackSheet(key,spec,image,sx=0,sy=0){
  const width=spec.w*spec.cols,height=spec.h*Math.ceil(spec.count/spec.cols);
  if(sx<0||sy<0||sx+width>image.width||sy+height>image.height)throw new Error(t('badSize',{file:key+'.png'}));
  const sheet=document.createElement('canvas');
  sheet.width=width;sheet.height=height;
  const g=sheet.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,sx,sy,width,height,0,0,width,height);
  return unpack(spec,new Uint32Array(g.getImageData(0,0,width,height).data.buffer));
}

export async function loadSprites(version){
  const root=new URL('./',import.meta.url);
  const address=(name,attempt)=>{
    const url=new URL(name,root);
    url.searchParams.set('v',version);
    if(attempt)url.searchParams.set('r',attempt);
    return url.href;
  };
  const atlas=globalThis.__SPRITES_ATLAS__;
  if(atlas){
    const image=await loadImage('sprites-atlas',new URL(atlas.src,document.baseURI));
    return Object.fromEntries(Object.entries(atlas.sprites).map(([key,spec])=>[key,unpackSheet(key,spec,image,spec.x,spec.y)]));
  }
  const manifest=await retry('sprites.json',async attempt=>{
    const res=await fetch(address('sprites.json',attempt));
    if(!res.ok)throw new Error('HTTP '+res.status);
    return res.json();
  });
  const entries=await Promise.all(Object.entries(manifest).map(async([key,spec])=>{
    const image=await loadImage(key+'.png',address(key+'.png',0));
    const width=spec.w*spec.cols,height=spec.h*Math.ceil(spec.count/spec.cols);
    if(image.width!==width||image.height!==height)throw new Error(t('badSize',{file:key+'.png'}));
    return [key,unpackSheet(key,spec,image)];
  }));
  return Object.fromEntries(entries);
}

export function picture(spec,m=IDENTITY,scale,canvas=document.createElement('canvas')){
  const {size,half,rgba}=cast(spec,m,scale);
  if(canvas.width!==size){canvas.width=size;canvas.height=size;}
  canvas.getContext('2d').putImageData(new ImageData(rgba,size,size),0,0);
  canvas.half=half;
  return canvas;
}
