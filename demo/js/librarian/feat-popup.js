// 단비의 추천 5권 팝업: 가판대 앞에 멈추거나, 책이나 단추를 누르면 표지를 크게 보인다. 표지를 누르면 그 책 카드로 이어진다
const featTag=document.createElement('button');featTag.className='ftag';featTag.type='button';featTag.textContent='추천 5권 크게 보기';featTag.style.display='none';document.body.appendChild(featTag);
// 지나가기만 할 때는 뜨지 않는다. 앞에 1.2초 멈추면 열고, 한 번 연 뒤에는 자리를 떠났다가 다시 와야 열린다
const featStep=(()=>{const sh=document.getElementById('featsh'),ls=document.getElementById('featls'),STAY=1.2;let armed=false,t=0;
 const shut=()=>sh.classList.remove('on');
 const open=()=>{armed=false;document.getElementById('feath').textContent=SEAS[season].ko+', 단비의 추천 5권';ls.innerHTML='';
  FEAT.picks.forEach((k,i)=>{const b=document.createElement('button'),c=document.createElement('canvas'),n=document.createElement('b'),a=document.createElement('small');b.type='button';
   c.width=210;c.height=300;c.getContext('2d').drawImage(FEAT.fronts[i][0],0,0);c.setAttribute('aria-hidden','true');n.textContent=k.book;a.textContent=k.author;b.append(c,n,a);
   b.addEventListener('click',()=>{shut();showBook(k,k.m>=0?k.m:4,'');if(k.own)document.getElementById('bc-why').textContent='천천히 풍경을 바라보는 문장이에요. 주인장의 소설에서 골랐어요.';document.getElementById('bc-shelf').textContent=SEAS[season].ko+', 단비의 추천';document.getElementById('bc-save').focus()});ls.appendChild(b)});
  sh.classList.add('on');sh.querySelector('.sp').scrollTop=0;sh.querySelector('.sx').focus({preventScroll:true})};
 featTag.addEventListener('click',open);
 sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('.sx'))shut()});addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
 const busy=()=>walk||SHOT.on||breathing>0||document.querySelector('.gsheet.on,#land.on,#bye.on,#pick.on,#guide.on,#chat.on,#bcard.on,#drawer.on,#mailback.on,#bpanel.on,#donc.on');
 return (dt,moving)=>{const p=me.g.position,z=FEAT.zone,out=Math.max(z[0]-p.x,p.x-z[1],z[2]-p.z,p.z-z[3]);
  if(moving&&!target)shut(); // 방향키로 걸어 나가면 닫는다
  if(out>.8)armed=true;if(out>0||moving||!armed){t=0;return}if(busy()){t=0;return}t+=dt;if(t>=STAY){t=0;open()}}})();
