// 쉼터 일곱 곳, 유리온실 북카페, 겨울 장식
// station builds
const books=(par,x,y,z,n,rot)=>{for(let i=0;i<n;i++){const h=.32+rnd()*.16;add(new T.BoxGeometry(.11,h,.3),M([0xf7c9a8,0xcfe0c8,0xcfe4ef,0xf8e3a3,0xe4d4ee,0xf6b5b0,0xffffff][Math.floor(rnd()*7)]),x+i*.125,y+h/2,z,par).rotation.y=rot||0}};
const LANT=[];const lantern=(par,x,z,h)=>{const a=add(new T.CylinderGeometry(.06,.08,h,6),M(0xa98262),x,h/2,z,par),b=add(new T.BoxGeometry(.4,.5,.4),G(0xffe2a0,.35),x,h+.2,z,par),c=add(new T.ConeGeometry(.36,.25,4),M(0xa98262),x,h+.58,z,par);c.rotation.y=PI/4;LANT.push({par,x,z,h,objs:[a,b,c]})};
const seasonMats=[];const SM=(cat,c,i)=>{const m=SMat(c);seasonMats.push([m,cat,c,i]);return m};
const snowCaps=[];const snowM=SMat(0xf6f9fb);const cap=(o)=>{o.castShadow=false;o.visible=false;snowCaps.push(o);return o};
// 1 entrance: gate + little free library
{const st=S_GATE,p=path.getPointAt(GATE_T),tg=path.getTangentAt(GATE_T),g=grp(p.x,p.z,Math.atan2(tg.x,tg.z));
 [-2,2].forEach(x=>add(new T.CylinderGeometry(.22,.26,4.2,7),M(0xb89272),x,2.1,0,g));
 add(new T.BoxGeometry(5,.35,.4),M(0xb89272),0,4.2,0,g);cap(add(new T.BoxGeometry(5.08,.12,.46),snowM,0,4.43,0,g));
 const sg=new T.Mesh(new T.PlaneGeometry(2.8,.7),new T.MeshLambertMaterial({map:signTex('고요서가 숲길',512,128,58),side:T.DoubleSide}));sg.position.set(0,3.6,0);sg.rotation.y=PI;g.add(sg);
 [-1.2,1.2].forEach(x=>add(new T.CylinderGeometry(.015,.015,.35,3),M(0x8a6a52),x,3.95,0,g));
 const b=grp(st.nook.x,st.nook.z,st.face);add(new T.CylinderGeometry(.08,.1,1.2,6),M(0xb89272),0,.6,0,b);
 add(new T.BoxGeometry(1,.8,.6),M(0xf7c9a8),0,1.6,0,b);add(new T.ConeGeometry(.82,.5,4),M(0xe8a07e),0,2.25,0,b).rotation.y=PI/4;cap(add(new T.ConeGeometry(.62,.36,4),snowM,0,2.39,0,b)).rotation.y=PI/4;
 add(new T.BoxGeometry(.85,.65,.04),new T.MeshPhongMaterial({color:0xe8f6f2,transparent:true,opacity:.45}),0,1.6,.31,b);books(b,-.35,1.25,0,6);lantern(b,1,0,1.6)}
// 2 big tree bench
const BENCH={};
{const st=S_BAMBOO,g=grp(st.nook.x,st.nook.z,st.face);
 add(new T.CylinderGeometry(.7,1.1,5.5,8),M(0xa58060),-.2,2.75,-1.6,g);
 [[0,8,-1.6,4.2,0x9cc58f],[2.6,7,-1,2.6,0xf3c0bb],[-2.6,7.2,-1.8,2.8,0xb3d59a],[0,9.8,-1.4,2.6,0xf6c9c2],[1.4,6.2,1.2,2,0xa6c98a]].forEach((c,i)=>add(new T.IcosahedronGeometry(c[3],0),SM(c[4]===0xf3c0bb||c[4]===0xf6c9c2?'accent':'leaf',c[4],i),c[0],c[1],c[2],g).rotation.set(rnd(),rnd(),rnd()));
 BENCH.g=g;BENCH.objs=[add(new T.BoxGeometry(2.4,.12,.6),M(0xe6cba4),0,.55,.4,g),add(new T.BoxGeometry(2.4,.5,.1),M(0xe6cba4),0,.9,.12,g)];[-1,1].forEach(x=>BENCH.objs.push(add(new T.BoxGeometry(.12,.55,.55),M(0xcfae86),x,.27,.4,g)));
 books(g,.6,.61,.45,4,PI/2)}
// 3 bridge
const br={c:S_BRIDGE.p.clone(),a:Math.atan2(S_BRIDGE.tg.x,S_BRIDGE.tg.z)};
{const g=grp(br.c.x,br.c.z,br.a);for(let i=0;i<15;i++){const z=-3.5+i*.5,y=.22+(1-(z/3.6)**2)*.75,sl=-(2*z/(3.6**2))*.75;const pl=add(new T.BoxGeometry(2.3,.12,.46),M(i%2?0xdcbf98:0xe6cba4),0,y,z,g);pl.rotation.x=Math.atan(sl)*-1;
  if(i%2===0)[-1.18,1.18].forEach(x=>add(new T.CylinderGeometry(.05,.05,.8,5),M(0xb89272),x,y+.4,z,g))}
 [-1.18,1.18].forEach(x=>{const pts=[];for(let i=0;i<=14;i+=2){const z=-3.5+i*.5;pts.push(new T.Vector3(x,.22+(1-(z/3.6)**2)*.75+.8,z))}const c=new T.CatmullRomCurve3(pts);add(new T.TubeGeometry(c,20,.05,5,false),M(0xb89272),0,0,0,g)});
 lantern(g,1.6,3.8,1.5);lantern(g,-1.6,-3.8,1.5)}
// 4 book hut
{const st=S_HUT,g=grp(st.nook.x,st.nook.z,st.face);
 add(new T.BoxGeometry(3.4,2.6,3),M(0xfff4e4),0,1.3,-.6,g);const rf=add(new T.ConeGeometry(1,1.8,4),M(0xe8a07e),0,3.5,-.6,g);rf.rotation.y=PI/4;rf.scale.set(2.9,1,2.6);{const sc=cap(add(new T.ConeGeometry(1,1.1,4),snowM,0,3.92,-.6,g));sc.rotation.y=PI/4;sc.scale.set(1.75,1,1.6)}
 add(new T.BoxGeometry(.9,1.7,.1),M(0xd9b98d),-.7,.85,.92,g);add(new T.CylinderGeometry(.42,.42,.1,14),G(0xffe2a0,.4),.8,1.6,.92,g).rotation.x=PI/2;
 add(new T.BoxGeometry(1.6,.08,.4),M(0xe6cba4),.8,.7,1.2,g);books(g,.15,.74,1.2,9);
 add(new T.BoxGeometry(1.2,.1,.5),M(0xe6cba4),-.7,.45,1.8,g);lantern(g,-1.9,1.2,1.7)}
// 5 clearing
{const st=S_MAPLE,g=grp(st.nook.x,st.nook.z,st.face);
 const bl=add(new T.BoxGeometry(2.6,.04,2),M(0xf7c9a8),0,.03,0,g);bl.castShadow=false;for(let i=0;i<4;i++)add(new T.BoxGeometry(.3,.045,2),M(0xfffaf2),-1.05+i*.7,.035,0,g).castShadow=false;
 books(g,-.6,.05,.3,3,.3);add(new T.CylinderGeometry(.35,.28,.4,10),M(0xd9b48c),.7,.2,-.4,g);
 for(let i=0;i<5;i++)shaft(st.nook.x+(rnd()-.5)*8,st.nook.z+(rnd()-.5)*8,2+rnd()*2);
 CAT='flower';for(let i=0;i<40;i++){const a=rnd()*6.28,r=3+rnd()*5;put(small,st.nook.x+Math.cos(a)*r,.32,st.nook.z+Math.sin(a)*r,.11,.11,.11,0,[0xf6b5b0,0xfff1b8,0xffffff,0xe4d4ee][i%4])}}
// herb garden pergola with a bench
{const st=S_LAV,a=st.face,ca=Math.cos(a),sa=Math.sin(a),W=(lx,lz)=>[st.nook.x+lx*ca+lz*sa,st.nook.z-lx*sa+lz*ca];
 const g=grp(st.nook.x,st.nook.z,a);[[-1.3,-.8],[1.3,-.8],[-1.3,.8],[1.3,.8]].forEach(([x,z])=>{add(new T.BoxGeometry(.16,2.5,.16),M(0xe6cba4),x,1.25,z,g);HERB.posts.push(W(x,z))});
 [-.8,.8].forEach(z=>add(new T.BoxGeometry(3.2,.14,.14),M(0xd9b98d),0,2.55,z,g));for(let i=0;i<6;i++)add(new T.BoxGeometry(.1,.1,2.1),M(0xe6cba4),-1.25+i*.5,2.66,0,g);
 cap(add(new T.BoxGeometry(3.1,.08,2),snowM,0,2.76,0,g));
 [[-1.1,2.75,.5,.55],[.4,2.8,-.4,.6],[1.2,2.7,.6,.45],[-.3,2.78,.7,.4]].forEach(([x,y,z,r],i)=>add(new T.IcosahedronGeometry(r,0),SM('leaf',0x8fbf8a,i+40),x,y,z,g).castShadow=false);
 add(new T.BoxGeometry(1.8,.1,.5),M(0xe6cba4),0,.5,-.35,g);add(new T.BoxGeometry(1.8,.45,.08),M(0xe6cba4),0,.85,-.58,g);[-.75,.75].forEach(x=>add(new T.BoxGeometry(.1,.5,.45),M(0xcfae86),x,.25,-.35,g));
 books(g,.25,.55,-.35,3,PI/2);lantern(g,1.9,.4,1.5);
}
// 6 glasshouse
const ghLight=new T.PointLight(0xffd59a,.5,22);ghLight.position.set(0,3.2,-48);scene.add(ghLight);
const MOODS=[{n:'맑은 생각의 서가',x:-4.05,c:0x9fd0de},{n:'잠 못 드는 밤의 서가',x:-1.35,c:0xb9a8e0},{n:'지친 마음의 서가',x:1.35,c:0xf4c27e},{n:'느린 걸음의 서가',x:4.05,c:0x9cc58f}];
const OWN={n:'주인장의 서가',c:0xf6b5b0,face:-PI/2},FEAT={},GHS={cases:[]};
{const g=grp(GH.x,GH.z,0);
 add(new T.BoxGeometry(12.4,.2,9.4),M(0xead7b8),0,.1,0,g);
 const glass=new T.MeshPhongMaterial({color:0xe6f6f1,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,shininess:60,specular:0xffffff});
 const wall=new T.Mesh(new T.BoxGeometry(12,4,9),glass);wall.position.set(0,2.2,0);g.add(wall);
 const rf=new T.Mesh(new T.ConeGeometry(1,3.2,4),glass);rf.rotation.y=PI/4;rf.scale.set(8.5,1,6.4);rf.position.set(0,5.8,0);g.add(rf);
 const fm=new T.LineBasicMaterial({color:0xfffaf2});
 [wall,rf].forEach(o=>{const l=new T.LineSegments(new T.EdgesGeometry(o.geometry),fm);l.position.copy(o.position);l.rotation.copy(o.rotation);l.scale.copy(o.scale);g.add(l)});
 const fr=M(0xfffaf2);[-6,-4,-2,2,4,6].forEach(x=>{add(new T.BoxGeometry(.1,4,.1),fr,x,2.2,4.5,g);add(new T.BoxGeometry(.1,4,.1),fr,x,2.2,-4.5,g)});
 [-4.5,-1.5,1.5,4.5].forEach(z=>{add(new T.BoxGeometry(.1,4,.1),fr,6,2.2,z,g);add(new T.BoxGeometry(.1,4,.1),fr,-6,2.2,z,g)});
 add(new T.BoxGeometry(12,.1,.1),fr,0,2.6,4.5,g);add(new T.BoxGeometry(.12,3.2,.12),fr,-1,1.8,4.5,g);add(new T.BoxGeometry(.12,3.2,.12),fr,1,1.8,4.5,g);GHS.g=g;GHS.shell=g.children.slice(1);
 const sg=new T.Mesh(new T.PlaneGeometry(3.4,.75),new T.MeshLambertMaterial({map:signTex('고요서가 북카페',512,112,52)}));sg.position.set(0,4.75,4.56);g.add(sg);
 // 간판과 이름표는 한 면짜리라, 뒤에서 보아도 비어 보이지 않게 나무판을 댄다
 const back=(m,w,h)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,.04),M(0xd9b98d));b.position.z=-.03;m.add(b)};back(sg,3.4,.75);
 MOODS.forEach((md,i)=>{const x=md.x;GHS.cases.push([x,add(new T.BoxGeometry(2.4,3.2,.6),M(0xe6cba4),x,1.8,-4,g)]);for(let r=0;r<3;r++){GHS.cases.push([null,add(new T.BoxGeometry(2.2,.06,.5),M(0xd9b98d),x,.75+r*1,-3.9,g)]);books(g,x-1.02,.78+r*1,-3.85,16)}
  const sm=new T.Mesh(new T.PlaneGeometry(2.1,.46),new T.MeshLambertMaterial({map:signTex(md.n,512,112,50)}));sm.position.set(x,3.66,-3.68);g.add(sm);back(sm,2.1,.46);
  md.strip=new T.MeshPhongMaterial({color:md.c,emissive:md.c,emissiveIntensity:.08,shininess:0,specular:0});add(new T.BoxGeometry(2.3,.07,.05),md.strip,x,3.32,-3.66,g).castShadow=false;
  md.pos=V(GH.x+x,GH.z-2.85);md.via=V(GH.x+3,GH.z-1.95);md.face=PI});
 {const o=add(new T.BoxGeometry(.6,2.4,1.9),M(0xd9b48c),-5.5,1.4,-.6,g);for(let r=0;r<2;r++){add(new T.BoxGeometry(.5,.06,1.8),M(0xc9a27a),-5.42,.95+r*.85,-.6,g);books(g,-5.3,.98+r*.85,-1.35,7,PI/2)}
  const so=new T.Mesh(new T.PlaneGeometry(1.9,.5),new T.MeshLambertMaterial({map:signTex('주인장의 서가 · 이란',600,150,52)}));so.rotation.y=PI/2;so.position.set(-5.17,2.85,-.6);g.add(so);back(so,1.9,.5);
  OWN.strip=new T.MeshPhongMaterial({color:0xf6b5b0,emissive:0xf6b5b0,emissiveIntensity:.25,shininess:0,specular:0});add(new T.BoxGeometry(.05,.07,1.8),OWN.strip,-5.18,2.55,-.6,g).castShadow=false}
 // 단비의 추천 5권: 단비와 마주 서면 둘 사이로 보이는 동쪽 벽의 긴 선반. 표지가 방 안쪽을 본다
 {const X=5.62,Z=.5,w=M(0xe6cba4),d=M(0xd9b48c);add(new T.BoxGeometry(.5,.08,4.5),w,X-.08,2.42,Z,g);[-1.7,1.7].forEach(k=>add(new T.BoxGeometry(.3,.3,.1),d,X,2.24,Z+k,g));add(new T.BoxGeometry(.06,1.95,4.5),M(0xf6ead2),X+.2,3.38,Z,g);
  FEAT.fronts=[];FEAT.hit=[];FEAT.books=[0,1,2,3,4].map(i=>{const m=new T.MeshPhongMaterial({color:0xffffff,flatShading:true,shininess:0,specular:0});const c=document.createElement('canvas');c.width=210;c.height=300;const t=new T.CanvasTexture(c);FEAT.fronts.push([c,t]);
   const b=add(new T.BoxGeometry(.76,1.08,.08),[m,m,m,m,new T.MeshBasicMaterial({map:t,color:0xf8f2e8}),m],X-.12,3.0,Z+(i-2)*.84,g);b.rotation.order='YXZ';b.rotation.y=-PI/2;b.rotation.x=-.08;FEAT.hit.push(b);
   return m});
  FEAT.cv=document.createElement('canvas');FEAT.cv.width=512;FEAT.cv.height=150;FEAT.tex=new T.CanvasTexture(FEAT.cv);
  const fs=new T.Mesh(new T.PlaneGeometry(2.3,.66),new T.MeshBasicMaterial({map:FEAT.tex,color:0xf8f2e8}));fs.position.set(X+.1,3.95,Z);fs.rotation.y=-PI/2;g.add(fs);
  // 계절 가판대: 하나를 봄·여름에는 온실 밖(차양 아래), 가을·겨울에는 온실 안에 둔다. 자리를 바꾸려면 FEAT_OUT만 고친다
  {const st=new T.Group(),aw=new T.Group(),sd=M(0xf3ead8);g.add(st);st.add(aw);
   add(new T.BoxGeometry(3.4,.09,.8),w,0,.82,0,st);add(new T.BoxGeometry(3.1,.06,.6),d,0,.34,0,st);add(new T.BoxGeometry(3.3,.08,.05),d,0,.9,.37,st);
   [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>add(new T.CylinderGeometry(.055,.055,.82,6),d,a*1.55,.41,b*.3,st));
   [-1.1,-.4,.9].forEach((x,n)=>[[0xb9d3a6,0xf4b896,0xcfe0c8][n],0xfffaf2,0xe8b0a0,0xa9c3d6].forEach((c,q)=>add(new T.BoxGeometry(.42,.07,.32),M(c),x+(q%2)*.03,.41+q*.075,.02,st)));
   [-1.58,1.58].forEach(k=>add(new T.CylinderGeometry(.03,.03,1.75,6),d,k,1.7,-.32,st));add(new T.BoxGeometry(3.2,.05,.05),d,0,2.56,-.33,st);
   add(new T.BoxGeometry(2.1,.62,.05),M(0xf6ead2),0,2.52,-.3,st);const sn=new T.Mesh(new T.PlaneGeometry(2,.575),fs.material);sn.position.set(0,2.52,-.27);st.add(sn);
   for(let q=0;q<9;q++)add(new T.BoxGeometry(.4,.04,1.05),M(q%2?0xfffaf2:0xb3cfa0),(q-4)*.4,3.02,.12,aw).rotation.x=.3;
   [-1.5,1.5].forEach(x=>{add(new T.CylinderGeometry(.11,.09,.16,8),M(0xf7c9a8),x,.95,.05,st);add(new T.IcosahedronGeometry(.17,0),M(0x9cc58f),x,1.13,.05,st)});
   FEAT.fronts.forEach(([,t],i)=>{const b=add(new T.BoxGeometry(.52,.745,.07),[sd,sd,sd,sd,new T.MeshBasicMaterial({map:t,color:0xf8f2e8}),sd],(i-2)*.58,1.22,.08,st);b.rotation.x=-.24;FEAT.hit.push(b)});
   const FEAT_OUT={spring:1,summer:1};FEAT.obs=[];FEAT.tag=new T.Object3D();
   // zone: 가판대 앞에 서는 자리(표지가 팝업으로 열리는 곳)
   FEAT.put=s=>{const o=FEAT.isOut=!!FEAT_OUT[s];st.position.set(3.55,o?.05:.2,o?5.35:3.95);st.rotation.y=o?0:PI;aw.visible=o;FEAT.tag.position.set(GH.x+3.55,.75,GH.z+(o?5.85:3.45));
    FEAT.zone=o?[GH.x+1.6,GH.x+5.5,GH.z+5.9,GH.z+7.9]:[GH.x+1.9,GH.x+5.2,GH.z+2.55,GH.z+3.6];FEAT.obs.forEach((b,i)=>b.x=(i===0)===o?GH.x+3.55:1e6)};FEAT.put('spring')}
  FEAT.mk=new T.Object3D();FEAT.mk.position.set(GH.x+X-.2,2.3,GH.z-.1)}
 [[-3.4,.6],[ -1,2.2]].forEach(([x,z])=>{add(new T.CylinderGeometry(.75,.75,.08,14),M(0xfffaf2),x,.95,z,g);add(new T.CylinderGeometry(.07,.1,.85,6),M(0xe6cba4),x,.52,z,g);add(new T.CylinderGeometry(.12,.09,.18,10),M(0xffffff,false),x+.2,1.08,z,g)});
 add(new T.BoxGeometry(3,1.1,.8),M(0xcfe0c8),3,.75,.6,g);add(new T.BoxGeometry(3.1,.08,.9),M(0xe6cba4),3,1.33,.6,g);add(new T.BoxGeometry(.5,.6,.4),M(0xf4a77e),3.9,1.67,.5,g);
 [[-5.2,3.6],[-5.2,-2.6],[5.2,-2.6],[5,-1]].forEach(([x,z])=>{add(new T.CylinderGeometry(.35,.28,.5,8),M(0xf7c9a8),x,.45,z,g);add(new T.IcosahedronGeometry(.75,0),M(0x9cc58f),x,1.3,z,g);add(new T.IcosahedronGeometry(.5,0),M(0xb3d59a),x+.3,1.9,z,g)});
 for(let i=0;i<9;i++)add(new T.SphereGeometry(.12,8,6),G(0xffe2a0,.35),-4.8+i*1.2,4.1-Math.sin(i/8*PI)*.3,-2.3,g).castShadow=false}

// ---- winter: Christmas inside the cafe (tree with lights, gifts, garland over the counter, wreath on the door)
const XM={tw:[],h:[]};
{const g=grp(GH.x,GH.z,0);XM.g=g;g.visible=false;const tx=-3.9,tz=3.4;
 add(new T.CylinderGeometry(.12,.15,.45,8),M(0x8a6248),tx,.42,tz,g);add(new T.CylinderGeometry(.42,.36,.36,10),M(0xc0524a),tx,.38,tz,g);
 [[.95,1.1,.95],[.75,1,1.6],[.52,.85,2.2]].forEach(([r,h,y])=>add(new T.ConeGeometry(r,h,9),M(0x3f7d5a),tx,y,tz,g));
 add(new T.OctahedronGeometry(.17,0),G(0xffd77a,.9),tx,2.72,tz,g).castShadow=false;
 const bulbs=[0xff8a7a,0xffd77a,0x9fd4ff,0xffb3d1,0xb8f0a8].map(c=>{const m=new T.MeshBasicMaterial({color:c});XM.tw.push(m);XM.h.push(new T.Color(c).getHSL({}).h);return m});
 for(let i=0;i<26;i++){const u=i/26,y=.75+u*1.8,r=.9*(1-u*.82)+.05,a=i*2.4;const b=add(new T.SphereGeometry(.05,6,4),bulbs[i%5],tx+Math.cos(a)*r,y,tz+Math.sin(a)*r,g);b.castShadow=false}
 [[0xd9534f,.6,.32,-.75,.45],[0xf2c14e,.4,.4,.5,.6],[0x6fa8dc,.45,.28,.05,.95],[0xe8e2d0,.3,.3,-.3,-.75]].forEach(([c,w,h,dx,dz])=>{add(new T.BoxGeometry(w,h,w),M(c),tx+dx,.2+h/2,tz+dz,g);add(new T.BoxGeometry(w+.02,h+.02,.06),M(0xfffaf2),tx+dx,.2+h/2,tz+dz,g)});
 {const wz=4.64,wy=3.35,wr=.44;const ga=new T.Mesh(new T.TorusGeometry(wr,.1,6,20),M(0x2f6b4a));ga.position.set(0,wy,wz);g.add(ga);
  for(let i=0;i<22;i++){const a=i/22*PI*2,rr=wr+(i%2?.07:-.06);const n=add(new T.IcosahedronGeometry(.1,0),M(i%3?0x3f7d5a:0x5a9a6c),Math.cos(a)*rr,wy+Math.sin(a)*rr,wz+.03,g);n.rotation.set(i,i*2,0);n.castShadow=false}
  const orn=[0xd9534f,0xf2c14e,0xe8e2d0,0xc0524a,0x6fa8dc];
  for(let i=0;i<12;i++){const a=i/12*PI*2+.2,rr=wr+(i%2?.09:-.04);add(new T.SphereGeometry(i%3?.045:.065,10,8),new T.MeshPhongMaterial({color:orn[i%5],shininess:90,specular:0xffffff}),Math.cos(a)*rr,wy+Math.sin(a)*rr,wz+.11,g).castShadow=false}
  for(let i=0;i<8;i++){const a=i/8*PI*2+.6;[[0,0],[.03,.02],[-.02,.03]].forEach(([dx,dy])=>add(new T.SphereGeometry(.022,6,4),M(0xb3262b,false),Math.cos(a)*(wr+.02)+dx,wy+Math.sin(a)*(wr+.02)+dy,wz+.12,g).castShadow=false)}
  for(let i=0;i<16;i++){const a=i/16*PI*2;const bl=add(new T.SphereGeometry(.03,6,4),bulbs[i%5],Math.cos(a)*(wr+.13),wy+Math.sin(a)*(wr+.13),wz+.08,g);bl.castShadow=false}
  for(let i=0;i<3;i++){const pc=add(new T.ConeGeometry(.045,.11,6),M(0x8a6248),-.18+i*.18,wy+wr-.02,wz+.12,g);pc.rotation.x=PI;pc.castShadow=false}
  const rb=M(0xd9534f,false);add(new T.BoxGeometry(.13,.12,.07),rb,0,wy-wr-.02,wz+.14,g);
  [-1,1].forEach(k=>{const l=add(new T.ConeGeometry(.1,.24,4),rb,k*.15,wy-wr-.02,wz+.13,g);l.rotation.z=k*PI/2;l.scale.z=.35;
   const t=add(new T.BoxGeometry(.07,.36,.02),rb,k*.08,wy-wr-.24,wz+.13,g);t.rotation.z=k*.25});
  add(new T.OctahedronGeometry(.07,0),G(0xffd77a,.9),0,wy+wr+.1,wz+.1,g).castShadow=false}
 for(let i=0;i<14;i++){const x=1.6+i*.21,y=1.27-Math.sin(i/13*PI)*.18;const b=add(new T.SphereGeometry(.045,6,4),bulbs[(i+2)%5],x,y,1.03,g);b.castShadow=false}
 const lt=new T.PointLight(0xffc98a,.7,5,2);lt.position.set(tx,1.8,tz);g.add(lt)}
OWN.pos=V(GH.x-4.55,GH.z-.6);OWN.via=V(GH.x-2.2,GH.z-1.1);
const ownLight=new T.PointLight(0xffc9b8,.9,6,2);ownLight.position.set(GH.x-4.6,2.4,GH.z-.6);scene.add(ownLight);
const ownMk=new T.Group();ownMk.position.set(GH.x-5.1,3.5,GH.z-.6);scene.add(ownMk);{const mm=G(0xf6b5b0,.6);[-1,1].forEach(k=>{const p=new T.Mesh(new T.BoxGeometry(.34,.44,.03),mm);p.position.x=k*.17;p.rotation.y=-k*.4;ownMk.add(p)})}
const OWN_COVER='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAHaAUADASIAAhEBAxEB/8QAHAABAAIDAQEBAAAAAAAAAAAAAAMGAgUHBAEI/8QAOxABAAICAgAEAwYDBgQHAAAAAAECAwQFEQYSITEHE0EUNFFhc7EicZEIFjKBobIVIzZ1JDNCUmJywf/EABgBAQEBAQEAAAAAAAAAAAAAAAABAgME/8QALhEBAAICAQIDBgUFAAAAAAAAAAECAxExEiEEQVETImGBsfAzcZGh4RQjMsHR/9oADAMBAAIRAxEAPwD9lgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+WnqO4jsH0Vnw3404nmeVz8PNc+jyuva1cmps1iLT5feazEzFo+vpPsszFL1vG6ztq1LVnUwDn3wq5LkNvxD4s0tvd2NjBqb/l165bzb5cTa/pEz69ekei3+JOZwcDxduS2sGzmwY7RGT5GPz2pEz15uvfrvr2/FjHmrfH18R/xq+Ka36GyFZw+M9LNijJi4nxBalvWJjic3r/o1/HfEPU3/ABpj8M4uH5PFlvE+bJnxxjmnVfN3NJ9Yjr6z17+xPiMUa78rGG877cLsOe/G/leS4fieL3OL3s+pm+3RSZx26i1ZrPpaPaY9Pq6DjnukTPvMLXLFr2p6a/dm2OYrFvV9AdWAAAAAAAAAAAAAAAAAAAAAAAAAAAABhsZceDBfNmvWmPHWbXtM9RWIjuZlmoHxA29zxLyEeB+CyzWb9W5barHddfF/7P8A7W/D8P5y5Zcns678/JvHTrtryVv4T0jxN8Sec8XzasYsVrVwU7/i/jjqs9fh5K/1n8nY1L5Pwz/d/T0eT8Ka3W1xmL5d9eJ++4Pe9Lfjfvu1Z/H+bZ+B/FvHeLdHPs6GPNinBl+XkxZoiLVnruJ9PpP/AOPP4WPY/wBu/wDlPf8AN2zz7T368R2/JVPhB/1f43/7jH+7ItfjvxHfwxws8rHH23cNLxXLFc0Umnc9RPrE9+sqB8PuIy8r4t8ZVpzXKcbFOQnv7FkpTz92v/i81Z9vp117tp4y8D7Oj4E5fS4TY5Pltjcz4s+Sm1mjJeZrP8U19I9Zjr+fUOOK+Svh56I9e/znydclaTmjqn0+kLFxnjDPvcfr7mLwnz9sefHGSlqUwzWazHcTEzkj6fkrfBanKz8Xt7xJseHeUw6e5grgw2vXH3jt5aVm1+rz1H8M+3fvDYeD+W8Scd4Y43Q2PBXJWya2vTDNq5sMRaKx1E9Wt3HpHtL1cxz/AIwyaF8fEeDdrFuWmIpk2NjDOOvr6zMRb19G5mL1ra0z278ef6MxE1mYrEd+3P8ALSf2iJiPDfGT+HIV/wBst5teO6Yr62LU8N+INrz5KVyXnRvjrjrM9Tb1juevw/1V34957bHGcLxlcOW27l26ZPl0x2tX26683XXvPXTqdImKRE+/S1i1s+TpnXCWmtcVOqN8soAe95AAAAAAAAAAAAAAAAAAAAAAAAAAAAHk5bV2NzU+Rrchm0bTaPNlw1rN/L9YjzRMR3+PSLguH0OF0vsuhh8lZtN73tabXyXn3te0+trT+MtgM9Mb6vNeqdaGm4jw5x/E83yPKaNbYr8h5Jz4o/weesz/ABRH0me/VuWGfJTDhvlyTMUpWbWnqZ6iP5E1rMxM+RFpjtHm5t8H/wDq/wAb/wDcY/3ZHTHL/gnmpt+IPGG9g81tfPvRfHeazEWiZvMe/wCUx/V1B5vBfgx8/rLv4r8Wfl9Hk5jkNTieM2OR3skY9bXpN8luu/SPw/P6KFN/FXxC4K2XWrqcFxWe3m1sl/PfatET6XiazEV9lo+InDbHP+DeR4vUtEbGXHE4omeotasxaIn+fXSt/D/xpxGlwGrwniDNXheS0MUYMmHcj5UWivpFqzPpPcdJntvJFLzqsx+s+m1xRqnVWN23+jPB4o5fwxy/HcF4vwa2TX2esWryeva3ltaOo6yVt6xPrHc9/VduX3qcdoX2r0tk6tWlaV97XtaK1j8u5mPVy7x5sx8Q+Z4vhfDVL7WrqbHztvfikxhxx6R1Fp95679vf0dX2NfDs61tbYxUy4r18tqXjuJj8zw9rWm9azuI4n750ZaxHTMxqZ5hUsni7Yyc5q8ZiwY8OSM1MW5S3dppeclazEW9ImOrdxP9evZuvEHK7HHdVwU1cuXJiyThxXvaL5Mlazbyx1WY9o/JruU8N5J5rjdnjsevi1da1PNjifLP/mxe1vz9v5zMthznF2z7ert6uno5clcv/iYzUjvLj8loiIt1PUxMxP8AKJhqPaxE7Zn2e401N/EvIU1d6K61cmxj2/s+Gax/BNprXy1iZmIvPmnrruPT17hPw/iPY2+W1dbZxVpXNrXma48drTXLXL5Ji3Xfl69YmJ9In6ymnhMtuA5TSwYNfWzbOS+XDFrRlpS81jyz15YiIiYj0iJ66eniuPth5Kmzbj9fUjHq/Ir8rP3EfxeaYivliPf177IjJuO5M01PZuQHqcAAAAAAAAAAAAAAAAAAAAAAAAAAAAHylK078lYr3Pc9R13L6Pl7VpWbWmIrEdzM/QH1BtaeptREbOthzxHt8zHFuv6pqWresWrMTWY7iY+r6kxEnDDFix4scY8VK0pHtWsdRH+UMwUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEO/9xz/AKdv2lMh3/uOf9O37Sk8LHJofccH6df2hMh0PuOD9Ov7QmI4J5AFQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQ7/3HP+nb9pTId/7jn/Tt+0pPCxyaH3HB+nX9oTIdD7jg/Tr+0JiOCeQBUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEO/8Acc/6dv2lMh3/ALjn/Tt+0pPCxyaH3HB+nX9oTIdD7jg/Tr+0JiOCeQBUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEO/wDcc/6dv2lMh3/uOf8ATt+0pPCxyaH3HB+nX9oTIdD7jg/Tr+0JiOCeQBUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEO/9xz/AKdv2lMh3/uOf9O37Sk8LHJofccH6df2hMh0PuOD9Ov7QmI4J5AFQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQ7/3HP+nb9pTMM+OMuG+OZmIvWa9x+cJPCxyw0PuOD9Ov7QmYYMcYsNMcT3FKxXv+UMyOEkAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAV/a5Xf2vEWxw/Gzr4Melhpl3NrPWb+Wb9+Sla9x69VmZmZ6j09GbWivLVazZYBrbZeYxYsFaYdPctNbfMyRknDHff8PVere8fmqfLeJeR3/D3J7ODD9ijT5bX1cWxgzzaM3WbHXJ1PUenrNfrE+rnfNWkd2q4ptPZfh4t/NyNclI0NfVzU9fmTlzzSaz9Pas9/wCin7nibkeU8Dc9yeLDGlXWzTi1NjBmm3zorasTeszEenfcfmt81ac/eimObcL6Me5+X3Ex317yrHhXkvEPOcLpcnOTjMFM15nJWMN5ma1vNZiP4vSZiPf1ateImIZiu42tIqvH8xjweNOf1N/kaYsVZ1K62LLliIi16T3FYn8Z6Z8bzufc8db/ABuLNjnjtfBFI81epvsxPd60t9YrWa+aPpMsRmr++mpxT+21nFS8O85jr4j53jt3dyWyRycYtXFNbW8tZw456jqPSO/N7ra3S8XjcM3pNZ1IA2yAAAAAAAAAAAAAAAAAAAAAAAAAAT7KNXW4m/xB56Oatiit8WrlwYtnJ5cWSIpaJtFZ9LTE+n16/wA15RbGtr7Hl+0YMWXy+3npFuv6ueTH16+DdL9O/ipXg/ByO3wu/p8dk+x8fl5HZ+RtVt3NcE3nqMNfp9ere0e8RL0ePOO0+P8AAFON1MFceri2dTHXH7x19op33+Pfr3P17XGtYrWK1iIiI6iI+jx8zxmry2pXU3IvOKMuPL1S3l7mlotHf5dxHo5zg1jmsc603GX34ny3trdrg/PhycToYcPG8ZlnzbNsHpkzd/4q16/w9xHU29+vb8Y0Pi7jtziPB/McfhnDbhaatZ1I9fmYJ+ZHeP8AOkR7T7x7fgvrx81xuty/G5eP2/mfIy9eeKW8szETE9d/5LkwxNZ1zpKZZiY3w9VY7pEfkqHDcXp6+1ueGNLlebwV08VcvUZaREVy2vMeW3l7j1i38lx66jqGr2uB0Njk78l3s4NrJiriyZMGxfH561mZrExE9T13P9WslJtqYSltbiWr43hNn+8PP7GeuXDg2q62PXzxes5LRSkxaYn1mP5+/wBUPiPBoRrYfCvGcVXPs0xRtYccZPlVwRW/pkm/vEzbv27mfXv6rBx/Ga+lnyZ6ZdrLkyVis2z7F8nUR3MREWnqPefZHyfDa29uYd6Muxq7mGk4659e/lv5Jnuaz3ExMd+vUxPr7MTi9zUR9zLUZPe3LW+CJ1smXms+P7TTbychadzBm8v/ACckY6R5azX0mvlisxP17WR4eG4rU4rBkxatbzbLknLmyZLza+W8+9rTPvPpH9HudcdZrXUsXmJtuABtgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwv46bPxC0ed5ne4fY5rX43Bw2TJgy6t4rqY8VdfYnPOT6xn+Z8j5cx69e3/qaH46c14w47xZi/wCHeJZ4zDbwzfNr4snMfZKbOaceTHMfxzFfmVvfHevXrM19ZiPV+kb1ras1tETEx1MTHfbG+LHfrzUrbr27iJTTW3NPHWHx3Ph7h9ng9jfz59Tjb5OQyambHT7RknDMV8mOYtN7Rk6v13EdRMRMzaGq+GHIfEnP8VeSw+IsOWvDfL2fJNrZ/LE1vjinUWxVpHvPl8sx3XzTbzTEOxhpNgCoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAxy5KYqTfJetKx72tPUQp9s/iSvH8hy1uZx4YxZdi2vrZdOlq3x0tbyRFomLT3WI9Yn6tL/AGn6Xy/BTmMeOlb2vsaNYrbvq3e5hjqevXqfr+TnfJeE9z4ech4e5/nMnHcdxWTxXh2c+px05baPG441cmPzza/rHntaPNPUVjqHevgq56Rbr1PeIj17R8Xj8RaerXfUR665dgnN4gpXjd2ecxZ659jDGbWx6lK1rS0x5/WZm0dRP81wh+OfFGTR5XnsPJ5Nnh44fkvE3O5tTa5emWdPLj+TgrW8eSYtMeaJ8sx6dx9X6M+AOfa2Pg54Ztu02656aUYrTtWmcmSKWmsX7mInq0RFo7jvqY7ay+A/pscX6pnfr8/j8E8Lk3ea/wC9/fK9APM9oAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADnX9pHc3tD4O8ts8dsbWvsxn060vrZPl5P4trFWYrb6TMTMd/m57rf334LnfDmHnd/mdHhOS8UY8etpcpyldrY+R9kyzkrmyRPVqWvFZrSZnrp3vmOM4/mOPvx/KaWDd1L2ra2HNSLUma2i1ZmJ/C1YmPziHk8TeGfD/ibUxaniHhtHlMGLJ8zHj2sMZK1t1MdxE/XqZh7MPia0p0THr9I4efJhm1uqJcp+PWztZvFfgTjOFybufW2J34y6vG8rXR+Z5MeKa/83/DHl7mevq6t4LpnxeFOMx7OPZx5q61IvXZ3I2ssT16xbNHpkn/5fVp7/DH4e34/Fx9/BfAzqYst82PDOlTyVvaKxa0R17zFaxM/lCzcVx+lxXHa/G8bqYdTT1scY8ODDSK0x1j2rER7Qxly0tjrSvl/PxXHjtF5tPm9IDzO4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//Z';
const OWN_BOOKS=[{book:'사랑에 관한 6가지 단상',cover:OWN_COVER,say:'이 카페를 연 주인장, 이란 작가님의 단편소설 6편이 담긴 소설집이에요. 「아버지, 그리고」 「화장」 「꽃」 「회전목마」 「1+1」 「너에게」. 영혼을 구원하는 것이 꼭 밝고 화사한 것만은 아니라고 작가님은 말해요. 이란 작가님은 2000년 『시대문학』 가을호에 소설 「옥탑방」으로 본명 장성희로 등단하셨어요.',q:'사랑을 하는 사람은 무너지지 않는다. 자신을 지탱하는 무언가가 스스로를 지탱하기 때문이다.',author:'이란',work:'너에게',coll:'사랑에 관한 6가지 단상',pub:'퍼플',year:'2023'}];
// face-out copy of the owner's book on the upper shelf, cover facing the room
{const tl=new T.TextureLoader(),fm=new T.MeshBasicMaterial({color:0xf2ece2});const ob0=OWN_BOOKS[0],useCard=()=>{const c=document.createElement('canvas');c.width=300;c.height=430;const o={book:ob0.book,author:ob0.author,mood:4,c:OWN.c,season};drawTitleCard(c,o);const t=new T.CanvasTexture(c);fm.map=t;fm.needsUpdate=true;cardFonts(o).then(()=>{drawTitleCard(c,o);t.needsUpdate=true})};const ct=tl.load(OWN_COVER,undefined,undefined,useCard);if('colorSpace' in ct&&T.SRGBColorSpace)ct.colorSpace=T.SRGBColorSpace;fm.map=ct;const pg=M(0xc98f6b,false);const ob=new T.Mesh(new T.BoxGeometry(.05,.6,.41),[fm,pg,pg,pg,pg,pg]);ob.position.set(GH.x-5.19,2.14,GH.z-.2);ob.rotation.z=.1;ob.castShadow=true;scene.add(ob);OWN.cover=ob}
// station markers (floating books)
const markers=ST.map(st=>{const g=new T.Group();const y=st.gh?7.2:3.2;g.position.set(st.trig.x,y,st.trig.z);scene.add(g);
 const mm=G(0xfff1c4,.45);[-1,1].forEach(k=>{const p=new T.Mesh(new T.BoxGeometry(.38,.5,.03),mm);p.position.x=k*.19;p.rotation.y=-k*.4;g.add(p)});return {g,mm}});
