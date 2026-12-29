import {ANCHOR,clamp,depthAt} from './flight.js';
import {bots} from './bots.js';

// Independent building footprints around the original eight line guides.
// x, z, width, depth, limewash, kurta, scarf
export const terraces=[
  [-6.35,-1.85,5.35,5.25,0xe68449,0x047d94,0xff4924],
  [9.64,-.42,5.45,5.42,0xff9c50,0xe7432c,0xffca2e],
  [-15.94,-2.62,5.8,6.0,0x80c1da,0x3457b7,0xf2602d],
  [-11,-5.38,3.48,5.7,0xffc17d,0x049474,0xff3079],
  [16.08,-6.83,5.75,4.75,0xffebcd,0x7f31a8,0xff9f00],
  [-9.48,3.96,6.58,5.45,0xffda9c,0xf08915,0xaa1451],
  [15.52,.03,5.45,6.0,0x6ec0cb,0x539541,0xffdb60],
  [6.54,-6.44,6.2,4.96,0xf37e74,0xbb205a,0x00c9cc]
].map(([x,z,w,d,wall,cloth,trim],i)=>{
  const {reel,home}=i?bots[i-1]:{reel:ANCHOR,home:[0,24]};
  const heading=Math.atan2(home[0]-reel[0],reel[2]-depthAt(...home));
  const footX=reel[0]-.39*Math.sin(heading)-.18*Math.cos(heading);
  const footZ=reel[2]+.39*Math.cos(heading)-.18*Math.sin(heading);
  return {x,z,w,d,wall,cloth,trim,footX,footZ,y:reel[1]-1.38,heading};
});

// Local +X is the flyer's right and -Z is forward. The fixed-step tether
// and the interpolated hands use the same pose, including during migration.
export function grip(slot,s,out,pose){
  const roof=terraces[slot.id],dx=s.x-roof.footX,dz=s.z-roof.footZ;
  const t=s.t,angle=Math.atan2(dx,-dz),sn=Math.sin(angle),cs=Math.cos(angle);
  const pull=clamp(s.baseTension,0,1),slack=clamp(-s.baseTension,0,1);
  const tug=pull*Math.sin(t*16+slot.id),steer=clamp((cs*s.trailX+sn*s.trailY*.32)*.025,-.19,.19);
  const x=.18+steer+.045*Math.sin(2*t+slot.id);
  const y=1.38+.035*Math.sin(3*t)+.38*slack+.13*tug-.10*pull;
  const z=-.39-.14*tug-.06*slack;
  out.set(roof.footX+cs*x-sn*z,roof.y+y,roof.footZ+sn*x+cs*z);
  if(pose)Object.assign(pose,{angle,steer,pull,slack,tug,x,y,z,
    elevation:Math.atan2(s.y-roof.y-1.62,Math.hypot(dx,dz))});
  return out;
}

// A fixed stand stays on the terrace as the flyer turns to chase a kite.
for(const r of terraces){
  const limit=(v,c,w)=>clamp(v,c-w/2+.94,c+w/2-.94);
  const a=r.heading;
  r.reelX=limit(r.footX-1.22*Math.cos(a)+.26*Math.sin(a),r.x,r.w);
  r.reelZ=limit(r.footZ-1.22*Math.sin(a)-.26*Math.cos(a),r.z,r.d);
  if(Math.hypot(r.reelX-r.footX,r.reelZ-r.footZ)<.83){
    r.reelX=limit(r.footX+1.25*Math.cos(a),r.x,r.w);
    r.reelZ=limit(r.footZ+1.25*Math.sin(a),r.z,r.d);
  }
  r.poleX=r.x+Math.sign(Math.sin(a))*(r.w/2-.38);
  r.poleZ=r.z-Math.sign(Math.sin(a))*(r.d/2-.38);
}
