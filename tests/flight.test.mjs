import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Kite,Clock,STEP,LIMITS,ANCHOR} from '../dist/game/flight.js';
import {makePatang,tetherNodes} from '../dist/game/patang.js';
import {city} from '../dist/game/city.js';
const tick=(kite,n)=>{for(let i=0;i<n;i++)kite.step()};
test('fixed update rate and motion are identical at 30, 60 and 144 fps',()=>{
  function run(hz){
    const k=new Kite(),c=new Clock();let count=0;
    k.setSteer(.73,.25);
    for(let i=0;i<hz*2;i++)c.advance(1/hz,()=>{k.step();count++});
    assert.equal(count,120);
    assert.equal(STEP,1/60);
    return k.state;
  }
  assert.deepEqual(run(30),run(60));assert.deepEqual(run(144),run(60));
});
test('slack responds fastest and Kheench slows reversals',()=>{
  const ks=[new Kite(),new Kite(),new Kite()];
  for(const k of ks){k.setSteer(1,0);tick(k,30);k.setSteer(-1,0)}
  ks[0].setPull(true);ks[2].setSlack(true);
  for(const k of ks)tick(k,8);
  assert.ok(ks[0].state.vx>ks[1].state.vx&&ks[1].state.vx>ks[2].state.vx);
  assert.ok(ks[2].state.vx<-7);
  ks[2].setPull(true);assert.equal(ks[2].mode,'pull');
  ks[2].setPull(false);ks[2].setSlack(false);assert.equal(ks[2].mode,'free');
});
test('all bounds hold under continuous inputs, with smooth camera deceleration',()=>{
  const k=new Kite();
  for(const x of [-1,1])for(const y of [-1,1]){
    k.setSlack(x===1);k.setPull(x===-1);k.setSteer(x,y);
    for(let n=0;n<1200;n++){
      k.step();
      for(const [axis,[lo,hi]] of Object.entries(LIMITS))assert.ok(k.state[axis]>=lo&&k.state[axis]<=hi);
      assert.ok(Math.abs(k.state.trailX-k.last.trailX)<2.5);
    }
    assert.equal(k.state.x,LIMITS.x[+(x>0)]);assert.equal(k.state.y,LIMITS.y[+(y>0)]);
  }
  k.setSteer(0,0);tick(k,600);
  assert.ok(k.state.y>20);
});
test('the six-segment line joins reel and moving bridle in every mode',()=>{
  const p=makePatang(T),k=new Kite(),a=new T.Vector3(...ANCHOR);
  k.setSteer(.8,-.3);
  for(let i=0;i<200;i++){
    k.setPull(i<70);k.setSlack(i>135);
    k.step();p.update(k.state);
    const nodes=tetherNodes(a,p.bridle,k.state.tension,k.state.t);
    assert.equal(nodes.length,7);assert.ok(nodes[0].equals(a));
    assert.ok(nodes[6].distanceTo(p.bridle)<1e-9);
    assert.ok(nodes.every(v=>v.y>=a.y-.0001));
    const dist=nodes.slice(1).reduce((d,v,j)=>d+v.distanceTo(nodes[j]),0);
    if(i===69)assert.ok(dist-a.distanceTo(p.bridle)<.001);
    if(i===199)assert.ok(dist-a.distanceTo(p.bridle)>.01);
  }
});
test('scene buffers contain finite geometry and valid indices',()=>{
  for(const obj of [city(T),makePatang(T).kite])obj.traverse(mesh=>{
    const g=mesh.geometry;
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  });
});
