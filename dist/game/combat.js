import {grip} from './terraces.js';
import {ANCHOR,Kite,STEP,clamp,depthAt} from './flight.js';
import {pose,tetherNodes} from './patang.js';
import {roundState,updateThermals} from './round.js';
import {bots,pilot} from './bots.js';

const LOCK=Math.round(1.2/STEP),STOP=Math.round(.35/STEP),RESPAWN=Math.round(3/STEP);
const unit=x=>clamp(x,0,1);

// Closest points on two finite segments. Clamp again on the opposite
// segment if the unconstrained minimum falls beyond an endpoint.
export function proximity(a,b,c,d,out={}){
  const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z;
  const vx=d.x-c.x,vy=d.y-c.y,vz=d.z-c.z;
  const wx=a.x-c.x,wy=a.y-c.y,wz=a.z-c.z;
  const uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz;
  const uw=ux*wx+uy*wy+uz*wz,vw=vx*wx+vy*wy+vz*wz;
  const det=uu*vv-uv*uv;
  let s=det>1e-10?unit((uv*vw-vv*uw)/det):0;
  const t=vv?unit((uv*s+vw)/vv):0;
  s=uu?unit((uv*t-uw)/uu):0;
  const x=wx+s*ux-t*vx,y=wy+s*uy-t*vy,z=wz+s*uz-t*vz;
  out.s=s;out.t=t;out.dist2=x*x+y*y+z*z;
  return out;
}
export function crossing(a,b,radius=.78){
  const near={};
  let best=radius*radius,at,bt;
  for(let i=0;i<a.length-1;i++)for(let j=0;j<b.length-1;j++){
    proximity(a[i],a[i+1],b[j],b[j+1],near);
    if(near.dist2>best)continue;
    best=near.dist2;
    at=i+near.s;bt=j+near.t;
  }
  if(at!==undefined)return {at,bt,dist2:best};
}
function along(nodes,t){
  const i=Math.min(Math.floor(t),nodes.length-2);
  return nodes[i].clone().lerp(nodes[i+1],t-i);
}
export function contact(lock,a=lock.a.nodes,b=lock.b.nodes){
  return along(a,lock.at).lerp(along(b,lock.bt),.5);
}
export function edge(a,b){
  const p=a.kite.state,q=b.kite.state;
  // Altitude is a small bonus even at opposite ends of the arena.
  return p.tension-q.tension+clamp((p.y-q.y)*.024,-.12,.12);
}
export function leader(lock){
  const delta=edge(lock.a,lock.b);
  return delta===0?lock.tie:delta>0?lock.a:lock.b;
}

function launch(slot,t){
  const [x,y]=slot.home,k=slot.kite;
  // Keep the original controller object bound, including held inputs.
  const fresh=new Kite();
  Object.assign(k.state,fresh.state,{x,y,z:depthAt(x,y),t});
  Object.assign(k.last,k.state);
  k.burst=0;k.whipping=false;
  slot.down=0;slot.boost=0;slot.inside=0;slot.target=null;slot.fall=null;
}
function string(slot){
  const s=slot.kite.state;
  pose(slot.body,s);
  grip(slot,s,slot.anchor);
  const end=slot.body.position.clone().set(0,-.26,.64).applyMatrix4(slot.body.matrix);
  slot.nodes=tetherNodes(slot.anchor,end,s.tension,s.t);
}

export function arena(T,onCut=()=>{}){
  const slots=[{name:'You',home:[0,24],reel:ANCHOR},...bots].map((spec,id)=>{
    const scale=id ? .58 : 1;
    const slot={...spec,id,scale,local:id===0,bot:id!==0,kite:new Kite(),anchor:new T.Vector3(...spec.reel),
      body:new T.Object3D(),stop:0,lock:null,grace:90,score:0,combo:0,huntAt:1.6+id*.45};
    slot.body.scale.setScalar(scale);
    launch(slot,0);string(slot);
    return slot;
  });
  const locks=[],round=roundState(T);
  let frame=0,slow=0,time=0;
  function cut(lock){
    const win=leader(lock),lose=win===lock.a?lock.b:lock.a;
    const point=contact(lock);
    win.lock=lose.lock=null;
    const points=100*++win.combo*(round.final?2:1);
    win.score+=points;lose.combo=0;
    win.grace=win.id?170:65;
    lose.down=RESPAWN;
    lose.fall={...lose.kite.state,age:0,side:lose.kite.state.x>=point.x?1:-1};
    if(!win.id||!lose.id)slow=STOP;
    else win.stop=lose.stop=STOP;
    onCut({win,lose,points,point,at:lose===lock.a?lock.at:lock.bt});
  }
  function step(){
    frame++;
    if(round.next(slots)){
      locks.length=0;slow=0;
      for(const slot of slots){
        slot.lock=null;slot.grace=90;slot.score=slot.combo=slot.stop=0;
        slot.huntAt=time+1.6+slot.id*.45;
        launch(slot,time);string(slot);
      }
    }
    const scale=slow>0 ? .18 : 1;
    if(slow)slow--;
    time+=STEP*scale;
    for(const slot of slots){
      slot.rate=slot.stop ? .18 : scale;
      if(slot.stop)slot.stop--;
      if(slot.down){
        slot.fall.age+=STEP*slot.rate;
        if(--slot.down===0){
          launch(slot,time);slot.grace=slot.id?120:165;
          string(slot);
        }
      }else if(slot.grace)slot.grace--;
    }
    for(const slot of slots)if(!slot.down){
      if(slot.bot)pilot(slot,slots,time);
      else slot.controller?.apply(slot.kite);
    }
    for(const slot of slots)if(!slot.down){
      slot.kite.step(slot.rate,updateThermals(slot,round.rings),round.dusk);
      string(slot);
    }
    for(let i=locks.length-1;i>=0;i--){
      const lock=locks[i];
      if(++lock.elapsed>=LOCK){
        cut(lock);locks.splice(i,1);
      }
    }
    // Resolve the closest eligible rival first. A string can only be locked once.
    for(const a of slots){
      if(a.down||a.lock||a.grace)continue;
      let match;
      for(let j=a.id+1;j<slots.length;j++){
        const b=slots[j];
        if(b.down||b.lock||b.grace)continue;
        const hit=crossing(a.nodes,b.nodes);
        if(hit&&(!match||hit.dist2<match.dist2))match={a,b,...hit};
      }
      if(match){
        const b=match.b;
        a.lock=b.lock={...match,start:frame,duration:LOCK,elapsed:0,tie:frame%2?a:b};
        locks.push(a.lock);
      }
    }
  }
  // Restore the same fixed-step clock and contact geometry on a replica.
  function restore(tick,seconds,stop){
    frame=round.elapsed=tick;time=seconds;slow=stop;
    for(const slot of slots)string(slot);
  }
  return {slots,locks,round,step,restore,player:slots[0],
    get tick(){return frame},get seconds(){return time},get slow(){return slow}};
}

export function sampleSlot(slot,alpha){
  if(!slot.down)return slot.kite.sample(alpha);
  const s=slot.fall,t=s.age,side=s.side;
  return {...s,t:s.t+t,
    x:s.x+s.vx*.2*(1-Math.exp(-5*t))+side*(t*1.9+.55*Math.sin(5*t)),
    y:s.y+1.35*t-1.7*t*t+.34*Math.sin(7*t),
    z:s.z-t*2.8,bank:s.bank+side*(t*3+.85*Math.sin(8*t)),
    pitch:s.pitch+1.25*Math.sin(6*t),vx:side*3,vy:1-3*t};
}
