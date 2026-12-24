// 날씨: 비, 눈, 젖은 길, 우산, 오늘 서울 날씨
// ---- weather: today's weather in Seoul (Open-Meteo, no key, no location prompt); on any failure the forest stays clear. #rain / #snow / #cloudy in the address (or ?weather=rain where query strings reach the page) forces it for demos; R switches clear and the wet weather of the season (seasons.js)
const WXK=['clear','cloudy','rain','snow'],WXL={cloudy:'흐림',rain:'비',snow:'눈'};
const wxPick=()=>{let h=location.hash.slice(1).split('-').find(x=>WXK.includes(x));if(!h)try{const q=new URLSearchParams(location.search).get('weather');if(WXK.includes(q))h=q}catch(e){}return h||null};
let wxForced=wxPick();
const LOWSPEC=/lite/.test(location.hash+location.search)||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||matchMedia('(pointer: coarse)').matches||innerWidth<768;
const WT={dark:0,wet:0,rain:0,snow:0},WN={dark:0,wet:0,rain:0,snow:0};
const RN=reduce?0:LOWSPEC?260:900,SN=reduce?0:LOWSPEC?300:1000,RB=14,RH=12;
// rain: thin slanted streaks in a box that follows the walker
const rainG=new T.BufferGeometry(),rainA=new Float32Array(RN*6),rainS=new Float32Array(RN);
for(let i=0;i<RN;i++){const x=(rnd()-.5)*2*RB,y=rnd()*RH,z=(rnd()-.5)*2*RB,l=.45+rnd()*.35;rainA.set([x,y,z,x+.06,y+l,z],i*6);rainS[i]=15+rnd()*7}
rainG.setAttribute('position',new T.BufferAttribute(rainA,3));
const rainM=new T.LineBasicMaterial({color:0xd6dee6,transparent:true,opacity:0,depthWrite:false});
const rain=new T.LineSegments(rainG,rainM);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
// snow: soft round flakes
const snowG=new T.BufferGeometry(),snowA=new Float32Array(SN*3),snowO=new Float32Array(SN);
for(let i=0;i<SN;i++){snowA.set([(rnd()-.5)*2*RB,rnd()*RH,(rnd()-.5)*2*RB],i*3);snowO[i]=rnd()*6}
snowG.setAttribute('position',new T.BufferAttribute(snowA,3));
const flakeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new T.CanvasTexture(c)})();
const flakeM=new T.PointsMaterial({size:.16,map:flakeTex,transparent:true,opacity:0,depthWrite:false});
const snowP=new T.Points(snowG,flakeM);snowP.frustumCulled=false;snowP.visible=false;scene.add(snowP);
// wet trail: puddles that mirror the sky, with rings where the drops land
const pudM=new T.MeshPhongMaterial({color:0x8a98a0,specular:0xdfe6ea,shininess:120,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const ripM=new T.MeshBasicMaterial({color:0xeef3f6,transparent:true,opacity:0,depthWrite:false});
const puds=[],rips=[],pudGeo=new T.CircleGeometry(1,20),ripGeo=new T.RingGeometry(.86,1,24);
for(let i=0;i<34;i++){const u=.01+i/34*.95+rnd()*.015,p=path.getPointAt(u),tg=path.getTangentAt(u),off=(rnd()-.5)*1.6;
 const m=new T.Mesh(pudGeo,pudM);m.rotation.x=-PI/2;m.position.set(p.x-tg.z*off,.045,p.z+tg.x*off);m.scale.set(.7+rnd()*.8,.4+rnd()*.45,1);m.rotation.z=rnd()*PI;m.visible=false;scene.add(m);puds.push(m);
 if(!reduce)for(let j=0;j<(LOWSPEC?1:2);j++){const r=new T.Mesh(ripGeo,ripM.clone());r.rotation.x=-PI/2;r.userData={p:m,o:rnd(),dx:(rnd()-.5)*.5,dz:(rnd()-.5)*.3};r.visible=false;scene.add(r);rips.push(r)}}
// umbrella: held in the left hand on rain or snow days (the cup stays in the right)
const makeUmb=col=>{const u=new T.Group(),cm=new T.MeshPhongMaterial({color:col,flatShading:true,shininess:10,specular:0x222222,side:T.DoubleSide}),dm=M(0x6b5446,false);
 const can=new T.Mesh(new T.ConeGeometry(1.08,.42,10,1,true),cm);can.position.y=1.92;can.castShadow=true;u.add(can);
 const tip=new T.Mesh(new T.SphereGeometry(.05,6,4),dm);tip.position.y=2.15;u.add(tip);
 const sh=new T.Mesh(new T.CylinderGeometry(.025,.025,1.9,6),dm);sh.position.y=.95;u.add(sh);
 const hk=new T.Mesh(new T.TorusGeometry(.08,.025,5,10,PI),dm);hk.position.set(.08,0,0);hk.rotation.z=PI;u.add(hk);u.visible=false;return u};
// 우산을 드는 두 자세: 왼손에 들기(0), 그리고 책을 펼쳐 두 손이 찼을 때 어깨에 기대기(1)
const UMB=[[-.37,.64,.3,.2,-.2],[-.63,.7,-.28,.22,0]],umbPose=(u,k)=>{if(k===u.userData.k)return;u.userData.k=k;const [x,y,z,a,b]=UMB[k];u.position.set(x,y,z);u.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(a,1,b).normalize())};
const umb=makeUmb(0xf3b8a2);umbPose(umb,0);me.b.add(umb);
// 산책하는 사람들과 단비의 우산: 사람마다 차분한 색으로. 온실 안에 있거나 멀리 있으면 그리지 않는다
const npcUmb=[[walker,0xb7a6cc],[reader,0x9fbac6],[guest,0xdcc48e],[lib,0xa3bd97]].map(([c,col])=>{const u=makeUmb(col);c.b.add(u);return {c,u}});
const npcUmbStep=wet=>npcUmb.forEach(({c,u})=>{const p=c.g.position,on=wet&&!(Math.abs(p.x-GH.x)<6.5&&Math.abs(p.z-GH.z)<5)&&p.distanceTo(me.g.position)<60;
 if(u.visible!==on){u.visible=on;if(!on)c.aL.rotation.z=-.25}if(!on)return;
 const rd=c===reader||c===guest||(c===lib&&lbook.visible);umbPose(u,rd?1:0);c.aL.rotation.z=rd?-.25:-.05;if(!rd)c.aL.rotation.x=-.9});
const uB=document.getElementById('umb');let umbOn=true;try{umbOn=localStorage.getItem('gy-umb')!=='0'}catch(e){}
const syncUmb=()=>{const wet=WX.k==='rain'||WX.k==='snow';uB.hidden=!wet;uB.setAttribute('aria-pressed',umbOn)};
uB.addEventListener('click',()=>{umbOn=!umbOn;try{localStorage.setItem('gy-umb',umbOn?'1':'0')}catch(e){}syncUmb()});
// 비와 눈은 계절을 따른다: 겨울에는 늘 눈, 다른 계절에는 늘 비. 주소로 정했거나 실제 서울 날씨여도 같아서, 눈 오는 겨울에 빗소리가 섞이지 않는다
const setWeather=(k,show)=>{if(!WXK.includes(k))k='clear';if(k==='rain'||k==='snow')k=season==='winter'?'snow':'rain';if(wxForced)wxForced=k;WX.k=k;
 Object.assign(WT,{dark:{clear:0,cloudy:.5,rain:1,snow:.6}[k],wet:k==='rain'?1:0,rain:k==='rain'?1:0,snow:k==='snow'?1:0});syncUmb();if(show){toast();syncURL()}};
// 빗소리: 숲 소리가 켜져 있고 비가 올 때만. 수목원에서 녹음한 소리(sounds/rain.js)를 처음 비가 올 때 한 번 불러오고, 못 불러오면 만든 소리로 낸다
let rainSnd=null,rainRec=null;
// 녹음한 소리 파일(sounds/)을 불러온다. min초보다 짧거나 못 불러오면 null
const loadSound=(file,key,min)=>new Promise(ok=>{const to=setTimeout(()=>ok(null),15000),end=b=>{clearTimeout(to);window[key]=null;ok(b&&b.duration>=min?b:null)};
 const s=document.createElement('script');s.src='sounds/'+file;s.onerror=()=>end(null);
 s.onload=()=>{try{const t=atob(window[key]),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);const p=ac.decodeAudioData(a.buffer,end,()=>end(null));if(p&&p.catch)p.catch(()=>{})}catch(e){end(null)}};document.head.appendChild(s)});
const loadRain=()=>rainRec||(rainRec=loadSound('rain.js','GOYO_RAIN',37.8));
const madeRain=()=>{const n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.04*(Math.random()*2-1))/1.04;d[i]=l*3+(Math.random()*2-1)*.25}return b};
// 온실 안에서는 유리 지붕 너머로 들리듯 작고 부드럽게
// 빗소리 고르기: 'rec' 녹음 그대로, 'soft' 녹음을 더 작고 부드럽게, 'made' 예전에 만든 소리. [높은 소리를 줄이는 자리(Hz), 크기]
const RAIN_KIND='rec',RAINS={rec:[12000,.25],soft:[2600,.17],made:[1400,.05]};
const rainTone=(r,t)=>{const now=ac.currentTime,k=RAINS[r.rec?RAIN_KIND:'made'];r.f.frequency.setTargetAtTime(r.inn?900:k[0],now,t);r.g.gain.setTargetAtTime(k[1]*(r.inn?.6:1),now,t)};
const rainAudio=(on,inn)=>{if(!ac)return;try{
 if(on&&!rainSnd){const r=rainSnd={inn};(RAIN_KIND==='made'?Promise.resolve(null):loadRain()).then(b=>{if(rainSnd!==r)return;try{
   const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();r.rec=!!b;s.buffer=b||madeRain();s.loop=true;if(b){s.loopStart=.15;s.loopEnd=37.65}
   f.type='lowpass';f.frequency.value=r.inn?900:RAINS[b?RAIN_KIND:'made'][0];g.gain.value=0;s.connect(f).connect(g).connect(ac.destination);s.start(0,b?.15:0);Object.assign(r,{s,f,g});rainTone(r,.8)}catch(e){}})}
 else if(!on&&rainSnd){const r=rainSnd;rainSnd=null;if(r.s){r.g.gain.cancelScheduledValues(ac.currentTime);r.g.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>{try{r.s.stop();r.g.disconnect()}catch(e){}},900)}}
 else if(on&&rainSnd.inn!==inn){rainSnd.inn=inn;if(rainSnd.s)rainTone(rainSnd,.5)}}catch(e){}};
const wxTop=new T.Color(),wxBot=new T.Color(),wxC=new T.Color(),GD=[new T.Color(0x9ea8ad),new T.Color(0xc4c9c6),new T.Color(0xb3b9b7)],GN=[new T.Color(0x1e252c),new T.Color(0x2c333a),new T.Color(0x262c32)];
const wxStep=(dt,t)=>{const k=Math.min(1,dt*.8);Object.keys(WN).forEach(n=>WN[n]+=(WT[n]-WN[n])*k);
 const hp=me.g.position,inGH=Math.abs(hp.x-GH.x)<6.5&&Math.abs(hp.z-GH.z)<5,D=WN.dark,W=WN.wet;
 if(D>.002){const a=.75*D;wxTop.copy(GD[0]).lerp(GN[0],nightT);wxBot.copy(GD[1]).lerp(GN[1],nightT);wxC.copy(GD[2]).lerp(GN[2],nightT);
  skyU.top.value.lerp(wxTop,a);skyU.bot.value.lerp(wxBot,a);scene.fog.color.lerp(wxC,a);
  hemi.intensity*=1-.22*D;sun.intensity*=1-.7*D;sunM.opacity*=1-D;shM.opacity*=1-D;spotM.opacity*=1-D;starM.opacity*=1-D;moonM.opacity*=1-.8*D;haloM.opacity*=1-.8*D}
 scene.fog.near=16-7*D;scene.fog.far=72-30*D;
 [groundM,pathM1,pathM2,bankM].forEach(m=>{m.color.multiplyScalar(1-.28*W);m.shininess=40*W;m.specular.setScalar(.28*W)});
 const pv=W>.01;puds.forEach(p=>p.visible=pv);if(pv){pudM.opacity=.8*W;pudM.color.copy(skyU.bot.value).lerp(skyU.top.value,.4)}
 const R=WN.rain*(inGH?0:1);rips.forEach(r=>{const d=r.userData,f=(t*.9+d.o)%1;r.visible=R>.05;if(!r.visible)return;r.position.set(d.p.position.x+d.dx,.05,d.p.position.z+d.dz);r.scale.setScalar(.04+f*.32);r.material.opacity=.7*(1-f)*R;if(f<.02){d.dx=(Math.random()-.5)*d.p.scale.x;d.dz=(Math.random()-.5)*d.p.scale.y}});
 rain.visible=RN>0&&R>.02;if(rain.visible){rainM.opacity=.7*R;rainM.color.setHex(nightT>.5?0x9fb0c0:0xd6dee6);rain.position.set(hp.x,0,hp.z);
  for(let i=0;i<RN;i++){const o=i*6;let y=rainA[o+1]-rainS[i]*dt;if(y<0){y+=RH;rainA[o]=(Math.random()-.5)*2*RB;rainA[o+2]=(Math.random()-.5)*2*RB;rainA[o+3]=rainA[o]+.06;rainA[o+5]=rainA[o+2]}const l=rainA[o+4]-rainA[o+1];rainA[o+1]=y;rainA[o+4]=y+l}rainG.attributes.position.needsUpdate=true}
 const S=WN.snow*(inGH?0:1);snowP.visible=SN>0&&S>.02;if(snowP.visible){flakeM.opacity=.9*S;snowP.position.set(hp.x,0,hp.z);
  for(let i=0;i<SN;i++){const o=i*3;let y=snowA[o+1]-dt*(.9+(i%5)*.12);snowA[o]+=Math.sin(t*.8+snowO[i])*dt*.3;if(y<0){y+=RH;snowA[o]=(Math.random()-.5)*2*RB;snowA[o+2]=(Math.random()-.5)*2*RB}snowA[o+1]=y}snowG.attributes.position.needsUpdate=true}
 umb.visible=umbOn&&(WX.k==='rain'||WX.k==='snow')&&!inGH;umbPose(umb,hbook.visible?1:0);npcUmbStep(WX.k==='rain'||WX.k==='snow');
 rainAudio(sndOn&&WX.k==='rain'&&!document.hidden,inGH)};
setWeather(wxForced||'clear');
const wxFetch=()=>{if(wxForced)return;const c=new AbortController(),to=setTimeout(()=>c.abort(),6000);
 fetch('https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&current=weather_code&timezone=Asia%2FSeoul',{signal:c.signal}).then(r=>r.ok?r.json():null).then(j=>{clearTimeout(to);const w=j&&j.current?j.current.weather_code:null;if(typeof w!=='number'||wxForced)return;
  setWeather((w>=71&&w<=77)||w===85||w===86?'snow':(w>=51&&w<=67)||(w>=80&&w<=82)||w>=95?'rain':(w===3||w===45||w===48)?'cloudy':'clear')}).catch(()=>clearTimeout(to))};
wxFetch();setInterval(wxFetch,30*60*1000);
const ambient=()=>{if(season==='summer'&&nightT>.5&&Math.random()<.5){[0,.09,.18,.27].forEach(d=>setTimeout(()=>tone(4300,0,.05,.012,'triangle'),d*1000));return}
 if(nightT<.5&&season!=='winter'&&Math.random()<.6){const b=2600+Math.random()*900;[0,.14,.28].forEach((d,i)=>setTimeout(()=>tone(b,b*1.25,.12,.025),d*1000+i))}};
