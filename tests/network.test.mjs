import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Clock} from '../dist/game/flight.js';
import {match} from '../dist/game/match.js';
import {connect,members,roomCode,validCode} from '../dist/game/network.js';
import {session} from '../dist/game/session.js';
import {RemoteNetworkController,snapshot,restore,validSnapshot} from '../dist/game/sync.js';

const person=i=>({id:'p'+i,joinedAt:i+1,kiteDesign:i%4,nickname:'Player '+i});
const state=n=>Object.fromEntries(Array.from({length:n},(_,i)=>[person(i).id,[person(i)]]));
function client(counts){
  const live=new Map();
  return {live,realtime:{disconnect(){}},async removeChannel(c){live.delete(c.name)},
    channel(name){
      const roster=state(counts[name.at(-1)]??0);
      const c={name,on(type,{event},callback){if(event==='sync')this.sync=callback},
        subscribe(fn){fn('SUBSCRIBED');this.sync()},
        presenceState:()=>roster,async track(p){roster[p.id]=[p];this.sync();return 'ok'}};
      live.set(name,c);return c;
    }};
}
const quick={mode:'quick',nickname:'Pilot',kiteDesign:2};

test('quick arena skips full rooms, tracks only once, closes probes and has one deadline',async()=>{
  const sdk=client([0,8,0,3,1,8]);
  const room=await connect(quick,()=>sdk);
  assert.equal(room.name,'patang-public-3');
  assert.equal(room.people.length,4);
  assert.deepEqual([...sdk.live.keys()],[room.name]);
  room.close();assert.equal(sdk.live.size,0);
  assert.equal(await connect(quick,()=>client([0,8,8,8,8,8])),null);
  assert.equal(await connect(quick,()=>new Promise(()=>{}),15),null);
  assert.equal(await connect(quick,()=>{throw Error('offline')}),null);
  assert.equal(await connect(quick),null);
});

test('codes and Presence are validated, equal timestamps break ties consistently',async()=>{
  assert.ok(validCode(roomCode()));assert.ok(!validCode('A1A!'));
  const sdk=client([]);
  assert.equal((await connect({...quick,mode:'join',code:'KITE'},()=>sdk)).error,'Room not found');
  const room=await connect({...quick,mode:'create'},()=>sdk);
  assert.ok(validCode(room.name));assert.equal(room.people[0].id,room.id);room.close();
  const roster=state(3);
  roster.p0[0].joinedAt=2;roster.p2[0].kiteDesign=9;
  assert.deepEqual(members(roster).map(p=>p.id),['p0','p1']);
});

test('input changes coalesce to 15 Hz, held commands do not repeat and stale packets cannot stick',()=>{
  const local=new RemoteNetworkController(),remote=new RemoteNetworkController();
  local.setPull(true);const first=local.packet(0);
  assert.equal(local.packet(100),undefined);
  remote.receive(first);assert.ok(remote.pull);
  local.setSlack(true);local.setPull(false);local.setSteer(1,-1);
  const second=local.packet(101);remote.receive(second);
  local.setSteer(0,0);assert.equal(local.packet(160),undefined);
  remote.receive(first);remote.receive([3,1e9,1,1]);
  const seen=[];
  remote.apply({setSteer:(x,y)=>seen.push(x,y),setPull:v=>seen.push(v),setSlack:v=>seen.push(v)});
  assert.deepEqual(seen,[1,-1,false,true]);assert.ok(local.packet(168));
});

test('compact snapshots round trip real Pench locks, falls, gusts, thermals and final scores',()=>{
  const host=match(T,true),guest=match(T,true);
  let locked=false,down=false;
  for(let i=1;i<=5400;i++){
    host.step();if(i%5)continue;
    const p=JSON.parse(JSON.stringify(snapshot(host.game,1)));
    assert.ok(validSnapshot(p));
    assert.ok(JSON.stringify(p).length<2100);
    restore(T,guest.game,p,.8);
    const g=guest.game;
    assert.equal(g.tick,i);assert.equal(g.round.seconds,host.game.round.seconds);
    assert.deepEqual(g.round.rings,host.game.round.rings);
    assert.equal(g.locks.length,host.game.locks.length);
    locked||=g.locks.length>0;down||=g.slots.some(s=>s.down);
    for(const s of g.slots){
      const other=host.game.slots[s.id];
      assert.ok(Math.abs(s.kite.state.x-other.kite.state.x)<.00051);
      assert.equal(s.score,other.score);assert.equal(s.down,other.down);
    }
  }
  assert.ok(locked&&down);assert.equal(validSnapshot({k:[]}),false);
});

const callbacks={cut(){},restart(){},status(){}};
const controls={read(k){k.setSteer(-.6,0);k.setPull(true);k.setSlack(false)}};
function endpoint(id,people){
  const packets=[];
  const room={id,people,packets,close(){},send(...args){packets.push(args)}};
  return room;
}
test('host sends 12 snapshots per second, swaps on launch, and restores AI when a pilot leaves',()=>{
  const a=person(0),b=person(1),host=endpoint(a.id,[a]),clock=new Clock();
  const s=session(T,host,callbacks),g=s.game;
  let frame=0;
  const tick=()=>s.frame((frame++)*1000/60,1/60,clock,controls);
  for(let i=0;i<60;i++)tick();
  assert.equal(host.packets.filter(([e])=>e==='snapshot').length,12);
  host.people.push(b);host.onChange();
  const reserved=g.slots.find(s=>s.owner===b.id);
  assert.ok(reserved.down&&reserved.bot&&reserved.handoff);
  host.onMessage('input','unknown',[1,[2,0,0,1]]);
  assert.equal(reserved.controller.pull,false);
  host.onMessage('input',b.id,[1,[1,127,0,1]]);
  while(reserved.down)tick();
  assert.equal(reserved.bot,false);assert.equal(reserved.name,b.nickname);
  assert.equal(reserved.kite.command.dx,1);assert.equal(reserved.kite.mode,'pull');
  host.people=[a];host.onChange();tick();
  assert.ok(reserved.bot&&!reserved.controller);
  assert.equal(g.slots.filter(s=>s.bot).length,7);
});

test('a late join waits out locks, never takes an active duel, and all eight seats can fly',()=>{
  const host=endpoint('p0',[person(0)]),s=session(T,host,callbacks),clock=new Clock();
  let frame=0;
  const tick=()=>s.frame(frame++*1000/60,1/60,clock,controls);
  while(!s.game.locks.length&&frame<900)tick();
  const {a,b}=s.game.locks[0];
  host.people=Object.values(state(8)).flat();host.onChange();
  assert.ok(a.lock&&b.lock&&!a.down&&!b.down);
  for(let i=0;i<300;i++)tick();
  assert.equal(new Set(s.game.slots.map(p=>p.owner)).size,8);
  assert.ok(s.game.slots.every(p=>!p.bot));
  assert.ok(host.packets.some(([e])=>e==='pench_start'));
  assert.ok(host.packets.some(([e])=>e==='kite_cut'));
});

test('guest ignores spoofed and stale snapshots, interpolates, then takes authority without resetting',()=>{
  const a=person(0),b=person(1),c=person(2),people=[a,b,c];
  const guest=endpoint(b.id,people),s=session(T,guest,callbacks),clock=new Clock();
  const g=match(T,true).game;
  people.forEach((p,i)=>g.slots[i].owner=p.id);
  for(let i=0;i<100;i++)g.step();
  const first=snapshot(g,1);
  guest.onMessage('snapshot',c.id,first);assert.equal(s.game.tick,0);
  guest.onMessage('snapshot',a.id,first);assert.equal(s.game.tick,100);
  const player=s.game.player;
  assert.equal(player.id,1);
  const x=player.kite.state.x;
  for(let i=0;i<5;i++)g.step();
  guest.onMessage('snapshot',a.id,snapshot(g,1));
  guest.onMessage('snapshot',a.id,first);
  assert.equal(s.game.tick,105);
  assert.equal(player.kite.sample(.5).x,(x+player.kite.state.x)/2);
  s.frame(performance.now(),1/60,clock,controls);
  assert.equal(s.game.tick,105);assert.equal(guest.packets[0][0],'input');
  guest.people=[b,c];guest.onChange();
  s.frame(performance.now()+90,1/60,clock,controls);
  assert.equal(s.game.tick,106);assert.equal(s.game.player,player);
  assert.ok(s.game.slots[0].bot);assert.equal(guest.packets.at(-1)[0],'snapshot');
  guest.onDrop();
  assert.equal(s.online,false);
  assert.equal(s.game.slots.filter(v=>v.bot).length,7);
  assert.equal(s.game.player,player);
  s.frame(performance.now()+120,1/60,clock,controls);
  assert.equal(s.game.tick,107);
});
