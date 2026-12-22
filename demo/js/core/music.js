// 계절마다 다른 배경 음악, 창 크기 맞추기
// ---- seasonal background music: a short original music-box tune per season (cafe-style), with soft reverb
const _=null,BGM={
 spring:{root:523.25,bar:8,beat:.32,ch:[[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2],[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2]],
  mel:[[4,7,12,_,11,7,4,_],[0,4,9,_,7,4,0,_],[9,12,17,_,16,14,12,_],[11,14,19,_,_,14,11,_],[16,14,12,_,7,_,4,_],[9,_,12,11,9,_,7,_],[5,9,12,14,12,_,9,_],[7,11,14,_,12,_,_,_]]},
 summer:{root:587.33,bar:8,beat:.28,ch:[[0,4,7],[-7,-3,0],[-3,0,4],[-5,-1,2],[0,4,7],[-7,-3,0],[-3,0,4],[-5,-1,2]],
  mel:[[0,4,7,9,7,4,_,2],[5,9,12,_,9,_,5,_],[9,_,7,_,4,7,9,_],[7,11,14,_,11,_,7,_],[12,11,9,7,_,4,7,_],[5,_,9,_,12,_,9,_],[4,7,9,12,_,9,7,_],[7,_,11,_,14,_,12,_]]},
 autumn:{root:466.16,bar:8,beat:.36,ch:[[-3,0,4],[-7,-3,0],[0,4,7],[-5,-1,2],[-3,0,4],[-7,-3,0],[0,4,7],[-5,-1,2]],
  mel:[[9,_,7,_,4,_,7,9],[12,_,9,_,5,_,4,_],[7,_,4,_,0,_,4,7],[11,_,9,_,7,_,_,_],[9,12,14,_,12,_,9,_],[5,7,9,_,7,_,5,_],[4,_,7,_,12,_,11,12],[14,_,11,_,7,_,_,_]]},
 winter:{root:466.16,bar:6,beat:.3,ch:[[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2],[0,4,7],[-7,-3,0],[-5,-1,2],[0,4,7]],
  mel:[[7,_,_,4,_,7],[9,_,_,12,_,9],[5,_,_,9,_,12],[14,_,12,_,11,_],[12,_,_,7,_,4],[9,_,_,5,_,9],[7,_,_,11,_,14],[12,_,_,_,_,_]]}};
let bg=null;
const mkIR=(sec,dec)=>{const sr=ac.sampleRate,n=Math.floor(sr*sec),b=ac.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){const x=i/sr;d[i]=(Math.random()*2-1)*Math.exp(-x/dec)*Math.min(1,x/.03)}}return b};
const bgStart=()=>{const t0=ac.currentTime,out=ac.createGain();out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(.55,t0+3);
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;lp.Q.value=.2;out.connect(lp);lp.connect(ac.destination);
 const bus=ac.createGain(),dry=ac.createGain(),rv=ac.createConvolver(),wet=ac.createGain();rv.buffer=mkIR(4,1.1);dry.gain.value=.7;wet.gain.value=.6;
 bus.connect(dry);dry.connect(out);bus.connect(rv);rv.connect(wet);wet.connect(out);
 bg={out,bus,beatT:.4,step:-1,last:''}};
const bgStop=()=>{const b=bg;bg=null;const t0=ac.currentTime;b.out.gain.cancelScheduledValues(t0);b.out.gain.setValueAtTime(b.out.gain.value,t0);b.out.gain.linearRampToValueAtTime(0,t0+1.5);
 setTimeout(()=>{try{b.out.disconnect()}catch(e){}},2000)};
// music-box tine: bright attack, long soft ring, faint upper partials
const bNote=(f,vol)=>{const t0=ac.currentTime+.01;[[1,1,2.6],[2,.06,.9],[4.1,.025,.25]].forEach(([m,a,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(a*vol,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(bg.bus);o.start(t0);o.stop(t0+d+.05)})};
const bgmStep=dt=>{const want=sndOn&&ac&&!mus&&!document.hidden;if(want&&!bg)bgStart();else if(!want&&bg)bgStop();if(!bg)return;
 const S=BGM[season],nt=nightT>.5;
 if(bg.last!==season+nt){bg.last=season+nt;bg.step=-1}
 bg.beatT-=dt;if(bg.beatT>0)return;bg.beatT+=S.beat*(nt?1.25:1);bg.step++;
 const nb=S.mel.length,tot=nb*S.bar,st=bg.step%(tot+S.bar);if(st>=tot)return; // one bar of rest before the tune repeats
 const b=Math.floor(st/S.bar),k=st%S.bar,ch=S.ch[b],R=S.root,F=s=>R*2**(s/12),v=nt?.7:1;
 const m=S.mel[b][k];if(m!==null)bNote(F(m),.07*v);
 if(k===0)bNote(F(ch[0]-12),.05*v);
 else if(S.bar===6){if(k===2||k===4)ch.slice(1).forEach(c=>bNote(F(c-12),.02*v))}
 else if(k%2===0&&!nt)bNote(F(ch[k/2%3]-12+(k===4?12:0)),.025*v);};

[trunks,cones,blobs,rocks,small,grass].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
