// 아래쪽 버튼: 책 펼치기, 단비와 이야기하기
const bkB=document.getElementById('a-bk');
bkB.addEventListener('click',()=>openBook());
const chat=document.getElementById('chat');
let metLib=false;const openChat=()=>{chatLeft=0;chat.classList.add('on');say(lib,(metLib?'':'저는 사서 단비예요. ')+(WX.k==='rain'?'비 오는 숲길':WX.k==='snow'?'눈 내리는 숲길':SEAS[season].walk)+'은 어땠어요?',3000);metLib=true};
document.getElementById('a-lb').addEventListener('click',()=>{if(atDanbi()&&me.g.position.distanceTo(lib.g.position)<3.4){meetDanbi();openChat();return}window.GY.walkToDanbi()});
document.getElementById('close').addEventListener('click',()=>{chat._care=false;chatLeft=0;chat.classList.remove('on')});
// 온실을 나서면 대화창과 온실에서 편 책 카드를 조용히 닫고, 단비 앞에 다시 와서 멈추면 나누던 대화를 이어서 연다. 109를 안내하는 답은 닫지 않는다
const leaveStep=moving=>{if(landEl.classList.contains('on'))return;const p=me.g.position,card=bc.classList.contains('on');
 if(card&&(bc._in?!atDanbi():bc._at&&p.distanceTo(bc._at)>8)){bc.classList.remove('on');lbook.visible=false;litIdx=-1}
 if(!atDanbi()){if(chat.classList.contains('on')&&!chat._care&&!/109/.test((log.lastElementChild||log).textContent)){chat.classList.remove('on');chatLeft=2;if(chat.contains(document.activeElement))document.activeElement.blur()}if(chatLeft)chatLeft=2;return}
 if(chatLeft===2&&!moving&&!walk&&!target&&breathing<=0&&!card&&fetch_.st==='idle'&&p.distanceTo(lib.g.position)<3.4&&!document.querySelector('.gsheet.on')){chat.classList.add('on');chatLeft=0;say(lib,'다시 오셨네요. 이어서 이야기해요.',2600)}};
