// 다른 앱에 다녀온 뒤에도 걷던 숲길이 이어지게 한다
// 1) 휴대폰은 다른 앱이 앞에 있는 동안 3D 화면의 그림을 지우기도 한다. 돌아오면 다시 그리고, 그래도 안 되면 한 번만 새로 연다
// 2) 메일을 보내러 간 사이 화면이 새로 열렸으면 첫 화면을 건너뛰고 걷던 자리, 계절, 밤낮을 되살린다
const GYBACK=(()=>{const K='gy-away',get=()=>{try{return JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){return null}},put=v=>{try{sessionStorage.setItem(K,JSON.stringify(v))}catch(e){}};
 const now=mail=>({t:Date.now(),mail,s:season,n:!!night});
 const cv=renderer.domElement,sh=renderer.shadowMap,keep={enabled:sh.enabled,type:sh.type};let lost=false,wait=0;
 const again=()=>{clearTimeout(wait);if(!lost||document.hidden)return;wait=setTimeout(()=>{if(!lost||document.hidden)return;let last=0;try{last=+sessionStorage.getItem('gy-reload')||0;sessionStorage.setItem('gy-reload',Date.now())}catch(e){return}
  if(Date.now()-last<60e3)return;const a=get();if(!document.getElementById('land').classList.contains('on'))put(now(!!(a&&a.mail)));location.reload()},3000)};
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;again()});
 cv.addEventListener('webglcontextrestored',()=>{lost=false;clearTimeout(wait);Object.assign(renderer.shadowMap,keep,{needsUpdate:true})});
 document.addEventListener('visibilitychange',again);addEventListener('focus',again);
 return {show:()=>{},mark:()=>put(now(true)),clear:()=>{try{sessionStorage.removeItem(K)}catch(e){}},
  resume:()=>{const a=get();GYBACK.clear();if(!a||Date.now()-a.t>30*60e3)return;window.GY.resume(SEAS[a.s]?a.s:season,!!a.n);if(a.mail)GYBACK.show()}}})();
