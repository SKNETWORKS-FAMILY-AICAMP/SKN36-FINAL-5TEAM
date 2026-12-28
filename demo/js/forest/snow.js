// 겨울 눈길: 걸은 자리에 남는 발자국과 뽀드득 소리
// 겨울이면 날씨와 상관없이 나온다. 온실 안, 다리, 시냇물과 연못 위에는 남기지 않는다. 눈이 내리는 날에는 더 빨리 덮인다
// ---- 발자국: 오래된 것부터 다시 써서 늘 PRN개까지만, 한 번에 그린다
const PRN=96,PR={i:0,a:new Float32Array(PRN),n:0};
const prG=new T.PlaneGeometry(.36,.56);prG.rotateX(-PI/2);
const prA=new T.InstancedBufferAttribute(new Float32Array(PRN),1);prA.setUsage(T.DynamicDrawUsage);prG.setAttribute('aA',prA);
// 바닥 색에 곱해서 눌린 눈처럼 푸르스름하게 어둡게 한다. 밤과 낮, 안개에 저절로 어울린다
const prM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
 vertexShader:'attribute float aA;varying float vA;varying vec2 vU;void main(){vA=aA;vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:'varying float vA;varying vec2 vU;float e(vec2 c,vec2 r){return 1.-smoothstep(.62,1.,length((vU-c)/r));}void main(){float s=max(max(e(vec2(0.,.34),vec2(.9,.66)),e(vec2(0.,-.46),vec2(.76,.54))),e(vec2(0.,-.05),vec2(.7,.7)));float rim=smoothstep(.1,.9,s)*(1.-.25*smoothstep(-.4,.9,vU.y));gl_FragColor=vec4(mix(vec3(1.),vec3(.64,.71,.82),rim*vA),1.);}'});
const prints=new T.InstancedMesh(prG,prM,PRN);prints.frustumCulled=false;prints.renderOrder=1;prints.visible=false;scene.add(prints);
const prO=new T.Object3D(),onSnow=(x,z)=>season==='winter'&&!(Math.abs(x-GH.x)<6.35&&Math.abs(z-GH.z)<4.85)&&!bridgeY({x,z})&&Math.hypot((x-POND.x)/1.12,z-POND.z)>POND.r+.5&&dmin(sP,x,z)>2.1;
const stamp=(c,side)=>{const a=c.g.rotation.y,x=c.g.position.x+Math.cos(a)*side*.17+Math.sin(a)*.15,z=c.g.position.z-Math.sin(a)*side*.17+Math.cos(a)*.15;if(!onSnow(x,z))return false;
 const i=PR.i;PR.i=(i+1)%PRN;prO.position.set(x,.066+i*.00004,z);prO.rotation.set(0,a+PI+side*-.1,0);prO.updateMatrix();prints.setMatrixAt(i,prO.matrix);prints.instanceMatrix.needsUpdate=true;PR.a[i]=1;return true};
// ---- 뽀드득 소리: 숲 소리가 켜져 있을 때, 내 발이 닿는 순간에만 작게
// 직접 녹음한 소리로 바꾸려면 sounds/에 파일을 넣고 SNOW_REC에 이름을 적는다. 만드는 법은 demo/README.md에 있다
const SNOW_REC='',SNOW_LEN=.6; // SNOW_LEN: 녹음에 든 한 걸음의 길이(초). 여러 걸음을 이 간격으로 이어 두면 돌아가며 쓴다
// 걸음보다 소리를 느긋하게: 1은 한 발은 또렷하게 한 발은 아주 옅게, 2는 두 걸음에 한 번 더 길게. [길이(초), 다른 발의 크기]
const SNOW_KIND=1,SNOW_SOFT={1:[.42,.2],2:[.58,0]}[SNOW_KIND];
let snB=null,snRec=null,snLast=-1;
// 눈이 눌려 알갱이가 잇달아 부서지는 소리를 다섯 가지 만들어 둔다
const madeSnow=()=>[0,1,2,3,4].map(()=>{const sr=ac.sampleRate,len=SNOW_SOFT[0]*(.92+Math.random()*.16),n=Math.floor(sr*len),b=ac.createBuffer(1,n,sr),d=b.getChannelData(0),R=Math.random;
 for(let t=.004,k=0;t<len-.03;k++){const u=t/len,f=700+900*u+R()*900,am=(u<.3?u/.3:Math.pow(1-(u-.3)/.7,1.4))*(.45+R()*.55),q=Math.floor(sr*(.008+R()*.016)),s=Math.floor(t*sr);let lp=0,hp=0;
  for(let i=0;i<q&&s+i<n;i++){const w=Math.sin(PI*i/q),x=R()*2-1;lp+=(x-lp)*.2;hp+=(lp-hp)*.05;d[s+i]+=am*w*((lp-hp)*1.7+Math.sin(2*PI*f*i/sr)*.3)}
  t+=(.006+R()*.009)*len/.3}
 let q=0;for(let i=0;i<n;i++)d[i]=q+=(d[i]-q)*.26; // 날카로운 소리를 깎아 폭신하게
 let m=0;for(const v of d)m=Math.max(m,Math.abs(v));for(let i=0;i<n;i++)d[i]/=m||1;return b});
const crunch=side=>{const amp=side>0?1:SNOW_SOFT[1];if(!amp||!sndOn||!ac||document.hidden)return;try{if(!snB)snB=madeSnow();
 if(SNOW_REC&&!snRec){snRec=1;loadSound(SNOW_REC,'GOYO_SNOW',.2).then(b=>{if(b)snRec=b})}
 const s=ac.createBufferSource(),g=ac.createGain(),rec=snRec&&snRec.duration,N=rec?Math.max(1,Math.floor(snRec.duration/SNOW_LEN+.1)):snB.length;let k=Math.floor(Math.random()*N);if(k===snLast)k=(k+1)%N;snLast=k;
 s.buffer=rec?snRec:snB[k];s.playbackRate.value=.92+Math.random()*.16;g.gain.value=(rec?.3:.075)*amp*(.85+Math.random()*.3);s.connect(g);
 if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=side*.15;g.connect(p).connect(ac.destination)}else g.connect(ac.destination);
 rec?s.start(0,k*SNOW_LEN,SNOW_LEN):s.start()}catch(e){}};
// ---- 걷는 동작에 맞춰 왼발, 오른발. 앞으로 뻗은 발이 바닥에 닿는 때(sin이 1이나 -1일 때)에 그 발 자리에 자국을 남긴다
const feet=new Map(),footStep=(c,ph)=>{const k=Math.floor((ph-PI/2)/PI),p=c.g.position;let f=feet.get(c);if(!f){feet.set(c,f={k,x:p.x,z:p.z});return}
 if(k===f.k)return;f.k=k;const d=Math.hypot(p.x-f.x,p.z-f.z);if(d<.3)return;f.x=p.x;f.z=p.z;if(d>4)return;const side=k%2?1:-1;if(stamp(c,side)&&c===me)crunch(side)};
const snowStep=(dt,t)=>{const w=season==='winter';if(!w){if(PR.n){PR.a.fill(0);prA.array.fill(0);prA.needsUpdate=true;PR.n=0;prints.visible=false}return}
 if(!landEl.classList.contains('on')){footStep(me,gait+me.phase);if(!reduce)footStep(walker,walkerGait+walker.phase);footStep(lib,libGait+lib.phase)}
 const v=dt/(WN.snow>.4?16:30);let n=0;for(let i=0;i<PRN;i++){if(PR.a[i]<=0)continue;PR.a[i]=Math.max(0,PR.a[i]-v);prA.array[i]=Math.min(1,PR.a[i]*2.2);n++}
 if(n||PR.n)prA.needsUpdate=true;PR.n=n;prints.visible=n>0};
