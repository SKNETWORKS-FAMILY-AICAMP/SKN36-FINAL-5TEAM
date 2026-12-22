// 땅, 산책길, 시냇물, 쉼터 자리와 숲 구역
// ground
const SMat=c=>new T.MeshPhongMaterial({color:c,flatShading:true,shininess:0,specular:0});
const groundM=SMat(0xaccf8f),pathM1=SMat(0xdcc6a0),pathM2=SMat(0xe8d6b4),bankM=SMat(0x8fb47c);
const ground=new T.Mesh(new T.CircleGeometry(90,40),groundM);ground.rotation.x=-PI/2;ground.receiveShadow=true;scene.add(ground);

// curves
const V=(x,z)=>new T.Vector3(x,0,z);
const path=new T.CatmullRomCurve3([V(0,44),V(3,34),V(-2,24),V(-6,14),V(0,4),V(6,-6),V(4,-17),V(-3,-26),V(0,-34),V(0,-41)]);
const stream=new T.CatmullRomCurve3([V(-60,10),V(-34,2),V(-16,8),V(0,3),V(14,9),V(32,1),V(60,7)]);
const ribbon=(cv,w,y,mat,n,wob)=>{const pos=[],idx=[],pts=cv.getSpacedPoints(n);
 pts.forEach((p,i)=>{const t=cv.getTangentAt(Math.min(i/n,1));const nx=-t.z,nz=t.x,ww=w*(1+(wob||0)*Math.sin(i*.9))/2;pos.push(p.x+nx*ww,y,p.z+nz*ww,p.x-nx*ww,y,p.z-nz*ww);if(i<n){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m};
ribbon(path,3.2,.02,pathM1,220,.15);
ribbon(path,2.2,.03,pathM2,220,.1);
const water=new T.MeshPhongMaterial({color:0x9fd0de,transparent:true,opacity:.92,shininess:40,specular:0x445566,flatShading:true});
const shineM=new T.MeshBasicMaterial({color:0xd5eef3,transparent:true,opacity:.6});
ribbon(stream,4,.04,bankM,200,.2);ribbon(stream,3.2,.05,water,200,.15);ribbon(stream,1.1,.06,shineM,200,.3);
const pP=path.getSpacedPoints(240),sP=stream.getSpacedPoints(240);
const dmin=(pts,x,z)=>{let d=1e9;for(const p of pts){const e=(p.x-x)**2+(p.z-z)**2;if(e<d)d=e}return Math.sqrt(d)};
// crossing
let cr=0,best=1e9;pP.forEach((p,i)=>{const d=dmin(sP,p.x,p.z);if(d<best){best=d;cr=i}});
const crossT=cr/240;

// instanced helpers
const dummy=new T.Object3D(),tc=new T.Color();
const IM=(geo,max,shadow)=>{const m=new T.InstancedMesh(geo,new T.MeshPhongMaterial({color:0xffffff,flatShading:true,shininess:0,specular:0}),max);m.setColorAt(0,tc.setHex(0xffffff));m.count=0;m.castShadow=shadow!==false;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
let CAT='x';
const put=(m,x,y,z,sx,sy,sz,ry,col,rx)=>{(m.userData.c||(m.userData.c=[])).push([CAT,col]);dummy.position.set(x,y,z);dummy.rotation.set(rx||0,ry||0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count,tc.setHex(col));m.count++};
const gTrunk=new T.CylinderGeometry(.5,.7,1,6);gTrunk.translate(0,.5,0);
const gCone=new T.ConeGeometry(1,1,7);gCone.translate(0,.5,0);
const trunks=IM(gTrunk,500),cones=IM(gCone,1300),blobs=IM(new T.IcosahedronGeometry(1,0),1700),rocks=IM(new T.DodecahedronGeometry(1,0),400),
 small=IM(new T.SphereGeometry(1,6,4),900,false),grass=IM(new T.ConeGeometry(1,1,3),900,false);

// stations
const ST=[
 {n:'숲길 입구',mood:'걸음을 늦추고 싶을 때',q:'산에는 꽃 피네 / 꽃이 피네 / 갈 봄 여름 없이 / 꽃이 피네',src:'김소월 「산유화」',t:.035,side:3.4},
 {n:'큰 나무 아래 벤치',mood:'위로가 필요할 때',q:'모란이 피기까지는 / 나는 아직 나의 봄을 기다리고 있을 테요',src:'김영랑 「모란이 피기까지는」',t:.2,side:-4.6},
 {n:'물소리 다리',mood:'생각이 많을 때',q:'넓은 벌 동쪽 끝으로 / 옛이야기 지줄대는 실개천이 회돌아 나가고, / 얼룩백이 황소가 / 해설피 금빛 게으른 울음을 우는 곳, / 그곳이 차마 꿈엔들 잊힐리야.',src:'정지용 「향수」',t:crossT,side:0},
 {n:'책 오두막',mood:'혼자 있고 싶을 때',q:'산모퉁이를 돌아 논가 외딴 우물을 홀로 찾아가선 가만히 들여다봅니다.',src:'윤동주 「자화상」',t:.6,side:5.2},
 {n:'햇살 빈터',mood:'다시 시작하고 싶을 때',q:'어제도 가고 오늘도 갈 / 나의 길 새로운 길',src:'윤동주 「새로운 길」',t:.8,side:-6},
 {n:'유리온실 북카페',mood:'오늘의 한 권을 고를 때',q:'아이야 우리 식탁엔 은쟁반에 / 하이얀 모시 수건을 마련해 두렴',src:'이육사 「청포도」',t:1,side:0},
 {n:'라벤더 퍼걸러',mood:'마음을 환기하고 싶을 때',q:'돌담에 속삭이는 햇발같이 / 풀 아래 웃음짓는 샘물같이 / 내 마음 고요히 고운 봄 길 위에 / 오늘 하루 하늘을 우러르고 싶다',src:'김영랑 「돌담에 속삭이는 햇발」',t:.112,side:-4.8}];
ST.forEach(st=>{const p=path.getPointAt(Math.min(st.t,1)),tg=path.getTangentAt(Math.min(st.t,1)),n=new T.Vector3(-tg.z,0,tg.x);
 st.p=p;st.tg=tg;st.nook=p.clone().addScaledVector(n,st.side);st.face=Math.atan2(-n.x*Math.sign(st.side||1),-n.z*Math.sign(st.side||1));
 st.trig=p.clone().addScaledVector(n,st.side*.45);if(st.t===1){st.trig=V(0,-43)}});
const GH=V(0,-48);
// forest zones along the trail, one per shelter: guests pick where to read
const ZONES=['꽃길','대나무숲','물가 버드나무길','자작나무숲','단풍 언덕','온실 정원','허브 정원'],ZSEG=[[.075,0],[.155,6],[.36,1],[.54,2],[.7,3],[.9,4],[9,5]];
const SECT=[{n:'정원',z:[0,6],ic:'<circle cx="12" cy="6" r="2.6"/><circle cx="16" cy="10" r="2.6"/><circle cx="12" cy="14" r="2.6"/><circle cx="8" cy="10" r="2.6"/><path d="M12 16.6V22M12 19.5c1.5-1.6 3.2-2 4.8-2"/>'},
 {n:'자연림',z:[1,3,4],ic:'<path d="M12 2.5l5.5 8h-3.2l4.7 7H5l4.7-7H6.5zM12 17.5V22"/>'},
 {n:'식물원',z:[2,5],ic:'<path d="M3.5 21V11L12 4l8.5 7v10zM12 4v17M3.5 15.5h17M8 21v-3.5a4 4 0 0 1 8 0V21"/>'}];
const ZSEC=[0,1,2,1,1,2,0];
const tIdx=(x,z)=>{let bi=0,bd=1e9;for(let i=0;i<pP.length;i++){const p=pP[i],e=(p.x-x)**2+(p.z-z)**2;if(e<bd){bd=e;bi=i}}return bi};
const zoneAt=(x,z)=>{const t=tIdx(x,z)/240;for(const [b,k] of ZSEG)if(t<b)return k;return 5};
const LOWZ=/lite/.test(location.hash+location.search)||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||matchMedia('(pointer: coarse)').matches||innerWidth<768;
