// 서버 연결: 손님 말을 서버에 보내고 답을 받는다. 서버가 없거나 늦으면 null
const log=document.getElementById('log');
// a light daily limit: 10 talks a day per browser, kept with the date
const TALK_MAX=10,talkOK=()=>{const d=new Date().toLocaleDateString('sv');let v={d,n:0};try{const o=JSON.parse(localStorage.getItem('gy-talk')||'{}');if(o.d===d&&Number.isInteger(o.n))v=o}catch(e){}if(v.n>=TALK_MAX)return false;v.n++;try{localStorage.setItem('gy-talk',JSON.stringify(v))}catch(e){}return true};
// the service server (server/ in the repository) adds window.GOYO_API to this page; anywhere else (claude.ai, a plain file) it is not set and the rules below answer
const API=typeof window.GOYO_API==='string'?window.GOYO_API:'';
const CHIP={'생각이 많아요':'think','잠이 안 와요':'sleep','조금 지쳤어요':'tired'};
const MORE_ASK='다른 책도 보여 주세요',MORE_QUOTE='다른 구절도 보여 주세요';let lastRi=-1,lastCalm=false; // 바로 앞 답의 서가, 무거운 마음이었는지
const isMore=t=>/다른\s?(책|작품)|한\s?권\s?(만\s?)?더/.test(t)&&[...t].length<=20;
const vid=()=>{try{let v=localStorage.getItem('gy-vid');if(!v){v=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('gy-vid',v)}return v}catch(e){return ''}};
// books and passages already handed over in this visit (ids only, never the words)
const visitGet=()=>{try{return JSON.parse(sessionStorage.getItem('gy-visit-api')||'{}')||{}}catch(e){return {}}};
const askServer=async text=>{if(!API)return null;const ac3=new AbortController(),to=setTimeout(()=>ac3.abort(),19000);
 try{const body={visitor_id:vid(),season:SEAS[season].ko,night:!!night,weather:WX.k,visit:visitGet()};if(CHIP[text])body.chip=CHIP[text];else body.message=text;
  const res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ac3.signal});if(!res.ok)return null;const j=await res.json();
  if(!j||typeof j.say!=='string'||!j.say)return null;if(j.route==='limit')return {limit:j.say};if(j.shelf&&j.shelf.id===5)return {own:1};
  const b=j.book,q=j.quote,ri=j.shelf&&j.shelf.id-1;const qc=q&&typeof q.text==='string'&&q.text&&q.author&&q.work?quoteCard(q):null;if(!(b&&typeof b.title==='string')&&!qc||![0,1,2,3].includes(ri)||!j.drink||!DRINK[j.drink.name])return null;
  try{sessionStorage.setItem('gy-visit-api',JSON.stringify(j.visit||{}))}catch(e){}
  // 맞는 구절이 있으면 구절만, 없으면 책만 온다
  if(!b)return {ri,dk:j.drink.name,r:{api:1,only:1,say:j.say,sh:ri,dk:j.drink.name},quote:qc};
  return {ri,dk:j.drink.name,r:{api:1,st:replies[ri].st,book:b.title,author:b.author,pub:b.publisher,year:b.pub_year,cover:b.cover_url,external_url:b.external_url,why:b.why,say:j.say,sh:ri,dk:j.drink.name},quote:qc}}
 catch(e){return null}finally{clearTimeout(to)}};
