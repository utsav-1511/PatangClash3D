import {clamp,depthAt,STEP} from './flight.js';

export const ROUND=Math.round(90/STEP),DUSK=Math.round(65/STEP);
const MOVE=Math.round(20/STEP),BOOST=Math.round(4/STEP);
export const RADIUS=1.85;

// The player controls x and y. Place the hoops along the same depth curve
// as free flight, allowing for the reel and vertical motion on approach.
const lanes=[[-23,34],[-4.6,26.5],[12,39],[25,29]];
export function layout(T,round,elapsed){
  const phase=Math.floor(elapsed/MOVE);
  return lanes.map(([x,y],i)=>{
    const n=(round-1)*5+phase;
    if(n){
      x=clamp(x+Math.sin(n*2.4+i)*6,-29,29);
      y=lanes[(i+n)%4][1]+Math.sin(3.7*i+n)*3.2;
    }
    return new T.Vector3(x,y,depthAt(x,y));
  });
}
export function updateThermals(slot,rings){
  const p=slot.kite.state;
  let inside=0;
  for(let i=0;i<rings.length;i++){
    const r=rings[i];
    if((p.x-r.x)**2+(p.y-r.y)**2<=RADIUS**2&&Math.abs(p.z-r.z)<4.6)inside|=1<<i;
  }
  if(slot.boost>0)slot.boost--;
  if(inside&~slot.inside)slot.boost=BOOST;
  slot.inside=inside;
  // The first second lifts the kite. The tension buff lasts four seconds.
  return {lift:Math.max(0,slot.boost-BOOST+60)/60,boost:slot.boost>0};
}
export function roundState(T){
  const state={number:1,elapsed:0,previous:null,rings:layout(T,1,0),
    get final(){return this.elapsed>=DUSK},
    get dusk(){return clamp((this.elapsed-DUSK)*STEP/2,0,1)},
    get seconds(){return Math.ceil((ROUND-this.elapsed)*STEP)},
    next(slots){
      const restart=this.elapsed===ROUND;
      if(restart){
        const player=slots[0];
        this.previous={score:player.score,rank:1+slots.filter(s=>s.score>player.score).length};
        this.number++;this.elapsed=0;
      }
      this.elapsed++;
      if(restart||this.elapsed%MOVE===0){
        this.rings=layout(T,this.number,this.elapsed);
        for(const slot of slots)slot.inside=0;
      }
      return restart;
    }
  };
  return state;
}
