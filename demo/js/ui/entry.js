// 첫 화면, 아바타 고르기, 나가기와 작별 화면
// ---- avatar choice on first entry
{const pk=document.getElementById('pick');let savedAv=null;try{savedAv=localStorage.getItem('gy-avatar')}catch(e){}
 const open=()=>{let k=null;try{k=localStorage.getItem('gy-avatar')}catch(e){}pk.querySelectorAll('button[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));pk.classList.add('on');(pk.querySelector('button[aria-pressed="true"]')||pk.querySelector('button')).focus()};
 pk.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;setMe(b.dataset.k);pk.classList.remove('on');say(me,b.dataset.k==='m'?'숲길을 천천히 걸어 볼게요':'오늘은 어떤 책을 만날까요',2400);if(GY_ENTER)window.GY.afterEnter()});
 document.querySelector('.pills button[aria-label="내 아바타"]').addEventListener('click',open);
 if(savedAv==='f'||savedAv==='m')setMe(savedAv);
 // opening screen: 숲길로 들어가기 -> avatar choice (last pick highlighted) -> the forest; 나가기 comes back here
 const land=document.getElementById('land'),lbox=document.getElementById('lseasons'),lnt=document.getElementById('lnt');
 const lS=x=>{land.dataset.s=x;for(const b of lbox.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===x)};
 const lN=on=>{land.classList.toggle('night',on);lnt.setAttribute('aria-pressed',on);lnt.textContent=on?'낮':'밤';lnt.setAttribute('aria-label',on?'낮으로 바꾸기':'밤으로 바꾸기')};
 lS(season);lN(!!night);
 lbox.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b===lnt)lN(!land.classList.contains('night'));else lS(b.dataset.s)});
 document.getElementById('lfall').innerHTML=Array.from({length:22},(_,i)=>`<i style="left:${(i*47)%100}%;animation-duration:${9+(i*7)%9}s;animation-delay:-${(i*13)%17}s"></i>`).join('');
 document.getElementById('hint').style.opacity=0;
 {const gs=[document.getElementById('lgo'),document.getElementById('ldanbi')],lb=document.querySelector('#lgo .lbar');let w=6;const pt=setInterval(()=>{w+=(92-w)*.09;lb.style.width=w+'%'},200);
  Promise.race([MODELS.catch(()=>0),new Promise(r=>setTimeout(r,4000))]).then(()=>{clearInterval(pt);lb.style.width='';gs.forEach(g=>{g.classList.remove('wait');g.removeAttribute('aria-busy')})})}
 let GY_ENTER=false;
 const enter=dan=>{GYBACK.enter();land.classList.remove('on');
  if(land.dataset.s!==season)setSeason(land.dataset.s,true);const ln=land.classList.contains('night');if(ln!==!!night)setNight(ln,true);if(!matchMedia('(max-width:600px)').matches)sndAuto();
  GY_ENTER=true;window.GY.dan=dan;open()};
 window.GY.resume=(s,n)=>{land.classList.remove('on');if(s!==season)setSeason(s,true);if(n!==!!night)setNight(n,true);lS(s);lN(n);window.GY.dan=false;window.GY.afterEnter()};
 window.GY.endEnter=()=>{GY_ENTER=false};
 document.getElementById('lgo').addEventListener('click',()=>enter(false));
 document.getElementById('ldanbi').addEventListener('click',()=>enter(true));
 document.getElementById('exit').addEventListener('click',()=>{GYBACK.leave();chat.classList.remove('on');bc.classList.remove('on');pk.classList.remove('on');if(breathing>0)endBreath(false);
  target=null;route=[];goal=-1;beacon.visible=false;auto=false;walk=null;start();
  // farewell: fade the sound out, show a calm goodbye in the season's colours
  const hadSnd=sndOn;if(sndOn){sndOn=false;sB.setAttribute('aria-pressed',false);sx.style.display=''}
  
  const sm=document.getElementById('bysum');sm.innerHTML='';const add2=t=>{const e=document.createElement('span');e.textContent=t;sm.appendChild(e)};
  add2((night?SEAS[season].nightName:SEAS[season].dayName)+'을 걸었어요');if(saved.length)add2('담은 문장 '+saved.length+'개');if(served)add2(served+' 한 잔');
  bye.dataset.s=season;bye.classList.toggle('night',!!night);bye.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>bye.classList.add('show')));setTimeout(()=>document.getElementById('byego').focus(),400)});
 const bye=document.getElementById('bye');
 document.getElementById('byego').addEventListener('click',()=>{bye.classList.remove('show');lS(season);lN(!!night);land.classList.add('on');setTimeout(()=>{bye.classList.remove('on');document.getElementById('lgo').focus()},500)});
}
