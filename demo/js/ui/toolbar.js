// 아래쪽 버튼: 책 펼치기, 쉬어 가기, 단비와 이야기하기
const bkB=document.getElementById('a-bk');
bkB.addEventListener('click',()=>{hbook.visible=!hbook.visible;cup.visible=!hbook.visible&&!!served;bkB.setAttribute('aria-pressed',hbook.visible);if(hbook.visible){const i=cur>=0?cur:Math.floor(Math.random()*5);say(me,ST[i].q,4500,1)}});
document.getElementById('a-sv').addEventListener('click',()=>rest(cur));
const chat=document.getElementById('chat');
let metLib=false;const openChat=()=>{chat.classList.add('on');say(lib,(metLib?'':'저는 사서 단비예요. ')+(WX.k==='rain'?'비 오는 숲길':WX.k==='snow'?'눈 내리는 숲길':SEAS[season].walk)+'은 어땠어요?',3000);metLib=true};
document.getElementById('a-lb').addEventListener('click',()=>{if(me.g.position.distanceTo(lib.g.position)<3.4){openChat();return}window.GY.walkToDanbi()});
document.getElementById('close').addEventListener('click',()=>chat.classList.remove('on'));
