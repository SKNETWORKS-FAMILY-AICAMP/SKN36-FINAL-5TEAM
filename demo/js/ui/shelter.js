// 쉼터 카드, 오늘 담은 문장, 말풍선
// state + UI
let yaw=0,dist=8,target=null,drag=null,walk=null,cur=-1,breathing=0,auto=false;
start();
const visited=new Set(),saved=[];
const prog=document.getElementById('prog');prog.innerHTML=ZONES.map((n,i)=>`<button class="pd" data-z="${i}" aria-label="${n}"><i></i></button>`).join('')+'<span id="pt">쉼터 0/'+ST.length+'</span>';
const dots=[];prog.querySelectorAll('.pd').forEach(b=>dots[+b.dataset.z]=b.querySelector('i'));
const card=document.getElementById('card'),cn=document.getElementById('cn'),ct=document.getElementById('ct'),cq=document.getElementById('cq'),cb=document.getElementById('cb');
// 쉼터에 오면 이름만 작게 보이고, 누르면 설명과 시가 펼쳐진다. 떠나면 다시 접힌다
const cmore=document.getElementById('cmore');let cardI=-1;
const cft=document.getElementById('cft'),cfull=document.getElementById('cfull');
const openFull=on=>{if(on&&cardI>=0)fullInto(cft,ST[cardI].full,ST[cardI].q,true);cft.hidden=!on;cft.scrollTop=0;cq.hidden=on;cfull.textContent=on?'전문 접기':'시 전문 보기';cfull.setAttribute('aria-expanded',on)};
cfull.addEventListener('click',()=>openFull(cft.hidden));
const openCard=on=>{card.classList.toggle('open',on);cmore.setAttribute('aria-expanded',on);if(on)csaveSync();if(!on)openFull(false)};
cmore.addEventListener('click',()=>openCard(!card.classList.contains('open')));
const showCard=i=>{if(i!==cardI){cardI=i;openCard(false);}if(i<0){card.classList.remove('on');return}const st=ST[i];cn.textContent=st.mood;ct.textContent=st.n;cq.textContent=st.q;cb.textContent=st.src;cb.style.display='';csaveSync();card.classList.add('on')};
const savedBtn=document.getElementById('saved'),drawer=document.getElementById('drawer'),dlist=document.getElementById('dlist');
const SAVE_MAX=10,today=()=>new Date().toLocaleDateString('sv');
const keep=()=>{try{localStorage.setItem('gy-saved2',JSON.stringify({d:today(),items:saved}))}catch(e){}};
const renderSaved=()=>{savedBtn.textContent='담은 문장 '+saved.length+'/'+SAVE_MAX;document.getElementById('dmail').hidden=!saved.length;if(!saved.length)return;dlist.innerHTML='';saved.forEach(x=>{const p=document.createElement('p');const sm=document.createElement('small');sm.textContent=x.t;p.textContent=x.q;p.prepend(sm);dlist.appendChild(p)})};
const markVisit=i=>{if(visited.has(i))return;visited.add(i);dots[i].classList.add('on');document.getElementById('pt').textContent='쉼터 '+visited.size+'/'+ST.length};
// one day's sentences: shelter lines and book lines together, up to 10, cleared when the date changes
// 쉼터의 시와 단비의 책에 같은 구절이 있으면 한 번만 센다. 줄바꿈, 빗금, 문장부호는 빼고 견준다
const bareQ=q=>q.replace(/[^0-9A-Za-z가-힣]/g,''),isSaved=q=>saved.some(x=>bareQ(x.q)===bareQ(q));
// 문장 담기 단추의 글과 색. 책 카드와 쉼터 카드가 함께 쓴다
const saveBtnSync=(b,q)=>{const has=isSaved(q),full=!has&&saved.length>=SAVE_MAX;b.classList.remove('pop');b.classList.toggle('got',has);b.classList.toggle('full10',full);b.setAttribute('aria-disabled',has||full);b.textContent=has?'✓ 담았어요':full?SAVE_MAX+'개 다 담았어요':'문장 담기'};
const savedSay=k=>{if(k==='full')say(me,'오늘은 문장을 '+SAVE_MAX+'개까지 담을 수 있어요',2600);else if(k==='ok'){say(me,'마음에 담았어요',1800);popOnce(savedBtn)}};
const csave=document.getElementById('csave'),csaveSync=()=>{if(cardI>=0)saveBtnSync(csave,ST[cardI].q)};
csave.addEventListener('click',()=>{const st=ST[cardI];if(!st)return;const p=POEMS[st.poem];
 savedSay(saveItem({k:'b:'+st.q,t:'『'+p.coll+'』 「'+st.poem+'」 · '+p.author,q:st.q.replace(/ \/ /g,'\n'),r:pageOf({book:p.coll,author:p.author,work:st.poem,coll:p.coll,year:p.year,kind:'poem',full:p.full},(CLASSICS.find(c=>c.book===p.coll)||{m:3}).m)}));csaveSync();popOnce(csave);if(!cft.hidden){const y=cft.scrollTop;fullInto(cft,st.full,st.q,true);cft.scrollTop=y}});
const saveItem=it=>{if(saved.some(x=>x.k===it.k)||isSaved(it.q))return 'dup';if(saved.length>=SAVE_MAX)return 'full';saved.push(it);renderSaved();keep();return 'ok'};
// 쉼터에 3초 머무르면 다녀간 곳으로 채워진다. 누를 것은 없다
let restI=-1,restT=0;const REST_S=3,landEl=document.getElementById('land');
const keepVisit=()=>{try{localStorage.setItem('gy-visit7',JSON.stringify({d:today(),v:[...visited]}))}catch(e){}};
const restStep=(dt,moving)=>{if(cur<0||moving||cur!==restI||visited.has(cur)||landEl.classList.contains('on')){restI=cur;restT=0;return}restT+=dt;if(restT<REST_S)return;markVisit(cur);keepVisit();if(visited.size===ST.length)doneChime()};
try{const v=JSON.parse(localStorage.getItem('gy-visit7')||'{}');if(v.d===today()&&Array.isArray(v.v))v.v.forEach(i=>{if(Number.isInteger(i)&&ST[i])markVisit(i)})}catch(e){}
try{localStorage.removeItem('gy-saved');const v=JSON.parse(localStorage.getItem('gy-saved2')||'{}');if(v.d===today()&&Array.isArray(v.items))v.items.slice(0,SAVE_MAX).forEach(x=>{if(x&&typeof x.k==='string'&&x.k.startsWith('b:')&&typeof x.q==='string'&&!saved.some(y=>y.k===x.k))saved.push({k:x.k,t:String(x.t||''),q:x.q,r:x.r&&typeof x.r==='object'?x.r:null})});renderSaved();keep()}catch(e){}
// send the day's sentences to one's own mail: opens the mail app with them written in, nothing goes through us
const copyText=t=>{const a=document.createElement('textarea'),f=document.activeElement;a.value=t;a.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();f&&f.focus&&f.focus();return ok};
{let left=0; // 메일 앱을 열었는지: 1 열었음, 2 메일 앱으로 넘어감
 // 메일은 손님의 메일 앱이 보낸다. 숲길은 보내졌는지 알 수 없으므로, 돌아왔을 때 확인할 곳만 알려 준다
 const back=document.getElementById('mailback'),away=()=>{if(left===1)left=2},home=()=>{if(left!==2||document.hidden)return;left=0;GYBACK.clear();back.classList.add('on')};GYBACK.show=()=>back.classList.add('on');
 addEventListener('blur',away);addEventListener('focus',home);document.addEventListener('visibilitychange',()=>document.hidden?away():home());addEventListener('pageshow',home);
 back.querySelector('button').addEventListener('click',()=>back.classList.remove('on'));
 const dm=document.getElementById('dmail'),note=dm.querySelector('small'),de=document.getElementById('dmail-e'),dc=document.getElementById('dcopy');
 const body=()=>'오늘 고요서가 숲길에서 담은 문장\n\n'+saved.map(x=>x.t+'\n'+x.q).join('\n\n')+'\n\n— 고요서가 숲길';
 dm.addEventListener('submit',e=>{e.preventDefault();const to=de.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){de.focus();de.setAttribute('aria-invalid','true');return}de.removeAttribute('aria-invalid');
  // 컴퓨터에서는 메일 주소줄이 2,000자쯤을 넘으면 메일 창이 아예 열리지 않는다. 길면 글을 복사해 두고 붙여넣도록 안내한다
  const link=b=>'mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent('고요서가 숲길에서 담은 문장 ('+today()+')')+'&body='+encodeURIComponent(b);
  // 새 탭(_blank)으로 열면 휴대폰에서 빈 탭이 남아, 메일을 보내고 돌아왔을 때 빈 화면이 보인다. 그래서 이 화면에서 바로 메일 앱을 부른다
  // 그 방법이 막힌 브라우저에서는 2초 뒤 다른 방법으로 여는 단추를 보인다
  const open=(h,tab)=>{const a=document.createElement('a');a.href=h;if(tab){a.target='_blank';a.rel='noopener'}document.body.appendChild(a);left=1;GYBACK.mark();a.click();a.remove()},alt=document.getElementById('dalt');
  const go=h=>{alt.hidden=true;alt.onclick=()=>{alt.hidden=true;open(h,1)};open(h);setTimeout(()=>{if(left===1&&!document.hidden){alt.hidden=false;alt.scrollIntoView({block:'nearest'})}},2000)},full=link(body());
  if(full.length<1800||matchMedia('(pointer:coarse)').matches){go(full);return}
  const ok=copyText(body());note.textContent=ok?'문장이 많아서 글을 복사해 두었어요. 열린 메일에 붙여넣기(Ctrl+V)만 하면 돼요.':'문장이 많아서 메일에 다 넣지 못했어요. 아래 "문장 복사하기"를 누른 뒤 메일에 붙여넣어 주세요.';
  go(link(ok?'(여기에 붙여넣기를 해 주세요. Ctrl+V)':'(고요서가 숲길에서 복사한 글을 붙여넣어 주세요.)'))});
 // 복사가 막힌 브라우저에서는 글을 그대로 펼쳐 손으로 복사할 수 있게 한다
 const label=dc.textContent,fail=()=>{const a=document.getElementById('dtext');a.value=body();a.hidden=false;a.focus();a.select();note.textContent='위의 글을 길게 눌러 모두 선택한 뒤 복사해 주세요.'};
 const done=()=>{dc.textContent='복사했어요';setTimeout(()=>dc.textContent=INAPP?'문장 복사하기':label,2400);if(INAPP)note.textContent='복사했어요. 메일 앱이나 카카오톡 "나와의 채팅"을 열어 붙여넣기 하면 돼요.'};
 dc.addEventListener('click',()=>{if(copyText(body()))return done();try{navigator.clipboard.writeText(body()).then(done,fail)}catch(e){fail()}});
 // 카카오톡 같은 앱 안의 브라우저는 메일 앱에 다녀온 뒤 화면 전체가 비고 새로고침해야 돌아온다(안드로이드 카카오톡, 새 창 없이 불러도 같았다. 원인은 모른다). 바깥 화면까지 비면 이 페이지에서는 되돌릴 수 없어서 메일 앱을 부르지 않고 복사로 안내한다
 const INAPP=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|\bLine\//i.test(navigator.userAgent);
 if(INAPP){dm.classList.add('inapp');dm.querySelector('label').textContent='오늘의 문장을 간직하기';dc.textContent='문장 복사하기';de.disabled=true;
  note.textContent='복사해서 "나와의 채팅"이나 메모에 붙여넣어 주세요.'}}
// 휴대폰에서 메일 주소를 적는 동안에는 창을 화면 맨 위로 올리고 메일 칸을 문장보다 먼저 보인다. 키패드가 아래를 가려도 입력란과 보내기가 남는다
{const dm=document.getElementById('dmail');let t=0;const phone=matchMedia('(max-width:760px),(pointer:coarse)');
 dm.addEventListener('focusin',e=>{clearTimeout(t);if(e.target.id==='dmail-e'&&phone.matches){drawer.classList.add('mailing');drawer.scrollTop=0}});
 dm.addEventListener('focusout',()=>{clearTimeout(t);t=setTimeout(()=>{drawer.classList.remove('mailing');window.scrollTo(0,0)},700)})}
// 담은 문장 창: ✕, 바깥 누르기, Esc, '담은 문장' 단추 어느 것으로도 닫힌다
savedBtn.addEventListener('click',()=>{openCard(false);drawer.classList.toggle('on')}); // 펼쳐 둔 쉼터 카드와 겹치지 않게 접는다
{const shut=()=>drawer.classList.remove('on');document.getElementById('drawx').addEventListener('click',shut);
 addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
 addEventListener('pointerdown',e=>{if(drawer.classList.contains('on')&&!drawer.contains(e.target)&&!savedBtn.contains(e.target)&&!e.target.closest('#mailback'))shut()},true)}
const say=(c,t,ms,q)=>{c.bub.textContent=t;c.bub.classList.toggle('q',!!q);c.bub.classList.add('on');c.bubT=(ms||2600)/1000};
