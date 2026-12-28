import {clamp} from './flight.js';
export function bindControls(canvas,kite){
  const keys=new Set(), holds=new Map();
  let mx=0,my=0,touch=null,lastMove=-Infinity,buttons=0;
  const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space'];
  function key(e){
    if(!codes.includes(e.code)||e.metaKey||e.ctrlKey||e.altKey)return;
    e.preventDefault();
    if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code);
    if(codes.indexOf(e.code)<8)lastMove=-Infinity;
  }
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.onpointerdown=e=>{
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch')touch={id:e.pointerId,x:e.clientX,y:e.clientY};
    else buttons=e.buttons;
  };
  function dead(v){return Math.sign(v)*clamp((Math.abs(v)-.08)*1.4,0,1)}
  canvas.onpointermove=e=>{
    if(e.pointerType==='touch'){
      if(touch?.id!==e.pointerId)return;
      mx=dead((e.clientX-touch.x)/85);my=dead((touch.y-e.clientY)/85);
    } else {
      buttons=e.buttons;
      if(!(e.movementX||e.movementY))return;
      mx=dead(2*e.clientX/innerWidth-1);
      my=dead(1-2*e.clientY/innerHeight);
    }
    lastMove=performance.now();
  };
  canvas.onpointerleave=()=>{if(!buttons&&!touch)lastMove=-Infinity};
  function release(e) {
    holds.delete(e.pointerId);
    if(e.pointerType!=='touch')buttons=e.buttons;
    if(touch?.id===e.pointerId){touch=null;lastMove=-Infinity}
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  for(const id of ['pull','slack']){
    const el=document.getElementById(id);
    el.onpointerdown=e=>{
      e.preventDefault();el.setPointerCapture(e.pointerId);holds.set(e.pointerId,id);
    };
    el.onlostpointercapture=release;
  }
  function reset(){keys.clear();holds.clear();buttons=0;touch=null;lastMove=-Infinity}
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  const full=document.querySelector('#full');
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      canvas.focus();
    } catch {full.hidden=true}
  };
  const held=(a,b)=>+(keys.has(a)||keys.has(b));
  return ()=>{
    const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
    const y=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
    const scale=touch?1:clamp((850-performance.now()+lastMove)/300,0,1);
    if(x||y)kite.setSteer(x,y);else kite.setSteer(mx*scale,my*scale);
    const active=[...holds.values()];
    kite.setPull(keys.has('Space')||(buttons&1)||active.includes('pull'));
    kite.setSlack(held('ShiftLeft','ShiftRight')||(buttons&2)||active.includes('slack'));
  };
}
