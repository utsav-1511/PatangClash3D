import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {arena} from '../dist/game/combat.js';
import {terraces} from '../dist/game/terraces.js';
import {flyer} from '../dist/game/flyers.js';
import {STEP,depthAt} from '../dist/game/flight.js';
import {makePatang,tetherNodes} from '../dist/game/patang.js';
import {shoulderCamera,lens,presentation,target} from '../dist/game/shoulder.js';

test('all eight flyers, charkhis and flag poles occupy separate terraces',()=>{
  assert.equal(terraces.length,8);
  for(const [i,r] of terraces.entries()){
    for(const other of terraces.slice(i+1)){
      assert.ok(Math.abs(r.x-other.x)>(r.w+other.w)/2||Math.abs(r.z-other.z)>(r.d+other.d)/2);
    }
    for(const [x,z] of [[r.footX,r.footZ],[r.reelX,r.reelZ],[r.poleX,r.poleZ]]){
      assert.ok(Math.abs(x-r.x)<r.w/2-.2&&Math.abs(z-r.z)<r.d/2-.2);
    }
    const distance=Math.hypot(r.reelX-r.footX,r.reelZ-r.footZ);
    assert.ok(distance>.8&&distance<1.5);
  }
});

test('animated fingers and the physical manja share endpoints during a rally',()=>{
  const game=arena(T),cast=game.slots.map(s=>flyer(T,s.id));
  const start=game.player.anchor.clone();
  for(let i=0;i<220;i++){
    const k=game.player.kite;
    k.setSteer(.75,.25);k.setPull(i<75);k.setSlack(i>120);
    game.step();
    for(const s of game.slots){
      const actor=cast[s.id];
      actor.animate(s,s.kite.state,i*STEP,STEP,i<45?i/45:0);
      if(!s.down)assert.ok(actor.gripPoint.distanceTo(s.nodes[0])<1e-9);
      if(i%73===0){
        assert.ok(actor.mesh.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(actor.mesh.geometry.attributes.normal.array.every(Number.isFinite));
      }
    }
    if(i===55)assert.ok(start.distanceTo(game.player.anchor)>.04);
  }
});

test('Dheel raises the grip, pull alternates the two hands and victory raises the fist',()=>{
  const s=arena(T).player,f=flyer(T,0),p=s.kite.state;
  const sample=(t,force,win=0)=>{
    f.animate(s,{...p,t,baseTension:force},t,STEP,win);
    return [f.gripPoint.y,f.guide.y,f.crown.y];
  };
  const idle=sample(0,0),loose=sample(0,-1),win=sample(0,0,.5);
  assert.ok(loose[0]>idle[0]+.3);
  assert.ok(win[1]>idle[1]+.5&&win[2]>idle[2]+.2);
  const first=sample(Math.PI/32,1),second=sample(3*Math.PI/32,1);
  assert.ok(first[0]>second[0]&&first[1]<second[1]);
  assert.ok(first[2]<idle[2]);
});

test('the shoulder camera frames every launch and stays finite at the zenith in either orientation',()=>{
  for(const aspect of [16/9,390/844]){
    const camera=new T.PerspectiveCamera(54,aspect,.1,620),shoulder=shoulderCamera(camera);
    for(const s of arena(T).slots){
      const r=terraces[s.id];
      for(const p of [s.kite.state,{x:r.footX,y:46,z:r.footZ}]){
        shoulder.reset();shoulder.follow(s,p,STEP);
        for(const q of [new T.Vector3(p.x,p.y,p.z),new T.Vector3(r.footX,r.y+1.72,r.footZ)]){
          q.project(camera);assert.ok(q.toArray().every(v=>Math.abs(v)<1));
        }
      }
    }
    lens(camera,54);assert.equal(camera.near,.1);
  }
});

test('a new kite starts at the hands and reaches its flight bridle on the original launch tick',()=>{
  const game=arena(T),s=game.player,f=flyer(T,0);
  const camera=new T.PerspectiveCamera(54,1.78,.1,620),shoulder=shoulderCamera(camera);
  const show=presentation(T);
  s.view=makePatang(T);
  s.kite.setSlack(true);
  while(!s.down&&game.tick<1800)game.step();
  assert.equal(s.down,180);
  const previous=new T.Vector3();
  for(let tick=0;tick<=180;tick++){
    const remaining=s.down*STEP;
    const aim=target(s,s.kite.sample(1),remaining);
    shoulder.follow(s,aim,STEP);
    f.animate(s,aim,game.seconds,STEP,0,remaining);
    show(s,aim,f.gripPoint,remaining,camera);
    const {kite,bridle}=s.view;
    const actual=new T.Vector3(0,-.26,.64).applyMatrix4(kite.matrixWorld);
    assert.ok(actual.distanceTo(bridle)<1e-8);
    if(tick===100)assert.ok(bridle.distanceTo(f.gripPoint)<.1);
    if(tick>90)assert.ok(bridle.distanceTo(previous)<.42);
    previous.copy(bridle);
    if(tick===180){
      assert.ok(!s.down&&!s.tying&&s.grace>0);
      assert.ok(bridle.distanceTo(s.nodes[6])<1e-8);
      assert.ok(Math.abs(s.kite.state.z-depthAt(...s.home))<.1);
      const line=tetherNodes(f.gripPoint,bridle,aim.tension,aim.t);
      assert.ok(line[0].distanceTo(s.nodes[0])<1e-8);
    }else game.step();
  }
});
