// 후원하기 창
// support during the pilot: send links only (no account number on the page). Fill DONATE when the links are ready.
const DONATE=[{n:'카카오페이로 후원하기',u:'https://qr.kakaopay.com/FSUZkE9Zl'}];
{const dc=document.getElementById('donc'),dl=document.getElementById('dlinks');let back=null;
 DONATE.forEach(d=>{const a=document.createElement('a');a.href=d.u;a.target='_blank';a.rel='noopener';a.textContent=d.n;dl.appendChild(a)});
 document.getElementById('dsoon').hidden=DONATE.length>0;
 const openD=()=>{back=document.activeElement;dc.classList.add('on');(dl.querySelector('a')||document.getElementById('donx')).focus()};
 const closeD=()=>{dc.classList.remove('on');if(back&&back.focus)back.focus()};
 document.getElementById('don').addEventListener('click',openD);document.getElementById('bydon').addEventListener('click',openD);
 document.getElementById('donx').addEventListener('click',closeD);dc.addEventListener('click',e=>{if(e.target===dc)closeD()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&dc.classList.contains('on'))closeD()})}
