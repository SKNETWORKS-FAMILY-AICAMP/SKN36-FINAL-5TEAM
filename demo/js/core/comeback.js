// 다른 앱에 다녀온 뒤에도 걷던 숲길이 이어지게 한다
// 1) 휴대폰은 다른 앱이 앞에 있는 동안 3D 화면의 그림을 지우기도 한다. 돌아오면 다시 그리고, 그래도 안 되면 한 번만 새로 연다
// 2) 걷는 동안 화면이 새로 열리면(새로고침, 새 버전, 메일을 보내러 간 사이) 첫 화면을 건너뛰고 걷던 자리, 계절, 밤낮, 담은 문장 창을 되살린다
//    나가기를 눌렀거나 30분이 지났으면 첫 화면부터 시작한다. 메일 주소는 저장하지 않는다
const GYBACK=(()=>{const K='gy-away',hot=window.claude&&window.claude.hot;let mail=false,over=false;
 const get=()=>{try{return JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){return null}},walking=()=>!over&&!document.getElementById('land').classList.contains('on');
 const now=()=>walking()?{t:Date.now(),mail,s:season,n:!!night,d:drawer.classList.contains('on'),x:me.g.position.x,z:me.g.position.z,r:me.g.rotation.y}:null;
 const save=()=>{const v=now();try{if(v)sessionStorage.setItem(K,JSON.stringify(v))}catch(e){}};
 const cv=renderer.domElement,sh=renderer.shadowMap,keep={enabled:sh.enabled,type:sh.type};let lost=false,wait=0;
 const again=()=>{clearTimeout(wait);if(!lost||document.hidden)return;wait=setTimeout(()=>{if(!lost||document.hidden)return;let last=0;try{last=+sessionStorage.getItem('gy-reload')||0;sessionStorage.setItem('gy-reload',Date.now())}catch(e){return}
  if(Date.now()-last<60e3)return;save();location.reload()},3000)};
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;again()});
 cv.addEventListener('webglcontextrestored',()=>{lost=false;clearTimeout(wait);Object.assign(renderer.shadowMap,keep,{needsUpdate:true})});
 document.addEventListener('visibilitychange',again);addEventListener('focus',again);
 const back=a=>{if(!a||!a.t||Date.now()-a.t>30*60e3||walking())return;try{sessionStorage.setItem('gy-pos2',JSON.stringify({x:a.x,z:a.z,r:a.r,t:a.t}))}catch(e){}
  window.GY.resume(SEAS[a.s]?a.s:season,!!a.n);if(a.d)drawer.classList.add('on');if(a.mail)GYBACK.show()};
 return {show:()=>{},save,mark:()=>{mail=true;save()},clear:()=>{mail=false;save()},enter:()=>{over=false},leave:()=>{over=true;mail=false;try{sessionStorage.removeItem(K)}catch(e){}},
  resume:()=>{back(get());try{if(hot&&hot.snapshot)hot.snapshot(()=>({gy:now()}));if(hot&&hot.ready)hot.ready(d=>back(d&&d.gy))}catch(e){}}}})();
