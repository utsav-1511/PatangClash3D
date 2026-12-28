import {Kite,Clock} from './flight.js';
import {bindControls} from './input.js';
import {city} from './city.js';
import {makePatang,makeThread} from './patang.js';
import {makeRenderer} from './renderer.js';

function follow(camera,s){
  const aspect=camera.aspect;
  const zoom=Math.max(1,.745/aspect);
  const portraitBias=Math.max(0,Math.min(.85,(.8-aspect)*3.2));
  const lag=Math.min(1,aspect);
  camera.position.set(s.x-portraitBias-s.trailX*.157*lag,s.y+.53-s.trailY*.105,s.z+11.45*zoom+.075*Math.abs(s.trailX));
  camera.rotation.set(-.082,-s.trailX*.005*lag,0,'YXZ');
  camera.updateMatrixWorld();
}
export function run(T){
  const canvas=document.querySelector('#arena'),clock=new Clock(),kite=new Kite();
  const camera=new T.PerspectiveCamera(54,1,.1,310);
  const patang=makePatang(T);
  const draw=makeRenderer(T,canvas,city(T),patang.kite,camera);
  const thread=makeThread(T),read=bindControls(canvas,kite);
  const alt=document.querySelector('#alt'),wind=document.querySelector('#wind');
  let last=performance.now(),mode;
  function frame(now){
    read();
    const alpha=clock.advance((now-last)/1000,()=>kite.step());last=now;
    const s=kite.sample(alpha);
    follow(camera,s);patang.update(s);
    draw();thread(camera,patang.bridle,s,kite.mode);
    if(mode!==kite.mode){
      mode=kite.mode;
      for(const key of ['pull','slack'])document.getElementById(key).setAttribute('aria-pressed',mode===key);
    }
    const metres=String(Math.round(s.y)),speed=String(Math.round(s.wind));
    if(alt.textContent!==metres)alt.textContent=metres;
    if(wind.textContent!==speed)wind.textContent=speed;
    requestAnimationFrame(frame);
  }
  frame(last);
}
