// 손님, 단비, 산책하는 사람들. 단비가 책을 꺼내 오는 동작
// chibi
const HIP=.34; // 다리가 매달린 엉덩이 높이
const chibi=o=>{const g=new T.Group();scene.add(g);const b=new T.Group();g.add(b);
 // 다리는 엉덩이에 매단 묶음이라 걸을 때 앞뒤로 흔들린다 (stepLegs)
 const leg=k=>{const l=new T.Group();l.position.set(k*.12,HIP,0);b.add(l);add(new T.CylinderGeometry(.11,.11,.36,8),M(o.pants,false),k*.02,.18-HIP,0,l);return l};
 add(new T.CylinderGeometry(.3,.42,.66,12),M(o.cloth,false),0,.66,0,b);add(new T.BoxGeometry(.46,.5,.05),M(o.apron,false),0,.58,.36,b).rotation.x=-.18;
 add(new T.SphereGeometry(.5,20,16),M(o.skin,false),0,1.42,0,b);add(new T.SphereGeometry(.53,20,10,0,PI*2,0,PI/2.3),M(o.hair,false),0,1.47,-.03,b).rotation.x=-.35;
 if(o.hat)add(new T.CylinderGeometry(.36,.42,.12,16),M(o.hat,false),.05,1.94,-.05,b).rotation.z=-.2;
 {const sm=add(new T.TorusGeometry(.06,.016,6,12,PI),M(0x8a4f45,false),0,1.31,.47,b);sm.rotation.z=PI;sm.castShadow=false}[-1,1].forEach(k=>{add(new T.SphereGeometry(.045,8,6),M(0x4a3f38,false),k*.17,1.42,.46,b).scale.y=1.5;add(new T.SphereGeometry(.08,8,6),M(0xf6b5b0,false),k*.27,1.3,.4,b).scale.z=.4});
 const arm=k=>{const a=new T.Group();a.position.set(k*.36,.92,0);b.add(a);add(new T.CylinderGeometry(.075,.085,.38,8),M(o.cloth,false),0,-.19,0,a);add(new T.SphereGeometry(.09,8,6),M(o.skin,false),0,-.4,0,a);a.rotation.z=k*.25;return a};
 const c={o,g,b,aL:arm(-1),aR:arm(1),lL:leg(-1),lR:leg(1),phase:rnd()*6,walk:0,bubT:0};
 const el=document.createElement('div');el.className='tag'+(o.me?'':' npc')+(o.lib?' lib':'');el.innerHTML=o.me?'<i>Me</i>':(o.lib?'<i>사서</i>':'');el.appendChild(document.createTextNode(o.name));document.body.appendChild(el);c.el=el;
 const bu=document.createElement('div');bu.className='bub';document.body.appendChild(bu);c.bub=bu;return c};
// 걷는 동작: 다리는 팔과 엇갈려 은은하게 흔들리고, 몸은 두 발이 벌어질 때 가장 낮다. 딛는 발은 바닥에 붙어 있고 나아가는 발만 살짝 든다
const LEG=.5,BOB=.07,LIFT=.06,SOLE=.1; // SOLE: 기울어진 신발의 뒤꿈치나 앞코가 땅에 묻히지 않게 올리는 만큼. 다리가 흔들리는 각도(라디안), 몸이 오르내리는 높이, 발을 드는 높이
// 발을 놀리는 빠르기(라디안/초): 산책처럼 1초에 한 걸음 반에서 두 걸음 남짓. 나아가는 빠르기 v는 그대로 두고, 빨리 갈수록 보폭을 넓힌다
const gaitRate=v=>Math.max(4.6,Math.min(v>8?9.5:7,v*1.75));
const stepLegs=(c,ph,v)=>{const w=c.walk,s=Math.sin(ph),k=Math.cos(ph),up=w*(1-Math.abs(s))*BOB,a=w*s*LEG*Math.max(.8,Math.min(1.25,.6+v*.16)),low=HIP*(1-Math.cos(a))-SOLE*Math.abs(Math.sin(a));
 c.lL.rotation.x=-a;c.lR.rotation.x=a;c.lL.position.y=HIP-low+(k>0?w*k*LIFT:-up);c.lR.position.y=HIP-low+(k<0?-w*k*LIFT:-up);return up};
const me=chibi({name:'조용한 책갈피',me:1,skin:0xf9d9c2,cloth:0xfdf3e6,apron:0xf8dc97,pants:0xe9dccb,hair:0x8a6450,hat:0xf4a77e});
const start=()=>{const p=path.getPointAt(0),t=path.getTangentAt(0);me.g.position.copy(p);me.g.rotation.y=Math.atan2(t.x,t.z);yaw=me.g.rotation.y+PI};
const lib=chibi({name:'단비',lib:1,skin:0xf6d3bb,cloth:0xcfe0c8,apron:0xfffaf2,pants:0xb9cdb2,hair:0x5e4636});lib.g.position.set(GH.x+3,.2,GH.z-.4);
const reader=chibi({name:'나무 그늘',skin:0xf9dcc8,cloth:0xcfe4ef,apron:0xffffff,pants:0xbcd3e0,hair:0x3e302a,hat:0xf8e3a3});
{const st=S_BAMBOO;const q=new T.Vector3(.7,0,.75).applyAxisAngle(new T.Vector3(0,1,0),st.face);reader.g.position.set(st.nook.x+q.x,.18,st.nook.z+q.z);reader.g.rotation.y=st.face}
const walker=chibi({name:'아침 산책',skin:0xf3cdb4,cloth:0xe4d4ee,apron:0xfffaf2,pants:0xd2c3df,hair:0x2f2622,hat:0xcfe0c8});
const guest=chibi({name:'창가의 독자',skin:0xf9d9c2,cloth:0xf7c9a8,apron:0xfff1c4,pants:0xe8b99c,hair:0x6b4a38});guest.g.position.set(GH.x-3.4,.2,GH.z+1.6);
const all=[me,lib,reader,walker,guest];
const HOME=V(GH.x+3,GH.z-.4);lib.g.position.y=.2;
const lbook=new T.Group();lbook.position.set(0,.95,.45);lib.b.add(lbook);const lbM=new T.MeshPhongMaterial({color:0xffffff,flatShading:true,shininess:0,specular:0});
add(new T.BoxGeometry(.3,.4,.08),lbM,0,0,0,lbook);add(new T.BoxGeometry(.26,.36,.085),M(0xfffaf2,false),.025,0,0,lbook);lbook.rotation.x=-.3;lbook.visible=false;
const shelfLight=new T.PointLight(0xffffff,0,7,2);scene.add(shelfLight);
let fetch_={st:'idle'},litK=0,litIdx=-1;
const fetchBook=(i,done)=>{const md=i===4?OWN:MOODS[i];litIdx=i;lbM.color.setHex(md.c);lbook.visible=false;shelfLight.color.setHex(md.c);shelfLight.position.set(md.pos.x,2.6,md.pos.z-.2);
 if(reduce){lbook.visible=true;setTimeout(done,600);return}
 fetch_={st:'go',pts:i===4?[md.via.clone(),md.pos.clone()]:[md.pos.clone()],md,done,w:0}};
// 단비도 손님과 같은 빠르기(core/loop.js의 IN_V)로 걷는다: 서서히 출발하고 다 와서는 서서히 멈추며, 다리 움직임과 돌아서는 빠르기도 손님과 같다
let libV=0,libGait=0;const libTurn=(to,dt)=>{let a=to-lib.g.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));lib.g.rotation.y+=a*Math.min(1,dt*5)};
const stepLib=dt=>{const f=fetch_;libGait+=dt*gaitRate(libV);litK+=((litIdx>=0?1:0)-litK)*Math.min(1,dt*2.5);
 MOODS.forEach((m,i)=>m.strip.emissiveIntensity=.08+(i===litIdx?litK*1.1:0));OWN.strip.emissiveIntensity=.3+(reduce?0:Math.sin(clock.elapsedTime*2)*.15)+(litIdx===4?litK:0);shelfLight.intensity=litK*1.4;ownMk.rotation.y=clock.elapsedTime*.8;ownMk.position.y=3.5+(reduce?0:Math.sin(clock.elapsedTime*1.5)*.12);
 if(f.st==='idle'){libV=0;lib.walk+=(0-lib.walk)*Math.min(1,dt*8);libTurn(Math.atan2(me.g.position.x-lib.g.position.x,me.g.position.z-lib.g.position.z)*.5,dt);return}
 if(f.st==='pick'){libV=0;f.w-=dt;libTurn(f.md.face,dt);lib.walk+=(0-lib.walk)*Math.min(1,dt*8);lib.aR.rotation.x=-2.4;lib.aL.rotation.x=-.4;if(f.w<.5)lbook.visible=true;if(f.w<=0){f.st='back';f.pts=f.md===OWN?[f.md.via.clone(),HOME.clone()]:[HOME.clone()]}return}
 const tg=f.pts[0];tmp.subVectors(tg,lib.g.position);tmp.y=0;const d=tmp.length();if(f.st==='back'&&f.done&&f.pts.length===1&&d<1.3){const cb=f.done;f.done=null;cb()} // 거의 다 왔을 때 책을 건네, 기다리는 시간을 줄인다
 if(d<.08){f.pts.shift();if(!f.pts.length){if(f.st==='go'){f.st='pick';f.w=1.0}else{fetch_={st:'idle'};const cb=f.done;cb&&cb()}}return}
 tmp.normalize();libV+=((f.pts.length>1?IN_V:Math.min(IN_V,.7+d*1.6))-libV)*Math.min(1,dt*3.5);lib.g.position.addScaledVector(tmp,Math.min(d,libV*dt));lib.walk+=(1-lib.walk)*Math.min(1,dt*8);
 libTurn(Math.atan2(tmp.x,tmp.z),dt)};
let featSeason='';const drawFeat=()=>{if(featSeason===season)return;featSeason=season;FEAT.put(season);const x=FEAT.cv.getContext('2d'),w=512,h=150,S=SEAS[season];
 x.fillStyle='#fffaf0';x.fillRect(0,0,w,h);x.strokeStyle='#d9bd94';x.lineWidth=8;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#5f7d55';x.textAlign='center';x.textBaseline='middle';
 x.font='700 46px "Gowun Batang", serif';x.fillText(S.ko+', 단비의 추천 5권',w/2,62);x.font='30px "Gowun Dodum", sans-serif';x.fillStyle='#8a7a68';x.fillText(S.walk+'에서 고른 책',w/2,112);FEAT.tex.needsUpdate=true;
 const pal={spring:[0xf6c6d0,0xfbe3a8,0xcfe8c0,0xf9d9c2,0xe4d4ee],summer:[0x9fd0de,0xcfe8c0,0xfff1c4,0x8fc7b8,0xcfe4ef],autumn:[0xf4a77e,0xe8c27a,0xc98f6b,0xf3d6a0,0xb5835a],winter:[0xdfe8f0,0xc9d6e8,0xfffaf2,0xb9a8e0,0xe8e2d6]}[season];
 const si=['spring','summer','autumn','winter'].indexOf(season),sn=season;FEAT.fronts.forEach(([c,t],i)=>{const ub=[...new Map(CLASSICS.map(c=>[c.book,c])).values()],k=ub[(si*2+i)%ub.length],o=(FEAT.picks=FEAT.picks||[],FEAT.picks[i]=k,0)||{book:k.book,author:k.author,mood:k.m,c:pal[i],season:sn};drawTitleCard(c,o);t.needsUpdate=true;if(k.cover&&(SHOW_COVERS||!/^https?:/i.test(k.cover))){const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(featSeason!==sn||im.naturalWidth<40)return;const x2=c.getContext('2d');x2.fillStyle='#fff';x2.fillRect(0,0,c.width,c.height);x2.drawImage(im,0,0,c.width,c.height);t.needsUpdate=true;c._cov=1};c._cov=0;im.src=k.cover}cardFonts(o).then(()=>{if(featSeason!==sn||c._cov)return;drawTitleCard(c,o);t.needsUpdate=true})})};
if(document.fonts)document.fonts.ready.then(()=>{featSeason=''});
