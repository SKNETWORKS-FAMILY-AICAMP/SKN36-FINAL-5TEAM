// 책 펼치기: 오늘 담은 구절을 한 장에 하나씩, 책 표지와 앞뒤 단락(시는 전문)까지 펼쳐 본다
const openBook=(()=>{
 const $=i=>document.getElementById(i),sh=$('booksh'),tx=$('ob-text'),cv=$('ob-cover');let at=0,seen=0;
 const CALL=['마음에 닿은 구절을 담아 주세요','오늘의 구절을 담아 주세요','다음 장을 채울 구절을 담아 주세요'];
 // 예전에 담아 책 정보가 없는 구절은 가진 책에서 다시 찾는다. 없으면 구절만 보인다
 const dataOf=x=>{const c=CLASSICS.find(c=>c.q===x.q);if(x.r)return c&&!x.r.full&&!x.r.para?{...x.r,full:c.full,para:c.para}:x.r;if(c)return pageOf(c,c.m);const p=OWN_P.find(p=>p.q===x.q);return p?pageOf({...OWN_BOOKS[0],own:1,work:p.work,para:p.para},4):null};
 const quote=q=>{const e=document.createElement('q');e.textContent=q.replace(/ \/ /g,'\n');tx.appendChild(e)};
 const blank=()=>{const left=SAVE_MAX-saved.length;cv._tok=(cv._tok||0)+1;cv.removeAttribute('role');cv.removeAttribute('aria-label');cv.style.background='';$('ob-t').textContent='';$('ob-src').textContent='';$('ob-by').hidden=true;$('ob-buy').hidden=true;
  const b=document.createElement('b'),p=document.createElement('p'),g=document.createElement('button');b.textContent=CALL[saved.length%CALL.length];p.textContent=(saved.length?'아직 '+left+'장이 비어 있어요. ':'')+'쉼터의 시나 단비가 건네는 책에서 "문장 담기"를 누르면 이곳에 한 장씩 꽂혀요.';
  g.type='button';g.textContent='단비에게 책 추천받기';g.addEventListener('click',()=>{shut();document.getElementById('a-lb').click()});tx.append(b,p,g)};
 const pages=()=>Math.min(SAVE_MAX,saved.length+1);
 const draw=()=>{const n=pages();at=Math.max(0,Math.min(n-1,at));const x=saved[at];tx.textContent='';tx.scrollTop=0;sh.classList.toggle('blank',!x);
  if(!x)blank();else{const r=dataOf(x);if(r){const i=Math.max(0,Math.min(4,r.i|0)),full=r.full||r.para||'',own=r.own||r.book===OWN_BOOKS[0].book;
     paintCover(cv,$('ob-by'),{...r,q:x.q,cover:r.cover||(own?OWN_COVER:WORK_COVER[r.author+'|'+r.book]||'')},i,i===4?OWN:MOODS[i]);$('ob-t').textContent=(r.quo?workName(r.book):'『'+r.book+'』');$('ob-src').textContent=r.quo?[r.author,r.coll&&'『'+r.coll+'』',r.pub].filter(Boolean).join(' · '):r.coll===r.book?[r.author,r.work&&r.work!==r.book&&'「'+r.work+'」',r.pub,r.year].filter(Boolean).join(' · '):srcOf(r);shopLink($('ob-buy'),r.buy?r:own?{...r,buy:OWN_BOOKS[0].buy}:r);
     if(!full)quote(x.q);else if(!markInto(tx,full,x.q,r.kind==='poem'||own&&/\n/.test(full))){const e=tx.firstChild;quote(x.q);tx.insertBefore(tx.lastChild,e)}}
   else{$('ob-buy').hidden=true;paintCover(cv,$('ob-by'),{book:(x.t.match(/[『「]([^』」]+)/)||[])[1]||'담은 구절',author:'',quo:1},3,MOODS[3]);$('ob-t').textContent=x.t;$('ob-src').textContent='';quote(x.q)}
   const k=tx.querySelector('mark');if(k)tx.scrollTop=Math.max(0,k.offsetTop-tx.clientHeight*.35)}
  $('ob-n').textContent=x?(at+1)+' / '+SAVE_MAX+(saved.length>=SAVE_MAX&&at===n-1?' · 오늘의 책이 다 채워졌어요':''):'담은 구절 '+saved.length+' / '+SAVE_MAX;$('ob-prev').disabled=at<=0;$('ob-next').disabled=at>=n-1};
 const turn=k=>{const o=at;at+=k;at=Math.max(0,Math.min(pages()-1,at));if(at===o)return;draw();if(!reduce){const e=sh.querySelector('.obk');e.classList.remove('pgb','pgf');void e.offsetWidth;e.classList.add(k>0?'pgf':'pgb')}};
 const hold=on=>{hbook.visible=on;cup.visible=!on&&!!served;bkB.setAttribute('aria-pressed',on)};
 const shut=()=>{if(!sh.classList.contains('on'))return;sh.classList.remove('on');hold(false);bkB.focus({preventScroll:true})};
 $('ob-prev').addEventListener('click',()=>turn(-1));$('ob-next').addEventListener('click',()=>turn(1));
 sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('.sx'))shut()});
 // 책이 펼쳐진 동안 화살표는 걷기 대신 책장을 넘긴다
 addEventListener('keydown',e=>{if(!sh.classList.contains('on'))return;if(e.key==='Escape')shut();else if(e.key==='ArrowLeft')turn(-1);else if(e.key==='ArrowRight')turn(1);if(!/^(Tab|Enter| )$/.test(e.key))e.stopImmediatePropagation()},true);
 let sx=null,sy=0;const bk=sh.querySelector('.obk');bk.addEventListener('touchstart',e=>{const t=e.touches[0];sx=e.touches.length>1?null:t.clientX;sy=t.clientY},{passive:true});
 bk.addEventListener('touchend',e=>{if(sx===null)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;sx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6)turn(dx<0?1:-1)},{passive:true});
 // 새로 담은 구절이 있으면 그 장부터, 없으면 보던 장을 편다
 return ()=>{drawer.classList.remove('on');if(saved.length!==seen){at=saved.length-1;seen=saved.length}hold(true);sh.classList.add('on');draw();sh.querySelector('.sx').focus({preventScroll:true})}})();
