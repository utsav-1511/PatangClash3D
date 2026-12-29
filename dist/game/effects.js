import {atmosphere} from './atmosphere.js';
import {clamp,STEP} from './flight.js';
import {contact,leader} from './combat.js';

const colors=['#ff3060','#ffcd28','#21ebe6','#fff5ae','#8532f1','#72ef72'];
const front=p=>p.z<1&&p.z>=-1;
const visible=p=>front(p)&&p.x>0&&p.y>0&&p.x<innerWidth&&p.y<innerHeight;

function project(camera,v){
  const p=v.clone().project(camera);
  p.x=(1+p.x)*innerWidth*.5;p.y=(1-p.y)*innerHeight*.5;
  return p;
}
function stroke(ctx,camera,nodes,color,width){
  ctx.beginPath();
  let connected=false;
  for(const v of nodes){
    const p=project(camera,v);
    if(!front(p)){connected=false;continue}
    if(connected)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
    connected=true;
  }
  ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function thread(ctx,camera,slot,d){
  const {line,kite,id,lock}=slot;
  if(id){
    stroke(ctx,camera,line,'#3e214b99',lock?3:2);
    stroke(ctx,camera,line,lock?'#ffdf5a':'#fff7d5ce',lock?1.7:1);
    return;
  }
  const active=kite.mode!=='free',glow=kite.mode==='pull'?'#ff0d25':'#359dff';
  ctx.shadowColor=glow;ctx.shadowBlur=active?14*d:0;
  stroke(ctx,camera,line,active?glow:'#5a2b4ca6',active?5:2.6);
  if(active)ctx.stroke();
  ctx.shadowBlur=0;ctx.lineWidth=active?2.25:1.4;
  ctx.strokeStyle=kite.mode==='pull'?'#ff645c':kite.mode==='slack'?'#e4ffff':'#fff6ca';ctx.stroke();
}

function sparks(ctx,p,time){
  if(!visible(p))return;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.shadowColor='#ff8500';ctx.shadowBlur=7;ctx.lineCap='round';
  for(let i=0;i<25;i++){
    const age=(time*2.8+i*.347)%1,angle=i*2.4;
    const r=age*(22+18*Math.cos(i*2)) + 3;
    const x=Math.cos(angle),y=Math.sin(angle),fall=14*age*age;
    ctx.globalAlpha=1-age*age;ctx.lineWidth=2.7-age*1.7;
    ctx.beginPath();ctx.moveTo(r*x,r*y+fall);ctx.lineTo((r+6)*x,(r+6)*y+fall);
    ctx.strokeStyle=i%3?'#ffde3b':'#fff7b7';ctx.stroke();
  }
  ctx.globalAlpha=1;ctx.fillStyle='#fffadb';
  ctx.beginPath();ctx.arc(0,0,5+Math.sin(time*40),0,2*Math.PI);ctx.fill();
  ctx.restore();
}
// Distribute the pull on either side of a lock, preserving the original
// bow and both endpoints. No per-node velocities or rope solver needed.
export function pin(nodes,at,point){
  const last=nodes.length-1,index=clamp(Math.round(at),1,last-1);
  const delta=point.clone().sub(nodes[index]);
  for(let i=1;i<last;i++){
    nodes[i].addScaledVector(delta,i<=index?i/index:(last-i)/(last-index));
  }
  return index;
}
function burst(event,tick,camera){
  const {lose,point,at}=event;
  const pieces=Array.from({length:54},(_,i)=>{
    const v=point.clone().set(Math.random()-.5,Math.random()-.25,Math.random()-.5);
    return {v:v.normalize().multiplyScalar(1.4+Math.random()*4),color:colors[i%colors.length]};
  });
  // Store both ends at the actual cut, then reel them back independently.
  const nodes=lose.nodes.map(v=>v.clone()),index=pin(nodes,at,point);
  const halves=[nodes.slice(0,index),nodes.slice(index+1).reverse()];
  // A steep climb can put the knot below the screen. Keep the celebration
  // visible at the player sail while the snapped line recoils at the knot.
  const player=event.win.id?lose:event.win;
  const origin=!player.id&&!visible(project(camera,point))?player.nodes[6]:point;
  return {...event,tick,pieces,halves,origin};
}
function debris(ctx,camera,fx,age){
  const {point,pieces,halves}=fx;
  const t=age-.82*Math.min(.35,age);
  if(t<.5){
    ctx.globalAlpha=1-t*2;
    for(const half of halves){
      if(!half.length)continue;
      const nodes=half.concat(point).map((v,i)=>{
        const q=v.clone().lerp(half[0],t*1.75);
        q.y-=i*t*t*1.9;
        q.x+=i*.07*Math.sin(19*t)*Math.min(1,t*10);
        return q;
      });
      stroke(ctx,camera,nodes,'#fff4b4',2);
    }
    ctx.globalAlpha=1;
  }
  for(const {v,color} of pieces){
    const q=fx.origin.clone().addScaledVector(v,t);
    q.y-=t*t*4.8;
    const p=project(camera,q);
    if(!visible(p))continue;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(t*v.x*4+v.y);
    ctx.globalAlpha=clamp(1.3-t,0,1);ctx.fillStyle=color;
    ctx.fillRect(-3,-2,7,4*Math.cos(10*t+v.y));ctx.restore();
  }
}

function badge(ctx,x,y,label,color,progress){
  ctx.font='600 13px Barlow, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const w=Math.ceil(ctx.measureText(label).width)+20;
  ctx.fillStyle='#281936dd';ctx.beginPath();ctx.roundRect(x-w/2,y-11,w,23,10);ctx.fill();
  ctx.fillStyle=color;ctx.fillText(label,x,y);
  if(progress!==undefined)ctx.fillRect(x-w/2+8,y+9,(w-16)*progress,2);
}

export function effects(camera){
  const canvas=document.createElement('canvas');
  canvas.style.pointerEvents='none';canvas.setAttribute('aria-hidden','true');
  document.querySelector('#arena').after(canvas);
  const ctx=canvas.getContext('2d');
  const banner=document.querySelector('#result'),score=document.querySelector('#score');
  const combo=document.querySelector('#combo'),respawn=document.querySelector('#respawn');
  const air=atmosphere(camera,ctx);
  const timer=document.querySelector('#time'),bonus=document.querySelector('#double');
  const boost=document.querySelector('#boost'),recap=document.querySelector('#recap');
  let bursts=[],shake=0,roundNumber=1;
  function readouts(round,player){
    if(round.number!==roundNumber){
      roundNumber=round.number;bursts=[];shake=0;
      score.textContent='0';combo.hidden=banner.hidden=true;
      recap.textContent='Round '+(roundNumber-1)+'  ·  '+round.previous.score+' pts  ·  Rank '+round.previous.rank+'/8';
    }
    recap.hidden=!round.previous||round.elapsed>180;
    const sec=round.seconds;
    const label=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    if(timer.textContent!==label)timer.textContent=label;
    bonus.hidden=!round.final;
    boost.hidden=!player.boost||!!player.down;
    if(!boost.hidden){
      const msg='↑  +25% tension  ·  '+Math.ceil(player.boost*STEP)+'s';
      if(boost.textContent!==msg)boost.textContent=msg;
    }
  }
  function cut(event,tick){
    const {win,lose,points,point}=event;
    bursts.push(burst(event,tick,camera));
    if(win.id&&lose.id){
      if(visible(project(camera,point)))shake=Math.max(shake,.24);
      return;
    }
    shake=1;
    score.textContent=String((win.id?lose:win).score);
    combo.hidden=!!win.id||win.combo<2;
    combo.textContent='×'+win.combo;
    banner.querySelector('span').textContent=win.id?win.name+' cut your line':'+'+points+'  ·  You cut '+lose.name;
    banner.hidden=false;
    banner.getAnimations().forEach(a=>a.cancel());
    const animation=banner.animate([
      {scale:'.45',opacity:0},{scale:'1.12',opacity:1,offset:.14},
      {scale:'1',opacity:1,offset:.26},{scale:'1',opacity:1,offset:.78},
      {scale:'1.16',opacity:0}
    ],{duration:1450,easing:'ease-out'});
    animation.onfinish=()=>banner.hidden=true;
  }
  function shakeCamera(tick,elapsed){
    if(shake<=0)return;
    camera.position.x+=Math.sin(tick*2.4)*shake*.075;
    camera.position.y+=Math.cos(tick*1.7)*shake*.05;
    camera.updateMatrixWorld();
    shake=Math.max(0,shake-elapsed*3);
  }
  function draw(game){
    const d=Math.min(devicePixelRatio,1.65,Math.sqrt(2900000/(innerWidth*innerHeight))),w=innerWidth,h=innerHeight;
    if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){
      canvas.width=w*d;canvas.height=h*d;
    }
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
    const player=game.slots[0];
    air(game);readouts(game.round,player);
    respawn.hidden=!player.down;
    if(player.down){
      const countdown='Back in '+Math.ceil(player.down*STEP)+'s';
      if(respawn.textContent!==countdown)respawn.textContent=countdown;
    }
    for(const lock of game.locks){
      const {a,b,at,bt}=lock;
      const point=contact(lock,a.line,b.line);
      // Pin an interior node on each six-span string until the lock ends.
      pin(a.line,at,point);pin(b.line,bt,point);
      lock.screen=project(camera,point);
    }
    for(const slot of game.slots)if(slot.id&&!slot.down)thread(ctx,camera,slot,d);
    if(!player.down)thread(ctx,camera,player,d);
    const labels=[];
    const lockY=Math.max(78,h*.235);
    if(player.lock)labels.push({x:w*.5,y:lockY});
    for(const slot of game.slots){
      if(!slot.id||slot.down||slot.lock||!slot.view.kite.visible)continue;
      const p=project(camera,slot.view.kite.position);
      p.y-=h*.1/Math.max(.7,(camera.position.z-slot.view.kite.position.z)/11);
      if(!visible(p)||p.x<50||p.x>w-50||p.y<80||p.y>h-95)continue;
      if(Math.abs(p.x-w*.5)<h*.16+32&&Math.abs(p.y-h*.46)<h*.18)continue;
      if(labels.some(q=>Math.abs(p.x-q.x)<145&&Math.abs(p.y-q.y)<26))continue;
      labels.push(p);badge(ctx,p.x,p.y,slot.name,'#fff6db');
    }
    for(const lock of game.locks){
      const p=lock.screen;
      sparks(ctx,p,lock.elapsed*STEP);
      const winner=leader(lock);
      const edge=winner.id?winner.name+' leads':'You lead';
      if(lock===player.lock){
        badge(ctx,w*.5,lockY,'PENCH LOCK   •   '+edge,'#ffdb54',lock.elapsed/lock.duration);
      }else if(visible(p)&&p.y>64&&!(player.lock&&Math.abs(p.x-w*.5)<180&&Math.abs(p.y-39-lockY)<28)){
        badge(ctx,clamp(p.x,75,w-75),p.y-39,edge,'#ffdb54',lock.elapsed/lock.duration);
      }
    }
    bursts=bursts.filter(fx=>(game.tick-fx.tick)*STEP<1.6);
    for(const fx of bursts){
      const age=(game.tick-fx.tick)*STEP;
      debris(ctx,camera,fx,age);
      if(!fx.win.id||!fx.lose.id||age>1.05)continue;
      const p=project(camera,fx.point);
      if(!visible(p))continue;
      ctx.save();ctx.translate(p.x,p.y-18-age*45);ctx.rotate(-.09);
      ctx.globalAlpha=Math.min(1,(1.05-age)*4);
      ctx.scale(Math.min(1,.55+age*4),Math.min(1,.55+age*4));
      ctx.font='italic 900 24px Title, sans-serif';ctx.textAlign='center';
      ctx.lineWidth=5;ctx.strokeStyle='#301942';ctx.fillStyle='#ffde42';
      ctx.strokeText('KAI PO CHE!',0,0);ctx.fillText('KAI PO CHE!',0,0);
      ctx.restore();
    }
  }
  return {draw,cut,shakeCamera};
}
