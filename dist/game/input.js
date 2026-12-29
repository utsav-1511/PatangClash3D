import {clamp} from './flight.js';

export function bindControls(canvas){
  const keys=new Set(),holds=new Map(),stick=document.getElementById('stick');
  let enabled=false,mx=0,my=0,touch=null,lastMove=-Infinity,buttons=0;
  const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space'];
  function key(e){
    if(!enabled||!codes.includes(e.code)||e.metaKey||e.ctrlKey||e.altKey)return;
    e.preventDefault();
    if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code);
    if(codes.indexOf(e.code)<8)lastMove=-Infinity;
  }
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  canvas.oncontextmenu=e=>e.preventDefault();
  function dead(v){return Math.sign(v)*clamp((Math.abs(v)-.08)*1.4,0,1)}
  function steer(e){
    if(!enabled)return;
    if(touch?.id===e.pointerId){
      const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
      if(touch.stick){
        const r=touch.radius,unit=Math.max(r,Math.hypot(dx,dy));
        mx=dx/unit;my=-dy/unit;
        stick.lastElementChild.style.transform='translate('+mx*r+'px,'+(-my*r)+'px)';
      }else{
        mx=dead(dx/85);my=dead(-dy/85);
      }
    }else{
      if(touch||e.pointerType==='touch')return;
      buttons=e.buttons;
      if(!(e.movementX||e.movementY))return;
      mx=dead(2*e.clientX/innerWidth-1);my=dead(1-2*e.clientY/innerHeight);
    }
    lastMove=performance.now();
  }
  function release(e){
    holds.delete(e.pointerId);
    if(e.pointerType!=='touch')buttons=e.buttons;
    if(touch?.id===e.pointerId){
      touch=null;mx=my=0;lastMove=-Infinity;
      stick.lastElementChild.style.transform='';
    }
  }
  canvas.onpointerdown=e=>{
    if(!enabled)return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch')touch={id:e.pointerId,x:e.clientX,y:e.clientY};
    else buttons=e.buttons;
  };
  stick.onpointerdown=e=>{
    if(!enabled||touch)return;
    e.preventDefault();stick.setPointerCapture(e.pointerId);
    const r=stick.getBoundingClientRect();
    touch={id:e.pointerId,stick:true,x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.295};
    steer(e);
  };
  canvas.onpointermove=stick.onpointermove=steer;
  canvas.onpointerleave=()=>{if(!buttons&&!touch)lastMove=-Infinity};
  stick.onlostpointercapture=canvas.onlostpointercapture=release;
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  for(const id of ['pull','slack']){
    const el=document.getElementById(id);
    el.onpointerdown=e=>{
      if(!enabled)return;
      e.preventDefault();el.setPointerCapture(e.pointerId);holds.set(e.pointerId,id);
    };
    el.onlostpointercapture=release;
  }
  function reset(){
    keys.clear();holds.clear();buttons=mx=my=0;touch=null;lastMove=-Infinity;
    stick.lastElementChild.style.transform='';
  }
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  const camera=document.getElementById('camera');
  let roof=false;
  function toggle(){
    if(!enabled)return;
    roof=!roof;
    camera.setAttribute('aria-pressed',String(roof));
    camera.title=(roof?'Switch to Sky Cam':'Switch to Rooftop Cam')+' (C)';
    camera.setAttribute('aria-label',camera.title);
    camera.querySelector('span').textContent=roof?'Rooftop Cam':'Sky Cam';
    canvas.focus({preventScroll:true});
  }
  camera.onclick=toggle;
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyC'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)toggle();
  });
  const full=document.querySelector('#full');
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      if(enabled)canvas.focus();
    } catch {full.hidden=true}
  };
  const held=(a,b)=>+(keys.has(a)||keys.has(b));
  function read(kite){
    const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
    const y=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
    const scale=touch?1:clamp((850-performance.now()+lastMove)/300,0,1);
    if(x||y)kite.setSteer(x,y);else kite.setSteer(mx*scale,my*scale);
    const active=[...holds.values()];
    kite.setPull(keys.has('Space')||(buttons&1)||active.includes('pull'));
    kite.setSlack(held('ShiftLeft','ShiftRight')||(buttons&2)||active.includes('slack'));
  }
  return {read,get rooftop(){return roof},enable(value){enabled=value;reset()}};
}
