import {landmarks} from './landmarks.js';
import {batch} from './builders.js';
import {randomStream} from './sky.js';
import {terraces} from './terraces.js';
export function city(T){
  const random=randomStream(381), pick=a=>a[Math.floor(a.length*random())];
  const plaster=[0xd56b46,0xffb048,0xffe4bf,0x83c6db,0x69b7cd,0xffce81,0xffefda,0xf28e69,0xf7b994];
  const cream=0xffe5bd,iron=0x43374b,wood=0x91462d;
  const parts=batch(T),{box,cyl,rod,part,tri,mesh}=parts;
  const flagTips=[];
  const foliage=new T.DodecahedronGeometry(1);
  const stone=0xdc8358;
  function tree(x,y,z,s){
    cyl(x,y-3*s,z,.16*s,3.3*s,wood,.08*s,6);
    for(let i=0;i<7;i++)part(foliage,x+(random()-.5)*s*1.85,y+random()*s,z+(random()-.5)*s*1.6,s,s*1.1,s,pick([0x366558,0x729040,0x497247,0x93a340,0x438174]),null,.62);
  }
  function pot(x,y,z,s){
    cyl(x,y,z,.18*s,.53*s,0xbc4d2d,.32*s);
    cyl(x,y+.45*s,z,.35*s,.12*s,0xff8a44);
    for(let i=0;i<12;i++){
      const k=i*2.4,l=(.15+random()*.44)*s;
      rod([x,y+.53*s,z],[x+Math.cos(k)*l,y+s*(.85+.6*random()),z+Math.sin(k)*l],s*.112,pick([0x2c8052,0x69ae58,0x9cae39]),0,5);
    }
  }
  function tank(x,y,z,s=1,paint=0x32324a){
    const col=(dy,r,h,c=paint,rt=r)=>cyl(x,y+dy*s,z,r*s,h*s,c,rt*s,16);
    for(const a of [-.65,.65])for(const b of [-.65,.65])box(x+a*s,y+.46*s,z+b*s,.16*s,.92*s,.16*s,iron);
    box(x,y+.93*s,z,2.24*s,.15*s,2.24*s,0x765a50);
    col(1,.86,.17,paint,.98);col(1.17,.98,1.7);col(2.87,.98,.25,paint,.62);col(3.12,.48,.14);
    for(let i=0;i<5;i++)col(1.26+i*.36,1.025,.098);
    const pipe=0xbab1a0;
    rod([x+.85*s,y+1.3*s,z],[x+1.26*s,y+1.3*s,z],.069*s,pipe);
    cyl(x+1.26*s,y,z,.069*s,1.33*s,pipe);
  }
  function antenna(x,y,z){
    cyl(x,y,z,.035,3.75,iron);
    rod([x-1.1,y+3.6,z],[x+1.1,y+3.6,z],.026,iron);
    for(let i=-2;i<=2;i++)rod([x+i*.43-.15,y+3.44,z-.3],[x+i*.43+.15,y+3.76,z+.3],.019,iron);
  }
  function garland(a,b,dip,count,flags=true){
    function point(t){return a.map((v,i)=>v+(b[i]-v)*t-(i===1?4*dip*t*(1-t):0))}
    for(let j=0;j<count;j++){
      const t=j/count;
      rod(point(t),point(t+1/count),.014,iron,.014,4);
      if(!flags)continue;
      const A=point(t+.04/count),B=point(t+.92/count),C=point(t+.58/count);
      C[1]-=.38+random()*.17;C[0]+=.11;C[2]+=.09;
      const col=[0xf42e51,0xffbb00,0x10c8c7,0xfe6932,0xffefc6,0xe52f83][j%6];
      flagTips.push(tri(A,C,B,col)+1,tri(B,C,A,col)+1);
    }
  }
  function terrace(x,y,z,w,d,c,rail=.74){
    box(x,y/2,z,w,y,d,c,0,.48);
    box(x,y-.14,z,w+.28,.23,d+.28,cream);
    box(x,y+.012,z,w,.045,d,0xeaa271);
    for(const k of [-1,1]){
      const X=x+k*(w/2-.1),Z=z+k*(d/2-.1);
      box(X,y+rail/2,z,.2,rail,d,c);box(x,y+rail/2,Z,w,rail,.2,c);
      box(X,y+rail,z,.27,.09,d+.04,cream);box(x,y+rail,Z,w+.04,.09,.28,cream);
    }
  }
  function home(x,y,z,w,d,c,detail){
    if(!detail){box(x,y/2,z,w,y,d,c);box(x,y,z,w+.3,.38,d+.3,cream);return}
    terrace(x,y,z,w,d,c);
    const dark=pick([0x284759,0x543b49,0x366071]),front=z+d/2;
    const cols=Math.floor(w/2.55);
    for(let floor=y-2;floor>Math.max(y-10,2);floor-=3.38){
      for(let j=0;j<cols;j++){
        const X=x-w/2+(j+.5)*w/cols;
        box(X,floor,front+.05,1.44,1.99,.13,cream);
        box(X,floor,front+.127,1.21,1.79,.06,random()>.88?0xffb34d:dark);
        box(X,floor,front+.17,.07,1.81,.06,wood);
        box(X,floor+.43,front+.17,1.24,.06,.08,wood);
        box(X,floor+1.04,front+.24,1.78,.13,.68,c);
      }
      for(const k of [-1,1])for(let j=-1;j<=1;j++){
        box(x+k*w/2,floor,z+j*d*.29,.12,1.6,1.25,dark);
        box(x+k*w/2,floor+.92,z+j*d*.29,.8,.12,1.55,cream);
      }
      if(random()<.54){
        box(x,floor-1.14,front+.42,w*.87,.19,1.13,cream);
        box(x,floor-.34,front+.92,w*.87,.08,.08,iron);
        for(let j=-w*.42;j<w*.43;j+=.47)box(x+j,floor-.72,front+.92,.05,.78,.05,iron);
      }
    }
    // Wall AC, grille and the short drain below the balcony.
    if(random()<.7){
      const u=x+w*.31;
      box(u,y-3.12,front+.36,1.3,.72,.6,0xffebc6);
      rod([u-.24,y-3.12,front+.66],[u-.24,y-3.12,front+.72],.29,iron,.29,10);
      for(let i=-1;i<=1;i++)box(u+.34,y-3.12+i*.13,front+.68,.37,.05,.04,iron);
    }
    box(x+w*.43,y*.5,front+.14,.14,y,.14,0x986555);
    const room=random()<.74,X=x-w*.22,Z=z-d*.16;
    if(room){
      const wall=pick(plaster);
      box(X,y+1.38,Z,w*.39,2.76,d*.46,wall,0,.64);
      box(X,y+2.78,Z,w*.42,.18,d*.49,cream);
      box(X,y+1.13,Z+d*.23,1.27,2.26,.08,dark);
      box(X,y+2.33,Z+d*.23,1.67,.13,.75,wall);
    }
    if(random()<.53)tank(x+w*.23,y,z-.4,.75+random()*.36,random()<.23?0xefdbbd:0x363244);
    else if(random()<.66)antenna(X,room?y+2.8:y,Z);
    if(random()<.47){
      for(const k of [-1,1])cyl(x+k*w*.41,y,z+d*.32,.038,2.55,wood);
      const clothes=random()<.5;
      garland([x-w*.41,y+2.47,z+d*.32],[x+w*.41,y+2.47,z+d*.32],.53,12,!clothes);
      if(clothes)for(let i=-2;i<=2;i++){
        const h=y+1.94+.53*(i/.41/6)**2;
        const paint=pick([0xff3863,0x376485,0xffefcf,0xffbf22,0x08abab]);
        box(x+i*w/6,h-.55,z+d*.32,.91,1.14,.04,paint);
        box(x+i*w/6,h-.22,z+d*.32,1.36,.44,.045,paint);
      }
    }
  }
  function dome(x,y,z,r){
    const profile=[[1,0],[1,.15],[.88,.24],[1.01,.54],[1.01,.76],[.89,1.07],[.61,1.36],[.21,1.58],[.04,1.78]];
    for(let i=1;i<profile.length;i++){
      const [a,b]=profile[i-1],[u,v]=profile[i];
      cyl(x,y+b*r,z,a*r,(v-b)*r,i===1?cream:stone,u*r,16);
    }
    cyl(x,y+r*1.73,z,r*.12,r*.56,0xffb23f,.01);
  }
  function tower(x,y,z,r){
    cyl(x,0,z,r*.87,y,stone,r*.77,8);
    for(let i=0;i<3;i++)cyl(x,y-i*5,z,r*1.11,.45,cream,r*1.12,8);
    for(let j=0;j<8;j++)cyl(x+Math.cos(j*.785)*r*.72,y,z+Math.sin(j*.785)*r*.72,r*.105,r*1.46,stone);
    dome(x,y+1.45*r,z,r);
  }
  function palace(x,y,z,s){
    box(x,y/2,z,s*18,y,9*s,stone);
    box(x,y,z,18.5*s,.48,9.3*s,cream);
    for(let i=-6;i<=6;i++){
      box(x+i*s*1.23,y-1.95*s,z+4.51*s,.69*s,2.5*s,.13,iron);
      box(x+i*s*1.23,y+.56*s,z+4.38*s,.72*s,.93*s,.35,stone);
    }
    for(const k of [-1,1]){
      tower(x+k*s*8.55,y+4*s,z+4*s,1.18*s);
      tower(x+k*s*5.25,y+1.2*s,z,1.6*s);
    }
    cyl(x,y,z,3*s,2*s,stone);
    dome(x,y+s*2,z,s*3.55);
  }
  box(0,-.3,-80,820,.5,820,0x795763);
  for(let row=0;row<10;row++){
    const z=-23-row*13;
    // A central lane and a cross street every third block.
    const span=7;
    for(let col=-span;col<span;col++){
      const x=(col+.5)*14+random()*1.3;
      const floors=row===0?2+Math.floor(random()*3):
        (random()<.52?2+Math.floor(random()*3):5+Math.floor(random()*4));
      const y=floors*3.12;
      const detail=row<3&&Math.abs(x)<47;
      const depth=8.3+random()*1.8;
      const w=9.4+random()*1.9;
      const center=z+random()*1.2;
      home(x,y,center,w,depth,pick(plaster),detail);
      if(!detail&&random()<.56){
        cyl(x+2,y,center,1.14,2.7,iron,1.14,8);
        box(x-2,y+1,center,3.8,2.2,3.3,pick(plaster));
      }
      if(detail&&random()<.45)tree(x+5.35,y-2,z+3,2.15);
    }
  }
  landmarks(parts,dome);
  palace(-32,23,-65,1.45);
  palace(54,20,-85,1.12);
  tower(21,23,-60,1.56);
  tower(-7,23,-108,1.7);
  // Leave alleys between the eight launch buildings and the existing city.
  for(const k of [-1,1]){
    for(let j=0;j<4;j++)home(k*(25.2+11.6*j),11+random()*5,-9.4,10.3,10,pick(plaster),true);
    for(let j=0;j<4;j++)home(k*(25.2+11.6*j),9+random()*7,3.2,10.3,10,pick(plaster),j<2);
    // Detailed side elevations facing the east and west launch terraces.
    for(let j=0;j<4;j++){
      const x=k*(26+11.6*j),z=14.2,h=[17,22,14,21][j];
      terrace(x,h,z,10,9,pick(plaster));
      const front=x-5*k;
      for(let floor=h-2;floor>h-9;floor-=3.2){
        for(const dz of [-2.9,0,2.9]){
          box(front,floor,z+dz,.12,2,1.41,cream);
          box(front-k*.1,floor,z+dz,.12,1.79,1.2,0x374864);
          box(front-k*.18,floor,z+dz,.08,1.85,.095,wood);
          box(front-k*.3,floor+1,z+dz,.89,.15,1.86,cream);
        }
        box(front-k*.4,floor-1.08,z,1.1,.18,8.4,cream);
        box(front-k*.9,floor-.28,z,.06,.06,8.4,iron);
        for(let a=-4;a<=4;a+=.5)box(front-k*.9,floor-.67,z+a,.05,.85,.06,iron);
      }
      if(j%2)tank(x,h,z,.94);else antenna(x,h,z);
    }
    tower(k*62,25,6,2.08);
    tower(k*72,20,-19,1.56);
  }
  home(-5.4,12,-12.9,9.3,7.8,0x56b6cf,true);
  home(5.3,10.4,-13.6,9.3,7.6,0xffb350,true);
  home(-15.5,13,-12.9,8.9,7.75,0xf57a53,true);
  home(15.65,11.6,-13.9,9.7,7.2,0xfcddac,true);
  // Fill the reverse view revealed by the rotating shoulder camera.
  for(let row=0;row<6;row++)for(let col=-6;col<=6;col++){
    if(!row&&Math.abs(col)>1&&Math.abs(col)<6)continue;
    const x=col*12+random()*1.8,z=14+row*13+random()*1.3;
    const y=8+random()*(row?17:7);
    home(x,y,z,10,9,pick(plaster),row===0&&Math.abs(col)<3);
    if(row&&random()<.6)cyl(x+2,y,z,1.15,2.2,iron);
  }
  tree(2,11,-4,1.62);tree(-2,10,6,1.7);
  for(const r of terraces){
    const {x,z,w,d,wall,footX:u,footZ:v,trim,poleX,poleZ}=r,y=r.y-.04;
    terrace(x,y,z,w,d,wall,.57);
    for(let j=1;j<w/.76;j++)box(x-w/2+j*.76,y+.035,z,.012,.006,d-.36,0xc77955);
    for(let j=1;j<d/.76;j++)box(x,y+.035,z-d/2+j*.76,w-.36,.006,.012,0xc77955);
    for(const k of [-1,1]){
      const X=x+k*(w/2-.09);
      box(X,y-1.88,z,.06,1.74,d*.43,0x436070);
      box(X,y-.92,z,.42,.11,d*.5,cream);
      for(let j=-1;j<=1;j++){
        box(X,y-1.85,z+j*d*.14,.09,1.79,.06,wood);
        box(x+w*.24*j,y-1.9,z+k*d/2,.82,1.55,.07,0x395266);
      }
    }
    // Painted threshold and a small floral rangoli underfoot.
    cyl(u,y+.039,v,.79,.004,0xad5038,.79,24);
    cyl(u,y+.043,v,.75,.004,0xf9c17b,.75,24);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,s=Math.sin(a),c=Math.cos(a);
      const p=(rad,side)=>[u+rad*s+side*c,y+.049,v+rad*c-side*s];
      const petal=j%2?trim:0xfff3c3;
      tri(p(.35,0),p(.56,-.098),p(.72,0),petal);
      tri(p(.35,0),p(.72,0),p(.56,.098),petal);
    }
    cyl(u,y+.048,v,.46,.005,0xc96b49,.46,24);
    cyl(u-.14,y+.054,v+.04,.31,.004,0x93533f,.31,14);
    cyl(poleX,y,poleZ,.032,2.56,wood);
    cyl(poleX,y+2.53,poleZ,.064,.12,0xffc73e,.016,8);
    pot(poleX+(x-poleX)*.42,y,poleZ,.72);
    const sign=Math.sign(poleZ-z);
    const a=[x-w/2+.23,y+1.45,z+sign*(d/2-.24)];
    const b=[x+w/2-.23,a[1],a[2]];
    for(const p of [a,b])cyl(p[0],y,p[2],.021,1.46,wood);
    garland(a,b,.26,Math.round(w*2.4));
  }
  for(const [a,b] of [[0,3],[1,7],[2,3],[4,7]]){
    const point=r=>[r.poleX,r.y+1.88,r.poleZ];
    garland(point(terraces[a]),point(terraces[b]),.57,13);
  }
  const world=mesh();
  const weights=new Uint8Array(world.geometry.attributes.position.count);
  for(const i of flagTips)weights[i]=1;
  world.geometry.setAttribute('flag',new T.BufferAttribute(weights,1));
  const clock=world.userData.flutter={value:0};
  world.material.onBeforeCompile=shader=>{
    shader.uniforms.flutter=clock;
    shader.vertexShader='attribute float flag; uniform float flutter;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float phase=position.x*1.7+position.z*.65-flutter*6.;
        transformed+=flag*vec3(.13*sin(phase),.09*cos(phase*1.5),.22*sin(phase+.6));`);
  };
  return world;
}
