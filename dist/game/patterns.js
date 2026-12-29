// Draw the printed ink once. The unprinted areas reveal the coloured paper,
// bamboo and medallion underneath. These four maps are shared across slots.
export function prints(T){
  const ink='#fff2bd',gold='#ffd32d',indigo='#341952';
  function pattern(id){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const c=canvas.getContext('2d');
    c.translate(256,256);
    const path=(points,paint,width=0)=>{
      c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      if(width){c.strokeStyle=paint;c.lineWidth=width;c.stroke()}
      else{c.fillStyle=paint;c.fill()}
    };
    const diamond=(x,y,r,paint)=>path([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],paint);
    if(id===0){
      // Bandhani-inspired rows of lozenges and gold dots.
      for(let i=0;i<4;i++){
        for(let j=-2;j<=2;j++){
          const y=-167+Math.abs(j)*31;
          diamond(j*31,y,14,indigo);diamond(j*31,y,10,ink);diamond(j*31,y,5,gold);
          diamond(j*31,y+24,4,ink);
        }
        c.rotate(Math.PI/2);
      }
    }else if(id===1){
      c.rotate(-Math.PI/4);
      for(const x of [-136,-84,84,136]){
        c.fillStyle=indigo;c.fillRect(x-14,-200,28,400);
        c.fillStyle=ink;c.fillRect(x-9,-200,18,400);
        c.fillStyle=gold;c.fillRect(x-3,-200,6,400);
      }
    }else if(id===2){
      for(let i=0;i<24;i++){
        c.rotate(Math.PI/12);
        path([[-8,-68],[0,i%3?-131:-184],[8,-68]],i%2?gold:ink);
      }
    }else{
      for(let i=0;i<2;i++){
        for(const y of [87,134]){
          const pts=[[-150,y-85],[0,y],[150,y-85]];
          path(pts,indigo,27);path(pts,ink,17);path(pts,gold,7);
        }
        c.rotate(Math.PI);
      }
    }
    c.globalCompositeOperation='destination-out';
    c.beginPath();c.arc(0,0,64,0,Math.PI*2);c.fill();
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,alphaTest:.48,side:T.DoubleSide,fog:false,toneMapped:false});
  }
  const materials=Array.from({length:4},(_,i)=>pattern(i));
  const geo=new T.BufferGeometry();
  // Split at the spar to match the camber of the two sail panels.
  const pos=[],uv=[];
  for(const [x,y] of [[0,1],[1,0],[0,-1],[-1,0],[0,0]]){
    pos.push(x*1.32,.075+y*(y<0?1.42:1.33),.233-.18*Math.abs(x*1.32));
    uv.push(.5+.41*x,.5+.41*y);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);
  return id=>new T.Mesh(geo,materials[id%4]);
}
