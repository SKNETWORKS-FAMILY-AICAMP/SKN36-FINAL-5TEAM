// 새, 나뭇잎, 반딧불, 별과 달, 해
// birds, leaves, fireflies, sparkles
const birds=[];for(let i=0;i<6;i++){const b=new T.Group();[-1,1].forEach(k=>{const w=new T.Mesh(new T.ConeGeometry(.18,.7,3),M(0x7a6a5e));w.rotation.z=k*PI/2;w.position.x=k*.32;b.add(w)});b.userData={r:12+rnd()*16,s:.15+rnd()*.15,o:rnd()*6,h:13+rnd()*6,cx:(rnd()-.5)*90,cz:WC+(rnd()-.5)*50};scene.add(b);birds.push(b)}
const leafGeo=new T.PlaneGeometry(.18,.12);const pM=[0,1,2,3].map(()=>new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));const leaves=[];for(let i=0;i<140;i++){const m=new T.Mesh(leafGeo,pM[i%4]);m.userData={o:rnd()*10,x:(rnd()-.5)*26,z:(rnd()-.5)*26,sp:.6+rnd()*.6,i};m.visible=false;scene.add(m);leaves.push(m)}
const fireM=new T.MeshBasicMaterial({color:0xfff1a8,transparent:true,opacity:0,fog:false});const flies=[];for(let i=0;i<70;i++){const t=rnd(),p=path.getPointAt(t);const m=new T.Mesh(new T.SphereGeometry(.06,5,4),fireM);m.userData={x:p.x+(rnd()-.5)*12,z:p.z+(rnd()-.5)*12,o:rnd()*6};scene.add(m);flies.push(m)}
const starP=[];for(let i=0;i<520;i++){const a=rnd()*PI*2,e=.12+rnd()*1.35;starP.push(Math.cos(a)*Math.cos(e)*120,Math.sin(e)*120,Math.sin(a)*Math.cos(e)*120)}
const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.Float32BufferAttribute(starP,3));
// night sky: soft round stars in two sizes that twinkle, and a crescent moon with a warm halo
const cvT=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);return t};
const dotT=cvT(64,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,250,232,.85)');r.addColorStop(1,'rgba(255,250,232,0)');g.fillStyle=r;g.fillRect(0,0,n,n)});
const starM=new T.PointsMaterial({color:0xfffbe8,size:3.2,map:dotT,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false,blending:T.AdditiveBlending});scene.add(new T.Points(starGeo,starM));
const bigP=[];for(let i=0;i<46;i++){const a=rnd()*PI*2,e=.3+rnd()*1.1;bigP.push(Math.cos(a)*Math.cos(e)*118,Math.sin(e)*118,Math.sin(a)*Math.cos(e)*118)}
const bigGeo=new T.BufferGeometry();bigGeo.setAttribute('position',new T.Float32BufferAttribute(bigP,3));
const star2M=new T.PointsMaterial({color:0xfff3c8,size:7,map:dotT,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false,blending:T.AdditiveBlending});scene.add(new T.Points(bigGeo,star2M));
const mkMoon=ph=>cvT(256,(g,n)=>{const c=n/2,R=n*.36;const r=g.createRadialGradient(c-R*.3,c-R*.3,R*.1,c,c,R);r.addColorStop(0,'#fffbea');r.addColorStop(1,'#f6e3b0');g.fillStyle=r;g.beginPath();g.arc(c,c,R,0,PI*2);g.fill();
 g.fillStyle='rgba(214,190,140,.16)';[[-.25,-.1,.16],[.05,.28,.11],[-.05,.02,.07],[.3,-.3,.09],[-.38,.25,.08]].forEach(([x,y,q])=>{g.beginPath();g.arc(c+x*R,c+y*R,q*R,0,PI*2);g.fill()});
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';if(ph==='cres'){g.beginPath();g.arc(c-R*.32,c-R*.08,R*.96,0,PI*2);g.fill()}else if(ph==='half')g.fillRect(0,0,c,n)});
// moon shape by season: spring crescent, summer half, autumn and winter full
const MOONS={spring:mkMoon('cres'),summer:mkMoon('half'),autumn:mkMoon('full'),winter:mkMoon('full')},moonT=MOONS.spring;
const haloT=cvT(256,(g,n)=>{const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);r.addColorStop(0,'rgba(255,240,200,.1)');r.addColorStop(.12,'rgba(255,240,200,.14)');r.addColorStop(.35,'rgba(255,236,190,.1)');r.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=r;g.fillRect(0,0,n,n)});
const moonM=new T.SpriteMaterial({map:moonT,transparent:true,opacity:0,fog:false,depthWrite:false}),haloM=new T.SpriteMaterial({map:haloT,transparent:true,opacity:0,fog:false,depthWrite:false,blending:T.AdditiveBlending});
const moon=new T.Sprite(moonM),halo=new T.Sprite(haloM);const MOON=new T.Vector3(.014,.124,-.992).normalize().multiplyScalar(112);
moon.position.copy(MOON);moon.scale.set(12,12,1);halo.position.copy(MOON).multiplyScalar(1.01);halo.scale.set(46,46,1);moon.renderOrder=halo.renderOrder=-1;scene.add(halo,moon);
const sunT=cvT(256,(g,n)=>{const c=n/2,r=g.createRadialGradient(c,c,0,c,c,c);r.addColorStop(0,'rgba(255,250,228,1)');r.addColorStop(.13,'rgba(255,240,190,1)');r.addColorStop(.17,'rgba(255,222,150,.55)');r.addColorStop(.45,'rgba(255,214,140,.16)');r.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=r;g.fillRect(0,0,n,n)});
const sunM=new T.SpriteMaterial({map:sunT,transparent:true,opacity:1,fog:false,depthWrite:false}),sunS=new T.Sprite(sunM);sunS.scale.set(42,42,1);sunS.renderOrder=-1;scene.add(sunS);
const sparkM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8});const sparks=[];for(let i=0;i<50;i++){const m=new T.Mesh(new T.PlaneGeometry(.25,.06),sparkM);m.rotation.x=-PI/2;m.userData={u:rnd(),off:(rnd()-.5)*2.4};scene.add(m);sparks.push(m)}
