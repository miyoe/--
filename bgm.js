/* ----- 배경음악 (직접 합성) ----- */
const SONG={calm:{bpm:72,ch:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]]},
 tense:{bpm:104,ch:[[57,60,64,69],[53,57,60,65],[50,53,57,62],[52,56,59,64]]},
 boss:{bpm:164,ch:[[52,55,59,64],[52,55,59,64],[48,52,55,60],[50,54,57,62]]}};
let bgmG,bgmStep=0,bgmNext=0,bgmName='',bgmNz;
const hz=m=>440*2**((m-69)/12);
function note(m,at,d,type,v){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=hz(m);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(v,at+.02);g.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(g).connect(bgmG);o.start(at);o.stop(at+d+.02)}
function hit(at,d,v,f){const s=AC.createBufferSource(),g=AC.createGain(),q=AC.createBiquadFilter();s.buffer=bgmNz;q.type=f<500?'lowpass':'highpass';q.frequency.value=f;g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.001,at+d);s.connect(q).connect(g).connect(bgmG);s.start(at);s.stop(at+d)}
function bgmPlay(name,step,t,dt){const i=step%8,c=SONG[name].ch[(step>>3)%4];
  if(name=='calm'){if(!i)for(const m of c.slice(0,3))note(m,t,dt*8,'sine',.012);if(i%2==0)note(c[[0,1,2,3][i/2]]+12,t,dt*3,'triangle',.025)}
  else if(name=='tense'){note(c[0]-24+(i==6?1:0),t,dt*.7,'triangle',i%2?.025:.05);if([0,3,6].includes(i))note(c[(step>>1)%4]+12,t,dt*1.5,'square',.009);if(i%4==0)hit(t,.15,.07,180)}
  else{note(c[0]-24+(i%2?12:0),t,dt*.9,'sawtooth',.028);note(c[[0,2,3,2,1,2,3,1][i]]+12+((step>>5)%2&&i>3?12:0),t,dt*.9,'square',.016);if(i%2==0)hit(t,.14,.18,150);if(i==2||i==6)hit(t,.12,.07,1500);hit(t,.04,.025,6000);if(!i)for(const m of c.slice(0,3))note(m,t,dt*6,'sawtooth',.008)}
}
function which(){if(!$('title').hidden)return'calm';if(mode=='td')return D?.boss?'boss':'tense';if(Z?.id=='arena')return'boss';return ISLE[Z?.id]?'tense':'calm'}
function bgmTick(){if(!AC||AC.state!='running')return;const name=which();if(name!=bgmName){bgmName=name;bgmStep=0;bgmNext=AC.currentTime+.1;bgmG?.gain.setTargetAtTime(0,AC.currentTime,.15);bgmG=AC.createGain();bgmG.connect(AC.destination)}
 bgmG.gain.value=(typeof S!='undefined'&&S?.noBgm)||document.hidden?0:3;const so=SONG[name],dt=30/so.bpm;if(bgmNext<AC.currentTime)bgmNext=AC.currentTime+.05;
 while(bgmNext<AC.currentTime+.3){const t=bgmNext;
  bgmPlay(name,bgmStep,t,dt);
  bgmStep++;bgmNext+=dt}}
function bgmStart(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(navigator.audioSession)navigator.audioSession.type='playback';if(AC.state!='running')AC.resume();if(!bgmNz){bgmNz=AC.createBuffer(1,AC.sampleRate*.3,AC.sampleRate);const a=bgmNz.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;setInterval(bgmTick,80)}}catch(e){}}
addEventListener('pointerdown',bgmStart,true);addEventListener('keydown',bgmStart,true);['pointerup','touchend','click'].forEach(n=>addEventListener(n,bgmStart,true));
