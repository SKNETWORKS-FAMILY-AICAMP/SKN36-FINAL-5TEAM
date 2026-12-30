// 단비 대화창: 보내기, 답 보여 주기, 서버가 없을 때 규칙으로 답하기
const send=text=>{text=text.trim().slice(0,100);if(!text)return;window.GY.comeToDanbi();const m=document.createElement('div');m.className='m';m.textContent=text;log.appendChild(m);
 const care=careOf(text);chat._care=care>=1.5; // 위기 신호를 가장 먼저 본다
 if(!care&&OWNER_ASK.test(text)){const w=document.createElement('div');w.className='l';w.textContent='주인장의 서가에서 한 권 꺼내 올게요. 이 카페를 연 이란 작가님의 이야기예요.';log.appendChild(w);log.scrollTop=log.scrollHeight;ownIntro();return}
 const w=document.createElement('div');w.className='l';w.textContent='마음을 듣고 있어요…';log.appendChild(w);log.scrollTop=log.scrollHeight;say(lib,'음, 그렇군요',1600);
 const stop=t=>{w.textContent=t;log.scrollTop=log.scrollHeight;say(lib,'내일 또 만나요',2400)};
 // server first; if it is off, slow or broken, the rules in this page answer and nothing about the failure is shown
 askServer(text).then(a=>{if(a&&a.limit)return stop(a.limit);if(a&&a.own){w.textContent='주인장의 서가에서 한 권 꺼내 올게요. 이 카페를 연 이란 작가님의 이야기예요.';return ownIntro()}if(a)return hand(w,a.r,a.ri,a.dk,a.quote);
  if(!talkOK()&&care<1.5)return stop('오늘은 충분히 이야기 나눴어요. 내일 또 들러 주세요. 그동안 숲길을 천천히 걸어 봐요.');
  if(!care&&isMore(text)&&lastRi>=0){const r=pickBook(replies[lastRi],lastRi,lastCalm);return hand(w,Object.assign({},r,{say:wxSay(r.say)}),lastRi,r.dk||wetDk(SEAS[season].drinks[lastRi]))}
  return readMood(text).then(({r,dk,line})=>{const ri=r.sh??Math.min(replies.indexOf(r),3);lastCalm=care>0||/109/.test(line||'');r=pickBook(r,ri,lastCalm);if(r.dk)dk=r.dk;hand(w,Object.assign({},r,{say:wxSay(line||r.say)}),ri,dk)})})};
// the recommended book: a small cover (or the picture card) beside its title, labelled so it is not taken for the passage below it
const bookRow=(r,ri)=>{const d=document.createElement('div'),cv=document.createElement('div'),tx=document.createElement('div'),h=document.createElement('small'),b=document.createElement('b'),sc=document.createElement('small'),by=document.createElement('small');
 d.className='bk';cv.className='cov';h.className='qh';h.textContent='추천하는 책';b.textContent='『'+r.book+'』';sc.className='src';bookSrc(sc,r);by.className='cvby';by.hidden=true;tx.append(h,b,sc,by);d.append(cv,tx);paintCover(cv,by,r,ri,MOODS[ri]);return d};
// r.only: 구절만 건네는 답이라 책 소개와 책 단추가 없다
const hand=(w,r,ri,dk,qc)=>{lastRi=ri;
 w.textContent='잠시만요, '+MOODS[ri].n+(r.only?'에서 한 구절 찾아 올게요…':'에서 한 권 꺼내 올게요…');log.scrollTop=log.scrollHeight;say(lib,'잠시만요, 꺼내 올게요',1800);
 // 답을 기다리는 사이 온실을 나섰으면 카드는 띄우지 않고 대화창에만 적어 둔다. 109 안내가 든 답은 밖에서도 대화창을 연다
 fetchBook(ri,()=>{const here=atDanbi();if(here)showBook(qc||r,ri,dk);else{lbook.visible=false;litIdx=-1;if(/109/.test(r.say||''))chat.classList.add('on')}if(/109/.test(r.say||''))chat._care=true;w.textContent=r.say;if(r.q){const q=document.createElement('q');q.textContent=r.q;w.appendChild(q)}if(!r.only)w.appendChild(bookRow(r,ri));const t=document.createElement('div');t.className='tags';
  [dk].forEach(v=>{const sp=document.createElement('span');sp.textContent=v;t.appendChild(sp)});w.appendChild(t);log.scrollTop=log.scrollHeight;if(here){if(r.q)say(lib,r.q,4200,1);else say(lib,'천천히 읽어 보세요',2600)}let sv=setTimeout(()=>{sv=0;if(atDanbi())serve(dk)},4400);
  if(!r.only){const b=document.createElement('button');b.className='go';b.textContent='『'+r.book+'』 '+(r.own?'주인장 서가에서 찾기':'찾으러 가기');b.addEventListener('click',()=>{if(sv){clearTimeout(sv);sv=0;serve(dk)}seekBook(r)});w.appendChild(b)}
  const mb=document.createElement('button');mb.className='go more';const ask=r.only?MORE_QUOTE:MORE_ASK;mb.textContent=ask;mb.addEventListener('click',()=>{mb.disabled=true;bc.classList.remove('on');if(sv){clearTimeout(sv);sv=0}send(ask)});w.appendChild(mb);if(qc)quoteTalk(qc);log.scrollTop+=w.getBoundingClientRect().top-log.getBoundingClientRect().top})}; // start at the librarian's words and the book, the passage is just below
// the passage gets its own bubble, apart from the book above it
const quoteTalk=qc=>{const v=document.createElement('div');v.className='l';const h=document.createElement('small');h.className='qh';h.textContent='오늘의 구절';const q=document.createElement('q');q.textContent=qc.q;const s=document.createElement('small');s.className='src';s.textContent=qc.qby;v.append(h);
 if(qc.qwarn&&!qc.qok){const n=document.createElement('small');n.className='qby';qBy(n,qc);const b=document.createElement('button');b.type='button';b.className='full';b.textContent='구절 펼쳐 보기';b.addEventListener('click',()=>{n.remove();b.replaceWith(q)});v.append(n,b)}else v.append(q);v.append(s);if(shopOK(qc.buy))v.append(shopLink(document.createElement('a'),qc));log.appendChild(v)};
// the librarian reads the feeling with Claude when the page can ask it; the word rules above are the fallback
let aiS=null;(async()=>{try{if(window.claude&&window.claude.use)aiS=await window.claude.use('sample')}catch(e){aiS=null}})();
// 위기 신호(care.js): 분명한 말에는 늘 109, 애매한 말은 Claude가 정하고 Claude가 없으면 마음을 살피며 109, 지친 말에는 마음만 살핀다. 책은 늘 건넨다
const CARE109=' 혼자 견디기 버거우면 가까운 사람이나 자살예방상담전화 109에 이야기해 보세요.';
// rain or snow: offer a warm drink before an iced one (summer menu is all iced, so the honey latte steps in)
const wetDk=dk=>(WX.k==='rain'||WX.k==='snow')&&DRINK[dk]&&DRINK[dk][1]?(SEAS[season].drinks.find(d=>DRINK[d]&&!DRINK[d][1])||'캐모마일 꿀 라테'):dk;
const ruleMood=text=>{const care=careOf(text),harm=care===2,maybe=care===1.5,worn=care===1;let r=care?replies[2]:moodOf(text);const ri=r.sh??Math.min(replies.indexOf(r),3);const sweet=!care&&(r.sweet||['달콤','달달','단 거','단것','빙수'].some(k=>text.includes(k)));
 const line=harm?'많이 힘드셨겠어요. 곁에 둘 책을 한 권 꺼내 올게요.'+CARE109:maybe?'많이 힘드신가요? 곁에 둘 책을 한 권 꺼내 올게요. 마음이 버거우면 자살예방상담전화 109에서 언제든 이야기를 들어 줘요.':worn?'많이 지치셨나 봐요. 잠시 내려놓고 쉬어 가요. '+r.say:null;return {r,dk:sweet?SWEET[season]:wetDk(SEAS[season].drinks[ri]),line,harm,maybe}};
const readMood=async text=>{const fb=ruleMood(text);if(!aiS)return fb;
 const menu=[...new Set([...SEAS[season].drinks,SWEET[season],wetDk(SEAS[season].drinks[0])])];
 const prompt=`너는 숲속 유리온실 북카페 "고요서가"의 사서 단비야. 손님이 지금 마음을 한마디로 들려줬어. 손님의 감정을 정확히 읽고 아래 형식의 JSON만 답해.
서가 번호(mood):
0 = 생각이 복잡함, 걱정, 불안, 고민, 집중이 안 됨
1 = 잠이 안 옴, 밤의 외로움, 쓸쓸함, 허전함
2 = 지침, 피곤, 슬픔, 우울, 짜증, 속상함, 무기력 (부정 표현 "안 좋아", "행복하지 않아"도 여기)
3 = 기분이 좋음, 설렘, 달콤함, 행복, 기쁨, 포근함
4 = 감정이 드러나지 않거나 판단하기 어려움
음료(drink)는 반드시 이 메뉴 중 하나: ${menu.join(', ')}. 달콤한 것을 원하면 ${SWEET[season]}.
reply는 단비의 말로 존댓말 한두 문장, 60자 안팎. 손님이 한 말을 구체적으로 받아 주고 공감해. 진단이나 의료 조언은 하지 마. 어떤 경우에도 책 추천(mood)은 꼭 골라.
"그냥 다 끝내고 싶어", "다 그만두고 싶어"처럼 일·공부·관계를 그만두고 싶다는 뜻일 수도 있는 애매한 말은 위기로 단정하지 마. 상황에 맞는 서가를 고르고 "많이 지치셨나 봐요"처럼 마음만 살펴. 이때 109는 말하지 마.
스스로를 해치거나 삶을 끝내려는 뜻이 읽히면 mood 2로 하고, 책을 건네면서 가까운 사람이나 자살예방상담전화 109에 이야기해 보라고 다정하게 한 번 권해. 이때 reply는 두 문장, 90자 안팎까지 괜찮아.
책 제목이나 작품 속 이야기, "힘들어 죽겠어" 같은 버릇말, 그냥 지치거나 우울하다는 말에는 109를 말하지 마.${fb.maybe?'\n이번 말은 스스로를 해치려는 말일 수도 있어. 앞뒤 말을 읽고, 놀이나 여행, 이사, 작품 이야기처럼 다른 뜻이 분명하면 평소처럼 답해. 힘든 마음이 느껴지거나 어느 쪽인지 알 수 없으면 109를 권해.':''}
형식: {"mood":번호,"reply":"...","drink":"..."}
지금 계절: ${SEAS[season].ko}${WX.k==='rain'||WX.k==='snow'?`\n지금 날씨: ${WXL[WX.k]}. 손님이 차가운 것을 원하지 않으면 따뜻한 음료를 먼저 권해. 날씨 한마디는 화면에서 따로 붙이니 reply에는 날씨 이야기를 넣지 마.`:''}
손님의 말: 「${text.slice(0,100)}」`;
 const ac2=new AbortController(),to=setTimeout(()=>ac2.abort(),10000);
 try{const v=await aiS.json(prompt,{modelTier:'quick',signal:ac2.signal});clearTimeout(to);
  const m=v&&Number.isInteger(v.mood)&&v.mood>=0&&v.mood<replies.length?v.mood:null;if(m===null)return fb;
  let r=replies[m];const dk=menu.includes(v.drink)?v.drink:fb.dk;let line=typeof v.reply==='string'&&v.reply.trim()?v.reply.trim().slice(0,/109/.test(v.reply)?220:140):null;if(fb.harm&&!(line||'').includes('109'))line=(line||fb.line.replace(CARE109,''))+CARE109;if(/109/.test(line||''))r=replies[2];return {r,dk,line}}
 catch(e){clearTimeout(to);if(e&&e.code==='not_granted')aiS=null;return fb}};
