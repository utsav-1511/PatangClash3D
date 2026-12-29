import {interfaceLayer,designs} from './ui.js';
import {ROUND} from './round.js';
import {syncAudio} from './audio.js';
import {Clock,STEP,clamp} from './flight.js';
import {match} from './match.js';
import {sampleSlot} from './combat.js';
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
// A separate presentation camera keeps the selected sail beside the card.
// The playable camera still follows the original flight sample.
function showcase(camera,s){
  const portrait=camera.aspect<=1;
  const short=innerHeight<=545&&!portrait;
  const height=2*Math.tan(camera.fov*Math.PI/360);
  const mini=portrait&&innerHeight<620;
  const depth=mini?21:portrait?17:short?13:8.6;
  const left=portrait ? .5 : short ? .903 : camera.aspect<1.44 ? .78 : .728;
  const top=mini ? .103 : portrait ? .145 : .38;
  camera.position.set(-3,25,15);
  camera.rotation.set(-.082,0,0,'YXZ');camera.updateMatrixWorld();
  const x=(left-.5)*height*camera.aspect*depth;
  const y=(.5-top)*height*depth;
  const point=camera.position.clone().set(x,y,-depth).applyMatrix4(camera.matrixWorld);
  return {...s,x:point.x,y:point.y,z:point.z,bank:-.12+.075*Math.sin(s.t*.8)};
}

export function run(T){
  const canvas=document.querySelector('#arena'),clock=new Clock();
  const camera=new T.PerspectiveCamera(54,1,.1,620);
  const fx=effects(camera),fleet=new T.Group(),controls=bindControls(canvas);
  let game,step,playing=false,finished=false,last=performance.now(),resized=false;
  window.addEventListener('resize',()=>{resized=true});
  function cut(event){
    if(playing)ui.cut(event,game.tick);
    fx.cut(event,game.tick);
  }
  const lobby=match(T,false,cut);
  // Build each sail only once. Replays reuse the scene and all GPU buffers.
  function model(paint,scale,print){
    const view=makePatang(T,paint,scale);
    view.kite.userData.print=print;
    fleet.add(view.kite);
    return view;
  }
  const sails=designs.map((d,i)=>model(d.paint,1,i));
  const rivals=lobby.game.slots.map(s=>s.id?model(s.paint,s.scale,s.id):null);
  const {draw,resize}=makeRenderer(T,canvas,city(T),fleet,camera);
  function select(index){
    sails.forEach((view,i)=>view.kite.visible=i===index);
    game.slots[0].view=sails[index];
  }
  function begin(index,live){
    playing=live;finished=false;
    ({game,step}=live?match(T,true,cut):lobby);
    for(const s of game.slots)s.view=rivals[s.id];
    select(index);controls.enable(live);fx.reset();
    clock.remainder=0;last=performance.now();
    if(live)ui.update(game);
  }
  const ui=interfaceLayer({select,start:index=>begin(index,true),preview:index=>begin(index,false)});
  begin(0,false);
  function frame(now){
    requestAnimationFrame(frame);
    if(finished&&!resized)return;
    // Resize and repaint together so rotation cannot expose an empty buffer.
    if(resized)resize();
    resized=false;
    const elapsed=(now-last)/1000;last=now;
    const player=game.slots[0],kite=player.kite;
    if(playing)controls.read(kite);
    const alpha=finished?1:clock.advance(elapsed,step);
    if(!finished)syncAudio(game,!playing);
    let s=kite.sample(alpha);
    if(!playing&&!finished)s=showcase(camera,s);
    else{
      if(player.down){
        // Watch the broken kite drift away, then ease home before relaunch.
        const u=clamp(1-player.down*STEP,0,1),k=u*u*(3-2*u);
        s.x*=1-k;s.y+=(24-s.y)*k;s.z*=1-k;
        s.trailX*=1-k;s.trailY*=1-k;
      }
      follow(camera,s);fx.shakeCamera(game.tick,elapsed);
    }
    for(const slot of game.slots){
      const state=!playing&&!finished&&!slot.id?s:sampleSlot(slot,alpha);
      slot.view.update(state);
      if(!slot.down)slot.line=tetherNodes(slot.anchor,slot.view.bridle,state.tension,state.t);
    }
    draw(game.tick*STEP,game.round.dusk,elapsed);fx.draw(game,!playing);
    if(playing){
      ui.update(game);
      if(game.round.elapsed===ROUND){
        finished=true;playing=false;controls.enable(false);fx.reset();ui.finish(game.slots);
      }
    }
  }
  frame(last);
}
