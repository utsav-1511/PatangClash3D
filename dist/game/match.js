import {arena} from './combat.js';
import {ROUND} from './round.js';

// The simulation can run continuously in the lobby. A scored match stops
// before the simulation can roll into the next round, even on catch-up ticks.
export function match(T,live,onCut=()=>{}){
  const game=arena(T,event=>{
    if(live)event.win.cuts++;
    onCut(event);
  });
  for(const slot of game.slots)slot.cuts=0;
  function step(){
    if(live&&game.round.elapsed>=ROUND)return;
    if(!live)game.slots[0].grace=Infinity;
    game.step();
  }
  return {game,step};
}

export function standings(slots){
  return [...slots].sort((a,b)=>b.score-a.score||b.cuts-a.cuts||a.id-b.id);
}
