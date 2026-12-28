// 숲길을 걷는 동안 화면 아래 구석에 늘 보이는 개인정보처리방침
// 서버(window.GOYO_API)와 claude.ai 시범 화면은 글을 다루는 방법이 달라서, 지금 화면에 맞는 쪽만 보인다
{const b=document.getElementById('privb'),sh=document.getElementById('privsh'),at=typeof window.GOYO_API==='string'?'server':'demo';
 sh.querySelectorAll('[data-at]').forEach(e=>{e.hidden=e.dataset.at!==at});
 const shut=()=>{if(!sh.classList.contains('on'))return;sh.classList.remove('on');b.focus({preventScroll:true})};
 b.addEventListener('click',()=>{sh.classList.add('on');sh.querySelector('.sp').scrollTop=0;sh.querySelector('.sx').focus({preventScroll:true})});
 sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('.sx'))shut()});addEventListener('keydown',e=>{if(e.key==='Escape')shut()})}
