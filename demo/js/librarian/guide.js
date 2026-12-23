// 고른 책이 있는 쉼터까지 안내, 구역 바로 가기, 대화창 입력
// walk along the trail to the station that holds the recommended book
let route=[],goal=-1,goalV=8;
const beacon=new T.Mesh(new T.CylinderGeometry(.7,.7,40,16,1,true),new T.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));beacon.visible=false;scene.add(beacon);
let ownSeek=null;
const seekBook=r=>{if(r.api){bc._r=r;bc._i=r.sh;bc._dk=r.dk;bc._own=false}if(r.own){chat.classList.remove('on');bc.classList.remove('on');lbook.visible=false;litIdx=-1;route=[];goal=-1;beacon.visible=false;ownSeen=true;ownSeek=r;
  // 탁자를 돌아 천천히 걸어가고, 서가를 향해 돌아선 뒤에 책을 편다
  const p=V(OWN.pos.x+.7,OWN.pos.z),go=routeFor(p,19,4),done=()=>{const r=ownSeek;ownSeek=null;faceT=-PI/2;yawT=PI/2;if(r)setTimeout(()=>{if(walk||target)return;
   showBook(r,bc._i,bc._dk);document.getElementById('bc-shelf').textContent='주인장의 서가에서 찾았어요';const ft=document.getElementById('bc-ft');if(ft.textContent)ft.hidden=false;document.getElementById('bc-go').hidden=true;say(me,'여기 있었네요',2400)},700)};
  route=go?go.pts:[p.clone()];target=route.shift();auto=true;stuckN=0;walk={p,v:go?go.v:4,jump:()=>{route=[];target=null;walk=null;auto=false;me.g.position.set(p.x,0,p.z);done()},done};say(me,'주인장 서가로 가는 중',2400);return}
 const st=ST[r.st];chat.classList.remove('on');bc.classList.remove('on');lbook.visible=false;litIdx=-1;goal=r.st;yawT=null;
 const go=routeFor(st.trig,19,4);route=go?go.pts:[st.trig.clone()];goalV=go?go.v:8;target=route.shift();auto=true;walk=null;
 beacon.position.set(st.trig.x,20,st.trig.z);beacon.visible=true;
 say(me,'『'+r.book+'』 찾으러 가는 중',2400);
 hintEl.textContent='『'+r.book+'』은 '+st.n+'에 있어요';hintEl.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>hintEl.style.opacity=0,3200)};
// 위쪽 점을 누르면 그곳까지 걸어간다 (js/ui/shortcuts.js의 toZone)
prog.addEventListener('click',e=>{if(breathing>0)return;const b=e.target.closest('.pd');if(b)window.GY.toZone(+b.dataset.z)});
const found=()=>{const st=ST[goal];faceT=yawT!==null?yawT:yaw;goal=-1;route=[];beacon.visible=false;
 const r=bc._r;if(r&&!bc._own){showBook(r,bc._i,bc._dk);document.getElementById('bc-shelf').textContent=st.n+'에서 찾았어요';const ft=document.getElementById('bc-ft');if(ft.textContent)ft.hidden=false;document.getElementById('bc-go').hidden=true;say(me,'여기 있었네요',2400)}
 else{hbook.visible=true;cup.visible=false;bkB.setAttribute('aria-pressed',true);say(me,'여기 있었네요. '+st.q,5200,1)}};
document.getElementById('chips').addEventListener('click',e=>{if(e.target.tagName==='BUTTON')send(e.target.textContent)});
const qi=document.getElementById('q'),qn=document.getElementById('qn');const qCount=()=>{const n=[...qi.value].length;qn.textContent=n+'/100';qn.classList.toggle('full',n>=100)};qi.addEventListener('input',qCount);
document.getElementById('ask').addEventListener('submit',e=>{e.preventDefault();send(qi.value);qi.value='';qCount()});
