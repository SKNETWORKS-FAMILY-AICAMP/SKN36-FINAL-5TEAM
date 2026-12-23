// 부딪힘, 온실 문으로 드나들기, 길 찾기
// ---- stones off the trail and the cafe doorway, then collision for the avatar
{const m4=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();
 for(let i=0;i<rocks.count;i++){rocks.getMatrixAt(i,m4);m4.decompose(p,q,sc);let moved=false;
  let bi=0,bd=1e9;pP.forEach((pt,j)=>{const d=(pt.x-p.x)**2+(pt.z-p.z)**2;if(d<bd){bd=d;bi=j}});bd=Math.sqrt(bd);
  const need=2.3+Math.max(sc.x,sc.z);
  if(bd<need){const pt=pP[bi];let dx=p.x-pt.x,dz=p.z-pt.z;const l=Math.hypot(dx,dz)||1;if(l<.01){dx=1;dz=0}p.x=pt.x+dx/l*need;p.z=pt.z+dz/l*need;moved=true}
  if(Math.abs(p.x-GH.x)<3.4&&p.z>GH.z+4.4&&p.z<GH.z+11){p.x=GH.x+Math.sign(p.x-GH.x||1)*(3.6+Math.random());moved=true}
  if(moved){m4.compose(p,q,sc);rocks.setMatrixAt(i,m4)}}
 rocks.instanceMatrix.needsUpdate=true}
const OB=[],AR=.35;
const obC=(x,z,r)=>OB.push({c:1,x,z,r});
const obB=(x,z,hx,hz,a)=>OB.push({c:0,x,z,hx,hz,ca:Math.cos(a||0),sa:Math.sin(a||0),r:Math.hypot(hx,hz)});
const lw=(o,a,lx,lz)=>{const c=Math.cos(a),s=Math.sin(a);return [o.x+lx*c+lz*s,o.z-lx*s+lz*c]};
{scene.updateMatrixWorld(true);
 // glasshouse walls with the door gap, and the furniture inside
 obB(GH.x,GH.z-4.5,6.1,.12);obB(GH.x-6,GH.z,.12,4.6);obB(GH.x+6,GH.z,.12,4.6);obB(GH.x-3.55,GH.z+4.5,2.55,.12);obB(GH.x+3.55,GH.z+4.5,2.55,.12);
 MOODS.forEach(md=>obB(GH.x+md.x,GH.z-4,1.2,.3));obB(GH.x-5.5,GH.z-.6,.3,.95);
 obB(GH.x+3,GH.z+.6,1.5,.4);obB(GH.x+2.6,GH.z+3.1,.85,.4);obC(GH.x-3.4,GH.z+.6,.75);obC(GH.x-3.9,GH.z+3.4,.75);XM.ob=OB[OB.length-1];XM.ox=XM.ob.x;XM.ob.x=1e6;obC(GH.x-1,GH.z+2.2,.75);
 [[-5.2,3.6],[5.2,3.6],[-5.2,-2.6],[5.2,-2.6],[5,-1]].forEach(([x,z])=>obC(GH.x+x,GH.z+z,.4));
 // gate posts and stations
 {const gp=path.getPointAt(GATE_T),tg=path.getTangentAt(GATE_T),a=Math.atan2(tg.x,tg.z);[-2,2].forEach(x=>{const w=lw(gp,a,x,0);obC(w[0],w[1],.3)})}
 obC(S_GATE.nook.x,S_GATE.nook.z,.45);HERB.posts.forEach(([x,z])=>obC(x,z,.15));
 {const st=S_BAMBOO,w=lw(st.nook,st.face,-.2,-1.6),b=lw(st.nook,st.face,0,.4);obC(w[0],w[1],1);obB(b[0],b[1],1.2,.3,st.face)}
 {const st=S_HUT,a=st.face;[[0,-.6,1.7,1.5],[.8,1.2,.8,.2],[-.7,1.8,.6,.25]].forEach(([x,z,hx,hz])=>{const w=lw(st.nook,a,x,z);obB(w[0],w[1],hx,hz,a)})}
 LANT.forEach(L=>{const v=L.par.localToWorld(new T.Vector3(L.x,0,L.z));obC(v.x,v.z,.2)});
 // rocks and tree trunks
 const m4=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();
 const zero=new T.Matrix4().makeScale(0,0,0),doorway=(x,z)=>(Math.abs(x-GH.x)<2.6&&z>GH.z+4.4&&z<GH.z+12.5)||(x>GH.x-2.2&&x<GH.x+4.4&&z>GH.z-2.4&&z<=GH.z+4.4); // 문 앞과 온실 안 통로. 여기 놓인 돌과 덤불이 길을 막지 않게 치운다
 for(let i=0;i<rocks.count;i++){rocks.getMatrixAt(i,m4);m4.decompose(p,q,sc);if(doorway(p.x,p.z)){rocks.setMatrixAt(i,zero);continue}const s=Math.max(sc.x,sc.z);if(s>=.28)obC(p.x,p.z,s*.85)}
 {const bc_=blobs.userData.c||[];for(let i=0;i<blobs.count;i++){if(!bc_[i]||bc_[i][0]!=='bush')continue;blobs.getMatrixAt(i,m4);m4.decompose(p,q,sc);if(doorway(p.x,p.z)){blobs.setMatrixAt(i,zero);continue}obC(p.x,p.z,Math.max(sc.x,sc.z)*.6)}}
 rocks.instanceMatrix.needsUpdate=blobs.instanceMatrix.needsUpdate=true;
 for(let i=0;i<trunks.count;i++){trunks.getMatrixAt(i,m4);m4.decompose(p,q,sc);obC(p.x,p.z,Math.max(.12,sc.x*.7))}
 for(let i=0;i<birchT.count;i++){birchT.getMatrixAt(i,m4);m4.decompose(p,q,sc);obC(p.x,p.z,Math.max(.12,sc.x*.7))}
 ZCLUMP.forEach(([x,z,r])=>obC(x,z,r))}
const collide=P=>{for(let it=0;it<2;it++)for(const o of OB){const dx=P.x-o.x,dz=P.z-o.z;if(Math.abs(dx)>o.r+AR+.1||Math.abs(dz)>o.r+AR+.1)continue;
  if(o.c){const d=Math.hypot(dx,dz),R=o.r+AR;if(d<R){const k=d>1e-4?R/d:0;if(k){P.x=o.x+dx*k;P.z=o.z+dz*k}else P.x=o.x+R}continue}
  let lx=dx*o.ca-dz*o.sa,lz=dx*o.sa+dz*o.ca;const qx=Math.max(-o.hx,Math.min(o.hx,lx)),qz=Math.max(-o.hz,Math.min(o.hz,lz)),ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);
  if(d>=AR)continue;
  if(d>1e-4){lx=qx+ex/d*AR;lz=qz+ez/d*AR}else{const px=o.hx-Math.abs(lx),pz=o.hz-Math.abs(lz);if(px<pz)lx=Math.sign(lx||1)*(o.hx+AR);else lz=Math.sign(lz||1)*(o.hz+AR)}
  P.x=o.x+lx*o.ca+lz*o.sa;P.z=o.z-lx*o.sa+lz*o.ca}};
// walking in or out of the glasshouse goes through the door; give up on a target the avatar cannot reach
const inGHp=p=>Math.abs(p.x-GH.x)<6&&Math.abs(p.z-GH.z)<4.5,DOOR_IN=V(GH.x+.5,GH.z+2.6);
const GHR={x0:GH.x-6.5,x1:GH.x+6.5,z0:GH.z-5,z1:GH.z+5};
const hitGH=(a,b)=>{let t0=0,t1=1;const dx=b.x-a.x,dz=b.z-a.z;
 for(const [p,q] of [[-dx,a.x-GHR.x0],[dx,GHR.x1-a.x],[-dz,a.z-GHR.z0],[dz,GHR.z1-a.z]]){if(Math.abs(p)<1e-9){if(q<0)return false;continue}const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}return t0<=t1};
const planOut=(a,b)=>{const C=[[6.9,5.4],[-6.9,5.4],[6.9,-5.4],[-6.9,-5.4]].map(([x,z])=>V(GH.x+x,GH.z+z));let best=null,bl=1e9;
 const tryp=ws=>{const pts=[a,...ws,b];let l=0;for(let i=0;i<pts.length-1;i++){if(hitGH(pts[i],pts[i+1]))return;l+=Math.hypot(pts[i].x-pts[i+1].x,pts[i].z-pts[i+1].z)}if(l<bl){bl=l;best=ws}};
 tryp([]);if(!best){C.forEach(c=>tryp([c]));C.forEach(c=>C.forEach(d=>{if(c!==d)tryp([c,d])}))}return [...(best||[]),b]};
const streamZ=x=>{for(let i=1;i<sP.length;i++){const a=sP[i-1],b=sP[i];if((x-a.x)*(x-b.x)<=0){const k=(x-a.x)/((b.x-a.x)||1);return a.z+(b.z-a.z)*k}}return sP[0].z};
const across=(a,b)=>Math.sign(a.z-streamZ(a.x))!==Math.sign(b.z-streamZ(b.x));
const trailTo=dest=>{let mi=0,di=0,bm=1e9,bd=1e9;const mp=me.g.position;pP.forEach((p,i)=>{const m=(p.x-mp.x)**2+(p.z-mp.z)**2,d=(p.x-dest.x)**2+(p.z-dest.z)**2;if(m<bm){bm=m;mi=i}if(d<bd){bd=d;di=i}});
 const pts=[],dir=di<mi?-1:1;for(let i=mi;dir>0?i<di:i>di;i+=dir*3)pts.push(pP[i].clone());pts.push(pP[di].clone(),V(dest.x,dest.z));return pts};
const routeDoor=()=>{if(!route.length&&target&&!target._tr&&across(me.g.position,target)&&bridgeY(me.g.position)===0){const pts=trailTo(target);pts.forEach(p=>p._tr=1);target=pts.shift();route=pts;return}if(route.length||!target)return;const mp=me.g.position,a=inGHp(mp),b=inGHp(target);if(a&&b)return;
 const fin=V(target.x,target.z),out=V(GH.x,GH.z+6);let pts;
 if(a)pts=[DOOR_IN.clone(),out,...planOut(out,fin)];else if(b)pts=[...planOut(mp,out),DOOR_IN.clone(),fin];else{if(!hitGH(mp,fin))return;pts=planOut(mp,fin)}
 target=pts.shift();route=pts};
const stk={t:0,p:new T.Vector3()};
const unstick=dt=>{if(!target){stk.t=0;return}stk.t+=dt;if(stk.t<.6)return;const d=me.g.position.distanceTo(stk.p);stk.p.copy(me.g.position);stk.t=0;
 if(d>.2)return;if(walk){freeStep();return}if(route.length){target=route.shift();return}target=null;auto=false};
// 사서에게 가는 길: 바닥을 30cm 칸으로 나눠 부딪히는 칸을 피하고, 되도록 산책로와 다리로 가는 가장 짧은 길을 찾는다
const LIB_SPOT=V(GH.x+3,GH.z+2.2),CELL=.3,GX0=-45,GZ0=-58,GW=300,GHT=450;
const pathTo=(dest,start)=>{const N=GW*GHT,ci=(x,z)=>Math.max(0,Math.min(GHT-1,Math.round((z-GZ0)/CELL)))*GW+Math.max(0,Math.min(GW-1,Math.round((x-GX0)/CELL))),X=i=>GX0+i%GW*CELL,Z=i=>GZ0+Math.floor(i/GW)*CELL;
 const cost=new Float32Array(N).fill(2.2),near=(x,z,r,f)=>{const a=Math.ceil((x-r-GX0)/CELL),b=Math.floor((x+r-GX0)/CELL),c=Math.ceil((z-r-GZ0)/CELL),d=Math.floor((z+r-GZ0)/CELL);for(let j=Math.max(0,c);j<=Math.min(GHT-1,d);j++)for(let i=Math.max(0,a);i<=Math.min(GW-1,b);i++)f(j*GW+i,GX0+i*CELL,GZ0+j*CELL)};
 sP.forEach((s,k)=>{const n=sP[k+1]||s;for(let u=0;u<4;u++)near(s.x+(n.x-s.x)*u/4,s.z+(n.z-s.z)*u/4,1.2,(i)=>{cost[i]=40})}); // 시냇물은 되도록 건너지 않는다
 pP.forEach(p=>near(p.x,p.z,.9,(i,x,z)=>{if(Math.hypot(x-p.x,z-p.z)<.9)cost[i]=1}));
 cP.forEach(p=>near(p.x,p.z,.7,i=>{if(cost[i]<30)cost[i]=1}));
 near(GH.x,GH.z,7,(i,x,z)=>{if(Math.abs(x-GH.x)<6&&Math.abs(z-GH.z)<4.5)cost[i]=1});
 for(const o of OB)near(o.x,o.z,o.r+AR,(i,x,z)=>{const dx=x-o.x,dz=z-o.z;if(o.c){if(Math.hypot(dx,dz)<o.r+AR)cost[i]=0}else{const lx=Math.abs(dx*o.ca-dz*o.sa)-o.hx,lz=Math.abs(dx*o.sa+dz*o.ca)-o.hz;if(Math.hypot(Math.max(0,lx),Math.max(0,lz))<AR)cost[i]=0}});
 const mp=start||me.g.position,s=ci(mp.x,mp.z),e=ci(dest.x,dest.z);
 near(mp.x,mp.z,.6,i=>{if(!cost[i])cost[i]=30});near(dest.x,dest.z,.3,i=>{if(!cost[i])cost[i]=4}); // 물건에 바짝 붙어 있어도 출발할 수 있게
 const g=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),hp=[],ex=e%GW,ez=Math.floor(e/GW),h=i=>Math.hypot(i%GW-ex,Math.floor(i/GW)-ez);
 const push=(f,i)=>{let k=hp.length;hp.push([f,i]);while(k){const q=k-1>>1;if(hp[q][0]<=hp[k][0])break;[hp[q],hp[k]]=[hp[k],hp[q]];k=q}},pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;for(let k=0;;){let c=k*2+1;if(c>=hp.length)break;if(c+1<hp.length&&hp[c+1][0]<hp[c][0])c++;if(hp[k][0]<=hp[c][0])break;[hp[c],hp[k]]=[hp[k],hp[c]];k=c}}return r};
 g[s]=0;push(h(s),s);
 while(hp.length){const [f,i]=pop();if(i===e)break;if(f>g[i]+h(i)+.01)continue;const cx=i%GW,cz=Math.floor(i/GW);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const nx=cx+a,nz=cz+b;if(nx<0||nz<0||nx>=GW||nz>=GHT)continue;const n=nz*GW+nx;if(!cost[n]||(a&&b&&(!cost[cz*GW+nx]||!cost[nz*GW+cx])))continue;const v=g[i]+(a&&b?1.414:1)*cost[n];if(v<g[n]-1e-4){g[n]=v;from[n]=i;push(v+h(n),n)}}}
 if(e!==s&&from[e]<0)return null;const out=[];for(let i=e,k=0;i!==s&&i>=0;i=from[i],k++)if(k%2===0)out.unshift(V(X(i),Z(i)));
 out.push(V(dest.x,dest.z));return out};
// 멀리 갈 때는 숲을 가로지르지 않고 산책로를 따라 돌아간다: 산책로까지, 산책로를 따라, 산책로에서 그곳까지
const trailRoute=dest=>{const p=me.g.position,mi=inGHp(p)?240:tIdx(p.x,p.z),di=inGHp(dest)?240:tIdx(dest.x,dest.z);if(Math.abs(mi-di)<12)return pathTo(dest);
 const a=Math.hypot(p.x-pP[mi].x,p.z-pP[mi].z)<1.2?[]:pathTo(pP[mi]),b=pathTo(dest,pP[di]);if(!a||!b)return pathTo(dest);
 const mid=[],dir=di<mi?-1:1;for(let i=mi+dir*2;dir>0?i<di:i>di;i+=dir*2)mid.push(pP[i].clone());return [...a,...mid,...b]};
// 갈 길과 빠르기: limit초 안에 닿게 한다. 산책로로 돌아가면 뛰어야 할 만큼 멀 때(cut이면 언제나)는 지름길로 간다
const RUN=8.5,routeFor=(dest,limit,base,cut)=>{const len=q=>{let l=0,a=me.g.position;q.forEach(b=>{l+=Math.hypot(a.x-b.x,a.z-b.z);a=b});return l};
 let q=cut?null:trailRoute(dest);if(!q||len(q)/limit>RUN)q=pathTo(dest)||q;return q&&{pts:q,v:Math.max(base,len(q)/limit)}};
// 걸어가다가 끼면 그 자리에서 길을 다시 찾고, 그래도 못 가면 그곳으로 바로 옮긴다
let stuckN=0;const freeStep=()=>{const pts=stuckN++<2?pathTo(walk.p):null;if(pts){route=pts;target=route.shift()}else{stuckN=0;walk.jump()}};
