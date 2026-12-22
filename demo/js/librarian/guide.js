// 고른 책이 있는 쉼터까지 안내, 구역 바로 가기, 대화창 입력
// walk along the trail to the station that holds the recommended book
let route=[],goal=-1;
const beacon=new T.Mesh(new T.CylinderGeometry(.7,.7,40,16,1,true),new T.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));beacon.visible=false;scene.add(beacon);
let ownSeek=null;
const seekBook=r=>{if(r.api){bc._r=r;bc._i=r.sh;bc._dk=r.dk;bc._own=false}if(r.own){chat.classList.remove('on');bc.classList.remove('on');lbook.visible=false;litIdx=-1;route=[];goal=-1;beacon.visible=false;ownSeen=true;ownSeek=r;
  target=V(OWN.pos.x+.5,OWN.pos.z);auto=true;talkPending=false;say(me,'주인장 서가로 가는 중',2400);return}
 const st=ST[r.st];chat.classList.remove('on');bc.classList.remove('on');lbook.visible=false;litIdx=-1;goal=r.st;yawT=null;
 let mi=0,bd=1e9;pP.forEach((p,i)=>{const d=(p.x-me.g.position.x)**2+(p.z-me.g.position.z)**2;if(d<bd){bd=d;mi=i}});
 const si=Math.round(Math.min(st.t,1)*240),dir=si<mi?-1:1;route=[];
 if(me.g.position.z<GH.z+4.5&&Math.abs(me.g.position.x-GH.x)<6)route.push(DOOR_IN.clone(),V(GH.x,GH.z+5.2));
 for(let i=mi;dir>0?i<si:i>si;i+=dir*6)route.push(pP[i].clone());
 route.push(st.trig.clone());target=route.shift();auto=true;talkPending=false;
 beacon.position.set(st.trig.x,20,st.trig.z);beacon.visible=true;
 say(me,'『'+r.book+'』 찾으러 가는 중',2400);
 hintEl.textContent='『'+r.book+'』은 '+st.n+'에 있어요';hintEl.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>hintEl.style.opacity=0,3200)};
let zgo=-1;
const goZone=i=>{chat.classList.remove('on');bc.classList.remove('on');lbook.visible=false;litIdx=-1;goal=-1;beacon.visible=false;ownSeek=null;talkPending=false;yawT=null;
 if(i===5){route=[];target=V(GH.x+3,GH.z+2.2);auto=true;zgo=5;return}
 const st=ST[i];let mi=tIdx(me.g.position.x,me.g.position.z);const si=Math.round(Math.min(st.t,1)*240),dir=si<mi?-1:1;route=[];
 if(inGHp(me.g.position))route.push(DOOR_IN.clone(),V(GH.x,GH.z+5.2));
 for(let k=mi;dir>0?k<si:k>si;k+=dir*6)route.push(pP[k].clone());
 route.push(st.trig.clone());target=route.shift();auto=true;zgo=i};
prog.addEventListener('click',e=>{if(breathing>0)return;const b=e.target.closest('.pd');if(b){goZone(+b.dataset.z);return}const s=e.target.closest('.si');if(!s)return;sIcons.forEach(b=>b.parentNode.classList.toggle('open',b===s));
 const mi=inGHp(me.g.position)?240:tIdx(me.g.position.x,me.g.position.z);let bz=-1,bd=1e9;SECT[+s.dataset.s].z.forEach(i=>{const d=Math.abs(Math.round(Math.min(ST[i].t,1)*240)-mi);if(d<bd){bd=d;bz=i}});goZone(bz)});
const found=()=>{const st=ST[goal];goal=-1;route=[];beacon.visible=false;
 const r=bc._r;if(r&&!bc._own){showBook(r,bc._i,bc._dk);document.getElementById('bc-shelf').textContent=st.n+'에서 찾았어요';const ft=document.getElementById('bc-ft');if(ft.textContent)ft.hidden=false;document.getElementById('bc-go').hidden=true;say(me,'여기 있었네요',2400)}
 else{hbook.visible=true;cup.visible=false;bkB.setAttribute('aria-pressed',true);say(me,'여기 있었네요. '+st.q,5200,1)}};
document.getElementById('chips').addEventListener('click',e=>{if(e.target.tagName==='BUTTON')send(e.target.textContent)});
const qi=document.getElementById('q'),qn=document.getElementById('qn');const qCount=()=>{const n=[...qi.value].length;qn.textContent=n+'/100';qn.classList.toggle('full',n>=100)};qi.addEventListener('input',qCount);
document.getElementById('ask').addEventListener('submit',e=>{e.preventDefault();send(qi.value);qi.value='';qCount()});
