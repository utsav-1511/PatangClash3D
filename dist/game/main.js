import {syncAudio} from './audio.js';
import {Clock,STEP,clamp} from './flight.js';
import {arena,sampleSlot} from './combat.js';
import {effects} from './effects.js';
import {bindControls} from './input.js';
import {city} from './city.js';
import {makePatang,tetherNodes} from './patang.js';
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
  const canvas=document.querySelector('#arena'),clock=new Clock();
  const camera=new T.PerspectiveCamera(54,1,.1,620);
  const fx=effects(camera),fleet=new T.Group();
  const game=arena(T,event=>fx.cut(event,game.tick));
  const player=game.slots[0],kite=player.kite;
  for(const slot of game.slots){
    slot.view=makePatang(T,slot.paint,slot.scale);
    fleet.add(slot.view.kite);
  }
  const draw=makeRenderer(T,canvas,city(T),fleet,camera);
  const read=bindControls(canvas,kite);
  const alt=document.querySelector('#alt'),wind=document.querySelector('#wind');
  let last=performance.now(),mode;
  function frame(now){
    read();
    const elapsed=(now-last)/1000;
    const alpha=clock.advance(elapsed,game.step);last=now;
    syncAudio(game);
    const s=kite.sample(alpha);
    if(player.down){
      // Watch the broken kite drift away, then ease home before relaunch.
      const u=clamp(1-player.down*STEP,0,1),k=u*u*(3-2*u);
      s.x*=1-k;s.y+=(24-s.y)*k;s.z*=1-k;
      s.trailX*=1-k;s.trailY*=1-k;
    }
    follow(camera,s);fx.shakeCamera(game.tick,elapsed);
    for(const slot of game.slots){
      const state=sampleSlot(slot,alpha);
      slot.view.update(state);
      if(!slot.down)slot.line=tetherNodes(slot.anchor,slot.view.bridle,state.tension,state.t);
    }
    draw(game.tick*STEP,game.round.dusk,elapsed);fx.draw(game);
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
