import {landmarks} from './landmarks.js';
import {batch} from './builders.js';
import {randomStream} from './sky.js';
import {bots} from './bots.js';
import {ANCHOR} from './flight.js';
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
  for(const k of [-1,1]){
    for(let j=0;j<4;j++)home(k*(18.4+11.6*j),11+random()*5,-8.8,10.3,10,pick(plaster),true);
  }
  home(-6.9,12,-10.7,9.6,8.2,0x56b6cf,true);
  home(4.4,9.7,-10.4,9.3,8.3,0xffb350,true);
  terrace(11.6,16.1,-3.5,10.8,9.2,0xf47c51);
  tank(10.65,16.1,-5.8,1.32);
  pot(7,16.1,-3.5,1.5);
  tree(5,11,-4,1.55);
  // Launch roof with a tiled surface, a wooden firki and a line guide.
  terrace(-9.1,18,0,11.4,11.5,0xe6874b,.55);
  for(let j=0;j<10;j++){
    box(-9.1,18.038,-5+j*1.12,11,.008,.017,0xc97957);
    box(-14.3+j*1.12,18.038,0,.017,.008,11,0xc97957);
  }
  pot(-7.7,18,-4.55,1.53);pot(-8.6,18,-4.3,1.2);
  cyl(-9.2,18,-4.95,.05,4.4,wood);
  garland([-9.2,22.36,-4.95],[-17.5,20.6,2],.92,13);
  cyl(7.2,16.1,-6.95,.05,4.8,wood);
  garland([7.2,20.85,-6.95],[13.2,21.8,2],1.6,17);
  garland([-17,17,-9],[-2.1,14.8,-10],1.45,16,false);
  garland([-17,17.1,-9],[-2.1,14.85,-10],2,16,false);
  const [x,y,z]=ANCHOR;
  const end=t=>[x+t*.92,y-.33,z-t*.39];
  rod(end(-1.38),end(1.38),.074,wood);
  rod(end(-.6),end(.6),.33,0xe3235c,.33,24);
  for(let i=0;i<22;i++)rod(end(-.56+i*.052),end(-.535+i*.052),.336,i%5===1?0xffc739:0xff5272,.336,24);
  for(const k of [-1,1]){
    rod(end(k*.55),end(k*.68),.53,0xa63f22,.53,24);
    rod(end(k*.68),end(k*.72),.49,0xffae35,.49,24);
    rod(end(k*.715),end(k*.81),.16,wood);
    rod(end(k*1.08),end(k*1.39),.125,0xe08b40);
    const [u,v,w]=end(k*.92);
    box(u,18.36,w,.11,.68,.15,wood);
    box(u,18.095,w,.25,.11,.74,wood);
  }
  // Smaller rooftop reels mark the other seven line origins.
  for(const {reel:[u,v,w],paint} of bots){
    const roof=u<0?18:16.1;
    box(u,(roof+v)/2-.1,w,.13,v-roof-.2,.13,wood);
    rod([u-.5,v-.19,w],[u+.5,v-.19,w],.05,wood);
    rod([u-.28,v-.19,w],[u+.28,v-.19,w],.19,paint[0]);
    for(const k of [-1,1]){
      const x=u+k*.28;
      rod([x,v-.19,w],[x+k*.065,v-.19,w],.27,0xffbe44);
    }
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
