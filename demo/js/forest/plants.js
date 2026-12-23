// 나무, 구역별 식물, 덤불, 낙엽, 햇살
// trees
const leafG=[0x9cc58f,0xb3d59a,0xa6c98a,0x8fbf8a,0xc2dca2],pineG=[0x7fae86,0x6fa07c,0x8dbb8f],acc=[0xf4b183,0xf8d27a,0xf3b0aa,0xf6c1bb];
const avP=CUT[0].getSpacedPoints(40); // 큰길에서 온실이 잘 보이게 넓게 비운다
const clear=(x,z)=>{if(dmin(avP,x,z)<6.5||dmin(pP,x,z)<3.4||dmin(cP,x,z)<2.6||dmin(sP,x,z)<3||Math.hypot(x-POND.x,z-POND.z)<POND.r+2.5)return false;for(const st of ST){const r=st===S_MAPLE?10:st===S_GLASS?0:6;if(r&&Math.hypot(x-st.nook.x,z-st.nook.z)<r)return false;
  if(Math.hypot(x-st.trig.x+st.tg.x*8,z-st.trig.z+st.tg.z*8)<4.4)return false} // 도착해서 보는 자리(카메라)를 나무가 가리지 않게
 if(Math.abs(x-GH.x)<11&&z<-38&&z>-60)return false;if(Math.abs(x-pP[0].x)<8&&z>pP[0].z-4)return false;return true};
const tree=(x,z,k)=>{const r=rnd(),sc=.8+rnd()*.6,ry=rnd()*6;
 if(r<.38){const h=7+rnd()*5;CAT='trunk';put(trunks,x,0,z,.35*sc,h*.35,.35*sc,ry,0xa98262);const c=pineG[Math.floor(rnd()*3)];CAT='pine';
  put(cones,x,h*.22,z,2.4*sc,h*.45,2.4*sc,ry,c);put(cones,x,h*.45,z,1.9*sc,h*.38,1.9*sc,ry+.4,c);put(cones,x,h*.66,z,1.3*sc,h*.34,1.3*sc,ry+.8,c)}
 else if(r<.85){const h=4+rnd()*3;CAT='trunk';put(trunks,x,0,z,.4*sc,h,.4*sc,ry,0xa98262);const isA=rnd()<.14,c=isA?acc[Math.floor(rnd()*4)]:leafG[Math.floor(rnd()*5)];CAT=isA?'accent':'leaf';
  put(blobs,x,h+1.4*sc,z,2.4*sc,2.1*sc,2.4*sc,ry,c);put(blobs,x+1.3*sc,h+.6*sc,z+.4,1.6*sc,1.4*sc,1.6*sc,ry+1,c);put(blobs,x-1.1*sc,h+2.4*sc,z-.3,1.5*sc,1.4*sc,1.5*sc,ry+2,c)}
 else{const h=6+rnd()*3;CAT='trunk';put(trunks,x,0,z,.22*sc,h,.22*sc,ry,0xf1ece2);CAT='birch';put(blobs,x,h+.6,z,1.4*sc,1.8*sc,1.4*sc,ry,0xc9e3a5);put(blobs,x+.6,h-.6,z,1.1*sc,1.2*sc,1.1*sc,ry,0xd3e8b2)}};
// zone plants: bamboo culms and leaves, birch trunks (soft glow at night), reeds and a flower bed
const gCulm=new T.CylinderGeometry(.08,.11,1,5);gCulm.translate(0,.5,0);
const gBLeaf=new T.IcosahedronGeometry(1,0);
const culms=IM(gCulm,LOWZ?460:800),bleaf=IM(gBLeaf,LOWZ?920:2400),birchT=IM(gTrunk,200),reeds=IM(new T.ConeGeometry(1,1,3),LOWZ?260:520,false),fbed=IM(new T.IcosahedronGeometry(1,0),LOWZ?420:900,false);
birchT.material.emissive=new T.Color(0xdfe6f4);birchT.material.emissiveIntensity=0;
const ZCLUMP=[];
const bamboo=(x,z)=>{const n=(LOWZ?3:4)+Math.floor(rnd()*3);for(let k=0;k<n&&culms.count<culms.instanceMatrix.count;k++){const a=rnd()*6.28,rr=rnd()*.7,cx=x+Math.cos(a)*rr,cz=z+Math.sin(a)*rr,h=7.5+rnd()*4,lean=(rnd()-.5)*.12,ry=rnd()*6;
  CAT='bamboo';put(culms,cx,0,cz,1,h,1,ry,0x8fbf6a,lean);
  const L=LOWZ?2:3;for(let j=0;j<L&&bleaf.count<bleaf.instanceMatrix.count;j++){const y=h*(.62+j*.14),b=rnd()*6.28,o=.5+rnd()*.5;CAT='bleaf';put(bleaf,cx+Math.cos(b)*o+lean*y*.3,y,cz+Math.sin(b)*o,.55+rnd()*.3,.28,1.2+rnd()*.5,b,0x6fa85a)}}
 ZCLUMP.push([x,z,.75])};
const willow=(x,z)=>{const sc=.9+rnd()*.4,h=4.2+rnd()*1.6,ry=rnd()*6;CAT='trunk';put(trunks,x,0,z,.42*sc,h,.42*sc,ry,0x9a7a5c);CAT='willow';
 put(blobs,x,h+.9*sc,z,2*sc,1.2*sc,2*sc,ry,0x9cc86a);
 for(let k=0;k<7;k++){const a=k/7*6.28+rnd()*.5,r=1.6*sc;put(cones,x+Math.cos(a)*r,h+1.1*sc,z+Math.sin(a)*r,.55*sc,(2.8+rnd()*1.6)*sc,.55*sc,a,0x9cc86a,PI)}};
const birchTree=(x,z)=>{const sc=.8+rnd()*.5,h=7+rnd()*3.5,ry=rnd()*6;if(birchT.count>=birchT.instanceMatrix.count){tree(x,z);return}CAT='trunk';put(birchT,x,0,z,.2*sc,h,.2*sc,ry,0xf3efe6);CAT='birch';
 put(blobs,x,h+.4,z,1.3*sc,2*sc,1.3*sc,ry,0xc9e3a5);put(blobs,x+.5,h-.9,z+.2,1*sc,1.3*sc,1*sc,ry,0xd3e8b2);put(blobs,x-.4,h-1.8,z-.2,.8*sc,1*sc,.8*sc,ry,0xc9e3a5)};
const maple=(x,z)=>{const r=rnd(),sc=.85+rnd()*.5,ry=rnd()*6,h=3.6+rnd()*2.4;CAT='trunk';put(trunks,x,0,z,.38*sc,h,.38*sc,ry,0x8e6a52);CAT='maple';
 put(blobs,x,h+1.2*sc,z,2.6*sc,1.8*sc,2.6*sc,ry,0x9cc58f);put(blobs,x+1.4*sc,h+.5*sc,z+.3,1.6*sc,1.2*sc,1.6*sc,ry+1,0x9cc58f);put(blobs,x-1.2*sc,h+2*sc,z-.4,1.5*sc,1.2*sc,1.5*sc,ry+2,0x9cc58f);if(r<.3)put(blobs,x+.2,h+2.6*sc,z+.9,1.2*sc,1*sc,1.2*sc,ry+3,0x9cc58f)};
const pine=(x,z)=>{const sc=.8+rnd()*.6,ry=rnd()*6,h=8+rnd()*5;CAT='trunk';put(trunks,x,0,z,.35*sc,h*.35,.35*sc,ry,0xa98262);const c=pineG[Math.floor(rnd()*3)];CAT='pine';
 put(cones,x,h*.22,z,2.4*sc,h*.45,2.4*sc,ry,c);put(cones,x,h*.45,z,1.9*sc,h*.38,1.9*sc,ry+.4,c);put(cones,x,h*.66,z,1.3*sc,h*.34,1.3*sc,ry+.8,c)};
const blossom=(x,z)=>{const sc=.8+rnd()*.5,ry=rnd()*6,h=3.4+rnd()*2;CAT='trunk';put(trunks,x,0,z,.36*sc,h,.36*sc,ry,0x9a7462);CAT='accent';const c=acc[Math.floor(rnd()*4)];
 put(blobs,x,h+1.1*sc,z,2.2*sc,1.6*sc,2.2*sc,ry,c);put(blobs,x+1.2*sc,h+.5*sc,z+.4,1.4*sc,1.1*sc,1.4*sc,ry+1,c);put(blobs,x-1*sc,h+1.8*sc,z-.3,1.3*sc,1.1*sc,1.3*sc,ry+2,c)};
const ZT=[(x,z)=>rnd()<.55?blossom(x,z):tree(x,z),(x,z)=>rnd()<.6?blossom(x,z):tree(x,z),bamboo,(x,z)=>(dmin(sP,x,z)<14||Math.hypot(x-POND.x,z-POND.z)<18)&&rnd()<.8?willow(x,z):tree(x,z),(x,z)=>rnd()<.85?birchTree(x,z):tree(x,z),(x,z)=>rnd()<.8?maple(x,z):tree(x,z),(x,z)=>rnd()<.8?pine(x,z):tree(x,z)];
const ZCAP=[46,30,LOWZ?42:70,60,LOWZ?100:125,LOWZ?85:100,58],zN=[0,0,0,0,0,0,0];
// 가운데 큰길 양옆으로 꽃나무를 줄지어 심는다
for(let u=.12;u<.86;u+=.115)[-1,1].forEach(k=>{const p=CUT[0].getPointAt(u);const x=p.x+k*4.6,z=p.z;if(dmin(pP,x,z)>3&&CUT.slice(1).every(c=>dmin(c.getSpacedPoints(30),x,z)>2.4))blossom(x,z)});
// 숲 가장자리: 멀리 빈 들판이 보이지 않게 키 큰 나무로 두른다
for(let i=0;i<84;i++){const a=i/84*6.283,m=3+rnd()*8,x=WOX+Math.cos(a)*(WA+m),z=WC+Math.sin(a)*(WB+m);if(clear(x,z)&&!(z>14&&Math.abs(x)<9))(i%3?pine:tree)(x,z)}
// 연못가 버드나무
[[33.5,-15],[25,-9.6],[13.4,-20]].forEach(([x,z])=>willow(x,z));
let placed=0;for(let i=0;i<7000&&placed<540;i++){const x=WOX+(rnd()-.5)*2*(WA+7),z=WC+(rnd()-.5)*2*(WB+7);if(inW(x,z,7)>1)continue;if(!clear(x,z))continue;const zi=zoneAt(x,z);if(zN[zi]>=ZCAP[zi])continue;
 ZT[zi](x,z);zN[zi]++;placed++}
// bamboo walls on both sides of the trail through the grove
for(let u=S_BAMBOO.t-.075;u<S_BAMBOO.t+.06;u+=.003)[-1,1].forEach(k=>{const p=path.getPointAt(u),t=path.getTangentAt(u),o=k*(3.7+rnd()*2.6),x=p.x-t.z*o+(rnd()-.5)*.6,z=p.z+t.x*o;if(clear(x,z))bamboo(x,z)});
// herb garden: lavender rows behind a wooden pergola, low clipped hedges lining the path
const lav=IM(new T.ConeGeometry(1,1,4),LOWZ?280:560,false),mound=IM(new T.IcosahedronGeometry(1,0),LOWZ?90:160,false),hedge=IM(new T.BoxGeometry(1,1,1),70);
const HERB={posts:[]};
{const st=S_LAV,a=st.face,ca=Math.cos(a),sa=Math.sin(a),W=(lx,lz)=>[st.nook.x+lx*ca+lz*sa,st.nook.z-lx*sa+lz*ca];
 const plant=(x,z)=>{if(mound.count>=mound.instanceMatrix.count||dmin(pP,x,z)<2.3||dmin(cP,x,z)<1.2)return;const s=.32+rnd()*.12;CAT='mound';put(mound,x,.18,z,s,s*.7,s,rnd()*6,0x7f9f7a);
  CAT='lav';for(let k=0;k<4&&lav.count<lav.instanceMatrix.count;k++){const b=rnd()*6.28,o=rnd()*s*.6;put(lav,x+Math.cos(b)*o,.38+rnd()*.12,z+Math.sin(b)*o,.075,.5+rnd()*.18,.075,0,0x9b7fd4,(rnd()-.5)*.35)}};
 const step=LOWZ?.95:.7;for(let r=0;r<5;r++)for(let c=-6;c<=6;c+=step){const [x,z]=W(c+(r%2)*step/2,-2.2-r*.85);plant(x,z)}
 for(let c=-6;c<=6;c+=step*1.4)[3.2,4].forEach(zz=>{const [x,z]=W(c,zz);if(Math.abs(c)>2.2)plant(x,z)});
 CAT='hedge';for(let u=S_LAV.t-.045;u<S_LAV.t+.045;u+=.0031)[-1,1].forEach(k=>{if(hedge.count>=hedge.instanceMatrix.count)return;const p=path.getPointAt(u),t=path.getTangentAt(u),o=k*2.35,x=p.x-t.z*o,z=p.z+t.x*o;
  if(Math.hypot(x-st.trig.x,z-st.trig.z)<2.2)return;put(hedge,x,.28,z,.55,.56,1.05,Math.atan2(t.x,t.z),0x5f8f4f)})}
// reeds along the stream banks, a flower bed lining the entrance path
CAT='reed';for(let i=0;i<4000&&reeds.count<reeds.instanceMatrix.count;i++){const k=Math.floor(rnd()*240),p=sP[k],t=stream.getTangentAt(k/240),o=(rnd()<.5?-1:1)*(1.9+rnd()*1.8),x=p.x-t.z*o,z=p.z+t.x*o;if(inW(x,z,4)>1||Math.hypot(x-POND.x,z-POND.z)<POND.r+.4||dmin(pP,x,z)<2.4)continue;
 put(reeds,x,.6,z,.06,1.3+rnd()*.9,.06,rnd()*6,0x8fb86a,(rnd()-.5)*.3)}
CAT='fbed';for(let i=0;i<5000&&fbed.count<fbed.instanceMatrix.count;i++){const cu=rnd()<.6?CUT[0]:path,u=rnd()*(cu===path?.06:.62),p=cu.getPointAt(u),t=cu.getTangentAt(u),o=(rnd()<.5?-1:1)*(2.1+rnd()*2),x=p.x-t.z*o,z=p.z+t.x*o;
 if(Math.hypot(x-S_GATE.nook.x,z-S_GATE.nook.z)<1.6||dmin(pP,x,z)<1.9||dmin(cP,x,z)<1.5)continue;const s=.18+rnd()*.14;put(fbed,x,.22+rnd()*.12,z,s,s*.8,s,rnd()*6,0xf07fb4)}
// undergrowth (온실 안과 문 앞에는 풀과 덤불이 자라지 않는다)
const inHouse=(x,z)=>(Math.abs(x-GH.x)<7.4&&Math.abs(z-GH.z)<5.9)||(Math.abs(x-GH.x)<2.8&&z>GH.z&&z<GH.z+10);
for(let i=0;i<(LOWZ?2100:2700);i++){const x=WOX+(rnd()-.5)*158,z=WC+(rnd()-.5)*104;if(inW(x,z)>1.03||inHouse(x,z)||Math.hypot(x-POND.x,z-POND.z)<POND.r+1.4)continue;const dp=Math.min(dmin(pP,x,z),dmin(cP,x,z)+.3);if(dp<1.7||dmin(cP,x,z)<1.7||dmin(sP,x,z)<2)continue;let r=rnd();if(r>=.35&&r<.55&&i%3&&zoneAt(x,z)===2)r=.6;
 if(r<.35){CAT='grass';put(grass,x,.25,z,.14,.5,.14,rnd()*6,0x8fb77c)}
 else if(r<.55&&dp<9){CAT='flower';put(small,x,.32,z,.1,.1,.1,0,[0xf6b5b0,0xfff1b8,0xffffff,0xe4d4ee,0xf4a77e][i%5])}
 else if(r<.68){CAT='bush';put(blobs,x,.4,z,.7+rnd()*.5,.5+rnd()*.3,.7+rnd()*.5,rnd()*6,leafG[i%5])}
 else if(r<.74){CAT='rock';put(rocks,x,.15,z,.3+rnd()*.4,.25+rnd()*.2,.3+rnd()*.4,rnd()*6,0xd6d0c2)}
 else if(r<.78&&dp<8){CAT='mush';put(small,x,.22,z,.16,.12,.16,0,0xf2e8da);put(small,x,.32,z,.2,.1,.2,0,rnd()<.5?0xe8907a:0xd9b48c)}}
CAT='rock';sP.forEach((p,i)=>{if(i%3)return;const t=stream.getTangentAt(i/240);[-1,1].forEach(k=>{if(rnd()<.6)put(rocks,p.x-t.z*k*2.1,.15,p.z+t.x*k*2.1,.35+rnd()*.35,.25+rnd()*.2,.35+rnd()*.3,rnd()*6,0xcfc8b8)})});

for(let i=0;i<26;i++){const a=i/26*6.283,k=POND.r+.55+rnd()*.5,x=POND.x+Math.cos(a)*k*1.12,z=POND.z+Math.sin(a)*k;if(dmin(sP,x,z)<2.4)continue;put(rocks,x,.15,z,.4+rnd()*.4,.28+rnd()*.2,.4+rnd()*.35,rnd()*6,0xcfc8b8)}
// leaf litter carpet (autumn) and lily pads on the stream (spring to autumn), from the National Arboretum photos
let s2=77;const rnd2=()=>(s2=s2*16807%2147483647)/2147483647;
const gLeaf=new T.PlaneGeometry(.42,.3);gLeaf.rotateX(-PI/2);const gPad=new T.CircleGeometry(.36,7);gPad.rotateX(-PI/2);
const litter=IM(gLeaf,2200,false),pads=IM(gPad,160,false);litter.material.side=T.DoubleSide;
CAT='litter';for(let i=0;i<2200;i++){const a=rnd2()*PI*2,r=Math.sqrt(rnd2()),x=WOX+Math.cos(a)*r*WA,z=WC+Math.sin(a)*r*WB;if(dmin(sP,x,z)<2.2||(Math.abs(x-GH.x)<6.1&&Math.abs(z-GH.z)<4.6)||Math.hypot(x-POND.x,z-POND.z)<POND.r+1)continue;put(litter,x,.035+rnd2()*.02,z,.8+rnd2()*.7,1,.8+rnd2()*.7,rnd2()*6,0xc8321e)}
CAT='pad';sP.forEach((p,i)=>{if(i%2||rnd2()<.35)return;const t=stream.getTangentAt(i/240),o=(rnd2()-.5)*2.2;put(pads,p.x-t.z*o,.075,p.z+t.x*o,.7+rnd2()*.6,1,.7+rnd2()*.6,rnd2()*6,0x6f9a3a)});
for(let i=0;i<34;i++){const a=rnd2()*6.28,q=(.35+rnd2()*.55)*POND.r;put(pads,POND.x+Math.cos(a)*q,.077,POND.z+Math.sin(a)*q,.9+rnd2()*.8,1,.9+rnd2()*.8,rnd2()*6,0x6f9a3a)}
CAT='padf';sP.forEach((p,i)=>{if(i%9)return;const t=stream.getTangentAt(i/240),o=(rnd2()-.5)*1.6;put(small,p.x-t.z*o,.14,p.z+t.x*o,.09,.07,.09,0,0xf2d23a)});
const bloom=IM(new T.IcosahedronGeometry(1,1),1400,false);CAT='bloom';
{const mx=new T.Matrix4(),bp=new T.Vector3(),bq=new T.Quaternion(),bs=new T.Vector3();(blobs.userData.c||[]).forEach(([cat],i)=>{if(cat!=='bush')return;blobs.getMatrixAt(i,mx);mx.decompose(bp,bq,bs);
 const n=4+Math.floor(rnd2()*3);for(let k=0;k<n&&bloom.count<1400;k++){const a=rnd2()*PI*2,rr=.2+rnd2()*.5,sz=.3+rnd2()*.16;put(bloom,bp.x+Math.cos(a)*bs.x*rr,bp.y+bs.y*(.55+.35*(1-rr)),bp.z+Math.sin(a)*bs.z*rr,sz,sz*.85,sz,rnd2()*6,0xffffff)}})}
[litter,pads,bloom].forEach(m=>{m.instanceMatrix.needsUpdate=true;m.visible=false});
// light shafts and sun patches
const shafts=[];const shM=new T.MeshBasicMaterial({color:0xfff2c4,transparent:true,opacity:.13,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
const shaft=(x,z,w)=>{const m=new T.Mesh(new T.PlaneGeometry(w,22),shM);m.position.set(x,9,z);m.rotation.set(0,rnd()*PI,.38);scene.add(m);shafts.push(m)};
[.1,.18,.3,.45,.52,.66,.9].forEach(t=>{const p=path.getPointAt(t);shaft(p.x+(rnd()-.5)*6,p.z+(rnd()-.5)*4,1.6+rnd()*1.6)});
const spotM=new T.MeshBasicMaterial({color:0xfff4c8,transparent:true,opacity:.28,depthWrite:false});
const spots=[];for(let i=0;i<70;i++){const t=rnd(),p=path.getPointAt(t);const m=new T.Mesh(new T.CircleGeometry(.4+rnd()*.9,10),spotM);m.rotation.x=-PI/2;m.position.set(p.x+(rnd()-.5)*7,.07,p.z+(rnd()-.5)*7);scene.add(m);spots.push(m)}
