// 쉼터 카드, 쉬어 가기, 오늘 담은 문장, 말풍선
// state + UI
let yaw=0,dist=8,target=null,drag=null,walk=null,cur=-1,breathing=0,auto=false;
start();
const visited=new Set(),saved=[];
const prog=document.getElementById('prog');prog.innerHTML=SECT.map((s,k)=>`<span class="sg"><button class="si" data-s="${k}" title="${s.n}" aria-label="${s.n}"><svg class="i" viewBox="0 0 24 24">${s.ic}</svg></button>`+s.z.map(i=>`<button class="pd" data-z="${i}" title="${ZONES[i]}" aria-label="${ZONES[i]}"><i></i></button>`).join('')+'</span>').join('')+'<span id="pt">쉼터 0/'+ST.length+'</span>';
const dots=[];prog.querySelectorAll('.pd').forEach(b=>dots[+b.dataset.z]=b.querySelector('i'));const sIcons=[...prog.querySelectorAll('.si')];
const card=document.getElementById('card'),cn=document.getElementById('cn'),ct=document.getElementById('ct'),cq=document.getElementById('cq'),cb=document.getElementById('cb'),cs=document.getElementById('csave');
// 쉼터에 오면 이름만 작게 보이고, 누르면 설명과 시가 펼쳐진다. 떠나면 다시 접힌다
const cmore=document.getElementById('cmore');let cardI=-1;
const openCard=on=>{card.classList.toggle('open',on);cmore.setAttribute('aria-expanded',on)};
cmore.addEventListener('click',()=>openCard(!card.classList.contains('open')));
const showCard=i=>{if(i!==cardI){cardI=i;openCard(false)}if(i<0){card.classList.remove('on');return}const st=ST[i];cn.textContent=ZONES[i]+' · '+st.mood;ct.textContent=st.n;cq.textContent=st.q;cb.textContent=st.src;cb.style.display='';
 const has=visited.has(i),resting=restI===i;cs.disabled=has||resting;cs.textContent=has?'쉬어 갔어요':resting?'쉬는 중… '+Math.max(1,Math.ceil(restT)):'쉬어 가기';card.classList.add('on')};
const savedBtn=document.getElementById('saved'),drawer=document.getElementById('drawer'),dlist=document.getElementById('dlist');
const SAVE_MAX=10,today=()=>new Date().toLocaleDateString('sv');
const keep=()=>{try{localStorage.setItem('gy-saved2',JSON.stringify({d:today(),items:saved}))}catch(e){}};
const renderSaved=()=>{savedBtn.textContent='담은 문장 '+saved.length+'/'+SAVE_MAX;document.getElementById('dmail').hidden=!saved.length;if(!saved.length)return;dlist.innerHTML='';saved.forEach(x=>{const p=document.createElement('p');const sm=document.createElement('small');sm.textContent=x.t;p.textContent=x.q;p.prepend(sm);dlist.appendChild(p)})};
const markVisit=i=>{if(visited.has(i))return;visited.add(i);dots[i].classList.add('on');document.getElementById('pt').textContent='쉼터 '+visited.size+'/'+ST.length};
// one day's sentences: shelter lines and book lines together, up to 10, cleared when the date changes
const saveItem=it=>{if(saved.some(x=>x.k===it.k))return 'dup';if(saved.length>=SAVE_MAX)return 'full';saved.push(it);renderSaved();keep();return 'ok'};
// a shelter's circle fills only after resting there a few seconds: start it, stay, and it's yours
let restI=-1,restT=0,restEnd=0;const REST_S=5;
const keepVisit=()=>{try{localStorage.setItem('gy-visit',JSON.stringify({d:today(),v:[...visited]}))}catch(e){}};
const rest=i=>{if(i<0){say(me,'쉼터에 가까이 가면 쉬어 갈 수 있어요',2600);return}if(visited.has(i)){say(me,'여기서는 이미 쉬어 갔어요',1800);return}if(restI===i)return;restI=i;restT=REST_S;restEnd=performance.now()+REST_S*1000;say(me,'잠시 쉬어 갈게요',2000);showCard(i)};
const restStep=dt=>{if(restI<0)return;if(cur!==restI){restI=-1;showCard(cur);say(me,'다음에 다시 쉬어 갈게요',1800);return}const before=Math.ceil(restT);restT=(restEnd-performance.now())/1000;if(restT<=0){const i=restI;restI=-1;markVisit(i);keepVisit();showCard(cur);say(me,'한결 가벼워졌어요',2200);if(visited.size===6)doneChime();return}if(Math.ceil(restT)!==before)showCard(cur)};
try{const v=JSON.parse(localStorage.getItem('gy-visit')||'{}');if(v.d===today()&&Array.isArray(v.v))v.v.forEach(i=>{if(Number.isInteger(i)&&ST[i])markVisit(i)})}catch(e){}
try{localStorage.removeItem('gy-saved');const v=JSON.parse(localStorage.getItem('gy-saved2')||'{}');if(v.d===today()&&Array.isArray(v.items))v.items.slice(0,SAVE_MAX).forEach(x=>{if(x&&typeof x.k==='string'&&x.k.startsWith('b:')&&typeof x.q==='string'&&!saved.some(y=>y.k===x.k))saved.push({k:x.k,t:String(x.t||''),q:x.q})});renderSaved();keep()}catch(e){}
// send the day's sentences to one's own mail: opens the mail app with them written in, nothing goes through us
{const dm=document.getElementById('dmail'),de=document.getElementById('dmail-e'),dc=document.getElementById('dcopy');
 const body=()=>'오늘 고요서가 숲길에서 담은 문장\n\n'+saved.map(x=>x.t+'\n'+x.q).join('\n\n')+'\n\n— 고요서가 숲길';
 dm.addEventListener('submit',e=>{e.preventDefault();const to=de.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){de.focus();de.setAttribute('aria-invalid','true');return}de.removeAttribute('aria-invalid');
  const a=document.createElement('a');a.href='mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent('고요서가 숲길에서 담은 문장 ('+today()+')')+'&body='+encodeURIComponent(body());a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()});
 dc.addEventListener('click',()=>{const done=()=>{dc.textContent='복사했어요';setTimeout(()=>dc.textContent='글로 복사',1800)};try{navigator.clipboard.writeText(body()).then(done,()=>{})}catch(e){}})}
savedBtn.addEventListener('click',()=>drawer.classList.toggle('on'));
cs.addEventListener('click',()=>rest(cur));
const say=(c,t,ms,q)=>{c.bub.textContent=t;c.bub.classList.toggle('q',!!q);c.bub.classList.add('on');c.bubT=(ms||2600)/1000};
