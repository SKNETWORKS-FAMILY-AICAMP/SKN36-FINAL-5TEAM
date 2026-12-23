// 숨 고르기 화면과 호흡 음악
const brEl=document.getElementById('breath'),btxt=document.getElementById('btxt'),brB=document.getElementById('a-br');
const ring=document.getElementById('ring'),bcount=document.getElementById('bcount'),bmove=document.getElementById('bmove'),bpanel=document.getElementById('bpanel');
const ROUT=[
 {n:'배로 숨 쉬기',d:'앉은 자리에서 호흡에만 집중해요',steps:['편하게 앉아 어깨와 턱의 힘을 빼요','한 손은 가슴에, 한 손은 배 위에 올려요','들이쉴 때 배가 부풀고, 가슴 위 손은 가만히 있게 해요','입술을 살짝 오므리고 촛불을 끄듯 길게 내쉬어요','생각이 떠오르면 알아차리고, 다시 숨으로 돌아와요']},
 {n:'목·어깨 풀기',d:'오래 앉아 있었을 때, 화면을 많이 봤을 때',steps:['들이쉬며 어깨를 귀 쪽으로 올리고, 내쉬며 툭 내려놓아요','내쉬며 고개를 오른쪽으로 천천히 기울여요. 왼쪽 목이 늘어나요','들이쉬며 가운데로, 내쉬며 왼쪽으로 기울여요','들이쉬며 어깨를 앞에서 위로, 내쉬며 뒤로 크게 돌려요','깍지를 끼고 들이쉬며 팔을 위로 쭉, 내쉬며 천천히 내려요']},
 {n:'몸 이완하기',d:'긴장을 주었다가 풀어 주는 점진적 근육 이완',steps:['들이쉬며 두 주먹을 꽉 쥐고, 내쉬며 스르르 풀어요','들이쉬며 어깨를 올려 힘을 주고, 내쉬며 내려놓아요','들이쉬며 얼굴을 꼭 찡그리고, 내쉬며 이마와 턱을 풀어요','들이쉬며 발가락을 오므리고, 내쉬며 풀어 줘요','힘을 주지 않고, 온몸이 바닥에 기대는 느낌을 느껴요']},
 {n:'걸으며 숨 쉬기',d:'가만히 있기 지루할 때, 숲길을 천천히 걸으며 걸음에 맞춰 호흡해요',walk:true,steps:['네 걸음 동안 들이쉬고, 여섯 걸음 동안 내쉬어요','발바닥이 땅에 닿는 느낌에 마음을 두어요','어깨 힘을 빼고 팔을 자연스럽게 흔들어요','눈에 들어오는 나무 색을 하나씩 바라봐요','물소리와 바람 소리에 귀를 기울여요']}];
let brDur=180,brRout=0,brTotal=0,brIdx=-1,brInh=null,brK=0;
const brout=document.getElementById('brout');
brout.innerHTML=ROUT.map((r,i)=>`<button data-i="${i}" aria-pressed="${i===0}">${r.n}</button>`).join('');
const brd=document.getElementById('brd');brd.textContent=ROUT[0].d;
brout.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;brRout=+b.dataset.i;brd.textContent=ROUT[brRout].d;brout.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
const bdur=document.getElementById('bdur');bdur.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;brDur=+b.dataset.v;startBreath()}); // 시간을 누르면 바로 시작한다
brB.addEventListener('click',()=>{if(breathing>0){endBreath(false);return}bpanel.classList.toggle('on');document.body.classList.toggle('bpo',bpanel.classList.contains('on'));brB.setAttribute('aria-pressed',bpanel.classList.contains('on'))});
document.getElementById('bclose').addEventListener('click',()=>{bpanel.classList.remove('on');document.body.classList.remove('bpo');brB.setAttribute('aria-pressed',false)});
const fmt=x=>{x=Math.max(0,Math.ceil(x));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')};
const startBreath=()=>{bpanel.classList.remove('on');document.body.classList.remove('bpo');document.body.classList.add('brm');chat.classList.remove('on');target=null;walk=null;auto=false;route=[];goal=-1;beacon.visible=false;
 breathing=brTotal=brDur;brIdx=-1;brInh=null;brEl.classList.add('on');brWalkInit();brB.setAttribute('aria-pressed',true);
 if(document.getElementById('bmus').checked)musStart()};
const endBreath=done=>{breathing=0;brW=null;brEl.classList.remove('walk');document.body.classList.remove('brm');brEl.classList.remove('on');brB.setAttribute('aria-pressed',false);musStop();
 if(done)say(me,brTotal/60+'분 동안 숨을 골랐어요. 한결 가벼워졌어요',3000)};
document.getElementById('bstop').addEventListener('click',()=>endBreath(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&breathing>0)endBreath(false)});
// soft music-box breath music: a few gentle notes rise on the inhale and settle on the exhale
let mus=null;
const MROOT={spring:523.25,summer:587.33,autumn:466.16,winter:659.25};
const MPROG=[[0,4,7],[7,11,14],[9,12,16],[5,9,12]];
const musStart=()=>{try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){return}
 if(mus)return;const t0=ac.currentTime,out=ac.createGain();out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(.32,t0+4);const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.Q.value=.2;lp.connect(ac.destination);out.connect(lp);
 const bus=ac.createGain(),dry=ac.createGain(),rv=ac.createConvolver(),wet=ac.createGain(),sr=ac.sampleRate,n=Math.floor(sr*6),ir=ac.createBuffer(2,n,sr);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++){const x=i/sr;d[i]=(Math.random()*2-1)*Math.exp(-x/1.6)*Math.min(1,x/.04)}}rv.buffer=ir;
 dry.gain.value=.55;wet.gain.value=.9;bus.connect(dry);dry.connect(out);bus.connect(rv);rv.connect(wet);wet.connect(out);
 mus={out,bus,ci:0}};
const mNote=(f,t,vol)=>{if(!mus)return;const bus=mus.bus;
 const os=(type,fr,amp,dec)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*vol,t+.09);g.gain.exponentialRampToValueAtTime(.0001,t+dec);o.connect(g);g.connect(bus);o.start(t);o.stop(t+dec+.05)};
 os('sine',f,1,5.5);os('sine',f*2,.05,2)};
const musChord=i=>{if(mus)mus.ci=i%4};
const bell=(f,v=1)=>{if(mus)mNote(f,ac.currentTime,.06*v)};
const musBreath=inh=>{if(!mus)return;const t0=ac.currentTime+.05,ch=MPROG[mus.ci],R=(MROOT[season]||523.25)/2,F=s=>R*2**(s/12);
 mNote(F(ch[0]-12),t0,.03);
 if(inh)[ch[0],ch[1],ch[2],ch[0]+12].forEach((s,k)=>mNote(F(s),t0+.2+k*.9,.04));
 else[ch[0]+12,ch[2],ch[1],ch[0]].forEach((s,k)=>mNote(F(s),t0+.4+k*1.35,.038-k*.004))};
const musStop=()=>{if(!mus)return;const m=mus;mus=null;const t0=ac.currentTime;m.out.gain.cancelScheduledValues(t0);m.out.gain.setValueAtTime(m.out.gain.value,t0);m.out.gain.linearRampToValueAtTime(0,t0+3);setTimeout(()=>{try{m.out.disconnect()}catch(e){}},3500)};
