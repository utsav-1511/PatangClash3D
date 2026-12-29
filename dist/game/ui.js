import {connect,validCode} from './network.js';
import {standings} from './match.js';
import {STEP,clamp} from './flight.js';

export const designs=[
  {name:'Gulal',ink:['#ff2452','#302278']},
  {name:'Peacock',paint:[0x12dace,0x143996],ink:['#12dace','#143996']},
  {name:'Marigold',paint:[0xffbb21,0xea3423],ink:['#ffbb21','#ea3423']},
  {name:'Jamun',paint:[0xac60ff,0x49127c],ink:['#ac60ff','#49127c']}
];
const id=name=>document.getElementById(name);
const ordinal=n=>n+(['th','st','nd','rd'][n]||'th');
const write=(el,value)=>{if(el.textContent!==String(value))el.textContent=value};

function choice({name,ink:[a,b]},index){
  const marks=[
    '<path d="M40 12 63 35 40 58 17 35Z" stroke-dasharray="3 4" stroke-width="3"/>',
    '<path d="M16 33 38 11M18 42 47 13M33 57 61 29M42 60 64 38" stroke-width="4"/>',
    Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+' 40 35)" d="M37 28 40 15 43 28Z" fill="#fff1ac"/>').join(''),
    '<path d="m26 28 14-9 14 9m-28 14 14 9 14-9" stroke-width="4"/>'
  ];
  return `<label class="choice" title="${name}">
    <input type="radio" name="kite" value="${index}" aria-label="${name}" ${index===0?'checked':''}>
    <svg viewBox="0 0 80 82" aria-hidden="true">
      <path d="M40 64q0 12 16 12t15 5" fill="none" stroke="${a}" stroke-width="3"/>
      <path d="m47 69 5 5-6 4m11-6 6 5-6 4" fill="#ffd341"/>
      <path d="M40 1 74 35 40 70 6 35Z" fill="${b}" stroke="#160c32" stroke-width="3"/>
      <path d="M40 1 74 35H6Z" fill="${a}"/>
      <path d="M40 4 71 35 40 67 9 35Z" fill="none" stroke="#fff0b8" stroke-width="2"/>
      <path d="M9 35 40 4 71 35 40 67Z" stroke="#ffac24" stroke-width="3" fill="none"/>
      <g fill="none" stroke="#fff5cb">${marks[index]}<path d="M40 2v65M8 35q32-20 64 0"/></g>
      <circle cx="40" cy="35" r="8" fill="#ffbd16" stroke="#fff7ba" stroke-width="2"/>
      <circle cx="40" cy="35" r="4" fill="#ff602b"/>
    </svg></label>`;
}

export function interfaceLayer({start,preview,select,replay}){
  const form=id('start'),feed=id('feed'),meter=id('tension');
  let rankDirty=true,selected=0,nickname='Player',feedUntil=0,priorityUntil=0;
  const hud={};
  for(const key of ['time','wind','alt','score','cuts','combo','rank','boost','mode','round','double','pull','slack'])hud[key]=id(key);
  document.body.classList.toggle('tactile',navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches);
  id('choices').innerHTML=designs.map(choice).join('');
  form.addEventListener('change',event=>{
    if(event.target.name==='kite'){selected=Number(event.target.value);select(selected)}
  });
  function screen(name){
    document.body.dataset.screen=name;
    id('lobby').hidden=name!=='start';id('finish').hidden=name!=='end';
    feed.hidden=true;feedUntil=priorityUntil=0;
  }
  const code=id('code'),info=id('connecting'),notice=id('notice');
  let noticeTimer,busy=false;
  function toast(text){
    clearTimeout(noticeTimer);notice.textContent=text;notice.hidden=false;
    noticeTimer=setTimeout(()=>notice.hidden=true,2600);
  }
  function status(room,host){
    id('room').hidden=!room;
    if(!room){toast('Offline Arena — 7 Bots');return}
    const privateCode=validCode(room.name);
    const label=privateCode?'Room '+room.name:'Arena '+room.name.at(-1);
    write(id('room-name'),label+' · '+room.people.length+'/8'+(host?' · Host':''));
    id('invite').hidden=!privateCode;
    id('invite').onclick=async()=>{
      const link=new URL(location.href);link.search='?room='+room.name;link.hash='';
      try{
        await navigator.clipboard.writeText(link.href);
        toast('Invite link copied');
      }catch{window.prompt('Copy Invite Link',link.href)}
    };
  }
  function playing(){
    screen('play');rankDirty=true;
    id('arena').focus({preventScroll:true});
  }
  function pending(value){
    busy=value;form.setAttribute('aria-busy',String(value));
    for(const el of form.querySelectorAll('input,button'))el.disabled=value;
  }
  async function play(mode){
    if(busy)return;
    const key=code.value.toUpperCase();
    if(mode==='join'&&!validCode(key)){
      info.hidden=false;write(info,'Enter a four-letter room code');code.focus();return;
    }
    nickname=id('nickname').value.trim()||'Player';
    pending(true);
    info.hidden=false;write(info,'Connecting…');
    const room=await connect({mode,code:key,nickname,kiteDesign:selected});
    pending(false);
    if(room?.error){write(info,room.error);code.select();return}
    info.hidden=true;playing();start(selected,room);
    if(!room)status(null);
  }
  code.oninput=()=>{code.value=code.value.replace(/[^a-z]/gi,'').toUpperCase();info.hidden=true};
  code.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();play('join')}};
  form.onsubmit=e=>{e.preventDefault();play('quick')};
  id('create').onclick=()=>play('create');
  id('join').onclick=()=>play('join');
  id('again').onclick=()=>replay(selected);
  id('change').onclick=()=>{
    screen('start');preview(selected);notice.hidden=true;id('room').hidden=true;
    id('lobby').scrollTop=0;
    form.querySelector(':checked').focus({preventScroll:true});
  };
  pending(false);
  const invite=new URL(location.href).searchParams.get('room')?.toUpperCase();
  if(validCode(invite)){code.value=invite;queueMicrotask(()=>play('join'))}

  function cut({win,lose},tick){
    rankDirty=true;
    const personal=win.local||lose.local;
    if(!personal&&(tick<priorityUntil||innerWidth<560))return;
    feed.textContent=!win.local?(win.name+' cut '+(!lose.local?lose.name:'your line')+'!'):'You cut '+lose.name+'!';
    feedUntil=tick+(personal?140:94);
    if(personal)priorityUntil=feedUntil;
    feed.hidden=false;
    feed.getAnimations().forEach(a=>a.cancel());
    feed.animate([{opacity:0,translate:'12px 0'},{opacity:1,translate:'0 0'}],{duration:145});
  }
  function update(game){
    const {round,slots,tick}=game,player=game.player,{kite}=player,p=kite.state;
    const t=round.seconds;
    write(hud.time,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'));
    hud.double.hidden=!round.final;
    hud.round.parentNode.classList.toggle('sudden',round.final);
    write(hud.score,player.score);write(hud.cuts,player.cuts);write(hud.combo,'×'+player.combo);
    if(tick===0||rankDirty||player.owner){
      write(hud.rank,ordinal(standings(slots).indexOf(player)+1));
      rankDirty=false;
    }
    write(hud.wind,Math.round(p.wind));write(hud.alt,Math.round(p.y));
    if(tick>=feedUntil&&!feed.hidden)feed.hidden=true;
    hud.boost.hidden=!player.boost||!!player.down;
    if(!hud.boost.hidden)write(hud.boost,'↑  +25% tension  ·  '+Math.ceil(player.boost*STEP)+'s');
    const value=player.down?0:Math.round(p.tension*100);
    if(meter.getAttribute('aria-valuenow')!==String(value)){
      meter.setAttribute('aria-valuenow',value);
      meter.style.setProperty('--value',clamp(50+value*.48,2,98)+'%');
    }
    write(hud.mode,player.down?'Relaunch':'Tension');
    for(const key of ['pull','slack']){
      const held=String(kite.mode===key);
      if(hud[key].getAttribute('aria-pressed')!==held)hud[key].setAttribute('aria-pressed',held);
    }
  }
  function finish({slots,player}){
    const list=standings(slots);
    const label=id('room').hidden?'Quick Arena':id('room-name').textContent.split(' · ')[0];
    write(document.querySelector('.finish-heading p'),label+' · Final standings');
    const rank=list.indexOf(player)+1;
    write(id('place'),ordinal(rank));
    write(id('finish-title'),rank===1?'YOU WIN!':'ROUND OVER');
    const board=id('board');board.replaceChildren();
    list.forEach((s,i)=>{
      const row=board.insertRow();
      row.insertCell().textContent=ordinal(i+1);
      const pilot=row.insertCell(),mark=document.createElement('span');
      mark.style.background=s.bot?'#'+s.paint[0].toString(16).padStart(6,'0'):designs[s.design??selected].ink[0];
      pilot.append(mark,s.local?nickname:s.name);
      if(s.local){
        row.className='me';
        const you=document.createElement('small');you.textContent='You';pilot.append(you);
      }
      row.insertCell().textContent=s.cuts;row.insertCell().textContent=s.score;
    });
    screen('end');id('finish').scrollTop=0;
    id('again').focus({preventScroll:true});
  }
  return {cut,update,finish,playing,status};
}
