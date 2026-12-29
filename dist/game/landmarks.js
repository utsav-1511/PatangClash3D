import {randomStream} from './sky.js';

// The raised clock faces, arched cornices and roof cupola stay legible
// looking down from the high end of the flight envelope.
export function landmarks({box,cyl,rod},dome){
  const ivory=0xffddb0,ochre=0xc06a47,shadow=0x593950;
  const x=-69,z=-104;
  box(x,17,z,8.5,34,8.5,ochre);
  for(const side of [-1,1]){
    for(const sign of [-1,1])box(x+side*4,17,z+sign*4,.71,34,.71,ivory);
    for(let h=12;h<34;h+=7){
      box(x+side*1.48,h,z+4.27,1.65,4.7,.15,shadow);
      box(x+4.27,h,z+side*1.48,.15,4.7,1.65,shadow);
    }
  }
  for(const y of [20,27,34,43]){
    box(x,y,z,9.7,.69,9.7,ivory);box(x,y-.6,z,9.1,.47,9.1,shadow);
  }
  box(x,38.5,z,8.7,8.5,8.7,ochre);
  for(const side of [-1,1]){
    const face=(u,h,f)=>side<0?[x+u,38.5+h,z+f]:[x+f,38.5+h,z-u];
    rod(face(0,0,4.3),face(0,0,4.6),3.67,shadow,3.67,32);
    rod(face(0,0,4.6),face(0,0,4.7),3.11,0xffedb0,3.11,32);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const mark=r=>face(Math.cos(a)*r,Math.sin(a)*r,4.75);
      rod(mark(2.45),mark(2.88),.12,shadow);
    }
    rod(face(0,0,4.82),face(-1.75,1.05,4.82),.21,shadow);
    rod(face(0,0,4.83),face(.82,2.28,4.83),.16,shadow);
  }
  cyl(x,43,z,3.15,4,shadow);
  for(let i=0;i<8;i++)cyl(x+3.3*Math.sin(i*.785),43,z+3.3*Math.cos(i*.785),.38,4,ivory);
  dome(x,47,z,4.17);
  // Elevated municipal reservoir with an open lattice of braced pillars.
  const post=(i,y)=>[79+7*Math.cos(i*Math.PI/4),y,-143+7*Math.sin(i*Math.PI/4)];
  for(let i=0;i<8;i++){
    rod(post(i,0),post(i,33),.85,0x94706b);
    for(let h=4;h<33;h+=7){
      rod(post(i,h),post(i+1,h),.46,ivory);
      rod(post(i,h),post(i+1,h+7),.3,0x94706b);
    }
  }
  const band=(h,r,dy,col,top=r)=>cyl(79,h,-143,r,dy,col,top,32);
  band(32,7.8,5,0xa56753,12);band(37,12,8,0xdb986c);
  for(const h of [37,40,45])band(h,12.35,.65,ivory);
  band(45.6,12,2.6,0xb6735b,4);band(48.2,1.8,1.2,ivory);
  for(let i=0;i<16;i++){
    const a=Math.PI*i/8;
    cyl(79+12*Math.cos(a),45.5,-143+12*Math.sin(a),.11,1.4,shadow);
  }
}

// A single draw call for the outer blocks. Leave streets between rows and
// avoid shadow work on structures beyond the static shadow-map footprint.
export function outskirts(T){
  const rand=randomStream(404),blocks=[];
  for(let j=-23;j<=23;j++)for(let i=-23;i<=23;i++){
    const x=i*16+rand()*3,z=j*16+rand()*3;
    if(Math.abs(x)<107&&z>-144&&z<38)continue;
    const radius=Math.hypot(x,z);
    if(radius>372)continue;
    const h=6+rand()**2*30+(radius>215?10:0);
    blocks.push([x,h*.5,z,10+rand()*4,h,10+rand()*4]);
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),blocks.length);
  const m=new T.Matrix4(),col=new T.Color(),palette=[0xd28c76,0xf3b188,0x987d91,0xf3d0af,0xb97b63];
  blocks.forEach(([x,y,z,w,h,d],i)=>{
    mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));
    mesh.setColorAt(i,col.set(palette[Math.floor(rand()*palette.length)]));
  });
  mesh.computeBoundingSphere();
  return mesh;
}
