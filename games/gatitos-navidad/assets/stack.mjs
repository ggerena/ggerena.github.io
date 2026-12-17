export function project({w,h,count,squash,pixels}, turn) {
  const cos=Math.cos(turn), sin=Math.sin(turn);
  const spacing=Math.sqrt(1-squash*squash);
  const halfX=Math.ceil((Math.abs(cos)*w+Math.abs(sin)*h)/2)+1;
  const depth=Math.ceil((Math.abs(sin)*w+Math.abs(cos)*h)/2);
  const halfY=Math.ceil(depth*squash+count*spacing/2)+1;
  const width=2*halfX+1, height=2*halfY+1;
  const frame=new Uint32Array(width*height);
  const stride=w*count;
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
      const layer=Math.min(z,count-1)*w;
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

export async function loadSprites(){
  const root=new URL('./',import.meta.url);
  const manifest=await (await fetch(new URL('sprites.json',root))).json();
  const sprites=new Map();
  await Promise.all(Object.entries(manifest).map(async ([key,spec])=>{
    const image=new Image();
    image.src=new URL(key+'.png',root);
    await image.decode();
    if(image.width%spec.count||image.width/spec.count!==spec.w||image.height!==spec.h){
      throw new Error('Tira inválida '+key);
    }
    const sheet=document.createElement('canvas');
    sheet.width=image.width;
    sheet.height=image.height;
    const ctx=sheet.getContext('2d');
    ctx.drawImage(image,0,0);
    spec.pixels=new Uint32Array(ctx.getImageData(0,0,image.width,image.height).data.buffer);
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
