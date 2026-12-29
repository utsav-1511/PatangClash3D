import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {arena} from '../dist/game/combat.js';
import {audioTracker} from '../dist/game/audio.js';
import {ROUND} from '../dist/game/round.js';

function recorder(){
  const log={cuts:[],beeps:[],ends:0};
  return {
    log,
    continuous(...values){log.last=values},
    cut(level){log.cuts.push(level)},
    beep(seconds){log.beeps.push(seconds)},
    fanfare(){log.ends++}
  };
}

test('live flight, Dheel, Pench and Sudden Wind drive continuous sounds',()=>{
  const g=arena(T),s=recorder(),track=audioTracker();
  const p=g.slots[0];
  p.kite.setSlack(true);p.kite.setSteer(1,0);g.step();
  track(g,s);
  const [speed,wind,dusk,slack,lock]=s.log.last;
  assert.ok(speed>0);
  assert.equal(wind,p.kite.state.wind);
  assert.deepEqual([dusk,slack,lock],[0,true,0]);
  p.kite.setPull(true);g.step();track(g,s);
  assert.equal(s.log.last[3],false);
  let previous=0;
  while(g.tick<4200){
    g.step();track(g,s);
    const progress=s.log.last[4];
    if(p.lock)assert.ok(progress>previous&&progress<=1);
    else assert.equal(progress,0);
    previous=progress;
  }
  assert.equal(s.log.last[2],1);
});

test('one cut per transition and five beeps followed by one fanfare even on skipped frames',()=>{
  for(const interval of [1,7,13]){
    let playerCuts=0;
    const g=arena(T,({win,lose})=>{if(!win.id||!lose.id)playerCuts++});
    const track=audioTracker(),s=recorder();
    track(g,s);
    for(let i=0;i<ROUND+30;i++){
      g.step();
      if(g.tick%interval===0){track(g,s);track(g,s)}
    }
    assert.ok(playerCuts>0);
    assert.equal(s.log.cuts.filter(level=>level>.5).length,playerCuts);
    assert.ok(s.log.cuts.some(level=>level<.25));
    assert.deepEqual(s.log.beeps,[5,4,3,2,1]);
    assert.equal(s.log.ends,1);
  }
});

test('silenced cues do not replay, and the observer never changes arena state',()=>{
  const g=arena(T),control=arena(T),track=audioTracker(),s=recorder();
  for(let i=0;i<ROUND+12;i++){
    g.step();control.step();track(g,null);
  }
  g.step();control.step();track(g,s);
  assert.equal(s.log.cuts.length+s.log.beeps.length+s.log.ends,0);
  const state=game=>game.slots.map(p=>[p.kite.state,p.score,p.down,p.combo,p.lock?.elapsed]);
  assert.deepEqual(state(g),state(control));
});
