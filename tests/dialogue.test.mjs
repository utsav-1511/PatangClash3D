import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {characters} from '../dist/game/characters.js';
import {flyer} from '../dist/game/flyers.js';
import {arena} from '../dist/game/combat.js';
import {reactions} from '../dist/game/dialogue.js';
import {snapshot,restore} from '../dist/game/sync.js';

test('each terrace has its own named single-mesh costume and three bilingual reactions',()=>{
  const game=arena(T);
  assert.equal(characters.length,8);
  for(const field of ['name','cloth','accent','clash','win','loss']){
    assert.equal(new Set(characters.map(c=>c[field])).size,8);
  }
  for(const [id,c] of characters.entries()){
    const {mesh}=flyer(T,id);
    assert.equal(mesh.name,c.name);
    assert.equal(mesh.children.length,0);
    if(id)assert.equal(c.name,game.slots[id].name);
    for(const k of ['clash','win','loss'])assert.match(c.hindi[k],/[अ-ह]/u);
  }
});

test('guest receives a clash once across repeated snapshots, then a reply after four seconds',()=>{
  const game=arena(T),guest=arena(T),q=reactions();
  while(!game.locks.length&&game.tick<1200)game.step();
  const {a,b}=game.locks[0];
  guest.player=guest.slots[b.id];
  const packet=snapshot(game,1);
  restore(T,guest,packet,-1);
  assert.equal(q.next(guest,0).id,b.id);
  restore(T,guest,packet,1);
  assert.equal(q.next(guest,3500),undefined);
  q.cut({win:guest.slots[a.id],lose:guest.player},guest.player,3500);
  assert.equal(q.next(guest,3999),undefined);
  const reply=q.next(guest,4000);
  assert.equal(reply.kind,'win');assert.equal(reply.id,a.id);
  assert.equal(q.next(guest,9500),undefined);
  q.reset();
  assert.equal(q.next(guest,9600).kind,'clash');
});

test('local outcomes take priority, old events expire and reset clears the queue',()=>{
  const [a,b,c,d]=arena(T).slots,q=reactions(),game={player:d,locks:[]};
  q.cut({win:a,lose:d},d,0);
  q.cut({win:b,lose:c},d,15);
  const line=q.next(game,17);
  assert.equal(line.kind,'loss');assert.equal(line.id,d.id);
  q.cut({win:b,lose:c},d,90);
  assert.equal(q.next(game,4100),undefined);
  q.cut({win:c,lose:b},d,4500);
  q.reset();
  assert.equal(q.next(game,4600),undefined);
});
