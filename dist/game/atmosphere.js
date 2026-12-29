import {LIMITS,STEP,clamp} from './flight.js';
import {RADIUS} from './round.js';
import {randomStream} from './sky.js';

function lantern(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const g=c.getContext('2d');
  const glow=g.createRadialGradient(48,48,3,48,48,48);
  glow.addColorStop(0,'#fff2a6');glow.addColorStop(.32,'#ffac45a6');glow.addColorStop(1,'#ff7b2000');
  g.fillStyle=glow;g.fillRect(0,0,96,96);
  const paper=g.createLinearGradient(0,28,0,65);
  paper.addColorStop(0,'#ef4634');paper.addColorStop(.68,'#ffbc28');paper.addColorStop(1,'#fffac0');
  g.fillStyle=paper;g.strokeStyle='#b5393977';g.lineWidth=1.4;
  g.beginPath();g.moveTo(39,63);g.lineTo(34,37);g.quadraticCurveTo(48,26,62,37);
  g.lineTo(57,63);g.closePath();g.fill();g.stroke();
  g.fillStyle='#fff89a';g.beginPath();g.ellipse(48,63,9,2,0,0,Math.PI*2);g.fill();
  return c;
}

function thermal(ctx,x,y,r,t){
  const alpha=ctx.globalAlpha;
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);
  ctx.shadowColor='#00c8f3';ctx.shadowBlur=9;
  ctx.strokeStyle='#00769d9c';ctx.lineWidth=.085;
  ctx.beginPath();ctx.ellipse(0,0,1,.3,0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#5ffaff';ctx.lineWidth=.048;ctx.stroke();
  ctx.strokeStyle='#efffff';ctx.lineWidth=.021;ctx.stroke();
  ctx.shadowBlur=0;
  for(let i=0;i<3;i++){
    const a=t*1.9+i*2.094;
    ctx.beginPath();ctx.ellipse(0,-.13,1,.3,0,a,a+1.42);ctx.stroke();
  }
  for(let i=0;i<16;i++){
    const age=(t*.68+i*.347)%1;
    ctx.globalAlpha=alpha*.94*Math.sin(age*Math.PI);
    ctx.fillStyle='#c6ffff';
    ctx.fillRect(.85*Math.sin(i*27+t*.64),.06-age*.84,.025,.065);
  }
  for(let i=0;i<2;i++){
    const h=-.17-i*.17+Math.sin(t*4)*.04;
    ctx.beginPath();ctx.moveTo(-.16,h);ctx.lineTo(0,h-.135);ctx.lineTo(.16,h);
    ctx.globalAlpha=alpha*.95;ctx.lineWidth=.095;ctx.strokeStyle='#0787a5';ctx.stroke();
    ctx.lineWidth=.055;ctx.strokeStyle='#bfffff';ctx.stroke();
  }
  ctx.restore();
}

function wisps(ctx,p,t,w,h){
  const [left,right]=LIMITS.x,[low,high]=LIMITS.y;
  const margins=[p.x-left,high-p.y,right-p.x,p.y-low];
  for(let i=0;i<4;i++){
    if(margins[i]>=2.3)continue;
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(i*Math.PI*.5);
    const span=i%2?w:h,edge=-(i%2?h:w)*.5;
    ctx.shadowColor='#ffba4a';ctx.shadowBlur=12;ctx.strokeStyle='#fffacc';
    for(let k=0;k<6;k++){
      const y=((t*44+k*span/6)%(span+140))-span/2-70;
      ctx.globalAlpha=.32*(1-margins[i]/2.3)*(.8+.2*Math.sin(k+t*3));
      ctx.lineWidth=1.5+k%3;
      ctx.beginPath();ctx.moveTo(edge,y);
      ctx.quadraticCurveTo(edge+44+18*Math.sin(t*2+k),y-65,edge-2,y-124);ctx.stroke();
    }
    ctx.restore();
  }
}

export function atmosphere(camera,ctx){
  const paper=lantern(),rand=randomStream(8622);
  const lights=Array.from({length:46},()=>({
    x:rand()*156-78,y:rand()*46,z:-25-rand()*77,speed:.42+rand()*.61
  }));
  const streaks=Array.from({length:58},()=>({x:rand(),y:rand(),z:rand(),speed:.7+rand()}));
  const screen=camera.position.clone();
  let windTravel=0,last=0;
  return (game,preview)=>{
    const {round,tick}=game,player=game.player.kite.state;
    const t=tick*STEP,w=innerWidth,h=innerHeight,f=h*.5*camera.projectionMatrix.elements[5];
    function project(x,y,z){
      screen.set(x,y,z).project(camera);
      if(screen.z>1||screen.z< -1||Math.abs(screen.x)>1.45||Math.abs(screen.y)>1.45)return false;
      screen.x=(1+screen.x)*w*.5;screen.y=(1-screen.y)*h*.5;
      return true;
    }
    // World-space positions use the active projection on both render paths.
    for(const light of lights){
      const rise=(light.y+t*light.speed)%46;
      if(!project(light.x+3*Math.sin(light.x+t*.25),20+rise,light.z))continue;
      const size=clamp(f*2.7/(camera.position.z-light.z),10,56);
      ctx.globalAlpha=Math.min(1,rise/5,(46-rise)/5)*.94;
      ctx.drawImage(paper,screen.x-size/2,screen.y-size/2,size,size);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='#58344cdb';ctx.lineWidth=1.35;
    for(let i=0;i<13;i++){
      const x=(t*2.5+i*4+Math.floor(i/7)*54+44)%200-100;
      if(!project(x,52+Math.sin(i*3.5+t*.72)*2+Math.abs(i%7-3)*1.5,-94-i*3))continue;
      const a=clamp(f/100,3,11),b=Math.sin(t*4+i)*a*.28;
      const {x:u,y:v}=screen;
      ctx.beginPath();ctx.moveTo(u-a,v+b);ctx.quadraticCurveTo(u-a*.46,v-a*.48,u,v+a*.18);
      ctx.quadraticCurveTo(u+a*.45,v-a*.48,u+a,v+b);ctx.stroke();
    }
    if(!preview)for(const [i,ring] of round.rings.entries()){
      if(!project(ring.x,ring.y,ring.z))continue;
      const r=RADIUS*f/(camera.position.z-ring.z);
      if(r>h*.32)continue;
      // Let the kite stay readable during the pass through a ring.
      if(game.player.inside&(1<<i))ctx.globalAlpha=.33;
      if(game.rooftop)ctx.globalAlpha*=clamp(1.3-r/h*4,.36,.88);
      thermal(ctx,screen.x,screen.y,r,t);ctx.globalAlpha=1;
    }
    windTravel+=Math.max(0,t-last)*player.wind*.021;last=t;
    ctx.strokeStyle='#fff7d7';
    for(let i=0;i<19+Math.floor(39*round.dusk);i++){
      const s=streaks[i];
      const a=(s.x+windTravel*s.speed)%1;
      const y=(s.y+.02*Math.sin(s.z*20+t)+.005*camera.position.y)*h;
      const x=a*(w+135)-84;
      ctx.globalAlpha=(.19+.14*round.dusk)*Math.sin(a*Math.PI)**2;
      ctx.lineWidth=.65+s.z;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+14,y-1,x+19+42*s.z+21*round.dusk,y-4);ctx.stroke();
    }
    ctx.globalAlpha=1;
    if(!game.player.down)wisps(ctx,player,t,w,h);
  };
}
