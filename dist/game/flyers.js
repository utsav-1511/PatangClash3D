import {batch} from './builders.js';
import {terraces,grip} from './terraces.js';
import {clamp} from './flight.js';

const gold=0xffbf31,cream=0xffefd3,hair=0x211932,wood=0x88432d;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const {sin,cos,PI}=Math;

// Rigid pieces share one indexed mesh per terrace. Each joint owns a range
// of the original vertices so even the software renderer sees the same pose.
function rig(T){
  const parts=batch(T),bones=[];
  function bone(build){
    const first=parts.count*3;
    build();
    const matrix=new T.Matrix4();
    bones.push({first,end:parts.count*3,matrix});
    return matrix;
  }
  function finish(){
    const mesh=parts.mesh(),{position,normal}=mesh.geometry.attributes;
    mesh.castShadow=false;
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
    const p=position.array,n=normal.array,rest=p.slice(),norm=n.slice();
    function update(){
      for(const {first,end,matrix} of bones){
        const m=matrix.elements;
        for(let i=first;i<end;i+=3){
          const x=rest[i],y=rest[i+1],z=rest[i+2];
          const a=norm[i],b=norm[i+1],c=norm[i+2];
          for(let j=0;j<3;j++){
            p[i+j]=m[j]*x+m[4+j]*y+m[8+j]*z+m[12+j];
            n[i+j]=m[j]*a+m[4+j]*b+m[8+j]*c;
          }
        }
      }
      position.needsUpdate=normal.needsUpdate=true;
    }
    return {mesh,update};
  }
  return {parts,bone,finish};
}

export function flyer(T,id){
  const roof=terraces[id],{cloth,trim,footX,footZ,y}=roof;
  const {parts,bone,finish}=rig(T),{box,rod,cyl,tri,part}=parts;
  const skin=[0xbe6943,0x995039,0xd38457,0xb76640,0xa95839,0xca7248,0x86442f,0xc4764c][id];
  const pants=id%2?0x333351:cream;
  const sphere=new T.SphereGeometry(1,9,6);
  const ball=(x,y,z,w,h,d,color)=>part(sphere,x,y,z,w,h,d,color);
  const torso=bone(()=>{
    // Tapered kurta, embroidered waistcoat and a bandhani scarf.
    cyl(0,-.19,0,.226,.32,cloth,.188,10);
    cyl(0,-.157,0,.226,.02,gold,.224,10);
    cyl(0,.08,0,.19,.39,cloth,.233,10);
    cyl(0,.44,0,.23,.09,cloth,.124,10);
    cyl(0,.49,0,.091,.17,skin);
    cyl(0,.495,0,.15,.086,trim,.134);
    cyl(0,.52,0,.154,.014,gold);
    for(const k of [-1,1]){
      rod([0,.5,.15],[k*.172,.31,.144],.039,trim);
      rod([k*.16,.315,.143],[k*.08,.12,.172],.032,trim);
      box(k*.085,.366,-.196,.115,.23,.047,trim);
    }
    // Woven diamond on the back.
    for(const k of [-1,1]){
      rod([0,.39,.221],[k*.083,.292,.21],.011,gold);
      rod([0,.195,.205],[k*.083,.292,.21],.011,gold);
    }
    ball(0,.293,.223,.031,.037,.012,cream);
    for(let j=0;j<4;j++)ball(0,.42-j*.078,-.219,.014,.014,.013,gold);
  });
  const scarf=bone(()=>{
    box(0,-.22,0,.116,.47,.028,trim);
    for(const a of [.06,.33,.37,.445])box(0,-a,0,.119,.016,.033,gold);
    for(let j=-2;j<=2;j++)box(j*.024,-.472,0,.012,.052,.018,trim);
  });
  const head=bone(()=>{
    ball(0,.17,0,.187,.22,.176,skin);
    ball(0,.115,-.064,.145,.145,.13,skin);
    ball(0,.105,-.193,.029,.035,.037,skin);
    for(const k of [-1,1]){
      ball(k*.174,.13,.004,.039,.06,.032,skin);
      ball(k*.072,.155,-.16,.032,.025,.016,cream);
      ball(k*.072,.157,-.174,.016,.021,.009,hair);
      box(k*.077,.203,-.161,.071,.014,.017,hair);
    }
    rod([-.042,.053,-.18],[.042,.053,-.18],.008,0x68252a);
    ball(0,.284,.015,.216,.157,.207,hair);
    ball(0,.202,.103,.188,.165,.114,hair);
    for(let i=-2;i<=2;i++)ball(.072*i,.305+.018*cos(i),-.117,.079,.097,.081,hair);
    if([3,4,7].includes(id)){
      ball(0,.26,.24,.121,.126,.124,hair);
      cyl(0,.105,.238,.066,.117,trim,.083);
      ball(0,.03,.25,.073,.148,.071,hair);
    }else{
      cyl(0,.25,0,.214,.068,trim,.22,16);
      cyl(0,.283,0,.221,.013,gold,.221,16);
      ball(-.123,.27,.17,.059,.05,.049,trim);
      for(const k of [1,-1])rod([-.122,.27,.18],[-.14+k*.075,.13,.265],.039,trim,.016);
    }
  });
  const sides=[-1,1].map(k=>({
    k,
    thigh:bone(()=>cyl(0,0,0,.111,1,pants,.086,8)),
    shin:bone(()=>{cyl(0,0,0,.089,1,pants,.057,8);cyl(0,.84,0,.069,.099,pants)}),
    shoe:bone(()=>{
      ball(0,.072,-.04,.096,.071,.171,wood);
      box(0,.033,-.045,.17,.044,.268,0x442235);
      box(0,.122,-.104,.136,.025,.05,gold);
    }),
    upper:bone(()=>{
      cyl(0,0,0,.101,1,cloth,.071,9);
      ball(0,.05,0,.102,.27,.102,cloth);
      cyl(0,.71,0,.087,.13,trim,.084,9);
      cyl(0,.81,0,.086,.05,gold,.085,9);
    }),
    lower:bone(()=>{
      cyl(0,0,0,.07,1,skin,.044,9);
      cyl(0,0,0,.081,.31,cloth,.079,9);
      cyl(0,.28,0,.082,.088,trim,.082,9);
      cyl(0,.8,0,.056,.052,gold);
    }),
    hand:bone(()=>{
      ball(0,0,0,.069,.076,.082,skin);
      ball(-k*.048,.034,-.029,.036,.048,.042,skin);
    })
  }));
  const base=bone(()=>{
    for(const k of [-1,1]){
      box(.416*k,.045,0,.118,.086,.49,wood);
      for(const j of [-1,1])rod([.416*k,.055,j*.195],[.416*k,.478,0],.042,wood);
      box(.416*k,.47,0,.106,.106,.106,0xe7953c);
    }
    box(0,.11,.12,.92,.065,.07,wood);
  });
  const wheel=bone(()=>{
    const axle=(a,b,r,c)=>rod([a,0,0],[b,0,0],r,c,r,14);
    axle(-.61,.61,.034,wood);axle(-.265,.265,.17,trim);
    for(let i=-4;i<=4;i++)axle(i*.055,i*.055+.016,.174,i%2?cream:gold);
    for(const k of [-1,1]){
      axle(.253*k,.31*k,.244,wood);axle(.30*k,.325*k,.227,0xf0a443);
      axle(.31*k,.355*k,.064,wood);axle(.5*k,.63*k,.053,gold);
      for(let i=0;i<5;i++){
        const a=i*2*PI/5;
        rod([.329*k,0,0],[.329*k,.2*sin(a),.2*cos(a)],.017,wood);
      }
      axle(.329*k,.35*k,.045,gold);
    }
    rod([-.25,.17,0],[.25,.17,0],.009,cream);
  });
  const feed=bone(()=>cyl(0,0,0,.0045,1,cream,.0045,4));
  const between=bone(()=>cyl(0,0,0,.006,1,cream,.006,4));
  const clothStrips=Array.from({length:7},(_,i)=>bone(()=>{
    const h=.205-i*.018,h2=h-.018,c=i===1||i===6?gold:trim;
    const a=[0,h,0],b=[0,-h,0],d=[1,h2,0],e=[1,-h2,0];
    tri(a,b,d,c);tri(b,e,d,c);tri(a,d,b,c);tri(b,d,e,c);
  }));
  const {mesh,update}=finish(),V=T.Vector3;
  mesh.geometry.boundingSphere=new T.Sphere(new V(footX,y+1.32,footZ),4.9);
  const root=new T.Matrix4(),up=new V(0,1,0),q=new T.Quaternion(),rot=new T.Euler();
  const flagNormal=new V(),axis=new V(),scale=new V(),a=new V(),b=new V(),elbow=new V(),hand=new V();
  const crown=new V(),waist=new V(),guide=new V(),gripPoint=new V(),arm={},spool=new V(roof.reelX,y+.64,roof.reelZ);
  base.makeRotationY(-roof.heading).setPosition(roof.reelX,y,roof.reelZ);
  let spin=0;
  function segment(m,start,end,local=true,flag=false){
    axis.subVectors(end,start);
    const len=axis.length();
    if(flag){
      m.makeBasis(axis,up,flagNormal.set(-axis.z,0,axis.x).normalize()).setPosition(start);
    }else{
      q.setFromUnitVectors(up,axis.normalize());
      m.compose(start,q,scale.set(1,len,1));
    }
    if(local)m.premultiply(root);
  }
  function place(m,x,y,z,pitch=0,roll=0){
    m.makeRotationFromEuler(rot.set(pitch,0,roll)).setPosition(x,y,z).premultiply(root);
  }
  function animate(slot,s,t,dt,win=0,remaining=slot.down/60){
    grip(slot,s,gripPoint,arm);
    const {angle,elevation,steer,pull,tug,slack}=arm;
    const tying=remaining>0,loss=tying?smooth((remaining-1.28)*1.7):0;
    const toss=tying?smooth((1.05-remaining)*4)*(1-smooth((.78-remaining)*3)):0;
    const jump=.24*sin(PI*win),lean=steer*.68+clamp(s.trailX*.012,-.085,.085);
    root.makeRotationY(-angle).setPosition(footX,y+jump,footZ);
    const hip=.92-.115*pull-.036*tug-.12*loss+.013*sin(t*3+id);
    place(torso,lean*.48,hip,0,-.24*loss+.1*pull,-lean);
    place(scarf,-.105+lean,hip+.456,.17,-.26-.12*sin(6*t),.24+.2*sin(t*5));
    place(head,lean,hip+.562,-.11*loss,tying?-.38*loss+.36*toss:clamp(elevation*.74,.02,.99),-lean*.65);
    crown.set(0,.18,0).applyMatrix4(head);waist.set(0,.14,0).applyMatrix4(torso);
    for(const side of sides){
      const k=side.k;
      a.set(k*.112+lean*.4,hip-.014,0);
      elbow.set(k*.165+lean*.3,hip*.53,-.09-.15*pull+.09*k);
      b.set(k*.186,.112,k*.146);
      segment(side.thigh,a,elbow);segment(side.shin,elbow,b);
      place(side.shoe,b.x,0,b.z);
      a.set(k*.207+lean,hip+.398-.09*loss,-.067*loss);
      if(k>0)hand.set(arm.x,arm.y-jump,arm.z);
      else hand.set(-.16+lean-.13*pull,1.19-.15*tug+.18*slack,-.31+.16*tug);
      if(tying)hand.set(k*(.098+.14*loss),1.12-.32*loss+.61*toss+.043*sin(t*12+k),-.355+.25*loss-.145*toss);
      else if(k<0&&win)hand.lerp(b.set(-.34,1.93+.13*sin(win*9),-.18),smooth(win*5)*smooth((1-win)*5));
      // Two-link arm with the elbow tucked down and out from the ribs.
      axis.subVectors(hand,a);
      const reach=axis.length();axis.normalize();
      b.set(k*(.89+.42*pull),-1,.64);b.addScaledVector(axis,-b.dot(axis)).normalize();
      elbow.lerpVectors(a,hand,.5).addScaledVector(b,Math.sqrt(Math.max(.002,.31**2-reach**2/4)));
      segment(side.upper,a,elbow);segment(side.lower,elbow,hand);
      place(side.hand,hand.x,hand.y,hand.z);
      (k>0?gripPoint:guide).copy(hand).applyMatrix4(root);
    }
    segment(feed,spool,guide,false);segment(between,guide,gripPoint,false);
    spin+=dt*(tying?3:slack*34-pull*9);
    wheel.makeRotationX(spin).setPosition(0,.47,0).premultiply(base);
    const drift=clamp(s.wind/14,.55,1.35);
    a.set(roof.poleX,y+2.26,roof.poleZ);
    for(const [j,m] of clothStrips.entries()){
      const f=(j+1)/7,phase=t*(5+drift)+id-f*5;
      b.set(roof.poleX+.93*f,y+2.26+f*(.065*sin(phase)-.11/drift),roof.poleZ+f*(.145*cos(phase)+.17*sin(t*.9+id)));
      segment(m,a,b,false,true);a.copy(b);
    }
    update();
  }
  return {mesh,animate,gripPoint,guide,crown,waist};
}
