// Flatten static parts into indexed batches once. Both renderers consume these meshes.
export function batch(T){
  const positions=[],normals=[],colors=[],indices=[];
  const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),n=new T.Matrix3(),color=new T.Color();
  const cube=new T.BoxGeometry(), shapes=new Map();
  function part(shape,x,y,z,w,h,d,paint,rot,shade=1){
    const {position:p,normal:a}=shape.attributes;
    const base=positions.length/3;
    m.compose(v.set(x,y,z),rot||q.identity(),new T.Vector3(w,h,d));
    n.getNormalMatrix(m);
    color.set(paint);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(m);
      positions.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a,i).applyMatrix3(n).normalize();
      normals.push(v.x,v.y,v.z);
      const f=1-(1-shade)*(.5-p.getY(i));
      colors.push(color.r*f,color.g*f,color.b*f);
    }
    if(shape.index)for(const i of shape.index.array)indices.push(i+base);
    else for(let i=0;i<p.count;i++)indices.push(base+i);
  }
  function box(x,y,z,w,h,d,c,ry=0,shade=1){
    part(cube,x,y,z,w,h,d,c,q.setFromAxisAngle(up,ry),shade);
  }
  function rod(a,b,r,c,top=r,sides=8){
    const key=sides+':'+(top/r).toFixed(3);
    if(!shapes.has(key))shapes.set(key,new T.CylinderGeometry(top/r,1,1,sides));
    const axis=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a));
    const length=axis.length();
    part(shapes.get(key),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r,c,q.setFromUnitVectors(up,axis.normalize()));
  }
  function cyl(x,y,z,r,h,c,rt=r,sides=12){rod([x,y,z],[x,y+h,z],r,c,rt,sides)}
  function tri(a,b,d,c){
    const off=positions.length/3;
    const normal=new T.Triangle(new T.Vector3(...a),new T.Vector3(...b),new T.Vector3(...d)).getNormal(v);
    color.set(c);
    for(const pt of [a,b,d]){
      positions.push(...pt);normals.push(normal.x,normal.y,normal.z);colors.push(color.r,color.g,color.b);
    }
    indices.push(off,off+1,off+2);
    return off;
  }
  function mesh(material=new T.MeshLambertMaterial({vertexColors:true})){
    const g=new T.BufferGeometry();
    for(const [key,values] of Object.entries({position:positions,normal:normals,color:colors})){
      g.setAttribute(key,new T.Float32BufferAttribute(values,3));
    }
    g.setIndex(indices);
    const o=new T.Mesh(g,material);
    o.castShadow=o.receiveShadow=true;
    return o;
  }
  return {part,box,cyl,rod,tri,mesh,get count(){return positions.length/3}};
}
