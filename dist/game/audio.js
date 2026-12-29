import {synth} from './synth.js';

// Read a frame without subscribing to or changing any simulation callbacks.
// Advance the edge detectors even when silent to avoid backlogged sounds.
export function audioTracker(){
  let previousRound,seconds,score=0,down=0,lastTick=-1;
  return (game,sound)=>{
    if(lastTick===game.tick)return;
    lastTick=game.tick;
    const {slots,round}=game,player=game.player??slots[0],p=player.kite.state;
    let mask=0,cut=0;
    for(const slot of slots){
      if(!slot.down)continue;
      const bit=1<<slot.id;
      mask|=bit;
      if(down&bit||slot.handoff)continue;
      const q=slot.kite.state;
      const distance=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
      cut=Math.max(cut,slot!==player ? .22/(1+distance*.09) : .74);
    }
    if(sound){
      const lock=round.seconds?player.lock:null;
      const speed=player.down?0:Math.hypot(p.vx,p.vy,p.vz);
      sound.continuous(speed,p.wind,round.dusk,!!round.seconds&&!player.down&&player.kite.mode==='slack',
        lock?(lock.elapsed+1)/lock.duration:0);
      if(previousRound!==undefined){
        // Zero can be skipped when one display frame spans several ticks.
        if(seconds!==0&&(round.seconds===0||round.number!==previousRound))sound.fanfare();
        if(round.seconds!==seconds&&round.seconds>=1&&round.seconds<=5)sound.beep(round.seconds);
        if(cut&&round.number===previousRound)sound.cut(player.score>score?1:cut);
      }
    }
    previousRound=round.number;seconds=round.seconds;score=player.score;down=mask;
  };
}

function bindAudio(button){
  const Audio=window.AudioContext||window.webkitAudioContext;
  const track=audioTracker();
  let ctx,sound,muted=false,failed=false;
  function unavailable(){
    failed=true;
    button.disabled=true;
    button.title='Audio unavailable';
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed','true');
    ctx?.close().catch(()=>{});
  }
  if(!Audio){unavailable();return ()=>{}}
  function unlock(){
    if(failed||muted||document.hidden)return;
    try{
      if(!ctx){
        ctx=new Audio();
        sound=synth(ctx);
        sound.mute(false);
      }
      // Call resume within the trusted event. A browser may require the
      // touch release instead of the initial press, so allow another try.
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{unavailable()}
  }
  function gesture(event){
    if(!button.contains(event.target))unlock();
  }
  for(const type of ['pointerdown','touchend','click','keydown']){
    document.addEventListener(type,gesture,{capture:true,passive:true});
  }
  button.addEventListener('click',()=>{
    muted=!muted;
    button.setAttribute('aria-pressed',String(muted));
    button.title=muted?'Unmute sound':'Mute sound';
    button.setAttribute('aria-label',button.title);
    if(!muted)unlock();
    sound?.mute(muted);
  });
  document.addEventListener('visibilitychange',()=>{
    if(!sound||failed)return;
    sound.mute(muted||document.hidden);
    if(!document.hidden)unlock();
  });
  return (game,preview=false)=>{
    if(failed)return;
    try{
      const live=!muted&&!document.hidden&&ctx?.state==='running'?sound:null;
      if(preview)live?.continuous(0,game.slots[0].kite.state.wind,0,false,0);
      else track(game,live);
    }catch{unavailable()}
  };
}

// Loaded before the Three.js request so an early tap can also unlock sound.
export const syncAudio=typeof document==='undefined'?null:bindAudio(document.getElementById('sound'));
