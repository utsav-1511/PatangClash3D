import {characters} from './characters.js';
import {match} from './match.js';
import {bots} from './bots.js';
import {ROUND} from './round.js';
import {clamp} from './flight.js';
import {RemoteNetworkController,PERIOD,snapshot,validSnapshot,restore,packLock,addLock,packCut,unpackCut} from './sync.js';

// Network ownership never changes a slot's id, anchor or place in the
// collision loop. The camera and HUD follow game.player independently.
export function session(T,room,callbacks){
  const input=new RemoteNetworkController();
  let game,advance,host,epoch=1,received=-Infinity,sent=-Infinity,latest=-1,waitingSince;
  let offline=false;
  const local=room.id,me=room.people.find(p=>p.id===local);
  const authority=()=>offline||host===local;
  const alpha=now=>clamp((now-received)/PERIOD,0,1);
  function assign(slot,person){
    const owner=person?.id;
    if(!owner||slot.handoff){
      const bot=bots[(slot.id||1)-1];
      slot.name=characters[slot.id].name;slot.style=bot.style;slot.paint=bot.paint;
    }else slot.name=person.nickname;
    slot.design=person?.kiteDesign;
    slot.bot=!owner||!!slot.handoff;slot.local=owner===local;
    if(slot.local&&slot.owner!==owner)input.last='';
    if(slot.local)game.player=slot;
    if(slot.owner!==owner){
      slot.owner=owner;slot.target=null;
      slot.controller=owner&&!slot.local?new RemoteNetworkController():null;
    }
  }
  // If the original host leaves, reuse the displaced bot’s tactics and kite on roof zero.
  function fillFirstRoof(){
    const first=game.slots[0];
    if(!first.bot)return;
    const displaced=game.slots.find(s=>s.id&&s.owner);
    if(!displaced)return;
    const {style,paint}=bots[displaced.id-1];
    Object.assign(first,{style,paint});
  }
  function fresh(){
    const m=match(T,true,event=>{
      if(!offline)room.send('kite_cut',[epoch,game.tick,packCut(event)]);
      callbacks.cut(event);
    });
    game=m.game;advance=m.step;
    latest=-1;received=sent=-Infinity;input.last='';
    game.slots.forEach((s,i)=>assign(s,room.people[i]));
    waitingSince=performance.now();
  }
  function reconcile(){
    const {slots}=game;
    const people=room.people;
    for(const s of slots)if(s.owner&&!people.some(p=>p.id===s.owner)){
      assign(s,null);
      if(game.tick<ROUND)s.score=s.combo=s.cuts=0;
    }
    for(const p of people){
      if(slots.some(s=>s.owner===p.id))continue;
      const free=slots.filter(s=>!s.owner&&!s.lock);
      // Prefer a natural respawn. If all available bots are flying, retire
      // one through the launch path without a scored cut or a mid-lock swap.
      const slot=free.find(s=>s.down)||free[0];
      if(!slot)continue;
      if(game.tick>0&&game.tick<ROUND){
        if(!slot.down){
          slot.down=45;
          slot.fall={...slot.kite.state,age:0,side:1};
        }
        slot.handoff=true;
        slot.score=slot.combo=slot.cuts=0;
      }
      assign(slot,p);
    }
    fillFirstRoof();
  }
  function presence(){
    const next=room.people[0]?.id;
    if(host!==next){
      host=next;waitingSince=performance.now();input.last='';
      sent=-Infinity;
      // A new host can resume from the latest complete authoritative tick.
      if(!authority())latest=-1;
    }
    if(authority())reconcile();
    callbacks.status(room,authority());
  }
  function drop(){
    if(offline)return;
    offline=true;room.close();
    for(const s of game.slots)assign(s,s===game.player?me:null);
    fillFirstRoof();
    callbacks.status(null);
  }
  function restart(next){
    epoch=next;fresh();callbacks.restart();
  }
  function replay(){
    if(offline||game.tick!==ROUND)return;
    if(!authority())return room.send('replay',epoch);
    restart(epoch+1);
    room.send('round_restart',epoch);
  }
  function message(event,id,data){
    if(offline||!room.people.some(p=>p.id===id))return;
    if(authority()){
      if(event==='input'&&data?.[0]===epoch)game.slots.find(s=>s.owner===id)?.controller?.receive(data[1]);
      if(event==='replay'&&data===epoch)replay();
      return;
    }
    if(id!==host)return;
    if(event==='round_restart'){
      if(Number.isSafeInteger(data)&&data>epoch)restart(data);
      return;
    }
    if(event==='snapshot'){
      if(!validSnapshot(data)||data.e<epoch||data.e===epoch&&data.t<latest)return;
      if(data.e>epoch)restart(data.e);
      const now=performance.now();
      waitingSince=now;
      if(data.t===latest)return;
      restore(T,game,data,latest<0?-1:alpha(now));
      latest=data.t;received=now;
      game.slots.forEach((s,i)=>assign(s,room.people.find(p=>p.id===data.o[i])));
      fillFirstRoof();
      return;
    }
    if(!Array.isArray(data)||data[0]!==epoch||data[1]<latest||latest<0)return;
    if(event==='pench_start')addLock(game,data[2]);
    if(event==='kite_cut'){
      const cut=unpackCut(T,game,data[2]);
      if(cut)callbacks.cut(cut);
    }
  }
  function step(){
    if(game.tick===ROUND)return;
    // Commit a reserved seat just before launch, so input is applied on the
    // first flight tick and the falling bot retains its own name and sail.
    for(const s of game.slots)if(s.handoff&&s.down===1){
      s.handoff=false;
      assign(s,offline?(s===game.player?me:null):room.people.find(p=>p.id===s.owner));
    }
    advance();
    if(offline)return;
    if(game.slots.filter(s=>s.owner).length<room.people.length)reconcile();
    for(const l of game.locks)if(!l.elapsed)room.send('pench_start',[epoch,game.tick,packLock(l)]);
  }
  function frame(now,elapsed,clock,controls){
    if(!authority()&&now-waitingSince>3500)drop();
    if(authority()){
      if(game.tick<ROUND&&game.player.local)controls.read(game.player.kite);
      const a=clock.advance(elapsed,step);
      if(!offline&&now>=sent+PERIOD-.01){
        // Keep cadence at 12 Hz even if display frames don't divide evenly.
        if(game.tick<ROUND||latest!==ROUND||now-sent>=1000){
          sent=now-sent>=2*PERIOD?now:sent+PERIOD;
          latest=game.tick;room.send('snapshot',snapshot(game,epoch));
        }
      }
      return a;
    }
    if(latest>=0&&game.tick<ROUND&&game.player.local){
      controls.read(input);
      const packet=input.packet(now);
      if(packet)room.send('input',[epoch,packet]);
    }
    const blend=alpha(now);
    for(const s of game.slots)if(s.fall){
      const f=s.fall;
      f.age=f.from+(f.to-f.from)*blend;
    }
    return blend;
  }
  fresh();room.onMessage=message;room.onChange=presence;room.onDrop=drop;
  presence();
  return {get game(){return game},get replica(){return !authority()},get online(){return !offline},frame,replay,close:room.close};
}
