import {characters} from './characters.js';

const COOLDOWN=4000;

// Keep one pending reaction. A fresh local event outranks background banter.
// Lock objects are recreated at 12 Hz on guests, so identify them by start tick.
export function reactions(){
  const seen=new Float64Array(characters.length).fill(-1);
  let pending,until=-Infinity,last=-1;
  function offer(id,kind,now,local){
    const priority=Number(local)*2+Number(kind!=='clash');
    if(pending&&pending.expires>now&&pending.priority>priority)return;
    pending={id,kind,priority,expires:now+(kind==='clash'?850:3600)};
  }
  function cut({win,lose},player,now){
    // Give the other side a reply if one flyer just spoke.
    const local=win===player||lose===player;
    let winner=local?win===player:win.cuts%2===1;
    if(last===win.id)winner=false;
    if(last===lose.id)winner=true;
    offer(winner?win.id:lose.id,winner?'win':'loss',now,local);
  }
  function next(game,now,busy){
    for(const {a,b,start,elapsed} of game.locks){
      if(seen[a.id]>=start)continue;
      seen[a.id]=start;
      if(elapsed>15)continue;
      const local=a===game.player||b===game.player;
      const speaker=local?game.player:(start%2?a:b);
      offer(speaker.id,'clash',now,local);
    }
    if(!pending)return;
    if(pending.expires<=now){pending=null;return}
    if(now<until||busy)return;
    const line=pending;
    last=line.id;until=now+COOLDOWN;pending=null;
    return line;
  }
  function reset(){seen.fill(-1);pending=null;last=-1;until=-Infinity}
  return {cut,next,reset};
}

// Do voice discovery and speech work outside the render loop. Only this
// module's own utterance may cause cancellation on mute, page hide or round end.
export function narrator(browser,muted){
  let synth,voice,current,scheduled,watchdog;
  function refresh(){
    try{
      const voices=synth.getVoices();
      voice=voices.find(v=>/^hi[-_]IN$/i.test(v.lang))??voices.find(v=>/^en[-_]IN$/i.test(v.lang));
    }catch{voice=undefined}
  }
  try{
    synth=browser.speechSynthesis;
    if(synth&&browser.SpeechSynthesisUtterance){
      synth.addEventListener?.('voiceschanged',refresh);
      refresh();
    }else synth=null;
  }catch{synth=null}
  function stop(){
    clearTimeout(scheduled);clearTimeout(watchdog);
    scheduled=undefined;
    if(current){
      current=null;
      try{synth.cancel()}catch{}
    }
  }
  function say(profile,kind){
    if(!synth||muted()||scheduled!==undefined||current)return;
    scheduled=setTimeout(()=>{
      scheduled=undefined;
      if(muted())return;
      try{
        if(synth.speaking||synth.pending)return;
        const hindi=voice&&/^hi/i.test(voice.lang);
        const u=new browser.SpeechSynthesisUtterance(hindi?profile.hindi[kind]:profile[kind]);
        u.lang=voice?.lang??'en-IN';
        if(voice)u.voice=voice;
        u.pitch=profile.pitch;u.rate=profile.rate;u.volume=.88;
        u.onend=u.onerror=()=>{
          if(current!==u)return;
          clearTimeout(watchdog);current=null;
        };
        current=u;
        watchdog=setTimeout(stop,7500);
        synth.speak(u);
      }catch{stop()}
    },0);
  }
  return {say,stop,get busy(){return !!current||scheduled!==undefined}};
}

export function dialogue(T,camera,cast){
  const bubble=document.querySelector('#bubble'),toast=document.querySelector('#dialogue');
  const sound=document.querySelector('#sound');
  const muted=()=>document.hidden||sound.getAttribute('aria-pressed')==='true';
  const speech=narrator(window,muted),queue=reactions(),point=new T.Vector3();
  let active,hideAt=0,width,height,half;
  function resize(){
    width=innerWidth;height=innerHeight;
    half=width<600||height<500?86:109;
    bubble.style.setProperty('--bubble-width',2*half+'px');
  }
  resize();
  window.addEventListener('resize',resize);
  function hide(){
    active=null;
    bubble.hidden=toast.hidden=true;
  }
  function reset(){speech.stop();queue.reset();hide()}
  sound.addEventListener('click',()=>{if(muted())speech.stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  function cut(event,player){
    if(!document.hidden)queue.cut(event,player,performance.now());
  }
  function show(line,now){
    const profile=characters[line.id];
    active=cast[line.id];hideAt=now+3650;
    for(const el of [bubble,toast]){
      el.style.setProperty('--accent',profile.accent);
      el.querySelector('b').textContent=profile.name;
      el.querySelector('span').textContent=profile[line.kind];
    }
    toast.hidden=false;
    speech.say(profile,line.kind);
  }
  function draw(game){
    if(document.hidden)return;
    const now=performance.now();
    const line=queue.next(game,now,speech.busy);
    if(line)show(line,now);
    if(!active)return;
    if(now>=hideAt&&!speech.busy){hide();return}
    point.copy(active.crown);point.y+=.39;point.project(camera);
    const x=(point.x+1)*width*.5,y=(1-point.y)*height*.5;
    const visible=active.mesh.visible&&Math.abs(point.z)<1&&x>12&&x<width-12&&y>145&&y<height;
    if(!visible){
      if(!bubble.hidden)bubble.hidden=true;
      return;
    }
    if(bubble.hidden)bubble.hidden=false;
    // Slide the tail along the bubble near screen edges without measuring layout.
    const cx=Math.max(half+8,Math.min(width-half-8,x));
    bubble.style.setProperty('--tail',Math.round(x-cx)+'px');
    bubble.style.transform='translate3d('+Math.round(cx)+'px,'+Math.round(y-13)+'px,0) translate(-50%,-100%)';
  }
  return {draw,cut,reset};
}
