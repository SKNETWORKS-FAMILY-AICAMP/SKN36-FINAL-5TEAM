// 숲 소리 켜고 끄기, 짧은 소리 내기
let ac=null,sndOn=false,chimeT=1;const sB=document.getElementById('snd'),sx=document.getElementById('sndx');
sB.addEventListener('click',()=>{try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume();sndOn=!sndOn;sB.setAttribute('aria-pressed',sndOn);sx.style.display=sndOn?'none':''}catch(e){}});
const sndAuto=()=>{if(sndOn)return;try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume();sndOn=true;sB.setAttribute('aria-pressed',true);sx.style.display='none'}catch(e){}};
const tone=(f,f2,dur,vol,type)=>{const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur*.6);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(g).connect(ac.destination);o.start(t0);o.stop(t0+dur+.05)};
