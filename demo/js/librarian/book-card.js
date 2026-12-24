// 단비가 건네는 책 카드와 구절 카드, 표지, 주인장의 서가
// 시 전문을 행과 연을 살려 넣는다 (책 카드와 쉼터 카드가 함께 쓴다)
const poemInto=(el,text)=>{el.textContent='';el.classList.add('poem');text.split('\n').forEach(l=>{const d=document.createElement('div');if(l.trim()){d.className='pl';d.textContent=l}else d.className='gap';el.appendChild(d)})};
const bc=document.getElementById('bcard');
// the book first, then the piece inside it: 이란 · 『사랑에 관한 6가지 단상』 중 「너에게」 · 퍼플 · 2023
const srcOf=r=>[r.author,r.coll&&('『'+r.coll+'』'+(r.work&&r.work!==r.coll?' 중 「'+r.work+'」':'')),r.pub,r.year].filter(Boolean).join(' · ');
// cover: shown only by the API's own URL (never downloaded), with its source and a link; anything missing, broken or not allowed gets the picture card
// cv: the box the cover goes in, by: the line for its source. The big card and the book bubble in the chat both use this
const paintCover=(cv,by,r,i,md)=>{const tok=cv._tok=(cv._tok||0)+1;cv.setAttribute('role','img');by.hidden=true;by.textContent='';
 const card=()=>{if(cv._tok!==tok)return;const o={book:r.book,author:r.author,mood:i,c:md.c,season,line:r.quo?'숲길에서 만난 한 구절':''};const put=()=>{if(cv._tok===tok)cv.style.background='#fffaf0 url('+titleCardURL(o)+') center/cover no-repeat'};put();cardFonts(o).then(put);cv.setAttribute('aria-label',(r.quo?'「'+r.book+'」':'『'+r.book+'』')+(r.author?', '+r.author:'')+' (표지 대신 고요서가 그림 카드)')};
 const ext=/^https?:/i.test(r.cover||'');if(!r.cover||(ext&&!SHOW_COVERS))return card();
 cv.style.background=mixC(md.c,0xfffaf0,.5);cv.setAttribute('aria-label','『'+(r.cvName||r.book)+'』 표지');
 const im=new Image();im.referrerPolicy='no-referrer';const t0=setTimeout(()=>{im.onload=im.onerror=null;card()},5000);
 im.onerror=()=>{clearTimeout(t0);card()};r={...r,link:r.link||r.external_url};im.onload=()=>{clearTimeout(t0);if(cv._tok!==tok)return;if(im.naturalWidth<40||im.naturalHeight<40)return card();
  cv.style.background='#fff url("'+r.cover.replace(/"/g,'%22')+'") center/cover no-repeat';
  if(ext){by.append('표지 이미지: '+(r.coverBy||(/kakao|daum/i.test(r.cover)?'카카오 책 검색':/data4library|nl\.go\.kr/i.test(r.cover)?'도서관 정보나루':'출판사 제공')));if(!r.api&&/^https?:/i.test(r.link||'')){const a=document.createElement('a');a.href=r.link;a.target='_blank';a.rel='noopener';a.textContent='책 정보 보기';by.append(' · ',a)}const lg=cv.closest('.log'),end=lg&&lg.scrollHeight-lg.scrollTop-lg.clientHeight<4;by.hidden=false;if(end)lg.scrollTop=lg.scrollHeight}};
 im.src=r.cover};
const showCover=(r,i,md)=>{document.getElementById('bc-ct').textContent='';paintCover(document.getElementById('bc-cover'),document.getElementById('bc-cvby'),r,i,md)};
// the server hands over a book and a passage from a different work, so they never share a card: the passage card has only the work, its author, the passage and the drink
// a cover goes on a passage card only when it is the book that holds that very work: the server sends it as in_book (reading_shelf/covers.json)
// with no such cover, the picture card is drawn with the work's own title and author, so no other author's book ever shows up here
const WORK_COVER={'이란|사랑에 관한 6가지 단상':OWN_COVER};
const quoteCard=q=>({api:1,quo:1,book:q.work,author:q.author,cover:WORK_COVER[q.author+'|'+q.work]||(q.in_book||{}).cover_url||'',cvName:(q.in_book||{}).book||q.work,external_url:(q.in_book||{}).external_url||'',coll:q.in_book&&q.in_book.book!==q.work?q.in_book.book:'',pub:(q.in_book||{}).publisher||'',say:'',q:q.text,qby:q.author+' 「'+q.work+'」'+(q.in_book&&q.in_book.book!==q.work?' · 『'+q.in_book.book+'』 수록':''),qwarn:q.warning||''});
const qBy=(el,r)=>{el.textContent=r.qwarn&&!r.qok?r.qwarn+' 마음이 편할 때 펼쳐 보세요.':'';el.hidden=!el.textContent};
const putQ=r=>{const q=document.getElementById('bc-q'),b=document.getElementById('bc-warn'),hide=!!r.qwarn&&!r.qok;q.textContent=r.q||'';q.style.display=r.q&&!hide?'':'none';b.hidden=!hide;qBy(document.getElementById('bc-qby'),r)};
const bookSrc=(el,r)=>{el.textContent=srcOf(r);if(/^https?:\/\//i.test(r.external_url||'')){const a=document.createElement('a');a.href=r.external_url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='책 정보 보기';el.append(' · ',a)}};
document.getElementById('bc-warn').addEventListener('click',()=>{const r=bc._r;if(!r)return;r.qok=true;putQ(r);bcSaveSync()});
const showBook=(r,i,dk)=>{const md=i===4?OWN:MOODS[i];bc._own=i===4;document.getElementById('bc-go').textContent=i===4?'이 자리에서 펼쳐 읽기':r.own?'주인장 서가에서 찾기':'숲에서 이 책 찾기';bc.classList.toggle('quo',!!r.quo);bc.setAttribute('aria-label',r.quo?'오늘의 구절':'단비가 고른 책');showCover(r,i,md);
 document.getElementById('bc-shelf').textContent=r.quo?'오늘의 구절':md.n+'에서 꺼냈어요';document.getElementById('bc-t').textContent=r.quo?'「'+r.book+'」':'『'+r.book+'』';{const y=document.getElementById('bc-why');y.textContent=r.quo?'':r.why||r.say;y.hidden=!y.textContent}putQ(r);bookSrc(document.getElementById('bc-src'),r);
 {const fb=document.getElementById('bc-full'),ft=document.getElementById('bc-ft');ft.hidden=true;ft.textContent='';const isP=r.kind==='poem'&&!!r.full;ft.classList.toggle('poem',isP);if(isP)poemInto(ft,r.full);else ft.textContent=r.full||r.para||'';fb.hidden=true;fb.dataset.o=r.kind==='poem'&&r.full?'시 전문 보기':'앞뒤 단락 읽기';fb.dataset.c=r.kind==='poem'&&r.full?'전문 접기':'단락 접기';fb.textContent=fb.dataset.o;fb.setAttribute('aria-expanded','false')}document.getElementById('bc-dk').textContent=dk+'와 함께';
 bc._r=r;bc._i=i;bc._dk=dk;bcSaveSync();document.getElementById('bc-go').hidden=!!r.quo;bc.classList.add('on')};
document.getElementById('bc-full').addEventListener('click',e=>{const ft=document.getElementById('bc-ft'),open=ft.hidden;ft.hidden=!open;e.currentTarget.textContent=open?e.currentTarget.dataset.c:e.currentTarget.dataset.o;e.currentTarget.setAttribute('aria-expanded',open)});
// 문장 담기 단추: 담은 문장은 초록으로 채우고, 하루치를 다 담았으면 단추에 알린다. 말풍선은 카드에 가려 안 보일 수 있어 단추에서 바로 보여 준다
const bcSaveSync=()=>{const r=bc._r,b=document.getElementById('bc-save');b.classList.remove('pop');if(!r||!r.q||(r.qwarn&&!r.qok)){b.hidden=true;return}b.hidden=false;const has=saved.some(x=>x.k==='b:'+r.q),full=!has&&saved.length>=SAVE_MAX;b.classList.toggle('got',has);b.classList.toggle('full10',full);b.setAttribute('aria-disabled',has||full);b.textContent=has?'✓ 담았어요':full?SAVE_MAX+'개 다 담았어요':'문장 담기'};
// 잔잔한 반응 한 번: 단추와 담은 문장 개수에 함께 쓴다
const popOnce=e=>{e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
// 책 펼치기(js/ui/open-book.js)에서 다시 볼 수 있게 책 정보와 단락, 전문도 함께 적어 둔다. 표지 그림 자체는 담지 않고 주소만 둔다
const pageOf=(r,i)=>{const o={i:Number.isInteger(i)?i:3,s:season};['book','author','work','coll','pub','year','kind','full','para','quo','own','api','cvName','external_url','coverBy'].forEach(k=>{if(r[k])o[k]=r[k]});if(/^https?:/i.test(r.cover||''))o.cover=r.cover;return o};
document.getElementById('bc-save').addEventListener('click',()=>{const r=bc._r;if(!r||!r.q)return;const t=r.qby||'『'+r.book+'』'+(r.work&&r.work!==r.book?' 「'+r.work+'」':'')+(r.author?' · '+r.author:'');const k=saveItem({k:'b:'+r.q,t,q:r.q,r:pageOf(r,bc._i)});if(k==='full')say(me,'오늘은 문장을 '+SAVE_MAX+'개까지 담을 수 있어요',2600);else if(k==='ok'){say(me,'마음에 담았어요',1800);popOnce(savedBtn)}bcSaveSync();popOnce(document.getElementById('bc-save'))});
document.getElementById('bc-x').addEventListener('click',()=>{bc.classList.remove('on');lbook.visible=false;litIdx=-1});
document.getElementById('bc-go').addEventListener('click',()=>{bc.classList.remove('on');lbook.visible=false;litIdx=-1;if(bc._own){const ft=document.getElementById('bc-ft');bc.classList.add('on');if(ft.textContent)ft.hidden=false;document.getElementById('bc-go').hidden=true;return}else seekBook(bc._r)});
// the owner's shelf hands over a different passage each visit, and a drink with it
const rotGet=()=>{try{return JSON.parse(localStorage.getItem('gy-rot')||'{}')}catch(e){return {}}},rotSet=(k,v)=>{try{const o=rotGet();o[k]=v;localStorage.setItem('gy-rot',JSON.stringify(o))}catch(e){}};
const rndNot=(n,last)=>{if(n<2)return 0;let k=Math.floor(Math.random()*(n-1));if(k>=last)k++;return k};
const ownIntro=()=>{const ownN=rndNot(OWN_P.length,rotGet().own??-1);rotSet('own',ownN);const p=OWN_P[ownN%OWN_P.length],r=Object.assign({},OWN_BOOKS[0],{q:p.q,work:p.work,para:p.para}),dk=p.dk||pick(SEAS[season].drinks,ownN);say(lib,'주인장 이란 작가님의 책, 꺼내 드릴게요',2200);
 fetchBook(4,()=>{showBook(r,4,dk);say(lib,p.q,4200,1);setTimeout(()=>serve(dk),4400)})};
// 단비의 추천 5권: 선반 아래 단추를 누르면 표지와 구절을 크게 본다
const featTag=document.createElement('button');featTag.className='ftag';featTag.type='button';featTag.textContent='추천 5권 크게 보기';featTag.style.display='none';document.body.appendChild(featTag);
{const sh=document.getElementById('featsh'),ls=document.getElementById('featls'),shut=()=>sh.classList.remove('on');
 featTag.addEventListener('click',()=>{document.getElementById('feath').textContent=SEAS[season].ko+', 단비의 추천 5권';ls.innerHTML='';
  FEAT.picks.forEach((k,i)=>{const d=document.createElement('div'),c=document.createElement('canvas'),t=document.createElement('div'),add3=(n,x)=>{const e=document.createElement(n);e.textContent=x;t.appendChild(e)};
   c.width=210;c.height=300;c.getContext('2d').drawImage(FEAT.fronts[i][0],0,0);c.setAttribute('aria-hidden','true');add3('b','『'+k.book+'』');add3('small',k.author);add3('q',k.q);d.append(c,t);ls.appendChild(d)});
  sh.classList.add('on');sh.querySelector('.sp').scrollTop=0;sh.querySelector('.sx').focus()});
 sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('.sx'))shut()});addEventListener('keydown',e=>{if(e.key==='Escape')shut()})}
let ownSeen=false;const ownTag=document.createElement('div');ownTag.className='tag own';ownTag.innerHTML='<i>주인장</i>';ownTag.appendChild(document.createTextNode('이란의 서가'));document.body.appendChild(ownTag);
