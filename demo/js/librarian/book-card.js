// 단비가 건네는 책 카드와 구절 카드, 표지, 주인장의 서가
// 시 전문을 행과 연을 살려 넣는다 (책 카드와 쉼터 카드가 함께 쓴다)
const poemInto=(el,text)=>{el.textContent='';el.classList.add('poem');text.split('\n').forEach(l=>{const d=document.createElement('div');if(l.trim()){d.className='pl';d.textContent=l}else d.className='gap';el.appendChild(d)})};
// 담은 구절이 전문이나 단락의 어디인지 찾는다. 줄바꿈, 빗금, 줄표는 건너뛰고 견준다
const findIn=(t,q)=>{const at=[];let a='';[...t].forEach((c,i)=>{if(!/[\s/―—]/.test(c)){a+=c;for(let k=0;k<c.length;k++)at.push(i)}});const b=q.replace(/[\s/―—]/g,''),i=b?a.indexOf(b):-1;return i<0?null:[at[i],at[i+b.length-1]+1]};
// 글을 한 줄씩 쓰면서 담은 구절에 옅은 초록을 칠한다(css의 mark.sv). 책 펼치기, 쉼터 카드, 책 카드가 함께 쓴다
const markInto=(el,t,q,poem)=>{const cs=[...t],m=findIn(t,q)||[0,0];let p=0;t.split('\n').forEach(l=>{const n=[...l].length,d=document.createElement('div');d.className=l.trim()?(poem?'pl':'pp'):'gap';
  const a=Math.max(p,m[0]),b=Math.min(p+n,m[1]);if(b>a){const k=document.createElement('mark');k.className='sv';k.textContent=cs.slice(a,b).join('');d.append(cs.slice(p,a).join(''),k,cs.slice(b,p+n).join(''))}else d.textContent=l;el.appendChild(d);p+=n+1});return m[1]>0};
// 카드의 전문과 단락: 카드에 보인 구절이 어디인지 늘 칠해서 보인다 (담지 않았어도)
const fullInto=(el,t,q,poem)=>{el.classList.toggle('poem',!!poem);if(t&&q&&findIn(t,q)){el.textContent='';markInto(el,t,q,poem)}else if(poem)poemInto(el,t);else el.textContent=t||''};
const bc=document.getElementById('bcard');
// the book first, then the piece inside it: 이란 · 『사랑에 관한 6가지 단상』 중 「너에게」 · 퍼플 · 2023
const srcOf=r=>[r.author,r.coll&&('『'+r.coll+'』'+(r.work&&r.work!==r.coll?' 중 「'+r.work+'」':'')),r.pub,r.year].filter(Boolean).join(' · ');
// cover: shown only by the API's own URL (never downloaded), with its source and a link; anything missing, broken or not allowed gets the picture card
// 시나 소설 한 편은 「」, 책은 『』. 주인장의 구절은 작품 이름이 곧 책 이름이다
const workName=t=>t===OWN_BOOKS[0].book?'『'+t+'』':'「'+t+'」';
// cv: the box the cover goes in, by: the line for its source. The big card and the book bubble in the chat both use this
const paintCover=(cv,by,r,i,md)=>{const tok=cv._tok=(cv._tok||0)+1;cv.setAttribute('role','img');by.hidden=true;by.textContent='';
 const card=()=>{if(cv._tok!==tok)return;const o={book:r.book,author:r.author,mood:i,c:md.c,season,line:r.quo?'숲길에서 만난 한 구절':''};const put=()=>{if(cv._tok===tok)cv.style.background='#fffaf0 url('+titleCardURL(o)+') center/cover no-repeat'};put();cardFonts(o).then(put);cv.setAttribute('aria-label',(r.quo?workName(r.book):'『'+r.book+'』')+(r.author?', '+r.author:'')+' (표지 대신 고요서가 그림 카드)')};
 const ext=/^https?:/i.test(r.cover||'');if(!r.cover||(ext&&!SHOW_COVERS))return card();
 cv.style.background=mixC(md.c,0xfffaf0,.5);cv.setAttribute('aria-label','『'+(r.cvName||r.book)+'』 표지');
 const im=new Image();im.referrerPolicy='no-referrer';const t0=setTimeout(()=>{im.onload=im.onerror=null;card()},5000);
 im.onerror=()=>{clearTimeout(t0);card()};r={...r,link:r.link||r.external_url};im.onload=()=>{clearTimeout(t0);if(cv._tok!==tok)return;if(im.naturalWidth<40||im.naturalHeight<40)return card();
  cv.style.background='#fff url("'+r.cover.replace(/"/g,'%22')+'") center/cover no-repeat';
  if(ext){by.append('표지 이미지: '+(r.coverBy||(/kakao|daum/i.test(r.cover)?'카카오 책 검색':/data4library|nl\.go\.kr/i.test(r.cover)?'도서관 정보나루':'출판사 제공')));if(!r.api&&!shopOK(r.buy)&&/^https?:/i.test(r.link||'')){const a=document.createElement('a');a.href=r.link;a.target='_blank';a.rel='noopener';a.textContent='책 정보 보기';by.append(' · ',a)}const lg=cv.closest('.log'),end=lg&&lg.scrollHeight-lg.scrollTop-lg.clientHeight<4;by.hidden=false;if(end)lg.scrollTop=lg.scrollHeight}};
 im.src=r.cover};
const showCover=(r,i,md)=>{document.getElementById('bc-ct').textContent='';paintCover(document.getElementById('bc-cover'),document.getElementById('bc-cvby'),r,i,md)};
// the server hands over a book and a passage from a different work, so they never share a card: the passage card has only the work, its author, the passage and the drink
// a cover goes on a passage card only when it is the book that holds that very work: the server sends it as in_book (reading_shelf/covers.json)
// with no such cover, the picture card is drawn with the work's own title and author, so no other author's book ever shows up here
const WORK_COVER={'이란|사랑에 관한 6가지 단상':OWN_COVER};
const quoteCard=q=>({api:1,quo:1,book:q.work,author:q.author,cover:WORK_COVER[q.author+'|'+q.work]||(q.in_book||{}).cover_url||'',cvName:(q.in_book||{}).book||q.work,external_url:(q.in_book||{}).external_url||'',coll:q.in_book&&q.in_book.book!==q.work?q.in_book.book:'',pub:(q.in_book||{}).publisher||'',say:'',q:q.text,qby:q.author+' '+workName(q.work)+(q.in_book&&q.in_book.book!==q.work?' · 『'+q.in_book.book+'』 수록':''),qwarn:q.warning||'',buy:q.buy||null});
// 책을 파는 곳: 직접 열어 확인한 교보문고, 알라딘, 예스24의 책 페이지로만 잇는다. 카드에 책 이름이 보이지 않으면 단추에 적는다
const shopOK=b=>!!b&&/^https:\/\/(product\.kyobobook\.co\.kr|www\.aladin\.co\.kr|www\.yes24\.com)\//.test(b.url||'');
const shopLink=(a,r)=>{const b=r&&r.buy;a.hidden=!shopOK(b);if(a.hidden){a.removeAttribute('href');return a}
 a.className='shop';a.href=b.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=b.store+'에서 '+([r.book,r.coll].includes(b.book)?'책':'『'+b.book+'』')+' 보기';a.title='새 창으로 열려요';return a};
const qBy=(el,r)=>{el.textContent=r.qwarn&&!r.qok?r.qwarn+' 마음이 편할 때 펼쳐 보세요.':'';el.hidden=!el.textContent};
const putQ=r=>{const q=document.getElementById('bc-q'),b=document.getElementById('bc-warn'),hide=!!r.qwarn&&!r.qok;q.textContent=r.q||'';q.style.display=r.q&&!hide?'':'none';b.hidden=!hide;qBy(document.getElementById('bc-qby'),r)};
const bookSrc=(el,r)=>{el.textContent=srcOf(r);if(!shopOK(r.buy)&&/^https?:\/\//i.test(r.external_url||'')){const a=document.createElement('a');a.href=r.external_url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='책 정보 보기';el.append(' · ',a)}};
document.getElementById('bc-warn').addEventListener('click',()=>{const r=bc._r;if(!r)return;r.qok=true;putQ(r);bcSaveSync()});
// 단비와 이야기할 수 있는 자리인지: 온실 안
const atDanbi=()=>inGHp(me.g.position);let chatLeft=0; // 대화 중에 자리를 옮김 1, 온실 밖으로 나섬 2
const showBook=(r,i,dk)=>{openCard(false);bc._in=atDanbi();bc._at=me.g.position.clone();const md=i===4?OWN:MOODS[i];bc._own=i===4;document.getElementById('bc-go').textContent=i===4?'이 자리에서 펼쳐 읽기':r.own?'주인장 서가에서 찾기':'숲에서 이 책 찾기';bc.classList.toggle('quo',!!r.quo);bc.setAttribute('aria-label',r.quo?'오늘의 구절':'단비가 고른 책');showCover(r,i,md);
 document.getElementById('bc-shelf').textContent=r.quo?'오늘의 구절':md.n+'에서 꺼냈어요';document.getElementById('bc-t').textContent=r.quo?workName(r.book):'『'+r.book+'』';{const y=document.getElementById('bc-why');y.textContent=r.quo?'':r.why||r.say;y.hidden=!y.textContent}putQ(r);bookSrc(document.getElementById('bc-src'),r);shopLink(document.getElementById('bc-buy'),r);
 {const fb=document.getElementById('bc-full'),ft=document.getElementById('bc-ft');ft.hidden=true;ft.textContent='';const isP=r.kind==='poem'&&!!r.full;fullInto(ft,r.full||r.para||'',r.q,isP);fb.hidden=true;fb.dataset.o=r.kind==='poem'&&r.full?'시 전문 보기':'앞뒤 단락 읽기';fb.dataset.c=r.kind==='poem'&&r.full?'전문 접기':'단락 접기';fb.textContent=fb.dataset.o;fb.setAttribute('aria-expanded','false')}{const e=document.getElementById('bc-dk');e.hidden=!dk;e.textContent=dk+'와 함께'}
 bc._r=r;bc._i=i;bc._dk=dk;bcSaveSync();document.getElementById('bc-go').hidden=!!r.quo;bc.classList.add('on')};
document.getElementById('bc-full').addEventListener('click',e=>{const ft=document.getElementById('bc-ft'),open=ft.hidden;ft.hidden=!open;e.currentTarget.textContent=open?e.currentTarget.dataset.c:e.currentTarget.dataset.o;e.currentTarget.setAttribute('aria-expanded',open)});
// 문장 담기 단추: 담은 문장은 초록으로 채우고, 하루치를 다 담았으면 단추에 알린다. 말풍선은 카드에 가려 안 보일 수 있어 단추에서 바로 보여 준다
const bcSaveSync=()=>{const r=bc._r,b=document.getElementById('bc-save');b.classList.remove('pop');if(!r||!r.q||(r.qwarn&&!r.qok)){b.hidden=true;return}b.hidden=false;saveBtnSync(b,r.q)};
// 잔잔한 반응 한 번: 단추와 담은 문장 개수에 함께 쓴다
const popOnce=e=>{e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
// 책 펼치기(js/ui/open-book.js)에서 다시 볼 수 있게 책 정보와 단락, 전문도 함께 적어 둔다. 표지 그림 자체는 담지 않고 주소만 둔다
const pageOf=(r,i)=>{const o={i:Number.isInteger(i)?i:3,s:season};['book','author','work','coll','pub','year','kind','full','para','quo','own','api','cvName','external_url','coverBy','buy'].forEach(k=>{if(r[k])o[k]=r[k]});if(/^https?:/i.test(r.cover||''))o.cover=r.cover;return o};
document.getElementById('bc-save').addEventListener('click',()=>{const r=bc._r;if(!r||!r.q)return;const t=r.qby||'『'+r.book+'』'+(r.work&&r.work!==r.book?' 「'+r.work+'」':'')+(r.author?' · '+r.author:'');const k=saveItem({k:'b:'+r.q,t,q:r.q,r:pageOf(r,bc._i)});savedSay(k);bcSaveSync();fullInto(document.getElementById('bc-ft'),r.full||r.para||'',r.q,r.kind==='poem'&&!!r.full);popOnce(document.getElementById('bc-save'))});
document.getElementById('bc-x').addEventListener('click',()=>{bc.classList.remove('on');lbook.visible=false;litIdx=-1});
document.getElementById('bc-go').addEventListener('click',()=>{bc.classList.remove('on');lbook.visible=false;litIdx=-1;if(bc._own){const ft=document.getElementById('bc-ft');bc.classList.add('on');if(ft.textContent)ft.hidden=false;document.getElementById('bc-go').hidden=true;return}else seekBook(bc._r)});
// the owner's shelf hands over a different passage each visit, and a drink with it
const rotGet=()=>{try{return JSON.parse(localStorage.getItem('gy-rot')||'{}')}catch(e){return {}}},rotSet=(k,v)=>{try{const o=rotGet();o[k]=v;localStorage.setItem('gy-rot',JSON.stringify(o))}catch(e){}};
const rndNot=(n,last)=>{if(n<2)return 0;let k=Math.floor(Math.random()*(n-1));if(k>=last)k++;return k};
const ownIntro=()=>{if(!atDanbi())return;const ownN=rndNot(OWN_P.length,rotGet().own??-1);rotSet('own',ownN);const p=OWN_P[ownN%OWN_P.length],r=Object.assign({},OWN_BOOKS[0],{q:p.q,work:p.work,para:p.para}),dk=p.dk||pick(SEAS[season].drinks,ownN);say(lib,'주인장 이란 작가님의 책, 꺼내 드릴게요',2200);
 fetchBook(4,()=>{if(!atDanbi()){lbook.visible=false;litIdx=-1;return}showBook(r,4,dk);say(lib,p.q,4200,1);setTimeout(()=>atDanbi()&&serve(dk),4400)})};
let ownSeen=false;const ownTag=document.createElement('div');ownTag.className='tag own';ownTag.innerHTML='<i>주인장</i>';ownTag.appendChild(document.createTextNode('이란의 서가'));document.body.appendChild(ownTag);
