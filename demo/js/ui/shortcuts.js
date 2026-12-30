// 걸어가기, 숲 지도, 휴대폰 메뉴, 첫 방문 카드, 이어서 걷기
// ---- 2026-12-21 설문 반영: 바로 가기·숲 지도·첫 방문 카드·휴대폰 메뉴·이어서 쓰기 ----
{const G=window.GY,fade=document.getElementById('jfade'),MOB=matchMedia('(max-width:600px)');
 const stopAll=()=>{if(chat.classList.contains('on'))chatLeft=1;chat.classList.remove('on');bc.classList.remove('on');lbook.visible=false;litIdx=-1;goal=-1;beacon.visible=false;ownSeek=null;walk=null;yawT=null;target=null;route=[];auto=false};
 // 바로 가기: 짧게 화면을 덮었다 걷어 내며 그 자리로 옮긴다 (1초 이내)
 const jumpTo=(p,rot,after)=>{if(breathing>0)endBreath(false);stopAll();const go=()=>{me.g.position.set(p.x,0,p.z);const r=rot==='lib'?Math.atan2(lib.g.position.x-p.x,lib.g.position.z-p.z):rot;me.g.rotation.y=r+PI;yaw=r+PI;cur=-2;if(rot==='lib')meetDanbi(true);
   if(reduce){after&&after();return}requestAnimationFrame(()=>{fade.classList.remove('on');after&&setTimeout(after,250)})};
  if(reduce){go();return}fade.classList.add('on');setTimeout(go,320)};
 G.jumpTo=jumpTo;
 G.toDanbi=()=>jumpTo(LIB_SPOT,'lib',()=>{ringBell();openChat()});
 // 산책하는 걸음은 4. 어디든 20초 안에 닿게 하고(여유를 두고 19초), 사서에게는 15초쯤에 닿게 한다
 const STROLL=4;
 // 걸어가기: 산책로를 따라 저절로 걸어가고, 도착하면 after를 한다. 길이 정말 막혔을 때만 바로 옮긴다
 const ro=n=>{const j=(n.charCodeAt(n.length-1)-0xAC00)%28;return n+(j&&j!==8?'으로':'로')};
 const walkTo=(p,rot,name,after,cut)=>{if(breathing>0)endBreath(false);const jump=()=>jumpTo(p,rot,after),go=routeFor(p,cut?15:19,STROLL);if(!go){jump();return}stopAll();hbook.visible=false;bkB.setAttribute('aria-pressed',false);
  const v=go.v;route=go.pts;target=route.shift();auto=true;stuckN=0;walk={p,jump,v,done:()=>{const r=rot==='lib'?Math.atan2(lib.g.position.x-me.g.position.x,lib.g.position.z-me.g.position.z):rot;yawT=r+PI;if(rot==='lib')meetDanbi();else faceT=r+PI;after&&after()}};
  if(me.g.position.distanceTo(p)>9)say(me,ro(name)+' 걸어가는 중',2400)};
 // 사서에게 말 걸기: 온실까지 걸어가서 대화창을 연다
 G.walkToDanbi=()=>walkTo(LIB_SPOT,'lib','온실',openChat,1);
 // 온실 안 다른 자리(탁자, 서가)에서 단비에게 말을 쓰기 시작하면 일어나 걸어간다. 대화창과 쓰던 글은 그대로 두고, 앞서 받은 카드만 접는다. 차는 들고 간다
 G.comeToDanbi=()=>{if(!atDanbi()||walk||target||goal>=0||breathing>0||me.g.position.distanceTo(HOME)<3.4)return;const go=routeFor(LIB_SPOT,19,IN_V);if(!go)return;
  if(bc.classList.contains('on')){bc.classList.remove('on');if(fetch_.st==='idle'){lbook.visible=false;litIdx=-1}}
  if(hbook.visible){hbook.visible=false;bkB.setAttribute('aria-pressed',false);cup.visible=!!served}
  route=go.pts;target=route.shift();auto=true;stuckN=0;walk={p:LIB_SPOT,v:IN_V,jump:()=>{route=[];target=null;walk=null;auto=false;meetDanbi()},done:()=>meetDanbi()}};
 // 지도에서 고른 곳: 풍경을 보며 걸어간다. 바로 옮기는 것은 첫 화면의 '온실에서 책 추천받기'뿐이다
 const toZone=G.toZone=i=>{if(i===GI){walkTo(LIB_SPOT,'lib','온실',openChat);return}const st=ST[i],tg=st.tg;walkTo(st.trig,Math.atan2(tg.x,tg.z),ZONES[i],()=>{hbook.visible=true;cup.visible=false;bkB.setAttribute('aria-pressed',true)})};
 const toShelf=k=>{const md=k===4?OWN:MOODS[k];const p=k===4?V(OWN.pos.x+1.5,OWN.pos.z):V(md.pos.x,md.pos.z+1.5);
  walkTo(p,k===4?-PI/2:PI,k===4?'주인장 서가':SHN[k]+' 서가',()=>{if(k===4)return;litIdx=k;shelfLight.color.setHex(md.c);shelfLight.position.set(md.pos.x,2.6,md.pos.z-.2);setTimeout(()=>{if(fetch_.st==='idle'&&litIdx===k)litIdx=-1},7000)})};
 // 숲 지도: 길·구역·온실을 위에서 본 모양 그대로 그린다 (입구가 아래 가운데, 온실이 한가운데)
 const ZD=['#e0708f','#9474c2','#5d9a58','#3fa3a8','#a5854a','#d57a35'];
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;pP.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)});z0=Math.min(z0,GH.z-6)-13;x0-=13;x1+=11;z1+=6;
 const VW=x1-x0,VH=z1-z0,fs=VW/27,pd=pP.map((p,k)=>(k?'L':'M')+(p.x-x0).toFixed(1)+' '+(p.z-z0).toFixed(1)).join('');
 const msv=document.getElementById('mapsvg');msv.setAttribute('viewBox',`0 0 ${VW.toFixed(1)} ${VH.toFixed(1)}`);
 let h=`<rect width="${VW}" height="${VH}" rx="${fs}" fill="#eef2e4"/>`;
 // 길가 풍경은 바탕 색으로 보인다 (꽃길, 라벤더, 대나무, 물가, 자작나무, 단풍, 소나무)
 ZSEG.forEach(([,k],i)=>{const a=i?ZSEG[i-1][0]:0,b=Math.min(ZSEG[i][0],1);h+=`<path d="${pP.slice(Math.floor(a*PN),Math.ceil(b*PN)+1).map((p,n)=>(n?'L':'M')+(p.x-x0).toFixed(1)+' '+(p.z-z0).toFixed(1)).join('')}" fill="none" stroke="${['#f2a8be','#b9a0d8','#7fb07a','#8ecfd0','#d9d9b4','#e59a5b','#7e9c7c'][k]}" stroke-width="${fs*2.5}" stroke-linejoin="round" opacity=".32"/>`});
 h+=`<path d="${sP.filter(p=>p.x>x0&&p.x<x1).map((p,n)=>(n?'L':'M')+(p.x-x0).toFixed(1)+' '+(p.z-z0).toFixed(1)).join('')}" fill="none" stroke="#a9d3de" stroke-width="${fs*.6}"/><ellipse cx="${POND.x-x0}" cy="${POND.z-z0}" rx="${POND.r*1.12}" ry="${POND.r}" fill="#a9d3de"/>`;
 h+=CUT.map((c,i)=>`<path d="${c.getSpacedPoints(8).map((p,n)=>(n?'L':'M')+(p.x-x0).toFixed(1)+' '+(p.z-z0).toFixed(1)).join('')}" fill="none" stroke="#d9c49c" ${i?`stroke-width="${fs*.24}" stroke-dasharray="${fs*.4} ${fs*.3}"`:`stroke-width="${fs*.65}" stroke-linecap="round"`}/>`).join('');
 h+=`<path d="${pd}" fill="none" stroke="#d9c49c" stroke-width="${fs*.9}" stroke-linecap="round" stroke-linejoin="round"/>`;
 // 다녀온 곳(.been)에만 보이는 잎. 점 오른쪽 위로 돋는다 (d가 -1이면 왼쪽)
 const leaf=(x,z,d)=>`<g transform="translate(${x} ${z}) scale(${fs*.6*d} ${fs*.6})"><g class="lf"><path d="M0 0C.1-1.5 1-2.2 2.5-2.2 2.5-.7 1.6.1 0 0Z" fill="#4f9a4a" stroke="#fff" stroke-width=".26" stroke-linejoin="round" paint-order="stroke"/><path d="M.3-.3L1.6-1.45" stroke="#e2f2d6" stroke-width=".17" stroke-linecap="round"/></g></g>`;
 const gx=GH.x-x0,gz=GH.z-z0;h+=`<g class="zp" data-z="${GI}"><rect class="zd" x="${gx-6}" y="${gz-4.5}" width="12" height="9" rx="1.5" style="--c:#7fc4b0" stroke-width="${fs*.25}"/><path class="zl" d="M${gx-6} ${gz}h12M${gx-2} ${gz-4.5}v9M${gx+2} ${gz-4.5}v9" stroke-width="${fs*.15}"/>${leaf(gx+5.7,gz-3.9,1)}`+
  `<text x="${gx}" y="${gz-6.2}" font-size="${fs}" text-anchor="middle" fill="#4a3f38" stroke="#f6f4e8" stroke-width="${fs*.35}" stroke-linejoin="round" paint-order="stroke">온실</text></g>`;
 ST.forEach((st,i)=>{if(i===GI)return;const x=st.trig.x-x0,z=st.trig.z-z0,dn=st===S_BAMBOO||st===S_HUT||st===S_LAV;
  h+=`<g class="zp" data-z="${i}"><circle cx="${x}" cy="${z}" r="${fs*2.2}" fill="transparent"/><circle class="zd" cx="${x}" cy="${z}" r="${fs*.75}" style="--c:${ZD[i]}" stroke-width="${fs*.25}"/>${leaf(x+(i?1:-1)*fs*.5,z-fs*.55,i?1:-1)}`+
  `<text x="${i?Math.min(Math.max(x,fs*3.4),VW-fs*3.4):x+fs*1.1}" y="${i?(dn?z+fs*1.75:z-fs*1.1):z+fs*.35}" font-size="${fs}" text-anchor="${i?'middle':'start'}" fill="#4a3f38" stroke="#f6f4e8" stroke-width="${fs*.35}" stroke-linejoin="round" paint-order="stroke">${ZONES[i]}</text></g>`});
 h+=`<circle id="mme" r="${fs*1.15}" fill="none" stroke="#e9a37a" stroke-width="${fs*.35}"/><circle id="mme2" r="${fs*.45}" fill="#e9a37a"/><g id="mpin" visibility="hidden"><path d="M0 0c-${fs*.7} -${fs*1.1} -${fs*1.1} -${fs*1.6} -${fs*1.1} -${fs*2.1}a${fs*1.1} ${fs*1.1} 0 1 1 ${fs*2.2} 0c0 ${fs*.5} -${fs*.4} ${fs} -${fs*1.1} ${fs*2.1}z" fill="#e0362c"/><circle cy="-${fs*2.1}" r="${fs*.4}" fill="#fff"/></g>`;
 msv.innerHTML=h;msv.querySelectorAll('.zp').forEach(g=>{g.setAttribute('role','button');g.setAttribute('tabindex',0)}); // 키보드로도 고를 수 있게
 // 왼쪽 위 작은 지도 버튼 (지금 위치 점)
 const mb=document.querySelector('#mapb svg'),k30=28/Math.max(VW,VH),ox=(30-VW*k30)/2,oz=(30-VH*k30)/2;
 mb.innerHTML=`<path d="${pP.filter((p,k)=>k%6===0||k===PN).map((p,k)=>(k?'L':'M')+((p.x-x0)*k30+ox).toFixed(1)+' '+((p.z-z0)*k30+oz).toFixed(1)).join('')}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/><circle id="mbme" r="2.6" fill="#f4a77e" stroke="#fff" stroke-width="1"/>`;
 const mbme=document.getElementById('mbme');
 setInterval(()=>{if(!me)return;mbme.setAttribute('cx',((me.g.position.x-x0)*k30+ox).toFixed(1));mbme.setAttribute('cy',((me.g.position.z-z0)*k30+oz).toFixed(1))},500);
 const msh=document.getElementById('mapsh'),mgo=document.getElementById('mgo'),mgon=document.getElementById('mgon'),pin=document.getElementById('mpin'),shelfBox=document.getElementById('mshelf');
 const SHN=['맑은 생각','잠 못 드는 밤','지친 마음','느린 걸음','주인장'];shelfBox.innerHTML=SHN.map((n,k)=>`<button data-k="${k}" aria-pressed="false">${n}</button>`).join('');
 let pickZ=null;const sel=(kind,i,name,x,z)=>{pickZ=[kind,i];mgo.disabled=false;mgon.textContent=name;shelfBox.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',kind==='s'&&+b.dataset.k===i));
  if(x==null){pin.setAttribute('visibility','hidden')}else{pin.setAttribute('transform',`translate(${x} ${z})`);pin.setAttribute('visibility','visible')}};
 const openMap=()=>{const x=me.g.position.x-x0,z=me.g.position.z-z0;['mme','mme2'].forEach(id=>{const c=document.getElementById(id);c.setAttribute('cx',x);c.setAttribute('cy',z)});pickZ=null;mgo.disabled=true;mgon.textContent='';pin.setAttribute('visibility','hidden');shelfBox.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',false));msh.classList.add('on');setTimeout(()=>msh.querySelector('.sx').focus(),50)};
 const closeSheet=el=>el.classList.remove('on');
 // 작은 지도: 화면에 늘 떠 있고 접었다 펼 수 있다. 컴퓨터는 이름까지, 휴대폰은 아주 작게. 누르면 큰 지도가 열린다
 const mini=document.getElementById('mini'),mfold=on=>{mini.classList.toggle('fold',on);document.body.classList.toggle('minifold',on);try{localStorage.setItem('gy-mini',on?'0':'1')}catch(e){}};
 document.getElementById('miniopen').innerHTML=`<svg viewBox="0 0 ${VW.toFixed(1)} ${VH.toFixed(1)}" aria-hidden="true">${h.slice(0,h.indexOf('<circle id="mme"'))}<g id="nme"><circle r="${fs*2}" fill="#e9703f" opacity=".25"/><path d="M0 ${-fs*1.7}L${fs*1.15} ${fs*1.1}L0 ${fs*.5}L${-fs*1.15} ${fs*1.1}Z" fill="#e2602f" stroke="#fff" stroke-width="${fs*.3}" stroke-linejoin="round"/></g></svg>`;
 mapVisit();
 const nme=document.getElementById('nme');setInterval(()=>{if(me&&!mini.classList.contains('fold'))nme.setAttribute('transform',`translate(${(me.g.position.x-x0).toFixed(1)} ${(me.g.position.z-z0).toFixed(1)}) rotate(${(-yaw*180/PI).toFixed(0)})`)},150);
 document.getElementById('miniopen').addEventListener('click',e=>{const g=!MOB.matches&&e.target.closest('.zp');if(g&&breathing<=0){toZone(+g.dataset.z);return}openMap()});
 document.getElementById('minifold').addEventListener('click',()=>{mfold(true);document.getElementById('mapb').focus()});
 document.getElementById('mapb').addEventListener('click',()=>mfold(false));
 {let f=null;try{f=localStorage.getItem('gy-mini')}catch(e){}mfold(f==='0')}
 msv.addEventListener('click',e=>{const g=e.target.closest('.zp');if(!g)return;const i=+g.dataset.z;if(i===GI)sel('z',GI,'온실',gx,gz-4.5);else sel('z',i,ZONES[i],ST[i].trig.x-x0,ST[i].trig.z-z0)});
 msv.addEventListener('keydown',e=>{const g=e.target.closest('.zp');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
 shelfBox.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=+b.dataset.k;sel('s',k,SHN[k]+(k===4?'의 서가':' 서가'),null)});
 mgo.addEventListener('click',()=>{if(!pickZ)return;closeSheet(msh);const [kind,i]=pickZ;if(kind==='z')toZone(i);else toShelf(i)});
 // 휴대폰 메뉴 ⋯ : 위쪽 버튼을 한곳에 모은다 (원래 버튼을 눌러 상태는 그대로)
 const mnu=document.getElementById('menush'),mg=document.getElementById('mgrid'),clk=sel_=>()=>{const el=document.querySelector(sel_);if(el)el.click()};
 // 성격별로 세 묶음: 풍경 바꾸기(계절은 하나 고르기, 나머지는 켜고 끄기) / 나 / 고요서가
 const MI={spring:'<circle cx="12" cy="12" r="2"/><path d="M12 10c-3-3-2-6 0-6s3 3 0 6M14 11.5c2-4 5-3 5.5-1s-2 3.5-5.5 1M13.2 14c4 1 4 4 2.3 5s-4-1-2.3-5M10.8 14c-4 1-4 4-2.3 5s4-1 2.3-5M10 11.5c-2-4-5-3-5.5-1s2 3.5 5.5 1"/>',
  summer:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  autumn:'<path d="M12 21v-7M12 14c-6 1-8-3-7-7 2 0 3 .5 4 1.5C9.5 6 10.5 4 12 3c1.5 1 2.5 3 3 5.5 1-1 2-1.5 4-1.5 1 4-1 8-7 7z"/>',
  winter:'<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  night:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',sound:'<path d="M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  umb:'<path d="M3 12a9 8 0 0 1 18 0zM12 4V2M12 12v6.5a2 2 0 0 1-4 0"/>',me:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c.5-4 3.5-6 7.5-6s7 2 7.5 6"/>',
  gate:'<path d="M4 6h16M6 6v14M18 6v14M8 10h8M12 20v-6M9.5 16.5L12 14l2.5 2.5"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',help:'<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.1"/><circle cx="12" cy="12" r="9"/>'};
 const openMenu=()=>{const fi=[...mg.querySelectorAll('button')].indexOf(document.activeElement),umbB=document.getElementById('umb');
  const G3=[['풍경 바꾸기','scene',[...['spring','summer','autumn','winter'].map((s,k)=>({t:['봄','여름','가을','겨울'][k],k:'mpick '+s,ic:s,on:season===s,f:clk(`#seasons [data-s="${s}"]`),keep:1})),
    {t:'밤 산책',k:'msw',ic:'night',on:!!night,f:clk('#time'),keep:1},{t:'숲 소리',k:'msw',ic:'sound',on:sndOn,f:clk('#snd'),keep:1},
    ...(umbB.hidden?[]:[{t:'우산',k:'msw',ic:'umb',on:umbB.getAttribute('aria-pressed')==='true',f:clk('#umb'),keep:1}])]],
   ['나','mine',[{t:'아바타 바꾸기',k:'mact',ic:'me',f:clk('.pills button[aria-label="내 아바타"]')},{t:'숲길 입구로',k:'mact',ic:'gate',f:clk('#reset')}]],
   ['고요서가','shop',[{t:'후원하기',k:'mact',ic:'heart',f:clk('#don')},{t:'도움말',k:'mact',ic:'help',f:()=>showGuide()}]]];
  mg.innerHTML='';G3.forEach(([n,c,it])=>{const sec=document.createElement('div');sec.className='ms '+c;sec.setAttribute('role','group');sec.setAttribute('aria-label',n);sec.innerHTML='<h4>'+n+'</h4>';
   it.forEach(o=>{const b=document.createElement('button');b.type='button';b.className=o.k;b.innerHTML='<i><svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+MI[o.ic]+'</svg></i><span>'+o.t+'</span>'+(o.k==='msw'?'<em></em>':'');if(o.on!==undefined)b.setAttribute('aria-pressed',!!o.on);
    b.addEventListener('click',()=>{o.f();if(o.keep)setTimeout(openMenu,60);else closeSheet(mnu)});sec.appendChild(b)});mg.appendChild(sec)});
  if(fi>=0)mg.querySelectorAll('button')[fi]?.focus();mnu.classList.add('on')};
 document.getElementById('more').addEventListener('click',openMenu);
 [msh,mnu].forEach(el=>{el.addEventListener('click',e=>{if(e.target===el||e.target.closest('.sx'))closeSheet(el)});
  let y0=null;el.querySelector('.grab').parentNode.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});el.querySelector('.sp').addEventListener('touchend',e=>{if(y0!==null&&e.changedTouches[0].clientY-y0>80&&el.querySelector('.sp').scrollTop<=0)closeSheet(el);y0=null})});
 addEventListener('keydown',e=>{if(e.key==='Escape'){closeSheet(msh);closeSheet(mnu);if(gd.classList.contains('on'))endGuide()}});
 // 첫 방문 그림 카드 3장 (본 적 있으면 다시 띄우지 않음, 메뉴 도움말로 다시 보기)
 const gd=document.getElementById('guide'),gart=document.getElementById('gart'),gtx=document.getElementById('gtx'),gnx=document.getElementById('gnx'),gdots=[...document.querySelectorAll('#gdots i')];
 const ART=[`<svg viewBox="0 0 300 220"><rect width="300" height="220" fill="#eaf0e2"/><path d="M150 214C90 180 210 140 140 96S170 30 150 4" fill="none" stroke="#d9c49c" stroke-width="22" stroke-linecap="round"/><circle cx="148" cy="98" r="16" fill="none" stroke="#e9a37a" stroke-width="4"/><circle cx="148" cy="98" r="28" fill="none" stroke="#e9a37a" stroke-width="2" opacity=".5"/><g transform="translate(150 104)"><path d="M0 0v34M0 0c0-8 10-8 10 0v20M10 8c0-7 10-7 10 0v14M20 14c0-6 9-6 9 1v18c0 14-8 22-20 22H5c-8 0-12-5-16-12l-9-17c-3-6 4-10 8-5l12 13" fill="#fbf6ec" stroke="#4a3f38" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g><circle cx="146" cy="196" r="12" fill="#e9a37a" stroke="#fff" stroke-width="3"/></svg>`,
  `<svg viewBox="0 0 300 220"><rect width="300" height="220" fill="#eef2e4"/><ellipse cx="100" cy="165" rx="80" ry="46" fill="#f7dce4"/><ellipse cx="190" cy="110" rx="90" ry="56" fill="#d5e6c6"/><ellipse cx="130" cy="48" rx="90" ry="36" fill="#cfe5e5"/><path d="M150 216C80 196 70 170 110 152S230 126 190 90 120 54 150 18" fill="none" stroke="#d9c49c" stroke-width="12" stroke-linecap="round"/><circle cx="96" cy="172" r="10" fill="#f2a8be"/><circle cx="196" cy="108" r="10" fill="#7fb07a"/><rect x="134" y="8" width="32" height="20" rx="4" fill="#bfe0d6" stroke="#fff" stroke-width="3"/><path d="M196 94c-8-12-12-17-12-23a12 12 0 1 1 24 0c0 6-4 11-12 23z" fill="#e0362c"/><path d="M110 168C130 150 170 130 190 106" fill="none" stroke="#e9a37a" stroke-width="3" stroke-dasharray="6 6"/></svg>`,
  `<svg viewBox="0 0 300 220"><rect width="300" height="220" fill="#f6ebdd"/><circle cx="100" cy="112" r="56" fill="#5e4636"/><circle cx="100" cy="126" r="42" fill="#f6d3bb"/><circle cx="84" cy="124" r="9" fill="none" stroke="#b07a3a" stroke-width="3"/><circle cx="116" cy="124" r="9" fill="none" stroke="#b07a3a" stroke-width="3"/><path d="M93 124h14" stroke="#b07a3a" stroke-width="3"/><path d="M92 146q8 6 16 0" fill="none" stroke="#c0524a" stroke-width="3" stroke-linecap="round"/><path d="M100 58c10-14 30-12 34-4-14 2-24 6-34 4z" fill="#7fb07a"/><g transform="translate(160 36)"><rect width="118" height="58" rx="16" fill="#fff"/><path d="M16 58l-8 16 22-16z" fill="#fff"/><path d="M20 22h78M20 38h52" stroke="#d8ccb8" stroke-width="6" stroke-linecap="round"/></g><g transform="translate(190 112) rotate(-8)"><rect width="70" height="92" rx="6" fill="#9cb89a"/><rect x="8" width="6" height="92" fill="#7e9c7c"/><path d="M24 28h34M24 42h26" stroke="#fbf6ec" stroke-width="4" stroke-linecap="round"/></g></svg>`];
 const TX=()=>[MOB.matches||matchMedia('(pointer:coarse)').matches?'가고 싶은 곳을 눌러요':'가고 싶은 곳을 누르거나 방향키로 걸어요','지도에서 고르면 그곳까지 걸어가요','온실 사서에게 마음을 말하면 책 한 권'];
 let gi=0;const showG=i=>{gi=i;gart.innerHTML=ART[i];gtx.textContent=TX()[i];gdots.forEach((d,k)=>d.classList.toggle('on',k===i));gnx.textContent=i===2?'숲으로':'다음'};
 const endGuide=()=>{gd.classList.remove('on');try{localStorage.setItem('gy-guide','1')}catch(e){}};
 const showGuide=()=>{closeSheet(mnu);showG(0);gd.classList.add('on');setTimeout(()=>gnx.focus(),50)};
 gnx.addEventListener('click',()=>{if(gi<2)showG(gi+1);else endGuide()});document.getElementById('gskip').addEventListener('click',endGuide);
 // 첫 화면에서 들어온 뒤: 온실로 바로 / 숲길(이어서 걷기·첫 방문 카드)
 G.afterEnter=()=>{G.endEnter&&G.endEnter();if(G.dan){G.dan=false;G.toDanbi();return}
  let ps=null;try{ps=JSON.parse(sessionStorage.getItem('gy-pos2')||'null')}catch(e){}
  if(ps&&Date.now()-ps.t<30*60e3&&Math.hypot(ps.x-pP[0].x,ps.z-pP[0].z)>3){me.g.position.set(ps.x,0,ps.z);me.g.rotation.y=ps.r;yaw=ps.r+PI}
  let seen=null;try{seen=localStorage.getItem('gy-guide')}catch(e){}if(!seen)setTimeout(showGuide,700)};
 // 이동 중 사용: 화면을 안 볼 때 소리를 멈추고, 자리를 기억해 다시 열면 이어서 걷는다
 const savePos=()=>{if(document.getElementById('land').classList.contains('on'))return;try{sessionStorage.setItem('gy-pos2',JSON.stringify({x:+me.g.position.x.toFixed(2),z:+me.g.position.z.toFixed(2),r:+me.g.rotation.y.toFixed(3),t:Date.now()}))}catch(e){}};
 setInterval(()=>{savePos();GYBACK.save()},3000);addEventListener('pagehide',()=>{savePos();GYBACK.save()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){savePos();GYBACK.save();if(ac&&ac.state==='running')ac.suspend()}else if(ac&&sndOn)ac.resume()});
}
removeEventListener('error',loadFail,true); // 모두 준비됨 (core/guard.js)
