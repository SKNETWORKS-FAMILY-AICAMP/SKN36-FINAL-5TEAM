// 사계절과 낮·밤: 색, 꽃, 음료 메뉴, 바꾸는 버튼
// ---- seasons × day/night ----
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];const hsh=i=>(i*.6180339)%1;
const SEAS={
 spring:{ko:'봄',walk:'꽃길',dayName:'벚꽃과 철쭉이 활짝 핀 숲길',nightName:'철쭉 그림자 봄밤',sip:'향긋한 봄 차',
  day:[0xbcdcee,0xf8eef0,0xf3ece6],night:[0x3d4577,0x9a8db4,0x8a88b0],hemiD:0xfff6f0,hemiN:0xd6c8ee,gnd:0xa8d488,sunC:0xfff2e4,sun:.66,
  ground:0xa9d77e,path:[0xd8c49c,0xe6d6b2],bank:0x86bf62,water:0x7fae98,shine:0xcfe8de,ice:0,shaft:.14,spot:.3,fly:.55,snow:0,can:1,lit:0,pad:1,flw:1.7,blm:1,
  part:{n:120,cols:[0xfbd3e2,0xffffff,0xf6a6c9,0xfbe4ec],fall:1,sway:1,amp:1.2,spin:1,size:.7,night:true},
  drinks:['벚꽃 밀크티','캐모마일 꿀 라테','쑥 라테','숲 향 녹차']},
 summer:{ko:'여름',walk:'수국 숲길',dayName:'수국과 배롱나무꽃이 핀 여름 숲길',nightName:'반딧불 여름밤',sip:'시원한 음료',
  day:[0x4f9fe6,0xcfe8f4,0xc2dcc6],night:[0x1f2f5c,0x5a6f9e,0x4f6290],hemiD:0xfffbe8,hemiN:0xc4cdee,gnd:0x5f9a4a,sunC:0xfff6d8,sun:.86,
  ground:0x64a04c,path:[0xc9b48e,0xd9c6a2],bank:0x579446,water:0x6fa894,shine:0xd2ecdf,ice:0,shaft:.18,spot:.36,fly:1,snow:0,can:1.06,lit:0,pad:1,flw:1.5,blm:1.35,
  part:{n:14,cols:[0x5fa858,0x4f9a4c,0x7cbf6a,0x6db462],fall:.8,sway:.8,amp:.8,spin:1,size:1,night:false},
  drinks:['청귤 에이드','냉침 캐모마일','보리 냉침차','민트 아이스티']},
 autumn:{ko:'가을',walk:'단풍길',dayName:'단풍잎이 융단처럼 깔린 숲길',nightName:'달빛 단풍길',sip:'따뜻한 차',
  day:[0x5d9ddc,0xd9e8f2,0xeadfcd],night:[0x2f3358,0x7a6f92,0x6f6a8a],hemiD:0xfff2dc,hemiN:0xdcc4dc,gnd:0xb88a56,sunC:0xffe2b4,sun:.76,
  ground:0xb58a58,path:[0xcfad84,0xdcc09a],bank:0xa88a56,water:0x6f9cc0,shine:0xd9e8f2,ice:0,shaft:.16,spot:.3,fly:.2,snow:0,can:1,lit:1,pad:1,flw:.9,blm:0,
  part:{n:130,cols:[0xd9361e,0xe8542a,0xf2a03a,0xe8c040],fall:1.1,sway:1.2,amp:1.4,spin:1.3,size:1.1,night:true},
  drinks:['구운 사과 시나몬티','캐모마일 꿀 라테','군고구마 라테','유자 홍차']},
 winter:{ko:'겨울',walk:'눈길',dayName:'상고대가 핀 눈 숲길',nightName:'별빛 눈길',sip:'몸을 녹일 따뜻한 차',
  day:[0x6aa4dc,0xdde9f3,0xe6edf3],night:[0x1e2a4a,0x6f80a8,0x7584a8],hemiD:0xf4f8ff,hemiN:0xc8d2f0,gnd:0xdfe6ec,sunC:0xf4f8ff,sun:.66,
  ground:0xf0f4f7,path:[0xe1ddd6,0xedeae5],bank:0xeef2f5,water:0x4c5d68,shine:0x8fa3ae,ice:.35,shaft:.07,spot:.12,fly:0,snow:1,can:.62,lit:0,pad:0,flw:.6,blm:0,
  part:{n:140,cols:[0xffffff,0xffffff,0xf4f8ff,0xffffff],fall:.55,sway:.6,amp:1.6,spin:.4,size:.6,night:true},
  drinks:['따뜻한 유자차','캐모마일 꿀 라테','시나몬 핫초코','생강 대추차']}};
const SKEYS=['spring','summer','autumn','winter'];
// colours sampled by eye from the National Arboretum photos (국립수목원.zip)
const recol=(s,cat,base,i)=>{const r=hsh(i),gi=Math.floor(i/3);
 if(cat==='trunk'||cat==='x')return base;
 // zone plants: bamboo stays green all year, willows and reeds turn gold, maples go deep red, the entrance bed follows the season's flower
 if(cat==='bamboo')return s==='winter'?pick([0x7fa676,0x8aae7c],i):s==='autumn'?pick([0x9fbf62,0xa8c46a,0x8fb85e],i):pick([0x8fbf6a,0x9cc876,0x86b862],i);
 if(cat==='bleaf')return s==='winter'?(r<.55?pick([0xf4f7fa,0xe8eef4],i):pick([0x4f8a5a,0x5a9462],i)):s==='summer'?pick([0x3f8a42,0x4f9a4c,0x478f48],i):s==='autumn'?pick([0x6f9a4a,0x86a650,0x9aae58],i):pick([0x6fb85a,0x82c466,0x5fa850],i);
 if(cat==='willow')return s==='spring'?pick([0xc4e68a,0xb9e070,0xd2ec9c],i):s==='summer'?pick([0x6aa84e,0x78b45a],i):s==='autumn'?pick([0xe8c040,0xd9b038,0xc8b050],i):pick([0xd8d4b8,0xe8eef0],i);
 if(cat==='reed')return s==='spring'?pick([0x9ccf5a,0x8cc04f],i):s==='summer'?pick([0x5f9a44,0x6aa84e],i):s==='autumn'?pick([0xe6d2a0,0xd9c08a,0xf0e0b8],i):pick([0xd8d0b8,0xeeeae0],i);
 if(cat==='maple')return s==='spring'?pick([0xb9e070,0xa8d65a,0xc4e68a],i):s==='summer'?pick([0x4f9a4c,0x3f8a42,0x5fa858],i):s==='autumn'?pick([0xc8201a,0xd9361e,0xe8542a,0xb81e1e,0xf07a2a],i):(r<.35?pick([0xb9b0a8,0xa89e96],i):pick([0xf4f7fa,0xe8eef4],i));
 if(cat==='lav')return s==='spring'?pick([0xa98be8,0x9b7fe0,0xb9a0ee],i):s==='summer'?pick([0x8a6cc8,0x9b7fd4,0x7f5fc0],i):s==='autumn'?pick([0xa89cb8,0x9a8fa8,0xb8aa8a],i):pick([0xf4f7fa,0xe8eef4],i);
 if(cat==='mound')return s==='winter'?pick([0xe8eef2,0xdfe7ea],i):s==='autumn'?pick([0x8a9a78,0x98a482],i):pick([0x8aae84,0x96b88e,0x80a67a],i);
 if(cat==='hedge')return s==='winter'?pick([0xe9eff2,0xdde6e8],i):s==='autumn'?pick([0x5f7f42,0x6a8a48],i):pick([0x5f8f4f,0x578848],i);
 if(cat==='fbed')return s==='spring'?pick([0xe0559a,0xf07fb4,0xffffff,0xf4a3c8,0xd84a8a],i):s==='summer'?pick([0x5f86f0,0x86a6f4,0xa98be8,0xf6f8ea,0x7a9cf2],i):s==='autumn'?pick([0xf28cb4,0xffffff,0xc94d8c,0xf6b5cf,0xe86a8a],i):pick([0xf4f7fa,0xeef2f6],i);
 if(cat==='padf')return s==='summer'?pick([0xf28cb4,0xf6a8c8,0xffffff],i):s==='spring'?0xf2d23a:s==='autumn'?0xb59a52:0xf4f7fa;
 if(s==='spring'){ // fresh lime new leaves, royal azalea, purple chive, pond with lily pads
  if(cat==='leaf')return r<.38?pick([0xfbd3e2,0xf8c0d6,0xffffff,0xfbe4ec,0xf6b5cf],i):pick([0xa8d65a,0xb9e070,0x9ccf4f,0xc4e68a,0x8fc85a],i);
  if(cat==='accent')return pick([0xfbd3e2,0xf8c0d6,0xffffff],i);
  if(cat==='bloom')return pick([0xe0559a,0xf07fb4,0xd84a8a,0xffffff,0xf4a3c8,0xc94d8c],i);
  if(cat==='birch')return pick([0xc4e68a,0xd2ec9c],i);
  if(cat==='pine')return pick([0x5f9a62,0x6fa86c,0x58925c],gi);
  if(cat==='bush')return pick([0x9ccf4f,0xa8d65a,0x8fc85a],i);
  if(cat==='grass')return 0x8cc85a;
  if(cat==='flower')return pick([0xb48ad8,0xf6e04a,0xffffff,0xf8c0d6,0xc9a0e8,0xf28cb4],i);
  if(cat==='pad')return pick([0x7fae4a,0x6f9e42],i);
  return base}
 if(s==='summer'){ // deep lush green, mist, hydrangea (annabelle white, blue, lavender, pink)
  if(cat==='leaf')return pick([0x3f8a42,0x4f9a4c,0x5fa858,0x478f48,0x367d3c],i);
  if(cat==='accent')return pick([0xd9468f,0xe25a9e,0xc83a80],i);
  if(cat==='birch')return pick([0x5fa04e,0x6aaa58],i);
  if(cat==='bloom')return pick([0x5f86f0,0x86a6f4,0xa98be8,0xf6f8ea,0xec8fc8,0x7a9cf2],i);
  if(cat==='pine')return pick([0x3f7a52,0x47845a,0x386f4a],gi);
  if(cat==='bush')return pick([0x3f8a42,0x4f9a4c,0x478f48],i);
  if(cat==='grass')return 0x5a9a44;
  if(cat==='flower')return pick([0xf08a2a,0xf6c81e,0xffffff,0xf27a1a,0xe8a4d0],i);
  if(cat==='pad')return pick([0x5f9a3a,0x4f8a34],i);
  return base}
 if(s==='autumn'){ // vivid maple reds and oranges, golden yellows, a few greens left, red leaf carpet
  if(cat==='leaf')return r<.1?pick([0x8faa4a,0x9fb050],i):pick([0xd9361e,0xe8542a,0xf07a2a,0xf2a03a,0xe8c040,0xc8281e,0xe86a2a],i);
  if(cat==='accent')return pick([0xc0201a,0xd9361e,0xb81e1e],i);
  if(cat==='birch')return pick([0xf0c838,0xe8b830],i);
  if(cat==='pine')return pick([0x3f6e4a,0x47785a,0x386442],gi);
  if(cat==='bush')return pick([0xc84a2a,0xe07a34,0xb8862e,0x9a5a2e,0xd9a640],i);
  if(cat==='grass')return 0xb89a5a;
  if(cat==='flower')return pick([0xe8632a,0xf2c040,0xffffff],i);
  if(cat==='litter')return pick([0xc8321e,0xe0582a,0xe88a2e,0xd8a63a,0x9a5a30,0xb84a28,0xd9361e],i);
  if(cat==='pad')return pick([0x9a8a3a,0xa8783a],i);
  return base}
 // winter: rime frost on bare crowns, snow-laden dark conifers, dark open water
 if(cat==='leaf'||cat==='accent')return r<.35?pick([0xb9b0a8,0xa89e96],i):pick([0xf4f7fa,0xe8eef4,0xdde5ed],i);
 if(cat==='bush')return pick([0xf4f7fa,0xe9eff4,0xdfe8ee],i);
 if(cat==='birch')return pick([0xeef3f6,0xe2e8ee],i);
 if(cat==='pine')return i%3===2?0xf2f6f9:i%3===1?0x8fa9a0:0x3f6a52;
 if(cat==='grass')return 0xdfe7e6;
 if(cat==='flower')return 0xf4f7fa;
 if(cat==='rock')return pick([0xe6ecef,0xd5dde2],i);
 return base};
const inst=[trunks,cones,blobs,rocks,small,grass,litter,pads,bloom,culms,bleaf,birchT,reeds,fbed,lav,mound,hedge].map(m=>({m,tgt:new Float32Array(m.instanceColor.array.length)}));
const C=h=>new T.Color(h);
const L={dTop:C(0),dBot:C(0),dFog:C(0),nTop:C(0),nBot:C(0),nFog:C(0),hemiD:C(0),hemiN:C(0),gnd:C(0),sunC:C(0),ground:C(0),p1:C(0),p2:C(0),bank:C(0),water:C(0),shine:C(0),sun:0,ice:0,shaft:0,spot:0,fly:0,snow:0,can:1,lit:0,pad:0,flw:1,blm:0};
const TG={};Object.keys(L).forEach(k=>TG[k]=typeof L[k]==='number'?0:C(0));
let season='spring',mixT=0;const mTgt=seasonMats.map(()=>C(0));
const setTargets=s=>{const P=SEAS[s];
 [['dTop',P.day[0]],['dBot',P.day[1]],['dFog',P.day[2]],['nTop',P.night[0]],['nBot',P.night[1]],['nFog',P.night[2]],['hemiD',P.hemiD],['hemiN',P.hemiN],['gnd',P.gnd],['sunC',P.sunC],['ground',P.ground],['p1',P.path[0]],['p2',P.path[1]],['bank',P.bank],['water',P.water],['shine',P.shine]].forEach(([k,v])=>TG[k].setHex(v));
 ['sun','ice','shaft','spot','fly','snow','can','lit','pad','flw','blm'].forEach(k=>TG[k]=P[k]);
 inst.forEach(({m,tgt})=>{(m.userData.c||[]).forEach(([cat,base],i)=>{tc.setHex(recol(s,cat,base,i));tgt[i*3]=tc.r;tgt[i*3+1]=tc.g;tgt[i*3+2]=tc.b})});
 seasonMats.forEach(([m,cat,base,i],j)=>mTgt[j].setHex(recol(s,cat,base,i+7)));
 P.part.cols.forEach((c,i)=>pM[i].color.setHex(c))};
const stepSeason=dt=>{if(mixT<=0)return;mixT-=dt;const k=mixT<=0?1:Math.min(1,dt*2.2);
 Object.keys(L).forEach(key=>{if(typeof L[key]==='number')L[key]+=(TG[key]-L[key])*k;else L[key].lerp(TG[key],k)});
 inst.forEach(({m,tgt})=>{const a=m.instanceColor.array,n=m.count*3;for(let i=0;i<n;i++)a[i]+=(tgt[i]-a[i])*k;m.instanceColor.needsUpdate=true});
 seasonMats.forEach(([m],j)=>m.color.lerp(mTgt[j],k));
 snowCaps.forEach(o=>o.visible=L.snow>.5);litter.visible=L.lit>.5;pads.visible=L.pad>.5;
 bloom.visible=L.blm>.02;
 SCL.forEach(g=>{const v=L[g.key];if(Math.abs(v-g.now)<=.002)return;g.now=v;g.idx.forEach(([i,p,q,sc])=>{dummy.position.copy(p);dummy.quaternion.copy(q);dummy.scale.copy(sc).multiplyScalar(Math.max(v,.001));dummy.updateMatrix();g.m.setMatrixAt(i,dummy.matrix)});g.m.instanceMatrix.needsUpdate=true})};
// per-season scale: bare winter crowns, bigger flowers in bloom season, flower clusters on bushes
const SCL=[[blobs,['leaf','accent','birch','maple'],'can'],[small,['flower'],'flw'],[bloom,['bloom'],'blm']].map(([m,cats,key])=>{const idx=[];(m.userData.c||[]).forEach(([cat],i)=>{if(!cats.includes(cat))return;const mx=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();m.getMatrixAt(i,mx);mx.decompose(p,q,sc);idx.push([i,p,q,sc])});return {m,key,idx,now:1}});
const warmBounce=new T.Color(0xe8d2bc);
const applyTime=k=>{skyU.top.value.copy(L.dTop).lerp(L.nTop,k);skyU.bot.value.copy(L.dBot).lerp(L.nBot,k);scene.fog.color.copy(L.dFog).lerp(L.nFog,k);
 hemi.color.copy(L.hemiD).lerp(L.hemiN,k);hemi.groundColor.copy(L.gnd).lerp(warmBounce,.5);hemi.intensity=.58-.04*k;sun.color.copy(L.sunC);sun.intensity=L.sun-(L.sun-.24)*k;
 ghLight.intensity=.5+1.2*k;shM.opacity=L.shaft*(1-k);spotM.opacity=L.spot*(1-k);fireM.opacity=k*L.fly;starM.opacity=k*.95;star2M.userData.k=k;moonM.opacity=k;haloM.opacity=k*.9;moon.visible=halo.visible=k>.01;sunM.opacity=1-k;sunS.visible=k<.99;
 glows.forEach(([m,b])=>m.emissiveIntensity=b+(.6-b)*k);birchT.material.emissiveIntensity=k*.32;
 groundM.color.copy(L.ground);pathM1.color.copy(L.p1);pathM2.color.copy(L.p2);bankM.color.copy(L.bank);water.color.copy(L.water);water.opacity=.92+.08*L.ice;shineM.color.copy(L.shine);shineM.opacity=.6*(1-L.ice)};

let night=0,nightT=0;const tB=document.getElementById('time'),hintEl=document.getElementById('hint'),sBtns=[...document.querySelectorAll('#seasons button')];
let toastT=null;const toast=()=>{const P=SEAS[season];hintEl.textContent=P.ko+' · '+(night?'밤':'낮')+(WXL[WX.k]?' · '+WXL[WX.k]:'')+'  '+(night?P.nightName:P.dayName);hintEl.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>hintEl.style.opacity=0,2600)};
const syncURL=()=>{try{history.replaceState(null,'','#'+season+'-'+(night?'night':'day')+(wxForced?'-'+wxForced:''))}catch(e){}};
const greet=log.querySelector('.l');
// 시연용 R 키: 겨울은 맑음과 눈, 다른 계절은 맑음과 비만 오간다. R로 켠 날씨는 계절을 바꾸면 그 계절에 맞게 바뀐다. 주소로 정한 날씨와 실제 서울 날씨는 그대로 둔다
let wxByKey=false;const wetOf=s=>s==='winter'?'snow':'rain';
const setSeason=(s,instant)=>{if(!SEAS[s])return;season=s;if(wxByKey&&wxForced!=='clear'&&wxForced!==wetOf(s)){wxForced=wetOf(s);setWeather(wxForced)}setTargets(s);mixT=instant?.001:2.6;
 sBtns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));
 if(greet)greet.textContent='저는 이 온실의 사서 단비예요. '+SEAS[s].walk+'은 어땠어요? 지금 마음을 한마디로 들려주면, 오늘 읽을 책 한 권과 '+SEAS[s].sip+' 한 잔을 골라 드릴게요.';
 if(instant)stepSeason(1);else{toast();syncURL()}};
const setNight=(v,instant)=>{night=v?1:0;tB.textContent=night?'낮으로 돌아가기':'밤 산책하기';tB.setAttribute('aria-pressed',!!night);if(instant)nightT=night;else{toast();syncURL()}};
tB.addEventListener('click',()=>setNight(!night));
sBtns.forEach(b=>b.addEventListener('click',()=>setSeason(b.dataset.s)));
addEventListener('hashchange',()=>{const h=location.hash.slice(1).split('-'),w=h.find(x=>WXK.includes(x));if(w&&w!==wxForced){wxForced=w;wxByKey=false;setWeather(w)}if(!SEAS[h[0]])return;if(h[0]!==season)setSeason(h[0]);if((h[1]==='night')!==!!night)setNight(h[1]==='night')});
// 글자 대신 자판의 자리(e.code)도 보아 한글 입력 상태에서도 듣는다. Ctrl+R 같은 브라우저 단축키에는 반응하지 않는다
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const i='1234'.indexOf(e.key),is=c=>e.code==='Key'+c||e.key.toLowerCase()===c.toLowerCase();if(i>=0)setSeason(SKEYS[i]);else if(is('N'))setNight(!night);else if(is('R')){wxForced=WX.k==='clear'?wetOf(season):'clear';wxByKey=true;setWeather(wxForced,true)}});
{let q={};try{q=Object.fromEntries(new URLSearchParams(location.search));const h=location.hash.slice(1).split('-');if(SEAS[h[0]]){q.season=h[0];q.time=h[1]}}catch(e){}
 const now=new Date(),mo=now.getMonth(),hr=now.getHours();
 setSeason(SEAS[q.season]?q.season:SKEYS[mo>=2&&mo<=4?0:mo>=5&&mo<=7?1:mo>=8&&mo<=10?2:3],true);
 setNight(q.time==='night'||(q.time!=='day'&&(hr>=19||hr<6)),true)}
