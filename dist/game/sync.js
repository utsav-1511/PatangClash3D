import {clamp} from './flight.js';
import {ROUND,layout} from './round.js';

export const PERIOD=1000/12;
const axis=v=>Math.round(clamp(v,-1,1)*127);
const index=n=>Number.isInteger(n)&&n>=0&&n<8;
const numbers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isSafeInteger);

// Same surface as a Kite, so neither touch nor desktop controls know about rooms.
export class RemoteNetworkController {
  x=0;y=0;pull=false;slack=false;sequence=0;last='';sentAt=-Infinity;
  setSteer(x,y){this.x=axis(x);this.y=axis(y)}
  setPull(active){this.pull=!!active}
  setSlack(active){this.slack=!!active}
  packet(now){
    const flags=+this.pull+2*this.slack;
    const key=[this.x,this.y,flags].join();
    if(this.last===key||now-this.sentAt<1000/15)return;
    this.sentAt=now;this.last=key;
    return [++this.sequence,this.x,this.y,flags];
  }
  receive(data){
    if(!numbers(data,4))return;
    const [seq,x,y,flags]=data;
    if(seq<=this.sequence||Math.abs(x)>127||Math.abs(y)>127||flags<0||flags>3)return;
    this.sequence=seq;this.x=x;this.y=y;this.pull=!!(flags&1);this.slack=!!(flags&2);
  }
  apply(kite){
    kite.setSteer(this.x/127,this.y/127);
    kite.setPull(this.pull);kite.setSlack(this.slack);
  }
}

const milli=n=>Math.round(n*1000);
const fields=['x','y','z','vx','vy','vz','trailX','trailY','bank','pitch','t','wind','tension','baseTension'];
export const packLock=l=>[l.a.id,l.b.id,milli(l.at),milli(l.bt),l.tie.id,l.start,l.duration,l.elapsed];
function validLock(a){
  return numbers(a,8)&&index(a[0])&&index(a[1])&&a[0]!==a[1]&&a.slice(2,4).every(v=>v>=0&&v<=6000)&&
    (a[4]===a[0]||a[4]===a[1])&&a[6]>0&&a[7]>=0&&a[7]<a[6];
}
export function addLock(game,data){
  if(!validLock(data))return;
  const [i,j,at,bt,tie,start,duration,elapsed]=data,a=game.slots[i],b=game.slots[j];
  if(a.lock||b.lock||a.down||b.down)return;
  a.lock=b.lock={a,b,at:at/1000,bt:bt/1000,tie:game.slots[tie],start,duration,elapsed};
  game.locks.push(a.lock);
}
export function packCut({win,lose,points,point,at}){
  return [win.id,lose.id,points,milli(point.x),milli(point.y),milli(point.z),milli(at)];
}
export function unpackCut(T,game,data){
  if(!numbers(data,7)||!index(data[0])||!index(data[1])||data[0]===data[1]||data[6]<0||data[6]>6000)return;
  const [i,j,points,x,y,z,at]=data;
  return {win:game.slots[i],lose:game.slots[j],points,point:new T.Vector3(x/1000,y/1000,z/1000),at:at/1000};
}

// Order is the canonical rooftop order, never camera order. Positions and
// velocities are fixed-point millimetres. Presence carries the names and prints.
export function snapshot(game,epoch){
  return {e:epoch,t:game.tick,s:milli(game.seconds),h:game.slow,l:game.locks.map(packLock),
    o:game.slots.map(s=>s.owner??null),
    k:game.slots.map(s=>{
      const k=s.kite;
      return [...fields.map(f=>milli(k.state[f])),s.score,s.cuts,s.combo,s.down,s.grace,s.stop,s.boost,s.inside,
        milli(k.burst),+!!k.whipping,milli(s.fall?.age??0),s.fall?.side??0,+!!s.handoff,
        axis(k.command.dx),axis(k.command.dy),+k.command.pull+2*k.command.slack];
    })};
}
export function validSnapshot(p){
  return p&&Number.isSafeInteger(p.e)&&p.e>0&&Number.isInteger(p.t)&&p.t>=0&&p.t<=ROUND&&
    Number.isSafeInteger(p.s)&&Number.isSafeInteger(p.h)&&Array.isArray(p.l)&&p.l.length<=4&&p.l.every(validLock)&&
    Array.isArray(p.o)&&p.o.length===8&&p.o.every(id=>id===null||typeof id==='string'&&id.length<=64)&&
    Array.isArray(p.k)&&p.k.length===8&&p.k.every(a=>numbers(a,fields.length+16)&&a.every(v=>Math.abs(v)<1e6));
}
export function restore(T,game,p,alpha){
  const {slots,round}=game;
  if(Math.floor(game.tick/1200)!==Math.floor(p.t/1200))round.rings=layout(T,round.number,p.t);
  game.locks.length=0;
  slots.forEach((slot,i)=>{
    const a=p.k[i],k=slot.kite,prev=k.sample(alpha),wasDown=slot.down;
    fields.forEach((f,j)=>k.state[f]=a[j]/1000);
    const [score,cuts,combo,down,grace,stop,boost,inside,burst,whipping,age,side,handoff,x,y,flags]=a.slice(fields.length);
    const to=age/1000,from=wasDown&&alpha>=0?slot.fall.age:to;
    Object.assign(slot,{score,cuts,combo,down,grace,stop,boost,inside,lock:null,handoff:!!handoff,
      fall:down?{...k.state,age:from,from,to,side}:null});
    k.burst=burst/1000;k.whipping=!!whipping;
    k.setSteer(x/127,y/127);k.setPull(flags&1);k.setSlack(flags&2);
    // Start from the last displayed position even when packet spacing jitters.
    Object.assign(k.last,alpha<0||wasDown&&!down?k.state:prev);
  });
  game.restore(p.t,p.s/1000,p.h);
  for(const lock of p.l)addLock(game,lock);
}
