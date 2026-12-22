// 한 장면마다 하는 일: 걷기, 카메라, 움직임, 그리기
setTimeout(()=>document.getElementById('hint').style.opacity=0,8000);

const clock=new T.Clock(),tmp=new T.Vector3(),fwd=new T.Vector3(),rgt=new T.Vector3(),mv=new T.Vector3();
const bridgeY=p=>{const dx=p.x-br.c.x,dz=p.z-br.c.z,ca=Math.cos(-br.a),sa=Math.sin(-br.a);const lx=dx*ca+dz*sa,lz=-dx*sa+dz*ca;if(Math.abs(lx)<1.3&&Math.abs(lz)<3.6)return .28+(1-(lz/3.6)**2)*.75;return 0};
const place=(c,y)=>{tmp.copy(c.g.position);tmp.y+=y;tmp.project(camera);if(tmp.z>1||tmp.z<-1)return null;return [(tmp.x+1)/2*innerWidth,(1-tmp.y)/2*innerHeight]};
const doneChime=()=>{if(!ac||!sndOn)return;const t0=ac.currentTime+.05,out=ac.createGain();out.gain.value=.5;out.connect(ac.destination);
 [1046.5,1318.5,1568,2093,1568,2093].forEach((f,k)=>{const t=t0+k*.16+(k>3?.12:0);[[1,1,2.4],[2,.06,.8]].forEach(([m,a,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*.07,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)})});
 setTimeout(()=>{try{out.disconnect()}catch(e){}},4000)};
let zCur=-1,zT=0,zSeen=0;
const zoneTick=dt=>{zT-=dt;if(zT>0)return;zT=.4;const z=inGHp(me.g.position)?5:zoneAt(me.g.position.x,me.g.position.z);if(z===zCur)return;const first=zCur<0;zCur=z;sIcons.forEach((b,k)=>{b.classList.toggle('on',k===ZSEC[z]);b.parentNode.classList.toggle('open',k===ZSEC[z])});if(first||goal>=0||bc.classList.contains('on')||card.classList.contains('on'))return;
 hintEl.textContent=SECT[ZSEC[z]].n+' · '+ZONES[z];hintEl.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>hintEl.style.opacity=0,2200)};
const frame=()=>{
 if(MOONS[season]&&moonM.map!==MOONS[season]){moonM.map=MOONS[season];moonM.needsUpdate=true}
 if(moon.visible){moon.position.copy(camera.position).add(MOON);halo.position.copy(camera.position).addScaledVector(MOON,1.01)}if(sunS.visible)sunS.position.copy(camera.position).addScaledVector(MOON,1.02);
 if(star2M.userData.k)star2M.opacity=star2M.userData.k*(.7+.3*Math.sin(performance.now()*.0011));
 const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
 fwd.set(-Math.sin(yaw),0,-Math.cos(yaw));rgt.set(Math.cos(yaw),0,-Math.sin(yaw));mv.set(0,0,0);
 if(breathing<=0){if(keys['w']||keys['arrowup'])mv.add(fwd);if(keys['s']||keys['arrowdown'])mv.sub(fwd);if(keys['d']||keys['arrowright'])mv.add(rgt);if(keys['a']||keys['arrowleft'])mv.sub(rgt)}
 if(mv.lengthSq()>0){target=null;talkPending=false;auto=false;zgo=-1;if(route.length||goal>=0){route=[];goal=-1;beacon.visible=false}}
 else if(target){routeDoor();mv.subVectors(target,me.g.position);mv.y=0;if(route.length&&mv.length()<.9){target=route.shift();mv.subVectors(target,me.g.position);mv.y=0}
  if(mv.length()<.2){target=null;mv.set(0,0,0);auto=false;if(talkPending){talkPending=false;me.g.rotation.y=Math.atan2(lib.g.position.x-me.g.position.x,lib.g.position.z-me.g.position.z);yawT=me.g.rotation.y+PI;openChat()}}}
 const moving=mv.lengthSq()>0;
 if(moving){mv.normalize();me.g.position.addScaledVector(mv,(goal>=0||zgo>=0?11:auto?8:4.3)*(keys['shift']?2:1)*dt);const r=Math.hypot(me.g.position.x,me.g.position.z+2);if(r>60){me.g.position.x*=60/r}
  let d=Math.atan2(mv.x,mv.z)-me.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));me.g.rotation.y+=d*Math.min(1,dt*10)}
 collide(me.g.position);unstick(dt);me.g.position.y=bridgeY(me.g.position);
 const inGH=Math.abs(me.g.position.x-GH.x)<6&&Math.abs(me.g.position.z-GH.z)<4.5;if(inGH)me.g.position.y=.2;
 me.walk+=((moving||brW?1:0)-me.walk)*Math.min(1,dt*(brW?3:8));
 marker.material.opacity=Math.max(0,marker.material.opacity-dt*.6);
 // walker NPC
 const u=.08+(Math.sin(t*.025)*.5+.5)*.5,wp=path.getPointAt(u),wt=path.getTangentAt(u);walker.g.position.set(wp.x+1,bridgeY(wp),wp.z);walker.g.rotation.y=Math.atan2(wt.x,wt.z)+(Math.cos(t*.025)<0?PI:0);walker.walk=1;
 stepLib(dt);drawFeat();
 if(ownSeek&&Math.hypot(me.g.position.x-OWN.pos.x,me.g.position.z-OWN.pos.z)<1.4){const r=ownSeek;ownSeek=null;target=null;route=[];auto=false;me.g.rotation.y=-PI/2;
  showBook(r,bc._i,bc._dk);document.getElementById('bc-shelf').textContent='주인장의 서가에서 찾았어요';const ft=document.getElementById('bc-ft');if(ft.textContent)ft.hidden=false;document.getElementById('bc-go').hidden=true;say(me,'여기 있었네요',2400)}
 {const od=Math.hypot(me.g.position.x-OWN.pos.x,me.g.position.z-OWN.pos.z);if(ownSeen&&od>4.5&&!bc.classList.contains('on'))ownSeen=false}
 if(!ownSeen&&fetch_.st==='idle'&&!bc.classList.contains('on')&&Math.hypot(me.g.position.x-OWN.pos.x,me.g.position.z-OWN.pos.z)<2.4){ownSeen=true;say(lib,'그 서가는 주인장 이란 작가님의 자리예요. 한 권 보여 드릴까요?',3600);setTimeout(()=>{if(fetch_.st==='idle'&&!bc.classList.contains('on'))ownIntro()},1600)}
 // stations
 let ni=-1,nd=1e9;ST.forEach((st,i)=>{const d=Math.hypot(me.g.position.x-st.trig.x,me.g.position.z-st.trig.z);if(d<nd){nd=d;ni=i}});
 const near=inGHp(me.g.position)?5:nd<(ni===5?6:4.5)?ni:-1;
 if(near!==cur){cur=near;showCard(cur)}
 restStep(dt);
 if(goal>=0&&!route.length&&near===goal)found();
 if(zgo>=0&&!target&&!route.length){const z=zgo;zgo=-1;if(near===z&&z!==5){hbook.visible=true;cup.visible=false;bkB.setAttribute('aria-pressed',true);}}
 zoneTick(dt);
 if((goal>=0||talkPending)&&!drag)yawT=me.g.rotation.y+PI;
 if(beacon.visible)beacon.material.opacity=(.16+(reduce?0:Math.sin(t*2.4)*.06))*(1-nightT*.3);
 markers.forEach((m,i)=>{m.g.rotation.y=t*.8+i;m.g.position.y=(i===5?7.2:3.2)+(reduce?0:Math.sin(t*1.5+i)*.15);m.mm.color.setHex(visited.has(i)?0xd8ecc8:0xfff1c4);m.mm.emissive.setHex(visited.has(i)?0xbfe0a8:0xfff1c4)});
 if(yawT!==null){let d=yawT-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw+=d*Math.min(1,dt*2.2);if(Math.abs(d)<.01)yawT=null}
 // breathing
 if(breathing>0){breathing-=dt;const el=brTotal-breathing,cy=el%10,bi=Math.floor(el/10),inh=cy<4;
  brK=inh?(1-Math.cos(cy/4*PI))/2:(1+Math.cos((cy-4)/6*PI))/2;ring.style.transform='scale('+(.7+.5*brK)+')';
  btxt.textContent=inh?'들이쉬고':'내쉬고';bcount.textContent=(inh?Math.ceil(4-cy):Math.ceil(10-cy))+' · 남은 시간 '+fmt(breathing);
  if(bi!==brIdx){brIdx=bi;const R=ROUT[brRout],per=Math.max(1,Math.floor(brTotal/10/R.steps.length));bmove.textContent=R.steps[Math.floor(bi/per)%R.steps.length];if(bi%2===0)musChord(bi/2)}
  if(inh!==brInh){brInh=inh;musBreath(inh)}
  if(brW)brWalkStep(dt,cy,inh);else if(!reduce)yaw+=dt*.08;if(breathing<=0)endBreath(true)}
 all.forEach(c=>{const sw=reduce?0:Math.sin(t*10+c.phase);c.b.position.y=c.walk*Math.abs(sw)*.07+(reduce?0:Math.sin(t*1.6+c.phase)*.015);
  if(!(c===me&&hbook.visible)&&!(c===lib&&fetch_.st==='pick')){c.aL.rotation.x=c.walk*sw*.6;c.aR.rotation.x=-c.walk*sw*.6}
  if(c===reader||c===guest){c.aL.rotation.x=-1.1;c.aR.rotation.x=-1.1}
  if(c.bubT>0){c.bubT-=dt;if(c.bubT<=0)c.bub.classList.remove('on')}});
 if(hbook.visible){me.aR.rotation.x=-1.2;me.aL.rotation.x=-1.2}
 if(lbook.visible&&fetch_.st!=='pick'){lib.aR.rotation.x=-1.2;lib.aL.rotation.x=-1.2}
 placeCup();if(cup.visible){if(cup.parent===me.b)me.aR.rotation.x=-1.3;if(!ice.visible)steam.forEach(m=>{const f=(t*.45+m.userData.o)%1;m.position.set(Math.sin(t*2+m.userData.o*6)*.03,.12+f*.3,0);m.scale.setScalar(.6+f*1.4);m.material.opacity=.45*(1-f)*(reduce?0:1)})}
 if(breathing>0&&!brW){const k=brK;me.aL.rotation.z=-.25-k*.9;me.aR.rotation.z=.25+k*.9}else{me.aL.rotation.z=-.25;me.aR.rotation.z=.25}
 if(umb.visible){me.aL.rotation.x=-.9;me.aL.rotation.z=-.05}
 // ambient motion
 if(!reduce){
  birds.forEach(b=>{const d=b.userData,a=t*d.s+d.o;b.position.set(d.cx+Math.cos(a)*d.r,d.h+Math.sin(t*.7+d.o),d.cz+Math.sin(a)*d.r);b.rotation.y=-a;b.children[0].rotation.x=Math.sin(t*9+d.o)*.6;b.children[1].rotation.x=-Math.sin(t*9+d.o)*.6;b.visible=nightT<.6&&season!=='winter'});
  const hp=me.g.position,pc=SEAS[season].part;leaves.forEach(l=>{const d=l.userData,f=((t*d.sp*.12*pc.fall+d.o)%1);l.position.set(hp.x+d.x+Math.sin(t*pc.sway+d.o)*pc.amp,9-f*9,hp.z+d.z+Math.cos(t*.5+d.o)*pc.amp*.4);l.rotation.set(t*d.sp*pc.spin+d.o,t*.7*pc.spin,d.o);l.scale.setScalar(pc.size);l.visible=d.i<pc.n&&(pc.night||nightT<.6)});
  sparks.forEach(sp=>{const d=sp.userData;const uu=(d.u+t*.012)%1,p=stream.getPointAt(uu),tg=stream.getTangentAt(uu);sp.position.set(p.x-tg.z*d.off,.08,p.z+tg.x*d.off);sp.rotation.z=Math.atan2(tg.x,tg.z);sp.material.opacity=.6*(1-L.ice)});
  flies.forEach(f=>{const d=f.userData;f.position.set(d.x+Math.sin(t*.5+d.o)*1.2,1+Math.sin(t*.8+d.o)*.6,d.z+Math.cos(t*.4+d.o)*1.2);f.visible=nightT>.05})}
 nightT+=(night-nightT)*Math.min(1,dt*1.5);stepSeason(dt);applyTime(nightT);wxStep(dt,t);
 const hp=me.g.position;camera.position.set(hp.x+Math.sin(yaw)*dist,hp.y+2.3+dist*.17,hp.z+Math.cos(yaw)*dist);camera.lookAt(hp.x,hp.y+2,hp.z);
 sun.position.set(hp.x+18,30,hp.z+10);sun.target.position.set(hp.x,0,hp.z);
 renderer.render(scene,camera);
 {const p=place({g:ownMk},.55);if(p&&ownMk.position.distanceTo(hp)<22){ownTag.style.display='';ownTag.style.transform=`translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`}else ownTag.style.display='none'}
 all.forEach(c=>{const p=place(c,2.25),q=place(c,2.8);if(p&&c.g.position.distanceTo(hp)<30){c.el.style.display='';c.el.style.transform=`translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`}else c.el.style.display='none';
  if(q)c.bub.style.transform=`translate(${q[0]}px,${q[1]}px) translate(-50%,-100%)`});
 bgmStep(dt);if(XM.g.visible!==(season==='winter')){XM.g.visible=season==='winter';if(XM.ob)XM.ob.x=XM.g.visible?XM.ox:1e6}if(XM.g.visible){const tt=performance.now()/1000;XM.tw.forEach((m,i)=>m.color.setHSL(XM.h[i],.85,.55+.2*Math.sin(tt*1.6+i*1.7)))}
 requestAnimationFrame(frame)};
