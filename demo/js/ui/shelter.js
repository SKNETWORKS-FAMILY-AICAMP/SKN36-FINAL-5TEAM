// 쉼터 카드, 오늘 담은 문장, 말풍선
// state + UI
let yaw=0,dist=8,target=null,drag=null,walk=null,cur=-1,breathing=0,auto=false;
start();
const visited=new Set(),saved=[];
const prog=document.getElementById('prog');prog.innerHTML=ZONES.map((n,i)=>`<button class="pd" data-z="${i}" title="${n}" aria-label="${n}"><i></i></button>`).join('')+'<span id="pt">쉼터 0/'+ST.length+'</span>';
const dots=[];prog.querySelectorAll('.pd').forEach(b=>dots[+b.dataset.z]=b.querySelector('i'));
const card=document.getElementById('card'),cn=document.getElementById('cn'),ct=document.getElementById('ct'),cq=document.getElementById('cq'),cb=document.getElementById('cb');
// 쉼터에 오면 이름만 작게 보이고, 누르면 설명과 시가 펼쳐진다. 떠나면 다시 접힌다
const cmore=document.getElementById('cmore');let cardI=-1;
const cft=document.getElementById('cft'),cfull=document.getElementById('cfull');
const openFull=on=>{if(on&&cardI>=0)poemInto(cft,ST[cardI].full);cft.hidden=!on;cft.scrollTop=0;cq.hidden=on;cfull.textContent=on?'전문 접기':'시 전문 보기';cfull.setAttribute('aria-expanded',on)};
cfull.addEventListener('click',()=>openFull(cft.hidden));
const openCard=on=>{card.classList.toggle('open',on);cmore.setAttribute('aria-expanded',on);if(!on)openFull(false)};
cmore.addEventListener('click',()=>openCard(!card.classList.contains('open')));
const showCard=i=>{if(i!==cardI){cardI=i;openCard(false);}if(i<0){card.classList.remove('on');return}const st=ST[i];cn.textContent=st.mood;ct.textContent=st.n;cq.textContent=st.q;cb.textContent=st.src;cb.style.display='';card.classList.add('on')};
const savedBtn=document.getElementById('saved'),drawer=document.getElementById('drawer'),dlist=document.getElementById('dlist');
const SAVE_MAX=10,today=()=>new Date().toLocaleDateString('sv');
const keep=()=>{try{localStorage.setItem('gy-saved2',JSON.stringify({d:today(),items:saved}))}catch(e){}};
const renderSaved=()=>{savedBtn.textContent='담은 문장 '+saved.length+'/'+SAVE_MAX;document.getElementById('dmail').hidden=!saved.length;if(!saved.length)return;dlist.innerHTML='';saved.forEach(x=>{const p=document.createElement('p');const sm=document.createElement('small');sm.textContent=x.t;p.textContent=x.q;p.prepend(sm);dlist.appendChild(p)})};
const markVisit=i=>{if(visited.has(i))return;visited.add(i);dots[i].classList.add('on');document.getElementById('pt').textContent='쉼터 '+visited.size+'/'+ST.length};
// one day's sentences: shelter lines and book lines together, up to 10, cleared when the date changes
const saveItem=it=>{if(saved.some(x=>x.k===it.k))return 'dup';if(saved.length>=SAVE_MAX)return 'full';saved.push(it);renderSaved();keep();return 'ok'};
// 쉼터에 3초 머무르면 다녀간 곳으로 채워진다. 누를 것은 없다
let restI=-1,restT=0;const REST_S=3,landEl=document.getElementById('land');
const keepVisit=()=>{try{localStorage.setItem('gy-visit7',JSON.stringify({d:today(),v:[...visited]}))}catch(e){}};
const restStep=(dt,moving)=>{if(cur<0||moving||cur!==restI||visited.has(cur)||landEl.classList.contains('on')){restI=cur;restT=0;return}restT+=dt;if(restT<REST_S)return;markVisit(cur);keepVisit();if(visited.size===ST.length)doneChime()};
try{const v=JSON.parse(localStorage.getItem('gy-visit7')||'{}');if(v.d===today()&&Array.isArray(v.v))v.v.forEach(i=>{if(Number.isInteger(i)&&ST[i])markVisit(i)})}catch(e){}
try{localStorage.removeItem('gy-saved');const v=JSON.parse(localStorage.getItem('gy-saved2')||'{}');if(v.d===today()&&Array.isArray(v.items))v.items.slice(0,SAVE_MAX).forEach(x=>{if(x&&typeof x.k==='string'&&x.k.startsWith('b:')&&typeof x.q==='string'&&!saved.some(y=>y.k===x.k))saved.push({k:x.k,t:String(x.t||''),q:x.q})});renderSaved();keep()}catch(e){}
// send the day's sentences to one's own mail: opens the mail app with them written in, nothing goes through us
{const dm=document.getElementById('dmail'),de=document.getElementById('dmail-e'),dc=document.getElementById('dcopy');
 const body=()=>'오늘 고요서가 숲길에서 담은 문장\n\n'+saved.map(x=>x.t+'\n'+x.q).join('\n\n')+'\n\n— 고요서가 숲길';
 dm.addEventListener('submit',e=>{e.preventDefault();const to=de.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){de.focus();de.setAttribute('aria-invalid','true');return}de.removeAttribute('aria-invalid');
  const a=document.createElement('a');a.href='mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent('고요서가 숲길에서 담은 문장 ('+today()+')')+'&body='+encodeURIComponent(body());a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()});
 dc.addEventListener('click',()=>{const done=()=>{dc.textContent='복사했어요';setTimeout(()=>dc.textContent='글로 복사',1800)};try{navigator.clipboard.writeText(body()).then(done,()=>{})}catch(e){}})}
// 담은 문장 창: ✕, 바깥 누르기, Esc, '담은 문장' 단추 어느 것으로도 닫힌다
savedBtn.addEventListener('click',()=>drawer.classList.toggle('on'));
{const shut=()=>drawer.classList.remove('on');document.getElementById('drawx').addEventListener('click',shut);
 addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
 addEventListener('pointerdown',e=>{if(drawer.classList.contains('on')&&!drawer.contains(e.target)&&!savedBtn.contains(e.target))shut()},true)}
const say=(c,t,ms,q)=>{c.bub.textContent=t;c.bub.classList.toggle('q',!!q);c.bub.classList.add('on');c.bubT=(ms||2600)/1000};
