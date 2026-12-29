import {clamp,depthAt} from './flight.js';
import {terraces} from './terraces.js';

const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

// Travel back to the correct launch point while the old kite drifts away.
export function target(slot,s,seconds){
  if(!seconds)return s;
  const [x,y]=slot.home,k=smooth((2.86-seconds)/1.75);
  s.x+=(x-s.x)*k;s.y+=(y-s.y)*k;s.z+=(depthAt(x,y)-s.z)*k;
  // Blend the lost kite's bank and tail motion out before the fresh toss.
  for(const key of ['trailX','trailY','bank','pitch','vx','vy','vz','baseTension','tension'])s[key]*=1-k;
  s.t+=slot.fall.age;
  return s;
}

export function lens(camera,fov,near=.1){
  if(camera.fov!==fov||camera.near!==near){camera.fov=fov;camera.near=near;camera.updateProjectionMatrix()}
}

export function shoulderCamera(camera){
  let yaw,pitch;
  function follow(player,s,dt){
    const r=terraces[player.id],dx=s.x-r.footX,dz=s.z-r.footZ;
    const range=Math.hypot(dx,dz),aim=Math.atan2(dx,-dz);
    const vertical=Math.atan2(s.y-r.y-1.6,range+3.14);
    const blend=1-Math.exp(-12*dt);
    if(yaw===undefined){yaw=aim;pitch=vertical}
    const turn=aim-yaw;
    yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend*clamp(range/.9,0,1);
    pitch+=(vertical-pitch)*blend;
    const portrait=clamp((1-camera.aspect)*2,0,1),steep=smooth((pitch-.54)/.8);
    const side=1.72-.96*portrait,back=3.14+.27*portrait+.34*steep;
    const sn=Math.sin(yaw),cs=Math.cos(yaw);
    camera.position.set(r.footX-sn*back+cs*side,r.y+1.51-.53*steep,r.footZ+cs*back+sn*side);
    // Leave the near shoulder to the left, with the kite above the horizon.
    camera.rotation.set((.49+.14*steep)*pitch-.018,-yaw+Math.atan2(side,range+back)*.65,0,'YXZ');
    // Clip intervening near-camera flags on the orbit behind the shoulder.
    lens(camera,73+portrait*5+steep*29,1.15);
    camera.updateMatrixWorld();
  }
  return {follow,reset(){yaw=pitch=undefined}};
}

// Keep the front panel readable at glancing angles in the terrace view.
// Pivot around the bridle so both the projected line and Pench stay fixed.
export function presentation(T){
  const normal=new T.Vector3(0,0,1),toward=new T.Vector3(),pivot=new T.Vector3();
  const rotation=new T.Quaternion();
  return function display(slot,state,hand,time,camera){
    const {view,scale}=slot,{kite,bridle}=view;
    const tying=slot.down>0&&time<=1.92;
    const flight=smooth((.99-time)/.99);
    slot.tying=tying;
    const size=tying ? .23*smooth((1.92-time)*4)+.77*flight : slot.down?smooth((time-1.92)*3.4):1;
    kite.scale.setScalar(scale*size);
    view.update(state);
    if(camera){
      toward.subVectors(camera.position,bridle).normalize();
      rotation.setFromUnitVectors(normal,toward);
      kite.position.sub(bridle).applyQuaternion(rotation).add(bridle);
      kite.quaternion.premultiply(rotation);
    }
    if(tying){
      pivot.copy(hand).lerp(bridle,flight);
      pivot.y+=.89*Math.sin(Math.PI*flight)+.075*(1-flight);
      kite.position.add(pivot).sub(bridle);bridle.copy(pivot);
    }
    if(tying||camera)kite.updateMatrixWorld();
  };
}
