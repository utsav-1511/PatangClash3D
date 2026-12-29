// All sounds are generated in this context. The continuous voices share a
// noise buffer and stay connected so a new lock or Dheel never clicks.
export function synth(ctx){
  const master=ctx.createGain(),mix=ctx.createDynamicsCompressor();
  mix.threshold.value=-14;mix.ratio.value=5;mix.attack.value=.003;mix.release.value=.14;
  master.gain.value=0;
  mix.connect(master);master.connect(ctx.destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;

  function gain(target,level=0){
    const node=ctx.createGain();
    node.gain.value=level;node.connect(target);
    return node;
  }
  function oscillator(type,hz){
    const o=ctx.createOscillator();
    o.type=type;o.frequency.value=hz;
    return o;
  }
  function noiseSource(loop){
    const n=ctx.createBufferSource();
    n.buffer=noise;n.loop=loop;
    return n;
  }
  function band(target,hz,q){
    const filter=ctx.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    filter.connect(target);
    return filter;
  }
  function play(source,target){
    source.connect(target);source.start();
    return source;
  }

  // A broad rush of air with a softer resonant whistle above it.
  const breeze=gain(mix),low=band(breeze,300,.75),high=band(gain(breeze,.28),920,2.5);
  const air=play(noiseSource(true),low);
  air.connect(high);

  // The wooden reel ticks faster as more line pays out.
  const spool=gain(mix),ratchet=gain(spool,.55);
  const spin=play(oscillator('sine',34),gain(ratchet.gain,.41));
  const reel=play(oscillator('triangle',146),gain(ratchet,.13));
  play(noiseSource(true),band(ratchet,1240,2));

  // Inharmonic overtones and frequency modulation give the line a metallic edge.
  const buzz=gain(mix),wire=play(oscillator('triangle',185),buzz);
  const overtone=play(oscillator('sine',480),gain(buzz,.28));
  play(oscillator('sine',37),gain(wire.frequency,16));

  const active=new Set();
  function mute(off){
    const t=ctx.currentTime;
    master.gain.setTargetAtTime(off?0:.75,t,.008);
    if(off){
      // Cancel future hits too, so unmuting can't replay a queued fanfare.
      for(const source of active)source.stop(t+.04);
      active.clear();
      for(const node of [breeze,spool,buzz])node.gain.setTargetAtTime(0,t,.008);
    }
  }
  function continuous(speed,wind,dusk,slack,progress){
    const t=ctx.currentTime;
    const gust=Math.max(0,wind-9);
    const pitch=215+speed*30+gust*24+dusk*115;
    low.frequency.setTargetAtTime(pitch,t,.14);
    high.frequency.setTargetAtTime(pitch*2.45,t,.16);
    air.playbackRate.setTargetAtTime(.8+speed*.023+gust*.025,t,.14);
    breeze.gain.setTargetAtTime(.115+.002*speed+.026*dusk,t,.18);
    spin.frequency.setTargetAtTime(27+speed*2.1,t,.06);
    reel.frequency.setTargetAtTime(135+speed*10,t,.06);
    spool.gain.setTargetAtTime(slack ? .2 : 0,t,slack ? .038 : .021);
    const hz=165+350*progress*progress;
    wire.frequency.setTargetAtTime(hz,t,.032);
    overtone.frequency.setTargetAtTime(hz*2.57,t,.032);
    buzz.gain.setTargetAtTime(progress>0 ? .022+.049*progress : 0,t,.016);
  }

  // Schedule short transients on the audio clock, independent of frame rate.
  function hit(source,time,length,volume,attack,filterHz=0){
    const env=gain(mix);
    env.gain.setValueAtTime(0,time);
    env.gain.linearRampToValueAtTime(volume,time+attack);
    env.gain.exponentialRampToValueAtTime(.00001,time+length);
    source.connect(filterHz?band(env,filterHz,.9):env);
    active.add(source);
    source.onended=()=>{active.delete(source);source.disconnect();env.disconnect()};
    source.start(time);source.stop(time+length+.01);
  }
  function tone(time,hz,volume,length,end=hz,attack=.004){
    const o=oscillator('sine',hz);
    if(hz!==end){
      o.frequency.setValueAtTime(hz,time);
      o.frequency.exponentialRampToValueAtTime(end,time+length*.36);
    }
    hit(o,time,length,volume,attack);
  }
  function bell(t,hz,v){
    tone(t,hz,v,.86);
    tone(t,hz*2.013,v*.39,.48);
    tone(t,hz*3.82,v*.16,.23);
  }
  function dhol(t,v){
    tone(t,186,v,.43,75);
    tone(t,286,v*.48,.23,155);
    hit(noiseSource(false),t,.092,v*.65,.002,930);
  }
  function cut(level){
    const t=ctx.currentTime;
    hit(noiseSource(false),t,.082,.52*level,.001,4100);
    tone(t,2010,.145*level,.105,375,.001);
    dhol(t+.048,.28*level);
    bell(t+.075,814,.126*level);
    bell(t+.168,1221,.088*level);
    dhol(t+.235,.17*level);
  }
  function beep(seconds){
    tone(ctx.currentTime,seconds===1?1190:890,.145,seconds===1 ? .31 : .2);
  }
  function fanfare(){
    const t=ctx.currentTime+.018;
    dhol(t,.3);dhol(t+.145,.16);dhol(t+.45,.26);
    for(const [delay,hz] of [[0,392],[.14,490],[.25,588],[.45,784]]){
      bell(t+delay,hz,.135);
      tone(t+delay,hz/2,.098,.54,hz/2,.015);
    }
    bell(t+.49,1176,.071);
  }
  return {mute,continuous,cut,beep,fanfare};
}
