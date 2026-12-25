export function project({w,h,count,cols=count,squash,pixels}, turn) {
  const cos=Math.cos(turn), sin=Math.sin(turn);
  const spacing=Math.sqrt(1-squash*squash);
  const halfX=Math.ceil((Math.abs(cos)*w+Math.abs(sin)*h)/2)+1;
  const depth=Math.ceil((Math.abs(sin)*w+Math.abs(cos)*h)/2);
  const halfY=Math.ceil(depth*squash+count*spacing/2)+1;
  const width=2*halfX+1, height=2*halfY+1;
  const frame=new Uint32Array(width*height);
  const stride=w*cols;
  const offsets=new Int32Array(width);
  for(let d=-depth;d<=depth;d++){
    const dy=halfY+d*squash;
    let left=width, right=0;
    for(let i=1;i<width-1;i++){
      const x=Math.round((w-1)/2+(i-halfX)*cos+d*sin);
      const y=Math.round((h-1)/2-(i-halfX)*sin+d*cos);
      if(x<0||y<0||x>=w||y>=h)continue;
      offsets[i]=y*stride+x;
      if(i<left)left=i;
      right=i;
    }
    const top=Math.ceil(dy-spacing*count/2);
    const bottom=Math.ceil(dy+spacing*count/2);
    for(let j=top;j<bottom;j++){
      const z=Math.floor(count/2+(dy-j)/spacing);
      const index=Math.min(z,count-1);
      const layer=Math.floor(index/cols)*h*stride+(index%cols)*w;
      for(let i=left;i<=right;i++){
        const color=pixels[layer+offsets[i]];
        if(color)frame[j*width+i]=color;
      }
    }
  }
  const outlined=frame.slice();
  for(let i=width;i<frame.length-width;i++){
    if(frame[i]===0&&(frame[i-1]||frame[i+1]||frame[i-width]||frame[i+width])){
      outlined[i]=0xff232039;
    }
  }
  return {width,height,rgba:new Uint8ClampedArray(outlined.buffer)};
}

export function frames(spec){
  const cache=new Map();
  const render=turn=>{
    const angle=Math.round(turn*180/Math.PI)%360;
    if(!cache.has(angle)){
      const {width,height,rgba}=project(spec,angle*Math.PI/180);
      const frame=document.createElement('canvas');
      frame.width=width;
      frame.height=height;
      frame.getContext('2d').putImageData(new ImageData(rgba,width,height),0,0);
      if(cache.size>=90)cache.delete(cache.keys().next().value);
      cache.set(angle,frame);
    }
    return cache.get(angle);
  };
  render.width=spec.w;
  return render;
}

const abgr=hex=>{
  const n=parseInt(hex.slice(1,7),16);
  return (0xff000000|(n&0xff)<<16|n&0xff00|n>>16)>>>0;
};

export function voxels({w,h,count,squash,paint}){
  const pixels=new Uint32Array(w*h*count),inks=new Map();
  for(let z=0;z<count;z++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const color=paint(x-(w-1)/2,y-(h-1)/2,z,x,y);
    if(!color)continue;
    if(!inks.has(color))inks.set(color,abgr(color));
    pixels[z*w*h+y*w+x]=inks.get(color);
  }
  return frames({w,h,count,cols:1,squash,pixels});
}

const fail=(...i18n)=>Object.assign(new Error(i18n.join(' ')),{i18n});

async function loadImage(url,key){
  for(let attempt=0;attempt<3;attempt++){
    const image=new Image();
    if(attempt)url.searchParams.set('r',attempt);
    image.src=url.href;
    try{await image.decode();return image;}
    catch{await new Promise(done=>setTimeout(done,300*(attempt+1)));}
  }
  throw fail('noImage',key);
}

function buildSheet(key,spec,image,sx=0,sy=0,whole=false){
  const cols=spec.cols??spec.count,sw=spec.w*cols,sh=spec.h*Math.ceil(spec.count/cols);
  if((whole&&(image.width!==sw||image.height!==sh))||sx<0||sy<0||sx+sw>image.width||sy+sh>image.height){
    throw fail('badSize',key,image.width+'×'+image.height);
  }
  const sheet=document.createElement('canvas');
  const packed=Math.min(cols,Math.floor(1024/spec.w));
  if(!packed||spec.h*Math.ceil(spec.count/packed)>1024)throw fail('tooBig',key);
  sheet.width=packed*spec.w;
  sheet.height=Math.ceil(spec.count/packed)*spec.h;
  const ctx=sheet.getContext('2d');
  if(packed===cols)ctx.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
  else{
    for(let i=0;i<spec.count;i++){
      ctx.drawImage(image,sx+(i%cols)*spec.w,sy+Math.floor(i/cols)*spec.h,spec.w,spec.h,
        (i%packed)*spec.w,Math.floor(i/packed)*spec.h,spec.w,spec.h);
    }
  }
  spec.cols=packed;
  spec.pixels=new Uint32Array(ctx.getImageData(0,0,sheet.width,sheet.height).data.buffer);
  return frames(spec);
}

export async function loadSprites(){
  const atlas=globalThis.__SPRITES_ATLAS__;
  if(atlas){
    const image=await loadImage(new URL(atlas.src,document.baseURI),'sprites-atlas');
    return new Map(Object.entries(atlas.sprites).map(([key,spec])=>[key,buildSheet(key,spec,image,spec.x,spec.y)]));
  }
  const root=new URL('./',import.meta.url);
  const url=new URL('sprites.json?v=6',root);
  const res=await fetch(url.href);
  if(!res.ok)throw new Error('sprites.json (HTTP '+res.status+')');
  const manifest=await res.json();
  const sprites=new Map();
  await Promise.all(Object.entries(manifest).map(async ([key,spec])=>{
    const image=await loadImage(new URL(key+'.png?v=6',root),key);
    sprites.set(key,buildSheet(key,spec,image,0,0,true));
  }));
  return sprites;
}
