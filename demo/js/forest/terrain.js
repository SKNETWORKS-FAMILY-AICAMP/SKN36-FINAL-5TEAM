// 땅, 산책길, 시냇물, 쉼터 자리와 숲 구역
// ground
const SMat=c=>new T.MeshPhongMaterial({color:c,flatShading:true,shininess:0,specular:0});
const groundM=SMat(0xaccf8f),pathM1=SMat(0xdcc6a0),pathM2=SMat(0xe8d6b4),bankM=SMat(0x8fb47c);
const ground=new T.Mesh(new T.CircleGeometry(135,48),groundM);ground.rotation.x=-PI/2;ground.receiveShadow=true;scene.add(ground);

// curves
const V=(x,z)=>new T.Vector3(x,0,z);
// 입구(아래)에서 온실(위)까지 숲을 좌우로 크게 돌아가는 길. 가운데로 곧게 갈 때보다 두 배 반쯤 길다
const path=new T.CatmullRomCurve3([V(0,62),V(4,54),V(22,48),V(20,38),V(0,37),V(-24,35),V(-27,22),V(-8,15),V(1,8),V(3,0),V(9,-7),V(23,-8),V(32,-16),V(20,-24),V(-2,-19),V(-24,-16),V(-34,-24),V(-24,-33),V(-10,-32),V(-1,-35),V(0,-41)]);
const stream=new T.CatmullRomCurve3([V(-78,12),V(-56,9),V(-34,2),V(-16,4),V(0,3),V(14,9),V(32,3),V(56,8),V(78,10)]);
const WC=5,WR=68; // 걸어 다닐 수 있는 숲: 가운데 z와 반지름
const ribbon=(cv,w,y,mat,n,wob)=>{const pos=[],idx=[],pts=cv.getSpacedPoints(n);
 pts.forEach((p,i)=>{const t=cv.getTangentAt(Math.min(i/n,1));const nx=-t.z,nz=t.x,ww=w*(1+(wob||0)*Math.sin(i*.9))/2;pos.push(p.x+nx*ww,y,p.z+nz*ww,p.x-nx*ww,y,p.z-nz*ww);if(i<n){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m};
ribbon(path,3.2,.02,pathM1,420,.15);
ribbon(path,2.2,.03,pathM2,420,.1);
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
const trunks=IM(gTrunk,620),cones=IM(gCone,1700),blobs=IM(new T.IcosahedronGeometry(1,0),2300),rocks=IM(new T.DodecahedronGeometry(1,0),600),
 small=IM(new T.SphereGeometry(1,6,4),1300,false),grass=IM(new T.ConeGeometry(1,1,3),1200,false);

// 쉬어 가는 곳 네 군데와, 그 사이를 걸으며 지나가는 풍경 세 군데(라벤더, 대나무, 단풍). 풍경에서는 멈추지 않고 안내도 뜨지 않는다
// poems: 이름과 구절. 두 편인 곳은 올 때마다 번갈아 보인다. 전문은 js/librarian/poems.js
const SPOT=[
 {stop:1,n:'숲길 입구',mood:'걸음을 늦추고 싶을 때',poems:['산유화','돌담에 속삭이는 햇발'],t:.0125,side:3.4},
 {t:.13,side:-4.8}, // 라벤더
 {t:.28,side:-4.6}, // 대나무숲 큰 나무
 {stop:1,n:'물소리 다리',mood:'생각이 많을 때',poems:['향수','새로운 길'],t:crossT,side:0},
 {stop:1,n:'책 오두막',mood:'혼자 있고 싶을 때',poems:['자화상'],t:.72,side:5.2},
 {t:.86,side:-6}, // 단풍 언덕
 {stop:1,n:'온실',mood:'오늘의 한 권을 고를 때',poems:['청포도','모란이 피기까지는'],t:1,side:0}];
SPOT.forEach(st=>{const p=path.getPointAt(st.t),tg=path.getTangentAt(st.t),n=new T.Vector3(-tg.z,0,tg.x);
 st.p=p;st.tg=tg;st.nook=p.clone().addScaledVector(n,st.side);st.face=Math.atan2(-n.x*Math.sign(st.side||1),-n.z*Math.sign(st.side||1));
 st.trig=p.clone().addScaledVector(n,st.side*.45);if(st.t===1){st.trig=V(0,-43)}});
const [S_GATE,S_LAV,S_BAMBOO,S_BRIDGE,S_HUT,S_MAPLE,S_GLASS]=SPOT;
const ST=SPOT.filter(s=>s.stop),ZONES=ST.map(s=>s.n),GI=ST.indexOf(S_GLASS);
const GH=V(0,-48),GATE_T=.022;
// 길을 따라 바뀌는 풍경. 0 꽃길, 1 라벤더, 2 대나무, 3 물가 버드나무, 4 자작나무, 5 단풍, 6 소나무
const ZSEG=[[.085,0],[.19,1],[.36,2],[.5,3],[.75,4],[.91,5],[9,6]];
const tIdx=(x,z)=>{let bi=0,bd=1e9;for(let i=0;i<pP.length;i++){const p=pP[i],e=(p.x-x)**2+(p.z-z)**2;if(e<bd){bd=e;bi=i}}return bi};
const zoneAt=(x,z)=>{const t=tIdx(x,z)/240;for(const [b,k] of ZSEG)if(t<b)return k;return 6};
const LOWZ=/lite/.test(location.hash+location.search)||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||matchMedia('(pointer: coarse)').matches||innerWidth<768;
