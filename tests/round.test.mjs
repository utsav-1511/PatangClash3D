import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {arena,edge} from '../dist/game/combat.js';
import {STEP,LIMITS,depthAt} from '../dist/game/flight.js';
import {DUSK,ROUND,layout} from '../dist/game/round.js';
import {outskirts} from '../dist/game/landmarks.js';
import {tetherNodes} from '../dist/game/patang.js';
import {skyDome} from '../dist/game/sky.js';

function advance(game,n){for(let i=0;i<n;i++)game.step()}

test('sky expands by 1.8 on both axes and every reel reaches its corners',()=>{
  const game=arena(T);
  assert.equal(LIMITS.x[1]-LIMITS.x[0],36*1.8);
  assert.equal(LIMITS.y[1]-LIMITS.y[0],14.5*1.8);
  assert.equal(new Set(game.slots.map(s=>s.anchor.x)).size,8);
  for(const x of LIMITS.x)for(const y of LIMITS.y){
    const end=new T.Vector3(x,y,depthAt(x,y));
    for(const {anchor} of game.slots){
      const nodes=tetherNodes(anchor,end,1.25,2);
      assert.equal(nodes.length,7);
      for(let i=0;i<=6;i++)assert.ok(nodes[i].distanceTo(anchor.clone().lerp(end,i/6))<1e-8);
    }
  }
});

test('four reachable updrafts relocate at 20, 40, 60 and 80 seconds',()=>{
  const game=arena(T);
  for(let k=1;k<=4;k++){
    const old=game.round.rings;
    advance(game,20/STEP-1);
    assert.equal(game.round.rings,old);
    game.step();
    assert.equal(game.round.rings.length,4);
    assert.ok(game.round.rings.every((r,i)=>r.distanceTo(old[i])>1));
  }
  for(let n=1;n<24;n++)for(let k=0;k<5;k++){
    const rings=layout(T,n,k*20/STEP);
    for(const r of rings){
      assert.equal(r.z,depthAt(r.x,r.y));
      for(const a of ['x','y','z'])assert.ok(r[a]>=LIMITS[a][0]&&r[a]<=LIMITS[a][1]);
    }
  }
});

test('a thermal lifts, increases tension once, then expires after four seconds',()=>{
  const g=arena(T),[player,other]=g.slots;
  player.grace=900;
  const {x,y,z}=g.round.rings[1],k=player.kite;
  Object.assign(k.state,{x,y,z});
  k.setPull(true);
  g.step();assert.equal(player.boost,240);
  advance(g,59);
  assert.ok(k.state.y>y+2);
  assert.equal(k.state.tension,k.state.baseTension*1.25);
  other.kite.state.y=k.state.y;other.kite.state.tension=1;
  assert.ok(edge(player,other)>.24);
  advance(g,180);
  assert.equal(player.boost,1);
  g.step();
  assert.equal(player.boost,0);
  assert.equal(k.state.tension,k.state.baseTension);
});

test('updrafts check depth and never make slack more negative',()=>{
  const g=arena(T),[p]=g.slots,{x,y,z}=g.round.rings[0];
  Object.assign(p.kite.state,{x,y,z:z+6});
  p.kite.setSlack(true);
  g.step();assert.equal(p.boost,0);
  p.kite.state.z=z;g.step();
  assert.ok(p.boost>0);
  assert.equal(p.kite.state.tension,p.kite.state.baseTension);
});

test('the last 25 seconds double actual streak awards, then the next round starts clean',()=>{
  let late=0,early=0;
  const g=arena(T,({win,points})=>{
    const bonus=g.round.elapsed>=65/STEP;
    if(bonus)late++;else early++;
    assert.equal(points,100*win.combo*(bonus?2:1));
  });
  const [p]=g.slots,controller=p.kite;
  controller.setSteer(1,1);controller.setPull(true);
  advance(g,DUSK-1);assert.equal(g.round.final,false);
  g.step();assert.equal(g.round.final,true);assert.equal(g.round.seconds,25);
  advance(g,120);assert.equal(g.round.dusk,1);
  assert.ok(controller.state.wind>11);
  advance(g,ROUND-DUSK-120);
  const score=p.score;
  assert.ok(early>0&&late>0&&score>0);
  g.step();assert.equal(g.round.number,2);
  assert.equal(g.round.previous.score,score);
  assert.equal(g.round.seconds,90);assert.equal(g.round.dusk,0);
  assert.equal(p.kite,controller);assert.equal(controller.mode,'pull');
  assert.ok(g.slots.every(s=>!s.score&&!s.combo&&!s.lock&&!s.down&&!s.boost));
  assert.equal(g.locks.length,0);
});

test('outer ring and clouds are batched, and the sky follows camera translation',()=>{
  const outer=outskirts(T);
  assert.ok(outer.isInstancedMesh&&outer.count>1000&&!outer.castShadow);
  assert.ok(outer.instanceMatrix.array.every(Number.isFinite));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,620);
  const update=skyDome(T,scene,camera);
  camera.position.set(25,42,-8);update(70,1);
  const [dome,clouds]=scene.children;
  assert.ok(dome.position.equals(camera.position));
  assert.ok(dome.geometry.parameters.radius<camera.far);
  assert.equal(dome.material.uniforms.dusk.value,1);
  assert.ok(clouds.isInstancedMesh&&clouds.count>100);
});
