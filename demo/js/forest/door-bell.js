// 온실 문가의 풍경: 바람에 살짝 흔들리고, 문으로 들어설 때 한 번 울린다
const BELL={g:null,b:null,f:null,amp:0,t:0,was:true,last:-1e9};
{const g=grp(GH.x-1.52,GH.z+4.88,0),wood=M(0xc9a27a),cord=M(0x8a6248,false);BELL.g=g;
 const gold=new T.MeshPhongMaterial({color:0xa98a5e,emissive:0x241a0e,shininess:45,specular:0x8a6a44}),jade=new T.MeshPhongMaterial({color:0xd3dbb0,emissive:0x37361f,shininess:25,specular:0x4a4632});
 add(new T.BoxGeometry(.66,.07,.07),wood,.24,3.1,0,g);add(new T.BoxGeometry(.07,.07,.42),wood,.52,3.1,-.18,g); // 문기둥에서 옆으로 뻗은 나무 걸이
 const b=new T.Group();b.position.set(0,3.07,0);g.add(b);BELL.b=b;
 add(new T.CylinderGeometry(.01,.01,.18,5),cord,0,-.09,0,b);add(new T.SphereGeometry(.045,10,8),gold,0,-.19,0,b);
 add(new T.CylinderGeometry(.09,.17,.25,20),gold,0,-.33,0,b);add(new T.CylinderGeometry(.186,.186,.04,20),gold,0,-.46,0,b);
 const f=new T.Group();f.position.set(0,-.47,0);b.add(f);BELL.f=f;
 add(new T.CylinderGeometry(.008,.008,.2,5),cord,0,-.1,0,f);
 const body=add(new T.SphereGeometry(.17,16,12),jade,0,-.29,0,f);body.scale.set(1,.55,.2); // 바람을 받는 물고기
 [-1,1].forEach(d=>{const t=add(new T.SphereGeometry(.085,10,8),jade,-.21,-.29+d*.05,0,f);t.scale.set(1.1,.5,.2);t.rotation.z=-d*.7;
  add(new T.SphereGeometry(.017,8,6),M(0x5a4a38,false),.1,-.27,d*.03,f).castShadow=false;
  for(let q=0;q<3;q++){const sc=add(new T.TorusGeometry(.045,.006,4,10,PI),M(0xa3ae78,false),.03-q*.055,-.29,d*(.037-q*.003),f);sc.rotation.z=PI/2;sc.castShadow=false}});
 const fin=add(new T.SphereGeometry(.07,8,6),jade,-.01,-.2,0,f);fin.scale.set(1.1,.5,.18);fin.rotation.z=-.25}
// 풍경 소리: 쇠 한 점이 맑게 울리고, 흔들리며 두세 번 더 여리게 닿는다 [배음, 크기, 남는 시간(초)]
const BELL_HZ=2349,BELL_P=[[1,1,3],[1.003,.45,2.7],[2.76,.26,1.2],[5.4,.09,.35]],BELL_HIT=[[0,1],[.46,.42],[1.02,.58],[1.86,.24]];
const bellSound=()=>{if(!ac||!sndOn)return;const t0=ac.currentTime+.05,out=ac.createGain();out.gain.value=.045;out.connect(ac.destination);
 BELL_HIT.forEach(([at,v])=>BELL_P.forEach(([m,a,d])=>{const t=t0+at,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=BELL_HZ*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)}));
 setTimeout(()=>{try{out.disconnect()}catch(e){}},5500)};
// 문가에서 서성여도 거듭 울리지 않게 8초를 쉰다
const ringBell=()=>{const n=performance.now();if(n-BELL.last<8000)return;BELL.last=n;BELL.amp=1;BELL.t=0;bellSound()};
// 걸어서 문을 지날 때만 울린다. 새로고침으로 온실 안에서 다시 시작할 때는 조용하다
const bellStep=(dt,t,moving)=>{const now=inGHp(me.g.position);if(now&&!BELL.was&&moving)ringBell();BELL.was=now;
 BELL.t+=dt;BELL.amp*=Math.exp(-dt*.75);if(reduce)return;
 const w=Math.sin(t*1.1)*.05+Math.sin(t*.47)*.03,s=Math.sin(BELL.t*7)*.34*BELL.amp;BELL.b.rotation.z=w*.6+s;BELL.f.rotation.z=w+s*.7;BELL.f.rotation.y=Math.sin(t*.6)*.35+s;};
