import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {arena,sampleSlot,crossing,contact,proximity,edge} from '../dist/game/combat.js';
import {makePatang} from '../dist/game/patang.js';
import {pin} from '../dist/game/effects.js';
import {STEP} from '../dist/game/flight.js';

const v=(x,y,z=0)=>new T.Vector3(x,y,z);
const advance=(game,ticks)=>{for(let i=0;i<ticks;i++)game.step()};

test('3D crossings include near misses but reject projected overlaps at depth',()=>{
  const a=[v(-3,0),v(-1,0),v(1,0)];
  const b=[v(0,-1,.5),v(0,1,.5)];
  const hit=crossing(a,b);
  assert.deepEqual(hit,{at:1.5,bt:.5,dist2:.25});
  assert.deepEqual(contact(hit,a,b),v(0,0,.25));
  assert.equal(crossing(a,b.map(p=>p.setZ(2))),undefined);
  assert.equal(proximity(v(0,0),v(1,0),v(2,-1),v(2,1)).dist2,1);
  assert.equal(proximity(v(0,0),v(3,0),v(1,0),v(4,0)).dist2,0);
  assert.equal(proximity(v(0,0),v(0,0),v(1,0),v(1,0)).dist2,1);
});

test('all slots use the same six spans and match their animated bridle',()=>{
  const game=arena(T);
  assert.equal(game.slots.length,8);
  assert.equal(new Set(game.slots.map(s=>s.kite)).size,8);
  assert.deepEqual(game.slots.slice(1).map(s=>s.style),['cutter','cutter','glider','glider','bait','bait','bait']);
  advance(game,108);
  for(const s of game.slots){
    const model=makePatang(T,s.paint,s.scale);
    model.update(s.kite.state);
    assert.equal(s.nodes.length,7);
    assert.ok(s.nodes[0].equals(s.anchor));
    assert.ok(model.bridle.distanceTo(s.nodes[6])<1e-10);
  }
});

test('altitude breaks equal tension but cannot override a strong pull',()=>{
  const [a,b]=arena(T).slots;
  Object.assign(a.kite.state,{y:36,tension:.5});
  Object.assign(b.kite.state,{y:22,tension:.5});
  assert.ok(edge(a,b)>0&&edge(a,b)<=.12);
  b.kite.state.tension=.7;
  assert.ok(edge(a,b)<0);
});

test('Pench lasts 72 ticks, slow motion 21 ticks, and a cut lasts 180 ticks',()=>{
  let cut;
  const game=arena(T,event=>{if(!event.lose.id||!event.win.id)cut=event});
  const player=game.slots[0],original=player.kite;
  player.combo=3;
  while(!player.lock&&game.tick<900)game.step();
  assert.ok(player.lock);
  player.kite.setSlack(true);
  advance(game,71);
  assert.ok(player.lock);assert.equal(cut,undefined);
  game.step();
  assert.equal(cut.lose,player);
  assert.equal(player.combo,0);
  assert.equal(player.down,180);
  assert.equal(player.lock,null);
  const time=sampleSlot(player,0).t;
  advance(game,21);
  const flutter=sampleSlot(player,0);
  assert.ok(Math.abs(flutter.t-time-.35*.18)<1e-8);
  assert.notEqual(flutter.bank,player.kite.state.bank);
  game.step();
  assert.ok(Math.abs(sampleSlot(player,0).t-flutter.t-STEP)<1e-8);
  advance(game,157);
  assert.equal(player.down,1);assert.equal(player.lock,null);
  game.step();
  assert.equal(player.down,0);assert.equal(player.kite,original);
  assert.equal(player.kite.mode,'slack');
  assert.ok(player.grace>0);
});

test('bots duel independently and every cut awards the current streak multiplier',()=>{
  const totals=Array(8).fill(0),streak=Array(8).fill(0),active=new Set();
  let botDuel=false,combo=false;
  const game=arena(T,({win,lose,points})=>{
    active.add(win.id);active.add(lose.id);
    if(win.id&&lose.id)botDuel=true;
    streak[lose.id]=0;
    const expected=100*++streak[win.id];
    if(expected>100)combo=true;
    totals[win.id]+=expected;
    assert.equal(points,expected);assert.equal(win.score,totals[win.id]);
    assert.equal(lose.combo,0);
  });
  for(let i=0;i<3600;i++){
    game.step();
    const paired=game.locks.flatMap(lock=>[lock.a,lock.b]);
    assert.equal(new Set(paired).size,paired.length);
    assert.ok(paired.every(s=>!s.down&&s.lock));
  }
  assert.ok(botDuel&&combo);assert.equal(active.size,8);
});

test('a moving Pench knot keeps both endpoints and six smooth spans',()=>{
  const nodes=Array.from({length:7},(_,i)=>v(i,0));
  const knot=v(3,6,3);
  assert.equal(pin(nodes,3.1,knot),3);
  assert.deepEqual(nodes,[v(0,0),v(1,2,1),v(2,4,2),knot,v(4,4,2),v(5,2,1),v(6,0)]);
});

test('climbing and pulling can win consecutive player locks',()=>{
  const game=arena(T),player=game.slots[0];
  player.kite.setSteer(-1,1);player.kite.setPull(true);
  for(let i=0;i<900&&player.combo<2;i++)game.step();
  assert.equal(player.combo,2);
  assert.equal(player.score,300);
});
