// 땅, 산책길, 시냇물, 쉼터 자리와 숲 구역
// ground
const SMat=c=>new T.MeshPhongMaterial({color:c,flatShading:true,shininess:0,specular:0});
const groundM=SMat(0xaccf8f),pathM1=SMat(0xdcc6a0),pathM2=SMat(0xe8d6b4),bankM=SMat(0x8fb47c);
const ground=new T.Mesh(new T.CircleGeometry(135,48),groundM);ground.rotation.x=-PI/2;ground.position.set(-3,0,-20);ground.receiveShadow=true;scene.add(ground);

// curves
const V=(x,z)=>new T.Vector3(x,0,z);
// 옆으로 넓은 숲길: 아래 가운데가 입구, 한가운데가 온실. 한 줄로 이어진 고리 길이라 어느 쪽으로든 한 바퀴 돌 수 있다
// 입구 → 왼쪽 자연림(대나무숲, 책 오두막, 단풍 언덕) → 온실 앞 → 오른쪽 정원(물소리 다리, 라벤더 쉼터) → 입구
const path=new T.CatmullRomCurve3([V(0,24),V(0,16),V(-6,9),V(-18,11),V(-30,12),V(-38,4),V(-40,-8),V(-52,-9),V(-62,-15),V(-60,-27),V(-54,-38),V(-60,-49),V(-50,-57),V(-38,-52),V(-29,-44),V(-15,-43),V(0,-37),V(14,-42),V(28,-46),V(42,-43),V(47,-31),V(50,-19),V(62,-11),V(60,0),V(48,3),V(36,-3),V(26,6),V(14,12),V(5,11),V(1,15)]);
// 시냇물은 오른쪽에서 흘러와 정원 연못으로 들어간다
const stream=new T.CatmullRomCurve3([V(92,-26),V(72,-31),V(58,-33),V(47,-30),V(37,-25),V(27,-21)]),POND={x:24,z:-20,r:7};
// 걸어 다닐 수 있는 숲: 옆으로 긴 타원. inW는 가장자리 안쪽이면 1보다 작다
const WOX=-3,WC=-20,WA=80,WB=54,inW=(x,z,m)=>Math.hypot((x-WOX)/(WA+(m||0)),(z-WC)/(WB+(m||0)));
const ribbon=(cv,w,y,mat,n,wob)=>{const pos=[],idx=[],pts=cv.getSpacedPoints(n);
 pts.forEach((p,i)=>{const t=cv.getTangentAt(Math.min(i/n,1));const nx=-t.z,nz=t.x,ww=w*(1+(wob||0)*Math.sin(i*.9))/2;pos.push(p.x+nx*ww,y,p.z+nz*ww,p.x-nx*ww,y,p.z-nz*ww);if(i<n){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m};
ribbon(path,3.2,.02,pathM1,420,.15);
ribbon(path,2.2,.03,pathM2,420,.1);
const water=new T.MeshPhongMaterial({color:0x9fd0de,transparent:true,opacity:.92,shininess:40,specular:0x445566,flatShading:true});
const shineM=new T.MeshBasicMaterial({color:0xd5eef3,transparent:true,opacity:.6});
ribbon(stream,4,.04,bankM,200,.2);ribbon(stream,3.2,.05,water,200,.15);ribbon(stream,1.1,.06,shineM,200,.3);
{const pond=(r,y,mat)=>{const g=new T.CircleGeometry(r,18),a=g.attributes.position;for(let i=1;i<a.count;i++){const k=1+.09*Math.sin(((i-1)%18)*2.1);a.setXY(i,a.getX(i)*k*1.12,a.getY(i)*k)}const m=new T.Mesh(g,mat);m.rotation.x=-PI/2;m.position.set(POND.x,y,POND.z);m.receiveShadow=true;scene.add(m)};pond(POND.r+.7,.042,bankM);pond(POND.r,.052,water);pond(POND.r*.45,.062,shineM)}
const pP=path.getSpacedPoints(300),PN=300,sP=stream.getSpacedPoints(240);
const dmin=(pts,x,z)=>{let d=1e9;for(const p of pts){const e=(p.x-x)**2+(p.z-z)**2;if(e<d)d=e}return Math.sqrt(d)};
// 가운데로 곧게 난 큰길(입구에서 온실)과, 숲 한가운데서 만나는 좁은 오솔길. 멀리 갈 때와 책을 추천받으러 갈 때 쓴다
const CUT=[[[0,15],[1.5,2],[-1,-12],[0,-25],[0,-37]],[[-59,-26],[-40,-29],[-20,-25],[0,-26]],[[0,-26],[14,-30.5],[30,-33],[45,-36]],[[-39,-3],[-20,-12],[0,-20]],[[38,-2],[18,-8],[0,-20]]].map(c=>new T.CatmullRomCurve3(c.map(([x,z])=>V(x,z))));
CUT.forEach((c,i)=>{if(!i)ribbon(c,3,.022,pathM1,90,.12);ribbon(c,i?1.3:2.1,.025,pathM2,60,.12)});const cP=CUT.flatMap(c=>c.getSpacedPoints(60));
// crossing
const tIdx=(x,z)=>{let bi=0,bd=1e9;for(let i=0;i<pP.length;i++){const p=pP[i],e=(p.x-x)**2+(p.z-z)**2;if(e<bd){bd=e;bi=i}}return bi};
let cr=0,best=1e9;pP.forEach((p,i)=>{const d=dmin(sP,p.x,p.z);if(d<best){best=d;cr=i}});
const crossT=cr/PN,tAt=(x,z)=>tIdx(x,z)/PN;

// instanced helpers
const dummy=new T.Object3D(),tc=new T.Color();
const IM=(geo,max,shadow)=>{const m=new T.InstancedMesh(geo,new T.MeshPhongMaterial({color:0xffffff,flatShading:true,shininess:0,specular:0}),max);m.setColorAt(0,tc.setHex(0xffffff));m.count=0;m.castShadow=shadow!==false;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
let CAT='x';
const put=(m,x,y,z,sx,sy,sz,ry,col,rx)=>{(m.userData.c||(m.userData.c=[])).push([CAT,col]);dummy.position.set(x,y,z);dummy.rotation.set(rx||0,ry||0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count,tc.setHex(col));m.count++};
const gTrunk=new T.CylinderGeometry(.5,.7,1,6);gTrunk.translate(0,.5,0);
const gCone=new T.ConeGeometry(1,1,7);gCone.translate(0,.5,0);
const trunks=IM(gTrunk,620),cones=IM(gCone,1700),blobs=IM(new T.IcosahedronGeometry(1,0),2300),rocks=IM(new T.DodecahedronGeometry(1,0),600),
 small=IM(new T.SphereGeometry(1,6,4),1300,false),grass=IM(new T.ConeGeometry(1,1,3),1200,false);

// 쉼터 일곱 곳. 고리 길을 따라 비슷한 간격으로 놓고, 시는 한 편씩 둔다 (구절과 전문은 js/librarian/poems.js)
const ST=[
 {n:'숲길 입구',mood:'걸음을 늦추고 싶을 때',poem:'산유화',t:.016,side:3.4},
 {n:'라벤더 쉼터',mood:'마음을 환기하고 싶을 때',poem:'돌담에 속삭이는 햇발',t:tAt(49,3),side:-4.8},
 {n:'대나무숲',mood:'위로가 필요할 때',poem:'모란이 피기까지는',t:tAt(-38.5,0),side:-4.6},
 {n:'물소리 다리',mood:'생각이 많을 때',poem:'향수',t:crossT,side:0},
 {n:'책 오두막',mood:'혼자 있고 싶을 때',poem:'자화상',t:tAt(-60,-25),side:-5.2},
 {n:'단풍 언덕',mood:'다시 시작하고 싶을 때',poem:'새로운 길',t:tAt(-40,-53),side:-6},
 {n:'온실',mood:'오늘의 한 권을 고를 때',poem:'청포도',t:tAt(0,-37),side:0,gh:1}];
ST.forEach(st=>{const p=path.getPointAt(st.t),tg=path.getTangentAt(st.t),n=new T.Vector3(-tg.z,0,tg.x);
 st.p=p;st.tg=tg;st.nook=p.clone().addScaledVector(n,st.side);st.face=Math.atan2(-n.x*Math.sign(st.side||1),-n.z*Math.sign(st.side||1));
 st.trig=p.clone().addScaledVector(n,st.side*.45);if(st.gh){st.trig=V(0,-43)}});
const [S_GATE,S_LAV,S_BAMBOO,S_BRIDGE,S_HUT,S_MAPLE,S_GLASS]=ST;
const ZONES=ST.map(s=>s.n),GI=ST.indexOf(S_GLASS);
const GH=V(0,-48),GATE_T=.022;
// 길을 따라 바뀌는 풍경. 0 꽃길, 1 라벤더, 2 대나무, 3 물가 버드나무, 4 자작나무, 5 단풍, 6 소나무
const ZSEG=[[S_BAMBOO.t*.5,0],[(S_BAMBOO.t+S_HUT.t)/2,2],[(S_HUT.t+S_MAPLE.t)/2,4],[(S_MAPLE.t+S_GLASS.t)/2,5],[(S_GLASS.t+crossT)/2,6],[(crossT+S_LAV.t)/2,3],[(S_LAV.t+1)/2,1],[9,0]];
const zoneAt=(x,z)=>{const t=tAt(x,z);for(const [b,k] of ZSEG)if(t<b)return k;return 6};
const LOWZ=/lite/.test(location.hash+location.search)||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||matchMedia('(pointer: coarse)').matches||innerWidth<768;
