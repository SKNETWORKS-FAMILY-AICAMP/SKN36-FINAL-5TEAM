// 걷기 명상: 숨에 맞춰 천천히 걷기
// ---- walking breath: the avatar walks the trail slowly, one step a second (4 steps in, 6 steps out)
let brW=null;const PL=path.getLength();
const brWalkInit=()=>{if(!ROUT[brRout].walk){brW=null;brEl.classList.remove('walk');return}brEl.classList.add('walk');
 let bi=0,bd=1e9;pP.forEach((q,i)=>{const d=(q.x-me.g.position.x)**2+(q.z-me.g.position.z)**2;if(d<bd){bd=d;bi=i}});
 const u=Math.max(.01,Math.min(.985,bi/PN));brW={u,dir:u>.5?-1:1,st:-1};const q=path.getPointAt(u);me.g.position.set(q.x,0,q.z);dist=7};
const brWalkStep=(dt,cy,inh)=>{const w=brW;w.u+=w.dir*dt*1.15/PL;if(w.u<.01){w.u=.01;w.dir=1}if(w.u>.985){w.u=.985;w.dir=-1}
 const q=path.getPointAt(w.u),t=path.getTangentAt(w.u);me.g.position.x=q.x;me.g.position.z=q.z;me.g.rotation.y=Math.atan2(t.x*w.dir,t.z*w.dir);if(!drag)yawT=me.g.rotation.y+PI;
 gait=cy*PI+PI/2-me.phase; // 1초에 한 걸음: 걸음 수가 바뀌는 순간 발이 닿는다
 const st=Math.floor(cy);if(st!==w.st){w.st=st;if(ac&&!reduce)try{tone(140,100,.09,.03,'triangle')}catch(e){}}
 bcount.textContent=(inh?'들이쉬며 '+(st+1)+'/4 걸음':'내쉬며 '+(st-3)+'/6 걸음')+' · 남은 '+fmt(breathing)};
