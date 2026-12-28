import {batch} from './builders.js';
import {ANCHOR} from './flight.js';
const gold=0xffc01d,cream=0xfff3bb,red=0xff1658,blue=0x29205c;
function sail(T){
  const {tri,rod,mesh}=batch(T);
  // Two cambered paper halves. All the inlays share the same bent surface.
  const point=(x,y,d=0)=>[x,y,.225-.18*Math.abs(x)+d];
  function face(a,b,c,col,offset=0){
    tri(point(...a,offset),point(...b,offset),point(...c,offset),col);
  }
  const top=[0,1.72],base=[0,-1.68],ctr=[0,.075];
  for(const k of [-1,1]){
    const wing=[k*1.63,.075];
    const shrink=([x,y],s)=>[x*s,.075+(y-.075)*s];
    function panel(f,h,c1,c2,d){
      const a=shrink(top,f),b=shrink(wing,f),c=shrink(base,f);
      const u=shrink(top,h),v=shrink(wing,h),w=shrink(base,h);
      face(a,b,v,c1,d);face(v,u,a,c1,d);face(b,c,w,c2,d);face(w,v,b,c2,d);
    }
    panel(1,.976,blue,blue,0);
    panel(.976,.939,cream,cream,0);
    panel(.939,.85,k===1?0xff8717:gold,0xff3871,0);
    panel(.85,.815,blue,blue,0);
    panel(.815,.635,k===1?0xff2462:0xff4e31,k===1?0x0ad7d1:0x08aecc,0);
    panel(.635,.606,cream,cream,0);
    panel(.606,0,k===1?0xfc124f:0xff3048,k===1?0x472481:blue,0);
    // Contrasting wing tips and sweeping chevrons.
    face(shrink(wing,.985),[k*1.22,.46],[k*1.22,-.34],blue,.004);
    face([k*1.56,.075],[k*1.31,.325],[k*1.31,-.175],gold,.007);
    face([0,-1.63],[k*.39,-1.22],[0,-.84],0xeb165a,.006);
    face([0,1.66],[k*.24,1.412],[0,1.16],blue,.006);
    for(let j=0;j<10;j++){
      const a=Math.PI*j/10,b=a+Math.PI/10;
      const polar=(t,r)=>[k*Math.sin(t)*r,.075+Math.cos(t)*r];
      const u=polar(a,.335),v=polar(b,.335);
      face(u,v,polar((a+b)*.5,j%2?.442:.54),gold,.012);
      face(ctr,u,v,cream,.012);
      face(ctr,polar(a,.26),polar(b,.26),gold,.016);
      face(ctr,polar(a,.19),polar(b,.19),0xff5b21,.019);
    }
    const tip=[k*.29,-1.7];
    face([0,-1.38],tip,[0,-1.8],k===1?0xf53144:gold,.02);
  }
  rod(point(0,-1.74,.036),point(0,1.72,.036),.012,0x792942);
  const bow=x=>point(x,.075+.51*(1-x*x/2.657),.035);
  for(let i=0;i<24;i++)rod(bow((i-12)*1.63/12),bow((i-11)*1.63/12),.0125,0x62213f);
  for(const y of [.585,-.72]){
    rod(point(0,y,.045),[0,-.26,.64],.007,cream);
    rod(point(0,y-.029,.036),point(0,y+.029,.036),.024,cream);
  }
  const obj=mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}));
  obj.castShadow=false;
  return obj;
}
function streamer(T){
  const N=52,pos=new T.BufferAttribute(new Float32Array(6*(N+1)),3);
  const indices=[],colors=[];
  for(let i=0;i<=N;i++){
    const col=new T.Color(i%13===1||i%13===2?gold:0xff2151);
    colors.push(col.r,col.g,col.b,col.r*.66,col.g*.55,col.b*.66);
    if(i<N){const a=2*i;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
  const strip=new T.Mesh(geo,mat);
  strip.frustumCulled=false;
  const bows=[];
  for(let i=0;i<4;i++){
    const b=batch(T);
    for(const k of [-1,1]){
      b.tri([0,0,0],[.19*k,.132,.04],[.20*k,-.103,-.04],k>0?0xff961f:0xffce24);
      b.tri([0,0,0],[.19*k,.132,.04],[.125*k,.012,.06],cream);
    }
    const bow=b.mesh(mat);bow.castShadow=false;
    strip.add(bow);bows.push(bow);
  }
  function animate(s){
    for(let i=0;i<=N;i++){
      const a=i/N, phase=a*10-s.t*4.6;
      const x=a*(1.38-.128*s.vx)+(.25*Math.sin(phase)+.09*Math.sin(a*16-6*s.t))*Math.min(1,a*5);
      const y=-a*(2.02+s.vy*.065)+a*.22*Math.sin(phase+2);
      const z=.52*a+a*.28*Math.cos(phase*.8);
      const w=(.046+.018*Math.sin(phase*2))*(1-.53*a);
      pos.setXYZ(i*2,x-w,y-w*.62,z-.018);pos.setXYZ(i*2+1,x+w,y+w*.62,z+.018);
      if(i%13===10){
        const bow=bows[(i-10)/13];
        bow.position.set(x,y,z);bow.rotation.z=.4+.56*Math.sin(phase);
        bow.rotation.y=.58*Math.sin(phase+1);bow.scale.setScalar(1-.42*a);
      }
    }
    pos.needsUpdate=true;
  }
  return {strip,animate};
}
export function makePatang(T){
  const kite=sail(T),tail=streamer(T);
  kite.add(tail.strip);
  tail.strip.position.set(0,-1.73,.24);
  const bridle=new T.Vector3();
  function update(s){
    const t=s.t;
    kite.position.set(s.x+.21*Math.sin(t*1.31),s.y+.146*Math.sin(t*1.95),s.z+.09*Math.sin(t*1.3));
    kite.rotation.set(.16+s.pitch+.034*Math.sin(t*2.51),-.14-.38*s.bank+.105*Math.sin(t*1.7),-.145+s.bank+.105*Math.sin(t*1.18),'ZXY');
    tail.strip.rotation.set(-kite.rotation.x,-kite.rotation.y,-kite.rotation.z,'YXZ');
    tail.animate(s);
    kite.updateMatrixWorld();
    bridle.set(0,-.26,.64).applyMatrix4(kite.matrixWorld);
  }
  return {kite,update,bridle};
}
export function tetherNodes(start,end,tension,time){
  const length=start.distanceTo(end);
  const bend=(1-tension)*Math.min(1.32,length*.105);
  const nodes=[];
  for(let i=0;i<=6;i++){
    const a=i/6, k=a*(1-a)*4;
    const v=start.clone().lerp(end,a);
    // Reserve clearance for the parapet near the reel. Extra slack
    // bows into the wind when there's too little vertical clearance.
    const down=Math.min(bend,Math.max(0,(end.y-start.y)*.30));
    v.y-=down*k;
    v.x+=k*(bend-down)*.72;
    v.z+=k*bend*(.4+.16*Math.sin(time*3+a*5));
    v.x+=k*bend*.22*Math.cos(time*3+a*5);
    nodes.push(v);
  }
  return nodes;
}
// Project the 3D polyline in a transparent pass to keep the thread legible
// at every camera distance, including browsers that only support 1px GL lines.
export function makeThread(T){
  const canvas=document.createElement('canvas');
  canvas.style.pointerEvents='none';canvas.setAttribute('aria-hidden','true');
  document.querySelector('#arena').after(canvas);
  const ctx=canvas.getContext('2d'),anchor=new T.Vector3(...ANCHOR);
  return (camera,bridle,s,mode)=>{
    const d=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.floor(innerWidth*d)||canvas.height!==Math.floor(innerHeight*d)){
      canvas.width=innerWidth*d;canvas.height=innerHeight*d;
    }
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
    const nodes=tetherNodes(anchor,bridle,s.tension,s.t);
    ctx.beginPath();
    let connected=false;
    for(const v of nodes){
      v.applyMatrix4(camera.matrixWorldInverse);
      if(v.z>-.05){connected=false;continue}
      v.applyMatrix4(camera.projectionMatrix);
      const x=(1+v.x)*innerWidth*.5,y=(1-v.y)*innerHeight*.5;
      if(connected)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      connected=true;
    }
    ctx.lineJoin='round';
    const active=mode!=='free',glow=mode==='pull'?'#ff0d25':'#359dff';
    ctx.shadowColor=glow;ctx.shadowBlur=active?14*d:0;
    ctx.lineWidth=active?5:2.6;ctx.strokeStyle=active?glow:'#5a2b4ca6';ctx.stroke();
    if(active)ctx.stroke();
    ctx.shadowBlur=0;ctx.lineWidth=active?2.25:1.4;
    ctx.strokeStyle=mode==='pull'?'#ff645c':mode==='slack'?'#e4ffff':'#fff6ca';ctx.stroke();
  };
}
