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

async function loadImage(url,key){
  for(let attempt=0;attempt<3;attempt++){
    const image=new Image();
    if(attempt)url.searchParams.set('r',attempt);
    image.src=url.href;
    try{await image.decode();return image;}
    catch{await new Promise(done=>setTimeout(done,300*(attempt+1)));}
  }
  throw new Error('No se pudo abrir '+key+'.png');
}

export async function loadSprites(){
  const root=new URL('./',import.meta.url);
  const url=new URL('sprites.json?v=3',root);
  const res=await fetch(url.href);
  if(!res.ok)throw new Error('sprites.json (HTTP '+res.status+')');
  const manifest=await res.json();
  const sprites=new Map();
  await Promise.all(Object.entries(manifest).map(async ([key,spec])=>{
    const cols=spec.cols??spec.count, rows=Math.ceil(spec.count/cols);
    const image=await loadImage(new URL(key+'.png?v=3',root),key);
    if(image.width!==spec.w*cols||image.height!==spec.h*rows){
      throw new Error('Dimensiones incorrectas en '+key+'.png ('+image.width+'×'+image.height+')');
    }
    const sheet=document.createElement('canvas');
    const packed=Math.min(cols,Math.floor(1024/spec.w));
    if(!packed||spec.h*Math.ceil(spec.count/packed)>1024)throw new Error('Figura demasiado grande: '+key);
    sheet.width=packed*spec.w;
    sheet.height=Math.ceil(spec.count/packed)*spec.h;
    const ctx=sheet.getContext('2d');
    if(packed===cols)ctx.drawImage(image,0,0);
    else{
      for(let i=0;i<spec.count;i++){
        ctx.drawImage(image,(i%cols)*spec.w,Math.floor(i/cols)*spec.h,spec.w,spec.h,
          (i%packed)*spec.w,Math.floor(i/packed)*spec.h,spec.w,spec.h);
      }
    }
    spec.cols=packed;
    spec.pixels=new Uint32Array(ctx.getImageData(0,0,sheet.width,sheet.height).data.buffer);
    const frames=new Map();
    const render=turn=>{
      const angle=Math.round(turn*180/Math.PI)%360;
      if(!frames.has(angle)){
        const {width,height,rgba}=project(spec,angle*Math.PI/180);
        const frame=document.createElement('canvas');
        frame.width=width;
        frame.height=height;
        frame.getContext('2d').putImageData(new ImageData(rgba,width,height),0,0);
        if(frames.size>=90)frames.delete(frames.keys().next().value);
        frames.set(angle,frame);
      }
      return frames.get(angle);
    };
    render.width=spec.w;
    sprites.set(key,render);
  }));
  return sprites;
}
