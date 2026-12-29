import {dialogue} from './dialogue.js';
import {grip} from './terraces.js';
import {flyer} from './flyers.js';
import {shoulderCamera,lens,target,presentation} from './shoulder.js';
import {session} from './session.js';
import {interfaceLayer,designs} from './ui.js';
import {ROUND} from './round.js';
import {syncAudio} from './audio.js';
import {Clock,STEP} from './flight.js';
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
  const shoulder=shoulderCamera(camera),display=presentation(T),people=new T.Group();
  const celebrated=new Float64Array(8);
  const visible=new T.Frustum(),projection=new T.Matrix4();
  let game,step,net,playing=false,finished=false,last=performance.now(),resized=false;
  window.addEventListener('resize',()=>{resized=true});
  function cut(event){
    celebrated[event.win.id]=game.tick;
    if(playing){ui.cut(event,game.tick);talk.cut(event,game.player)}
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
  const sails=lobby.game.slots.map(s=>designs.map((d,i)=>model(d.paint,s.scale,i)));
  const rivals=lobby.game.slots.map(s=>model(s.paint??lobby.game.slots[1].paint,s.scale,s.id||1));
  const cast=lobby.game.slots.map(slot=>{
    const actor=flyer(T,slot.id);
    actor.animate(slot,slot.kite.state,0,0);
    people.add(actor.mesh);
    return actor;
  });
  const talk=dialogue(T,camera,cast);
  const {draw,resize}=makeRenderer(T,canvas,city(T),fleet,camera,people);
  let selected=0;
  function select(index){
    selected=index;
    for(const s of game.slots){
      const view=s.bot?rivals[s.id]:sails[s.id][s.design??selected];
      if(s.view!==view){
        if(s.view)s.view.kite.visible=false;
        s.view=view;
      }
      view.kite.visible=true;
    }
  }
  function reset(live){
    playing=live;finished=false;shoulder.reset();celebrated.fill(-Infinity);
    for(const child of fleet.children)child.visible=false;
    select(selected);controls.enable(live);fx.reset();talk.reset();
    clock.remainder=0;last=performance.now();
    if(live)ui.update(game);
  }
  function restart(){
    game=net.game;ui.playing();reset(true);
  }
  function begin(index,live,room){
    net?.close();net=null;selected=index;
    if(room){
      net=session(T,room,{cut,status:ui.status,restart});
      game=net.game;
    }else ({game,step}=live?match(T,true,cut):lobby);
    reset(live);
  }
  const ui=interfaceLayer({select,start:(index,room)=>begin(index,true,room),preview:index=>begin(index,false),
    replay(index){
      if(net?.online)net.replay();
      else{ui.playing();begin(index,true)}
    }
  });
  begin(0,false);
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=Math.max(0,(now-last)/1000);last=now;
    const alpha=net?net.frame(now,elapsed,clock,controls):finished?1:localFrame(elapsed);
    if(finished&&!resized)return;
    if(resized)resize();
    resized=false;
    const player=game.player,kite=player.kite;
    if(net)select(selected);
    if(!finished)syncAudio(game,!playing);
    const preview=!playing&&!finished,roof=!preview&&controls.rooftop;
    const seconds=slot=>Math.max(0,slot.down-alpha*(net?.replica?5:1))*STEP;
    let s=target(player,kite.sample(alpha),seconds(player));
    game.rooftop=roof?cast[player.id]:null;
    if(roof)shoulder.follow(player,s,elapsed);
    else{
      shoulder.reset();lens(camera,camera.aspect<.8?62:54);
      if(preview)s=showcase(camera,s);
      else follow(camera,s);
    }
    if(!preview)fx.shakeCamera(game.tick,elapsed);
    visible.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const slot of game.slots){
      const actor=cast[slot.id],time=seconds(slot);
      const aim=slot===player?s:target(slot,slot.kite.sample(alpha),time);
      const age=(game.tick-celebrated[slot.id])*STEP;
      // Off-screen terraces still need their precise tether endpoint.
      actor.mesh.visible=slot===player||visible.intersectsSphere(actor.mesh.geometry.boundingSphere);
      if(actor.mesh.visible)actor.animate(slot,aim,now*.001,elapsed,age<.8?1-age/.8:0,time);
      else grip(slot,aim,actor.gripPoint);
      const state=slot.down&&time>1.92?sampleSlot(slot,alpha):aim;
      display(slot,state,actor.gripPoint,time,roof?camera:null);
      if(!slot.down||slot.tying)slot.line=tetherNodes(actor.gripPoint,slot.view.bridle,state.tension,state.t);
    }
    draw(game.tick*STEP,game.round.dusk,elapsed);fx.draw(game,!playing);
    if(playing){
      ui.update(game);
      if(game.round.elapsed===ROUND){
        finished=true;playing=false;controls.enable(false);fx.reset();talk.reset();ui.finish(game);
      }else talk.draw(game);
    }
  }
  function localFrame(elapsed){
    if(playing)controls.read(game.player.kite);
    return clock.advance(elapsed,step);
  }
  frame(last);
}
