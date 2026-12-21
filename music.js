/* Apex GP — original generative soundtrack (synthesised live, no samples) */
(function(){
const A=window.AGP=window.AGP||{};
const mtof=m=>440*Math.pow(2,(m-69)/12);
A.Music=function(AC,dest,nb){
 const out=AC.createGain();out.gain.value=0;out.connect(dest);
 const bus=AC.createDynamicsCompressor();bus.threshold.value=-14;bus.ratio.value=3;bus.connect(out);
 const dl=AC.createDelay(1),fb=AC.createGain(),wet=AC.createGain(),lpD=AC.createBiquadFilter();lpD.type='lowpass';lpD.frequency.value=2600;
 fb.gain.value=.33;wet.gain.value=.24;dl.connect(lpD);lpD.connect(fb);fb.connect(dl);lpD.connect(wet);wet.connect(bus);
 const noise=()=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;return s};
 const env=(g,t,a,pk,d,end)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d);return t+a+d+(end||.02)};
 function kick(t,v){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(155,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);o.connect(g);g.connect(bus);o.start(t);o.stop(env(g,t,.002,.95*v,.32))}
 function snare(t,v){const n=noise(),bp=AC.createBiquadFilter(),g=AC.createGain();bp.type='bandpass';bp.frequency.value=1900;bp.Q.value=.7;n.connect(bp);bp.connect(g);g.connect(bus);n.start(t,Math.random());n.stop(env(g,t,.001,.42*v,.17));
  const o=AC.createOscillator(),g2=AC.createGain();o.type='triangle';o.frequency.value=190;o.connect(g2);g2.connect(bus);o.start(t);o.stop(env(g2,t,.001,.22*v,.08))}
 function hat(t,v,open){const n=noise(),hp=AC.createBiquadFilter(),g=AC.createGain();hp.type='highpass';hp.frequency.value=7200;n.connect(hp);hp.connect(g);g.connect(bus);n.start(t,Math.random());n.stop(env(g,t,.001,.12*v,open?.22:.045))}
 function bass(t,m,d,v){const o=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=mtof(m);lp.type='lowpass';lp.Q.value=6;
  lp.frequency.setValueAtTime(1600,t);lp.frequency.exponentialRampToValueAtTime(260,t+d*.8);o.connect(lp);lp.connect(g);g.connect(bus);o.start(t);o.stop(env(g,t,.004,.24*v,d))}
 function pad(t,notes,d,v){notes.forEach(m=>[-7,7].forEach(dt=>{const o=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=mtof(m);o.detune.value=dt;lp.type='lowpass';lp.frequency.value=1300;
  o.connect(lp);lp.connect(g);g.connect(bus);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.022*v,t+d*.3);g.gain.linearRampToValueAtTime(0,t+d*1.05);o.start(t);o.stop(t+d*1.1)}))}
 function pluck(t,m,v){const o=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o.type='square';o.frequency.value=mtof(m);lp.type='lowpass';lp.frequency.setValueAtTime(3200,t);lp.frequency.exponentialRampToValueAtTime(700,t+.15);
  o.connect(lp);lp.connect(g);g.connect(bus);g.connect(dl);o.start(t);o.stop(env(g,t,.003,.06*v,.17))}
 function impact(t){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(30,t+.9);o.connect(g);g.connect(bus);o.start(t);o.stop(env(g,t,.003,1,1.2));
  const n=noise(),hp=AC.createBiquadFilter(),g2=AC.createGain();hp.type='highpass';hp.frequency.value=3000;n.connect(hp);hp.connect(g2);g2.connect(bus);g2.connect(dl);n.start(t,Math.random());n.stop(env(g2,t,.002,.32,1.6));
  const n2=noise(),lp=AC.createBiquadFilter(),g3=AC.createGain();lp.type='lowpass';lp.frequency.value=500;n2.connect(lp);lp.connect(g3);g3.connect(bus);n2.start(t,Math.random());n2.stop(env(g3,t,.002,.6,.5))}
 function riser(t,d){const n=noise(),bp=AC.createBiquadFilter(),g=AC.createGain();bp.type='bandpass';bp.Q.value=4;bp.frequency.setValueAtTime(300,t);bp.frequency.exponentialRampToValueAtTime(6000,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+d*.95);g.gain.linearRampToValueAtTime(0,t+d);n.connect(bp);bp.connect(g);g.connect(bus);n.start(t,Math.random());n.stop(t+d+.05);
  const o=AC.createOscillator(),og=AC.createGain();o.type='sawtooth';o.frequency.setValueAtTime(55,t);o.frequency.exponentialRampToValueAtTime(220,t+d);og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(.08,t+d);o.connect(og);og.connect(bus);o.start(t);o.stop(t+d+.02)}
 function lead(t,m,d,v){const g=AC.createGain(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;lp.connect(g);g.connect(bus);g.connect(dl);
  const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=5.6;lg.gain.value=6;lfo.connect(lg);
  ['sawtooth','square'].forEach((ty,k)=>{const o=AC.createOscillator();o.type=ty;o.frequency.value=mtof(m);o.detune.value=k?-6:6;lg.connect(o.detune);o.connect(lp);o.start(t);o.stop(t+d+.25)});lfo.start(t);lfo.stop(t+d+.25);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055*v,t+.02);g.gain.setValueAtTime(.05*v,t+d);g.gain.exponentialRampToValueAtTime(.0008,t+d+.22)}

 // songs: chord progressions written for this game; melodies are generated from a fixed seed
 const SONGS={
  menu:{bpm:96,prog:[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],kick:[0,10],snare:[4,12],hat:[0,2,4,6,8,10,12,14],bass:[0,3,6,10],arp:2,lead:'B',seed:7},
  race:{bpm:134,prog:[[50,53,57],[46,50,53],[48,52,55],[45,48,52]],kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],h16:1,bass:[0,2,4,6,8,10,12,14],oct:1,arp:1,lead:'B',seed:3},
  title:{bpm:100,prog:[[45,48,52],[45,48,52],[41,45,48],[43,47,50],[40,43,47],[45,48,52],[41,45,48],[43,47,50]],kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],h16:1,bass:[0,2,4,6,8,10,12,14],oct:1,arp:1,lead:'all',seed:23,intro:1},
  hl:{bpm:124,prog:[[52,55,59],[48,52,55],[50,53,57],[47,50,55]],kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],h16:1,bass:[0,3,6,8,11,14],oct:1,arp:1,lead:'all',seed:19},
  podium:{bpm:112,prog:[[48,52,55],[53,57,60],[55,59,62],[48,52,55]],kick:[0,8],snare:[12],roll:1,hat:[0,4,8,12],bass:[0,6,8],arp:0,lead:'all',seed:11,fan:1}};
 Object.values(SONGS).forEach(sg=>{let r=sg.seed;const rnd=()=>{r=(r*16807)%2147483647;return r/2147483647};sg.mel=[];
  for(let b=0;b<4;b++){const ch=sg.prog[b],tones=[ch[0]+12,ch[1]+12,ch[2]+12,ch[0]+24];
   for(let s=0;s<16;s++){let n=0;if(sg.fan){if([0,3,4,6,8,12].includes(s))n=tones[s==0||s==8?(b==3?3:0):Math.floor(rnd()*tones.length)]}
    else if(s%2==0&&(s==0||rnd()<.62))n=tones[Math.floor(rnd()*tones.length)];sg.mel.push(n)}}});
 let cur=null,song=null,step=0,next=0,vol=.5,timer=null;
 function tick(){if(!song)return;const sp=60/song.bpm/4;
  while(next<AC.currentTime+.14){const t=next,s=step%16,b=Math.floor(step/16),ch=song.prog[b%song.prog.length],secB=Math.floor(b/8)%2==1;
   if(song.intro&&b==0){if(s==0){pad(t,ch.map(n=>n+12),sp*16,1.2);riser(t,sp*16)}if(s%4==0)pluck(t,ch[0]+36,.5+s/24);next+=sp;step++;continue}
   if(song.intro&&b==1&&s==0)impact(t);
   if(song.kick.includes(s))kick(t,1);if(song.snare.includes(s))snare(t,1);
   if(song.roll&&b%4==3&&s>=12)snare(t,.5+(s-12)*.15);
   if(song.hat.includes(s))hat(t,1,song.h16&&s%4==2);if(song.h16&&secB&&s%2==1)hat(t,.45);
   if(song.bass.includes(s)){let d=sp*2;bass(t,ch[0]-12+(song.oct&&s%4==2?12:0),d,1)}
   if(s==0)pad(t,ch.map(n=>n+12),sp*16,song.fan?1.3:1);
   if(song.arp&&(song.arp==2?s%2==0:secB||b%8>3))pluck(t,ch[[0,1,2,1,2,0,1,2][s%8]]+24+(s>=8?12:0),song.arp==2?.8:1);
   const L=song.lead=='all'||(song.lead=='B'&&secB);
   if(L){const k=(b%4)*16+s,m=song.mel[k];if(m){let d=1;while(d<4&&!song.mel[(k+d)%64])d++;lead(t,m+(song.fan?12:0),d*sp*.92,1)}}
   next+=sp;step++}}
 function play(name,v,now){if(v!=null)vol=v;if(cur===name){out.gain.setTargetAtTime(vol,AC.currentTime,.3);return}
  if(now){cur=name;song=SONGS[name];step=0;next=AC.currentTime+.03;dl.delayTime.value=60/song.bpm*.75;out.gain.cancelScheduledValues(AC.currentTime);out.gain.setValueAtTime(vol,AC.currentTime);if(!timer)timer=setInterval(tick,25);tick();return}
  cur=name;out.gain.setTargetAtTime(0,AC.currentTime,.12);
  setTimeout(()=>{if(cur!==name)return;song=SONGS[name];step=0;next=AC.currentTime+.06;dl.delayTime.value=60/song.bpm*.75;out.gain.setTargetAtTime(vol,AC.currentTime,.4)},420);
  if(!timer)timer=setInterval(tick,25)}
 function stop(){cur=null;out.gain.setTargetAtTime(0,AC.currentTime,.25);setTimeout(()=>{if(!cur)song=null},700)}
 function setVol(v){vol=v;if(cur)out.gain.setTargetAtTime(v,AC.currentTime,.3)}
 return{play,stop,setVol,get cur(){return cur}}};
})();
