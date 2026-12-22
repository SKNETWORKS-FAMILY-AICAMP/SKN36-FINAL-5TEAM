// 화면을 여는 동안 오류가 나면 첫 화면은 그대로 두고, 손님이 들어가려 할 때 안내를 보인다. 가장 먼저 읽는다.
const loadFail=e=>{
 if(e.target!==window&&!(e.target.tagName==='SCRIPT'&&/(^|\/)js\/|three/.test(e.target.getAttribute('src')||'')))return; // 그림이나 3D 모델을 못 불러온 것은 괜찮다
 if(/-extension:/.test(e.filename||''))return; // 브라우저 확장 프로그램의 오류
 removeEventListener('error',loadFail,true);
 ['lgo','ldanbi'].forEach(id=>{const g=document.getElementById(id);if(!g)return;g.classList.remove('wait');g.removeAttribute('aria-busy');g.addEventListener('click',()=>{document.getElementById('err').style.display='grid'})})};
addEventListener('error',loadFail,true);
