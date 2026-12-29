// Software rasterizer for browsers with disabled WebGL. It uses the same
// indexed Three.js geometry, camera matrices, sky, lights and flight state.
const clamp=x=>Math.min(1,Math.max(0,x));
const rgb=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r;
const gamma=new Uint8Array(4097);
for(let i=0;i<=4096;i++)gamma[i]=Math.round(255*(i<13?12.92*i/4096:1.055*(i/4096)**(1/2.4)-.055));
const srgb=x=>gamma[Math.floor(clamp(x)*4096)];

function project(out,p,m,W,H,ortho){
  const a=m.elements;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    const w=ortho?1:1/(a[3]*x+a[7]*y+a[11]*z+a[15]);
    out[i]=(1+(a[0]*x+a[4]*y+a[8]*z+a[12])*w)*W*.5;
    out[i+1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])*w)*H*.5;
    out[i+2]=ortho?1-(a[2]*x+a[6]*y+a[10]*z+a[14]):w;
  }
}
const SIZE=1024;
function raster(buf,xy,idx,palette,shade,shadows,uv,twosided){
  const {w,h,depth,pixels}=buf;
  for(let f=0;f<idx.length;f+=3){
    const i=idx[f]*3,j=idx[f+1]*3,k=idx[f+2]*3;
    const ax=xy[i],ay=xy[i+1],az=xy[i+2],bx=xy[j],by=xy[j+1],bz=xy[j+2],cx=xy[k],cy=xy[k+1],cz=xy[k+2];
    if(az<=0||bz<=0||cz<=0)continue;
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-uy*vx;
    if(Math.abs(area)<.001||(!twosided&&area>=0))continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    if(x1<x0)continue;
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(y1<y0)continue;
    const du=vy/area,dv=-uy/area,eu=-vx/area,ev=ux/area;
    const col=palette?.[f/3],dark=shade?.[f/3];
    const inv=1/area;
    for(let y=y0;y<=y1;y++){
      let u=((x0+.5-ax)*vy-(y+.5-ay)*vx)*inv;
      let v=((y+.5-ay)*ux-(x0+.5-ax)*uy)*inv;
      let q=y*w+x0;
      for(let x=x0;x<=x1;x++,q++,u+=du,v+=dv){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const a=(1-u-v)*az,b=u*bz,c=v*cz,z=a+b+c;
        if(depth[q]>z||z>buf.maxDepth)continue;
        depth[q]=z;
        if(!pixels)continue;
        let lit=col;
        if(shadows&&dark!==col){
          const sx=(uv[i]*a+uv[j]*b+uv[k]*c)/z|0,sy=(uv[i+1]*a+uv[j+1]*b+uv[k+1]*c)/z|0;
          if(sx>=0&&sx<SIZE&&sy>=0&&sy<SIZE&&shadows[sy*SIZE+sx]>(uv[i+2]*a+uv[j+2]*b+uv[k+2]*c)/z+.0026)lit=dark;
        }
        pixels[q]=lit;
      }
    }
  }
}
function bake(o,light,hemi,fog,T){
  const {position,normal,color}=o.geometry.attributes,idx=o.geometry.index.array;
  const direct=new Uint32Array(idx.length/3),shade=new Uint32Array(direct.length);
  const sun=light.position.clone().sub(light.target.position).normalize();
  const mist=new T.Color(fog.color).convertLinearToSRGB();
  const n=new T.Vector3(),h=new T.Color();
  const c=color.array,p=position.array;
  for(let f=0;f<idx.length;f+=3){
    if(normal)n.fromBufferAttribute(normal,idx[f]);
    const a=idx[f]*3,b=idx[f+1]*3,d=idx[f+2]*3;
    const r=(c[a]+c[b]+c[d])/3,g=(c[a+1]+c[b+1]+c[d+1])/3,bl=(c[a+2]+c[b+2]+c[d+2])/3;
    if(o.material.isMeshBasicMaterial){
      direct[f/3]=rgb(srgb(r),srgb(g),srgb(bl));continue;
    }
    h.copy(hemi.groundColor).lerp(hemi.color,n.y*.5+.5).multiplyScalar(hemi.intensity/Math.PI);
    const lum=Math.max(0,n.dot(sun))*light.intensity/Math.PI;
    const far=1-Math.exp(-Math.pow((11.5-(p[a+2]+p[b+2]+p[d+2])/3)*fog.density,2));
    const tone=(x,chan)=>Math.round(srgb(x)*(1-far)+mist[chan]*255*far);
    const paint=L=>rgb(tone(r*(h.r+L*light.color.r),'r'),tone(g*(h.g+L*light.color.g),'g'),tone(bl*(h.b+L*light.color.b),'b'));
    direct[f/3]=paint(lum);shade[f/3]=paint(0);
  }
  return {direct,shade,idx,xy:new Float32Array(p.length),p};
}
export function software(T,canvas,city,kite,light,hemi,fog,flyers){
  const ctx=canvas.getContext('2d',{alpha:false}),cache=new T.Matrix4(),m=new T.Matrix4();
  const world=bake(city,light,hemi,fog,T);
  const moving=[];
  for(const sail of [...kite.children,...flyers.children]){
    sail.traverse(o=>{if(o.isMesh)moving.push({sail,o,...bake(o,light,hemi,fog,T)})});
  }
  const cam=light.shadow.camera;
  cam.position.copy(light.position);cam.lookAt(light.target.position);cam.updateMatrixWorld();
  const uv=new Float32Array(world.p.length),shadows=new Float32Array(SIZE*SIZE);
  project(uv,world.p,m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),SIZE,SIZE,true);
  raster({w:SIZE,h:SIZE,depth:shadows},uv,world.idx,null,null,null,null,true);
  let buf,sky,background,staticDepth,output,dirty=true;
  return {
    setSky(image){
      ctx.drawImage(image,0,0);
      sky=new Uint32Array(ctx.getImageData(0,0,image.width,image.height).data.buffer);
      dirty=true;
    },
    resize(image){
      const w=canvas.width=image.width,h=canvas.height=image.height;
      this.setSky(image);
      output=ctx.createImageData(w,h);
      background=new Uint32Array(w*h);staticDepth=new Float32Array(w*h);
      buf={w,h,pixels:new Uint32Array(output.data.buffer),depth:new Float32Array(w*h)};
      dirty=true;
    },
    draw(camera){
      const {w,h,pixels,depth}=buf;
      buf.maxDepth=1/camera.near;
      m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(dirty||!m.equals(cache)){
        cache.copy(m);dirty=false;
        const offset=Math.min(h-1,Math.max(0,Math.round(h*.5*camera.projectionMatrix.elements[5]*(Math.tan(camera.rotation.x)+.082))));
        if(offset){
          // Stretch the upper sky to the new horizon without a hard seam.
          const span=Math.floor(.23*h);
          for(let y=0;y<Math.min(h,offset+span);y++){
            const row=Math.floor(y*span/(span+offset))*w;
            pixels.set(sky.subarray(row,row+w),y*w);
          }
          if(offset+span<h)pixels.set(sky.subarray(span*w,w*(h-offset)),(offset+span)*w);
        }else pixels.set(sky);
        depth.fill(0);
        project(world.xy,world.p,m,w,h,false);
        raster(buf,world.xy,world.idx,world.direct,world.shade,shadows,uv,false);
        background.set(pixels);staticDepth.set(depth);
      }else{pixels.set(background);depth.set(staticDepth)}
      for(const {sail,o,p,xy,idx,direct} of moving){
        if(!sail.visible)continue;
        project(xy,p,m.multiplyMatrices(cache,o.matrixWorld),w,h,false);
        raster(buf,xy,idx,direct,null,null,null,true);
      }
      ctx.putImageData(output,0,0);
    }
  };
}
