import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {characters} from '../dist/game/characters.js';
import {flyer} from '../dist/game/flyers.js';
import {arena} from '../dist/game/combat.js';
import {reactions,narrator} from '../dist/game/dialogue.js';
import {snapshot,restore} from '../dist/game/sync.js';

test('each terrace has its own named single-mesh costume, voice and three bilingual reactions',()=>{
  const game=arena(T);
  assert.equal(characters.length,8);
  for(const field of ['name','cloth','accent','pitch','rate','clash','win','loss']){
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

test('local outcomes take priority, speech cannot overlap, old events expire and reset clears the queue',()=>{
  const [a,b,c,d]=arena(T).slots,q=reactions(),game={player:d,locks:[]};
  q.cut({win:a,lose:d},d,0);
  q.cut({win:b,lose:c},d,15);
  assert.equal(q.next(game,16,true),undefined);
  const line=q.next(game,17,false);
  assert.equal(line.kind,'loss');assert.equal(line.id,d.id);
  q.cut({win:b,lose:c},d,90);
  assert.equal(q.next(game,4100),undefined);
  q.cut({win:c,lose:b},d,4500);
  q.reset();
  assert.equal(q.next(game,4600),undefined);
});

function fake(){
  const spoken=[],voices=[{lang:'en-US'},{lang:'en-IN'}];
  const synth={getVoices:()=>voices,addEventListener(type,f){this.refresh=f},
    speak(u){spoken.push(u)},cancel(){this.cancelled=true}};
  const browser={speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text}}};
  return {spoken,voices,synth,browser};
}

test('voice changes, single pending utterance, mute and delayed callbacks are handled safely',async()=>{
  const {spoken,voices,synth,browser}=fake();
  let muted=false;
  const voice=narrator(browser,()=>muted),c=characters[4];
  voice.say(c,'clash');voice.say(c,'win');
  await delay(10);
  assert.equal(spoken.length,1);assert.equal(spoken[0].voice.lang,'en-IN');
  assert.equal(spoken[0].text,c.clash);
  assert.equal(spoken[0].pitch,c.pitch);assert.equal(spoken[0].rate,c.rate);
  voices.push({lang:'hi-IN'});synth.refresh();
  voice.stop();assert.ok(synth.cancelled);
  voice.say(c,'loss');muted=true;
  await delay(10);assert.equal(spoken.length,1);
  muted=false;voice.say(c,'win');
  await delay(10);assert.equal(spoken[1].text,c.hindi.win);
  spoken[0].onend();assert.ok(voice.busy);
  spoken[1].onerror();assert.ok(!voice.busy);
  synth.speaking=true;voice.say(c,'loss');await delay(10);
  assert.equal(spoken.length,2);
});

test('missing, blocked or failing speech engines fall back silently',async()=>{
  const {browser,synth}=fake();
  synth.speak=()=>{throw Error('speech blocked')};
  for(const api of [{},{get speechSynthesis(){throw Error('disabled')}},browser]){
    const voice=narrator(api,()=>false);
    voice.say(characters[1],'loss');
    await delay(10);assert.ok(!voice.busy);
    voice.stop();
  }
});
