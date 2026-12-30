// 손에 드는 책과 음료, 음료마다 다른 잔과 고명
const hbook=new T.Group();hbook.position.set(0,.95,.45);me.b.add(hbook);
[-1,1].forEach(k=>add(new T.BoxGeometry(.28,.36,.03),M(0xfffaf2,false),k*.14,0,0,hbook).rotation.y=-k*.35);add(new T.BoxGeometry(.6,.38,.02),M(0x9cc58f,false),0,0,-.04,hbook);hbook.rotation.x=-.5;hbook.visible=false;
// served drink: hot mug or iced glass, held in the right hand
const DRINK={'얼그레이':[0xb5733c],'벚꽃 밀크티':[0xf3c6cf],'캐모마일 꿀 라테':[0xf1d79a],'쑥 라테':[0xa9c08a],'숲 향 녹차':[0xb8c97a],'청귤 에이드':[0xc9de6a,1],'냉침 캐모마일':[0xf0d98a,1],'보리 냉침차':[0xc99a5e,1],'민트 아이스티':[0xa8dcc0,1],'팥빙수':[0xfffaf2,1],'구운 사과 시나몬티':[0xd98b5a],'군고구마 라테':[0xd9a46a],'유자 홍차':[0xd98a3a],'따뜻한 유자차':[0xf2b33d],'시나몬 핫초코':[0x7a4a32],'생강 대추차':[0xa8553a]};
const cup=new T.Group();cup.position.set(.4,.8,.44);cup.scale.setScalar(1.45);me.b.add(cup);cup.visible=false;
const liqM=new T.MeshPhongMaterial({color:0xf2b33d,shininess:30,specular:0x222222});
const mug=new T.Group(),ice=new T.Group();cup.add(mug,ice);
add(new T.CylinderGeometry(.1,.085,.17,16),M(0xfffaf2,false),0,0,0,mug);add(new T.CylinderGeometry(.088,.088,.01,16),liqM,0,.08,0,mug);
add(new T.TorusGeometry(.05,.016,6,12),M(0xfffaf2,false),.1,0,0,mug).rotation.y=PI/2;
add(new T.CylinderGeometry(.13,.13,.012,16),M(0xe6cba4,false),0,-.09,0,mug);
const steamM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false});const steam=[0,1,2].map(i=>{const m=new T.Mesh(new T.SphereGeometry(.035,6,4),steamM.clone());m.userData.o=i/3;cup.add(m);return m});
const glassM=new T.MeshPhongMaterial({color:0xeaf6f8,transparent:true,opacity:.35,shininess:80,specular:0xffffff,depthWrite:false});
add(new T.CylinderGeometry(.09,.075,.24,14),glassM,0,.03,0,ice).castShadow=false;add(new T.CylinderGeometry(.08,.07,.17,14),liqM,0,0,0,ice);
[[-.03,.07,.02],[.03,.08,-.02],[0,.1,.03]].forEach(([x,y,z],i)=>add(new T.BoxGeometry(.05,.05,.05),new T.MeshPhongMaterial({color:0xffffff,transparent:true,opacity:.75}),x,y,z,ice).rotation.set(i,i*.7,0));
add(new T.CylinderGeometry(.008,.008,.3,5),M(0xf4a77e,false),.03,.15,0,ice).rotation.z=-.2;
// per-drink vessels and toppings
const tea=new T.Group(),bowl=new T.Group(),bing=new T.Group();cup.add(tea,bowl,bing);
// patbingsu: glass bowl, shaved-ice mound, sweet red beans, fruit cocktail, rice-cake cubes, a drizzle of condensed milk and a spoon
{add(new T.CylinderGeometry(.15,.08,.09,18),glassM,0,-.05,0,bing).castShadow=false;add(new T.CylinderGeometry(.07,.08,.03,14),glassM,0,-.105,0,bing).castShadow=false;
 const sn=add(new T.SphereGeometry(.13,16,10,0,PI*2,0,PI/2),M(0xfbfbf8,false),0,-.01,0,bing);sn.scale.y=1.05;
 add(new T.SphereGeometry(.07,12,8,0,PI*2,0,PI/2),M(0x7a2f2a,false),0,.1,0,bing).scale.y=.6;
 for(let i=0;i<9;i++){const a=i*.7,r=.03+(i%3)*.018;add(new T.SphereGeometry(.014,6,4),M(0x5e2020,false),Math.cos(a)*r,.13+(i%2)*.006,Math.sin(a)*r,bing)}
 [[.08,.07,.03],[-.07,.07,.05],[.02,.075,-.09],[-.05,.06,-.07]].forEach(([x,y,z],i)=>add(new T.BoxGeometry(.035,.035,.035),M(0xead2a0,false),x,y,z,bing).rotation.set(i,i*.6,0));
 add(new T.TorusGeometry(.1,.006,4,20),M(0xfff6dc,false),0,.06,0,bing).rotation.x=PI/2;
 add(new T.CylinderGeometry(.007,.007,.24,5),M(0xd8d8d8,false),.09,.12,.02,bing).rotation.z=-.5;
 // fruit cocktail: peach and pineapple cubes, green grapes, pear, and a cherry on top
 [[0xf7a25c,.06,.105,.06],[0xf5d04a,-.08,.095,-.01],[0xf7a25c,-.03,.1,.085],[0xf5d04a,.075,.095,-.06],[0xfbe9b0,.0,.105,-.075],[0xf7a25c,-.075,.085,.06]].forEach(([c,x,y,z],i)=>add(new T.BoxGeometry(.028,.024,.028),M(c,false),x,y,z,bing).rotation.set(i*.5,i,0));
 [[.045,.115,-.03],[-.05,.115,.03],[.09,.09,.03]].forEach(([x,y,z])=>add(new T.SphereGeometry(.016,8,6),M(0x9fcf6a,false),x,y,z,bing));
 add(new T.SphereGeometry(.024,10,8),new T.MeshPhongMaterial({color:0xd62839,shininess:90,specular:0xffffff}),0,.155,0,bing);
 add(new T.CylinderGeometry(.003,.003,.06,4),M(0x5a8a3a,false),.012,.19,0,bing).rotation.z=-.4}
add(new T.CylinderGeometry(.11,.075,.12,16),glassM,0,-.02,0,tea).castShadow=false;add(new T.CylinderGeometry(.1,.075,.09,16),liqM,0,-.035,0,tea);
add(new T.TorusGeometry(.04,.012,6,10),glassM,.115,-.01,0,tea).rotation.y=PI/2;add(new T.CylinderGeometry(.15,.13,.015,18),M(0xfffaf2,false),0,-.085,0,tea);
add(new T.CylinderGeometry(.115,.07,.11,14),M(0x8a6a4e),0,-.03,0,bowl);add(new T.CylinderGeometry(.108,.108,.01,14),liqM,0,.02,0,bowl);
add(new T.CylinderGeometry(.122,.122,.012,14,1,true),M(0x6e5440),0,.024,0,bowl);
// set the drink down on a round cafe table when standing beside it, pick it up again when walking away
const TBL=[[GH.x-3.4,GH.z+.6],[GH.x-1,GH.z+2.2]],TOP=.99,cupHome={p:cup.position.clone(),s:cup.scale.x};let onT=null;
const placeCup=()=>{const p=me.g.position,t=served&&!hbook.visible?TBL.find(([x,z])=>Math.hypot(p.x-x,p.z-z)<1.35):null;
 if(t&&onT!==t){const ws=new T.Vector3();cup.getWorldScale(ws);if(cup.parent!==scene)scene.add(cup);onT=t;
  let dx=p.x-t[0],dz=p.z-t[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;const bo=bing.visible?.12:ice.visible?.09:.085;
  cup.scale.setScalar(ws.x);cup.rotation.set(0,Math.atan2(dx,dz),0);cup.position.set(t[0]+dx*.45,TOP+bo*ws.x+.005,t[1]+dz*.45);say(me,'잠깐 내려놓을게요 · 자리를 뜨면 다시 들고 가요',3200)}
 else if(!t&&onT){onT=null;me.b.add(cup);cup.position.copy(cupHome.p);cup.rotation.set(0,0,0);cup.scale.setScalar(cupHome.s);if(cup.visible)say(me,(served||'차')+' 챙겨 갈게요',1800)}};
mug.children[3].visible=false;tea.children[3].visible=false; // no saucers: the cup travels on its own
const tops={};const tp=(n,par)=>{const g=new T.Group();par.add(g);(tops[n]=tops[n]||[]).push(g);return g};
const foam=(par,c)=>{const f=add(new T.CylinderGeometry(.088,.088,.012,16),M(c||0xfff6e6,false),0,.088,0,par);return f};
{let g=tp('벚꽃 밀크티',mug);foam(g,0xfbe6ea);[0,1,2,3,4].forEach(i=>{const p=add(new T.CircleGeometry(.018,5),M(0xf6a9bb,false),Math.cos(i*1.26)*.022,.096,Math.sin(i*1.26)*.022,g);p.rotation.x=-PI/2});}
{let g=tp('캐모마일 꿀 라테',mug);foam(g);add(new T.TorusGeometry(.04,.007,5,16),M(0xf0b43c,false),0,.096,0,g).rotation.x=PI/2;add(new T.TorusGeometry(.018,.006,5,12),M(0xf0b43c,false),0,.096,0,g).rotation.x=PI/2}
{let g=tp('쑥 라테',mug);foam(g,0xe7eed8);const h=add(new T.CircleGeometry(.035,12),M(0x8fae6a,false),0,.096,0,g);h.rotation.x=-PI/2}
{let g=tp('군고구마 라테',mug);foam(g,0xf7e7cf);for(let i=0;i<7;i++)add(new T.BoxGeometry(.012,.006,.012),M(0xb5835a,false),(rnd()-.5)*.1,.097,(rnd()-.5)*.1,g)}
{let g=tp('시나몬 핫초코',mug);add(new T.SphereGeometry(.08,14,8,0,PI*2,0,PI/2),M(0xfffaf2,false),0,.085,0,g).scale.y=.8;
 [[-.04,.03],[.03,.04],[.01,-.04]].forEach(([x,z])=>add(new T.BoxGeometry(.03,.03,.03),M(0xfde1ea,false),x,.13,z,g).rotation.set(x*9,z*9,0));add(new T.CylinderGeometry(.008,.008,.2,6),M(0x9a5b36,false),.05,.14,0,g).rotation.z=-.35}
{let g=tp('숲 향 녹차',tea);const l=add(new T.CircleGeometry(.03,6),M(0x6f9c4e,false),.02,.026,0,g);l.rotation.x=-PI/2;l.scale.x=.5}
{let g=tp('구운 사과 시나몬티',tea);const a=add(new T.CylinderGeometry(.045,.045,.01,12,1,false,0,PI),M(0xf4e3b5,false),-.1,.05,0,g);a.rotation.set(PI/2,0,PI/2);add(new T.TorusGeometry(.045,.006,4,12,PI),M(0xc8463a,false),-.1,.05,0,g).rotation.y=PI/2;add(new T.CylinderGeometry(.008,.008,.18,6),M(0x9a5b36,false),.04,.08,.02,g).rotation.z=-.35}
{let g=tp('유자 홍차',tea);const y=add(new T.CylinderGeometry(.04,.04,.01,12),M(0xf9d64a,false),-.1,.05,0,g);y.rotation.z=PI/2;add(new T.CircleGeometry(.032,8),M(0xfff3b8,false),-.094,.05,0,g).rotation.y=PI/2}
{let g=tp('따뜻한 유자차',tea);for(let i=0;i<6;i++){const p=add(new T.BoxGeometry(.05,.004,.01),M(0xf7b733,false),(rnd()-.5)*.11,.03,(rnd()-.5)*.11,g);p.rotation.y=rnd()*PI}}
{let g=tp('생강 대추차',bowl);[[-.04,.02],[.03,.035],[.02,-.04]].forEach(([x,z])=>add(new T.SphereGeometry(.022,8,6),M(0x8e2f24,false),x,.028,z,g).scale.y=.6);
 [[0,0],[.045,-.01],[-.02,-.03],[-.01,.045]].forEach(([x,z])=>add(new T.SphereGeometry(.009,6,4),M(0xf3e3c3,false),x,.03,z,g).scale.set(.7,.5,1.2))}
{let g=tp('청귤 에이드',ice);const sl=add(new T.CylinderGeometry(.05,.05,.01,12),M(0x8fbf3a,false),.08,.12,0,g);sl.rotation.z=PI/2;add(new T.CircleGeometry(.042,10),M(0xe8f5b0,false),.086,.12,0,g).rotation.y=PI/2;
 for(let i=0;i<6;i++)add(new T.SphereGeometry(.008,5,4),M(0xffffff,false),(rnd()-.5)*.1,-.05+rnd()*.12,(rnd()-.5)*.1,g)}
{let g=tp('냉침 캐모마일',ice);const f=new T.Group();f.position.set(0,.13,0);g.add(f);for(let i=0;i<8;i++){const p=add(new T.BoxGeometry(.04,.004,.012),M(0xffffff,false),Math.cos(i*PI/4)*.022,0,Math.sin(i*PI/4)*.022,f);p.rotation.y=-i*PI/4}add(new T.SphereGeometry(.014,8,6),M(0xf2c53d,false),0,.004,0,f)}
{let g=tp('민트 아이스티',ice);[[0,.14,0],[.025,.135,.015],[-.02,.135,.02]].forEach(([x,y,z],i)=>{const l=add(new T.SphereGeometry(.025,6,4),M(0x5fae6e,false),x,y,z,g);l.scale.set(1,.3,.6);l.rotation.y=i})}
Object.values(tops).flat().forEach(g=>g.visible=false);
let served=null,yawT=null;
const VES={'숲 향 녹차':tea,'구운 사과 시나몬티':tea,'유자 홍차':tea,'따뜻한 유자차':tea,'생강 대추차':bowl,'팥빙수':bing};
// 받침이 있으면 앞의 조사, 없으면 뒤의 조사
const josa=(w,a,b)=>{const c=(w.replace(/[^가-힣]+$/,'')||w).slice(-1).charCodeAt(0)-0xAC00;return w+(c>=0&&c<11172&&c%28?a:b)};
const serve=name=>{const d=DRINK[name]||[0xf1d79a];liqM.color.setHex(d[0]);const vs=VES[name]||(d[1]?ice:mug);[mug,ice,tea,bowl,bing].forEach(v=>v.visible=v===vs);steam.forEach(m=>m.visible=!d[1]);Object.entries(tops).forEach(([k,gs])=>gs.forEach(g=>g.visible=k===name));served=name;cup.visible=!hbook.visible;
 if(hbook.visible){hbook.visible=false;bkB.setAttribute('aria-pressed',false);cup.visible=true}
 if(!SHOT.on&&inGHp(me.g.position)){yawT=me.g.rotation.y+.55;dist=5.5}say(lib,name+' 나왔어요. '+(d[1]?'시원할 때 드세요':'따뜻할 때 천천히 드세요'),3200);setTimeout(()=>say(me,'고마워요, 잘 마실게요',2200),1600);
 if(sndOn&&ac){tone(1568,0,.6,.04);setTimeout(()=>tone(2093,0,.8,.03),120)}
 const w=document.createElement('div');w.className='l';w.textContent=josa(name,'이','가')+' 나왔어요. 들고 숲길을 걸어도 좋아요.';const end=log.scrollHeight-log.scrollTop-log.clientHeight<4;log.appendChild(w);if(end)log.scrollTop=log.scrollHeight};
