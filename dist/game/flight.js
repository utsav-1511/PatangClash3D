// World units are metres. The simulation has no dependency on a renderer or DOM.
export const STEP = 1 / 60;
export const ANCHOR = [-5.05, 19.05, -1.2];
export const LIMITS = { x: [-18,18], y: [21.5,36], z: [-11,3] };
export const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
export class Kite {
  constructor() {
    this.state = {x:0,y:24,z:0,vx:0,vy:0,vz:0,trailX:0,trailY:0,bank:0,pitch:0,t:0,wind:12,tension:0};
    this.last = {...this.state};
    this.command = {dx:0,dy:0,pull:false,slack:false};
    this.burst = 0;
  }
  setSteer(dx,dy) {
    const m=Math.max(1,Math.hypot(dx,dy));
    this.command.dx=dx/m;
    this.command.dy=dy/m;
  }
  setPull(active) { this.command.pull=!!active; }
  setSlack(active) { this.command.slack=!!active; }
  get mode() {return this.command.pull?'pull':this.command.slack?'slack':'free';}
  step(scale=1) {
    const dt=STEP*scale;
    const ease=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt));
    const p=this.state;
    Object.assign(this.last,p);
    const {dx,dy}=this.command, pull=this.mode==='pull', slack=this.mode==='slack';
    if(slack&&!this.whipping) this.burst=1;
    this.whipping=slack;
    this.burst*=.92**scale;
    p.t+=dt;
    p.wind=12+1.6*Math.sin(p.t*.7)+.85*Math.sin(p.t*1.42);
    const speed=(pull?4.6:slack?10+this.burst*6:7.2)*Math.sqrt(p.wind/12);
    const turn=pull?2.6:slack?13:6.4;
    p.tension=ease(p.tension,pull?1:slack?-1:0,10);
    p.vx=ease(p.vx,dx*speed,turn);
    p.vy=ease(p.vy,dy*speed*.78,turn);
    // Climbing pays out line into the wind. Pulling brings it back toward the roof.
    const depth=-.64*(p.y-24)-.009*p.x*p.x+p.tension*1.65;
    p.vz=ease(p.vz,clamp((depth-p.z)*2.3,-7,7),4.2);
    for(const a of ['x','y','z']){
      const v='v'+a, [min,max]=LIMITS[a];
      const q=p[a]+p[v]*dt;
      p[a]=clamp(q,min,max);
      if(p[a]!==q)p[v]=0;
      if(Math.abs(p[v])<.0005)p[v]=0;
    }
    // Keep follow velocity continuous when the bounded body reaches a wall.
    p.trailX=ease(p.trailX,p.vx,10);
    p.trailY=ease(p.trailY,p.vy,10);
    if(Math.abs(p.trailX)<.0005)p.trailX=0;
    if(Math.abs(p.trailY)<.0005)p.trailY=0;
    p.bank=ease(p.bank,clamp(-p.vx*.074,-.96,.96),turn);
    p.pitch=ease(p.pitch,clamp(-p.vy*.042,-.48,.48),turn);
  }
  sample(alpha) {
    const s={};
    for(const key in this.state)s[key]=this.last[key]+alpha*(this.state[key]-this.last[key]);
    return s;
  }
}
export class Clock {
  remainder=0;
  advance(elapsed,step) {
    // Drop accumulated time after a suspended tab instead of simulating a long stall.
    this.remainder+=clamp(elapsed,0,.25);
    while(this.remainder+1e-10>=STEP){step();this.remainder-=STEP}
    return Math.max(0,this.remainder/STEP);
  }
}
