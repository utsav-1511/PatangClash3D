const SUPABASE_URL = 'https://zheltahorfwtaqyfnfxb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_57SfIHuDCb5TWveHhs64YA_KlumvrhH';

const CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const publicRooms=Array.from({length:5},(_,i)=>'patang-public-'+(i+1));
const events=['input','snapshot','pench_start','kite_cut','round_restart','replay'];
export const validCode=value=>typeof value==='string'&&/^[A-Z]{4}$/.test(value);
export function roomCode(){
  return Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>String.fromCharCode(65+n%26)).join('');
}
let loading;
async function loadClient(){
  if(SUPABASE_URL.startsWith('YOUR_')||SUPABASE_ANON_KEY.startsWith('YOUR_')||
    !SUPABASE_ANON_KEY||!navigator.onLine)return null;
  // No CDN dependency on the offline path. Reuse the script across matches.
  if(!window.supabase){
    loading??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=CDN;script.onload=resolve;
      script.onerror=()=>{script.remove();loading=null;reject(new Error('CDN unavailable'))};
      document.head.append(script);
    });
    await loading;
  }
  return window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    realtime:{heartbeatIntervalMs:5000}
  });
}

export function members(state){
  const list=[];
  for(const [key,rows] of Object.entries(state)){
    if(!Array.isArray(rows)||!/^[-\w]{1,64}$/.test(key))continue;
    const p=rows.find(row=>row?.id===key&&Number.isSafeInteger(row.joinedAt)&&row.joinedAt>0&&
      typeof row.nickname==='string'&&Number.isInteger(row.kiteDesign)&&row.kiteDesign>=0&&row.kiteDesign<4);
    if(p)list.push({id:key,joinedAt:p.joinedAt,nickname:p.nickname.trim().slice(0,18)||'Player',kiteDesign:p.kiteDesign});
  }
  return list.sort((a,b)=>a.joinedAt-b.joinedAt||(a.id<b.id?-1:1));
}

// Subscribe as a spectator first. Only the selected channel gets a Presence row.
// Quick play has a hard two-second budget. Explicit invitations allow more
// time for a cold CDN load, WebSocket handshake and initial Presence sync.
export function connect({mode,code,nickname,kiteDesign},clientFactory=loadClient,deadline=mode==='quick'?2000:12000){
  return new Promise(resolve=>{
    let client,selected,settled=false,closed=false;
    const channels=new Set();
    const timer=setTimeout(()=>finish(null),deadline);
    function remove(c){
      if(channels.delete(c))client.removeChannel(c).catch(()=>{});
    }
    function close(){
      if(closed)return;
      closed=true;
      globalThis.removeEventListener?.('offline',lost);
      globalThis.removeEventListener?.('pagehide',lost);
      for(const c of channels)remove(c);
      client?.realtime.disconnect();
    }
    function finish(result){
      if(settled)return;
      settled=true;clearTimeout(timer);
      if(!result?.channel)close();
      resolve(result);
    }
    function lost(){
      if(closed)return;
      if(!settled)return finish(null);
      close();selected?.onDrop?.();
    }
    async function open(){
      client=await clientFactory();
      if(closed||!client)return finish(null);
      const id=Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(16).padStart(8,'0')).join('');
      function probe(name){
        return new Promise(ready=>{
          const channel=client.channel(name,{config:{presence:{key:id},broadcast:{self:false,ack:true}}});
          channels.add(channel);
          let subscribed=false,synced=false;
          const room={channel,id,name,people:[],close,send(event,data){
            if(closed)return;
            channel.send({type:'broadcast',event,payload:{id,data}},{timeout:3000})
              .then(status=>{if(status!=='ok')lost()},lost);
          }};
          function check(){
            if(subscribed&&synced)ready(room);
          }
          channel.on('presence',{event:'sync'},()=>{
            if(!channels.has(channel))return;
            synced=true;
            room.people=members(channel.presenceState()).slice(0,8);
            check();
            if(selected!==room)return;
            if(!room.people.some(p=>p.id===id)){
              if(settled)lost();
              else if(room.people.length===8)finish(mode==='quick'?null:{error:'Room full'});
              return;
            }
            if(!settled)finish(room);
            else room.onChange?.();
          });
          for(const event of events)channel.on('broadcast',{event},({payload})=>{
            if(!closed&&selected===room&&payload&&payload.id!==id)
              room.onMessage?.(event,payload.id,payload.data);
          });
          channel.subscribe(status=>{
            if(!channels.has(channel))return;
            if(status==='SUBSCRIBED'){subscribed=true;check()}
            else{
              if(selected===room)lost();
              else{remove(channel);ready(null)}
            }
          });
        });
      }
      if(mode==='quick'){
        // Let simultaneous probes coalesce, but don't wait for a stalled channel.
        const choices=[];
        const first=new Promise(resolveFirst=>{
          Promise.all(publicRooms.map(async name=>{
            const r=await probe(name);
            if(r&&r.people.length<8){choices.push(r);resolveFirst()}
          })).then(resolveFirst,()=>finish(null));
        });
        await first;
        await new Promise(done=>setTimeout(done,40));
        selected=choices.filter(r=>channels.has(r.channel)&&r.people.length<8)
          .sort((a,b)=>b.people.length-a.people.length||a.name.localeCompare(b.name))[0];
      }else if(mode==='create'){
        for(let i=0;i<5&&!closed;i++){
          const r=await probe(roomCode());
          if(!r||!r.people.length){selected=r;break}
          remove(r.channel);
        }
      }else if(validCode(code)){
        selected=await probe(code);
        if(selected&&!selected.people.length)return finish({error:'Room not found'});
        if(selected?.people.length===8)return finish({error:'Room full'});
      }
      if(closed||!selected)return finish(null);
      for(const c of channels)if(c!==selected.channel)remove(c);
      globalThis.addEventListener?.('offline',lost);
      globalThis.addEventListener?.('pagehide',lost);
      // Keep a late joiner's clock skew from preempting an established host.
      const joinedAt=Math.max(Date.now(),(selected.people.at(-1)?.joinedAt??0)+1);
      const status=await selected.channel.track({id,nickname,kiteDesign,joinedAt});
      if(status!=='ok')lost();
    }
    open().catch(lost);
  });
}
