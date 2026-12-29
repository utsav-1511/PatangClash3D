import {characters} from './characters.js';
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
  const roof=terraces[id],{footX,footZ,y}=roof;
  const {parts,bone,finish}=rig(T),{box,rod,cyl,tri,part}=parts;
  const skin=[0xbe6943,0x995039,0xd38457,0xb76640,0xa95839,0xca7248,0x86442f,0xc4764c][id];
  const {cloth,trim,pants,name}=characters[id];
  const [noor,chacha,vikram,meera,ananya,raju,kabir,zoya]=characters.map((_,i)=>id===i);
  const sphere=new T.SphereGeometry(1,9,6);
  const ball=(x,y,z,w,h,d,color)=>part(sphere,x,y,z,w,h,d,color);
  const dark=0x191730,ice=0x40f6ee,white=0xfff5dc;
  const kurta=noor||chacha,sport=vikram||meera||zoya,coat=kabir||ananya;
  const sleeve=noor?white:cloth;
  const torso=bone(()=>{
    const girth=coat ? .256:.227;
    if(kurta){
      cyl(0,-.246,0,.247,.36,sleeve,.19);
      cyl(0,-.221,0,.248,.021,gold,.244);
    }else if(raju){
      cyl(0,-.31,0,.179,.38,pants,.239);
      for(const k of [-1,1])rod([0,-.29,.18],[.15*k,.006,.169],.022,trim);
    }else cyl(0,-.108,0,.211,.22,cloth,.195);
    cyl(0,.035,0,.2,.405,cloth,girth);
    cyl(0,.44,0,girth,.09,cloth,.124);
    cyl(0,.49,0,.091,.17,skin);
    cyl(0,.495,0,.15,.066,trim,.134);
    cyl(0,.028,0,.214,raju ? .085:.037,trim,.215);
    if(noor){
      cyl(0,.55,0,.137,.016,gold);
      for(let j=0;j<5;j++)ball(0,.425-j*.078,-.228+.005*j,.015,.015,.014,gold);
      // Gold kite motif on the back of the waistcoat.
      for(const k of [-1,1]){
        rod([0,.421,.229],[k*.101,.311,.204],.013,gold);
        rod([0,.157,.211],[k*.101,.311,.204],.013,gold);
      }
      ball(0,.303,.219,.041,.053,.013,cream);
    }else if(chacha){
      for(let j=0;j<12;j++){
        const a=j*PI/6,s=sin(a),c=cos(a);
        rod([s*.2,.036,c*.2],[s*.226,.44,c*.226],.011,0xc06125,.011,4);
        rod([s*.246,-.24,c*.246],[s*.201,.04,c*.201],.011,0xc06125,.011,4);
      }
      cyl(0,.448,0,.216,.081,trim,.168);
      for(const k of [-1,1])box(k*.086,.332,-.194,.085,.27,.042,trim);
    }else if(sport){
      for(const k of [-1,1]){
        rod([0,.333,.224],[k*.194,.433,.124],.028,trim);
        rod([0,.328,-.224],[k*.194,.433,-.124],.027,trim);
      }
      if(meera){
        box(0,.285,.219,.142,.034,.013,trim);
        rod([.055,.284,.22],[-.034,.11,.211],.024,trim,.024,5);
      }else if(vikram){
        for(const k of [-1,1])rod([0,.167,.212],[k*.15,.27,.16],.026,white);
      }else{
        for(let i=0;i<5;i++){
          const a=i*2*PI/5;
          rod([0,.209,.22],[sin(a)*.111,.209+cos(a)*.111,.22],.039,white,.003,4);
        }
      }
    }else if(ananya){
      ball(0,.419,.15,.237,.148,.14,trim);
      ball(0,.433,.167,.198,.131,.144,cloth);
      for(const k of [-1,1])rod([k*.067,.495,-.2],[k*.06,.281,-.24],.01,ice);
    }else if(kabir){
      for(const k of [-1,1]){
        rod([0,.235,-.238],[k*.172,.473,-.16],.019,gold);
        rod([0,.325,.247],[k*.186,.447,.177],.04,trim);
        rod([0,.205,.234],[k*.166,.305,.168],.02,gold);
      }
      ball(0,.215,-.239,.047,.053,.019,gold);
    }
  });
  const scarf=bone(()=>{
    if(!kurta&&!raju)return;
    box(0,-.22,0,.116,.47,.028,trim);
    for(const a of [.06,.33,.37,.445])box(0,-a,0,.119,.016,.033,chacha?cream:gold);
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
    if(noor||chacha){
      const grey=noor?0x65545f:hair;
      for(const k of [-1,1]){
        rod([0,.077,-.2],[k*.084,.056,-.183],.022,grey,.017);
        rod([k*.084,.056,-.183],[k*.119,.085,-.163],.017,grey,.003);
      }
    }
    if(vikram||kabir){
      ball(0,.012,-.111,.129,.076,.087,hair);
      for(const k of [-1,1])rod([k*.16,.126,-.067],[k*.081,.012,-.125],.025,hair,.052);
    }
    if(noor||raju||kabir||zoya){
      const rim=noor?gold:zoya?ice:dark;
      box(0,.159,-.211,.064,.016,.014,rim);
      const round=raju||zoya;
      const hoop=round?new T.TorusGeometry(.058,.012,4,12):null;
      for(const k of [-1,1]){
        const x=k*.077;
        rod([x*1.75,.157,-.204],[k*.192,.172,.023],.01,rim);
        if(round)part(hoop,x,.155,-.207,1,1,1,rim);
        if(noor){
          for(const j of [-1,1]){
            box(x,.154+j*.042,-.208,.117,.011,.011,gold);
            box(x+j*.058,.154,-.208,.01,.093,.011,gold);
          }
        }
        if(kabir||zoya){
          ball(x,.155,-.209,.069,.051,.015,0x161639);
          rod([x-.021,.142,-.223],[x+.01,.18,-.223],.006,zoya?ice:gold);
        }
      }
    }
    ball(0,.202,.103,.188,.165,.114,chacha?0x6b5351:hair);
    if(noor){
      ball(0,.311,0,.239,.188,.224,0x005467);
      cyl(0,.227,0,.223,.064,cloth,.236,16);
      cyl(0,.286,0,.238,.017,gold,.238,16);
      for(const k of [-1,1]){
        rod([0,.23,.215],[k*.184,.367,.102],.047,cloth);
        rod([0,.228,-.215],[k*.184,.367,-.102],.047,cloth);
      }
      ball(0,.275,-.242,.042,.054,.02,gold);
    }else if(chacha){
      for(const k of [-1,1])ball(k*.168,.237,.013,.04,.087,.137,0x6b5351);
      for(let j=-1;j<=1;j++)ball(.061*j,.347,.034,.061,.069,.12,hair);
    }else if(vikram){
      ball(0,.282,0,.216,.157,.211,trim);
      ball(0,.255,-.203,.206,.028,.154,trim);
      cyl(0,.245,0,.214,.024,white,.217,16);
      ball(0,.434,0,.034,.023,.034,white);
    }else{
      ball(0,.284,.015,.216,.157,.207,hair);
      if(raju){
        for(let j=0;j<10;j++)ball(.165*sin(j*PI/5),.318+.022*sin(j*4),.165*cos(j*PI/5),.094,.113,.092,hair);
      }else if(ananya){
        for(let j=-2;j<=2;j++)rod([.067*j,.345,0],[.097*j,.534-.021*Math.abs(j),.081],.074,hair,.003,6);
        for(const k of [-1,1]){
          rod([k*.216,.148,0],[k*.179,.366,0],.03,ice);
          rod([k*.179,.366,0],[0,.458,0],.03,ice);
          rod([k*.167,.139,0],[k*.244,.139,0],.108,dark);
          rod([k*.243,.139,0],[k*.262,.139,0],.079,ice);
        }
      }else if(kabir){
        ball(-.058,.362,-.063,.194,.113,.161,hair);
        cyl(0,.227,0,.211,.029,0x754061,.213,16);
      }else if(meera){
        cyl(0,.25,0,.214,.056,trim,.219,16);
        ball(0,.254,-.2,.218,.022,.152,cloth);
        ball(0,.302,.216,.096,.102,.092,cloth);
        ball(0,.197,.287,.108,.195,.093,hair);
      }else if(zoya){
        for(let i=0;i<6;i++)ball(.126+.022*sin(i*4),.297-i*.083,.179+i*.014,.082-i*.005,.086,.073,hair);
        cyl(.146,-.151,.249,.065,.038,ice);
        cyl(0,.254,0,.215,.035,trim,.22,16);
      }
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
      const r=coat ? .124:.102;
      ball(0,.05,0,r,.27,r,raju?skin:sleeve);
      cyl(0,0,0,.093,1,skin,.067,9);
      if(raju)return;
      const length=sport ? .54:1;
      cyl(0,0,0,r,length,sleeve,r*.78,9);
      cyl(0,length-.12,0,r*.87,.12,trim,r*.82,9);
      if(coat||chacha)cyl(0,.63,0,r*.91,.068,cream,r*.9,9);
    }),
    lower:bone(()=>{
      cyl(0,0,0,.07,1,skin,.044,9);
      if(coat||kurta){
        cyl(0,0,0,.084,coat ? .78:.32,sleeve,.071,9);
        cyl(0,coat ? .69:.28,0,.076,.106,trim,.072,9);
      }
      if(k>0||kurta)cyl(0,.81,0,.059,zoya ? .124:.056,zoya?ice:gold);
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
  mesh.name=name;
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
    const jump=.24*sin(PI*win),lean=(raju ? .064:0)+steer*(meera ? .49:.68)+clamp(s.trailX*.012,-.085,.085);
    root.makeRotationY(-angle).setPosition(footX,y+jump,footZ);
    const hip=.92-.115*pull-.036*tug-.12*loss+.013*sin(t*3+id);
    place(torso,lean*.48,hip,0,-.24*loss+.1*pull,-lean);
    place(scarf,-.122+lean,hip+(raju ? .09:.456),.19,-.26-.12*sin(6*t),.24+.2*sin(t*5));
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
