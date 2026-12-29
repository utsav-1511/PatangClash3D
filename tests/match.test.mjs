import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {match,standings} from '../dist/game/match.js';
import {ROUND} from '../dist/game/round.js';

test('lobby duels run without scoring a match or cutting the preview kite',()=>{
  let duels=0;
  const lobby=match(T,false,({win,lose})=>{
    assert.ok(win.id&&lose.id);
    duels++;
  });
  for(let i=0;i<ROUND+600;i++)lobby.step();
  assert.ok(duels>0);
  assert.ok(lobby.game.slots.every(s=>!s.cuts));
  const {game}=match(T,true);
  assert.equal(game.round.seconds,90);
  assert.ok(game.slots.every(s=>!s.cuts&&!s.score&&!s.combo&&!s.down));
});

test('the last frame preserves all eight scores and counts actual cuts through overtime ticks',()=>{
  const expected=Array(8).fill(0);
  const {game,step}=match(T,true,({win})=>expected[win.id]++);
  const k=game.slots[0].kite;
  k.setSteer(-1,1);k.setPull(true);
  for(let i=0;i<ROUND;i++)step();
  const results=()=>standings(game.slots).map(s=>[s.id,s.cuts,s.score]);
  const final=results();
  assert.equal(final.length,8);assert.equal(game.round.seconds,0);
  assert.ok(expected[0]>0);
  assert.deepEqual(game.slots.map(s=>s.cuts),expected);
  for(let i=0;i<600;i++)step();
  assert.deepEqual(results(),final);
  assert.equal(game.tick,ROUND);
  const replay=match(T,true).game;
  assert.ok(replay.slots.every(s=>!s.score&&!s.cuts&&!s.combo));
  assert.equal(replay.round.seconds,90);
});

test('HUD and final table break ties by cuts then slot without reordering controllers',()=>{
  const slots=[{id:0,score:300,cuts:2},{id:1,score:300,cuts:3},
    {id:2,score:300,cuts:3},{id:3,score:400,cuts:2}];
  assert.deepEqual(standings(slots).map(s=>s.id),[3,1,2,0]);
  assert.deepEqual(slots.map(s=>s.id),[0,1,2,3]);
});
