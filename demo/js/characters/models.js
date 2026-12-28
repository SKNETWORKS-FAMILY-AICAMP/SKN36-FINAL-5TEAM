// Blender로 만든 3D 모델을 불러와 기본 도형과 바꾸기
// ---- Blender models (models/goyo_models.js holds the .glb files as base64, made in Blender by script). If a file fails to load, the hand-built shapes above stay.
const MODELS=new Promise((ok,no)=>{if(window.GOYO_GLB)return ok();const s=document.createElement('script');s.src='models/goyo_models.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const GLB=async u=>{await MODELS;const b64=window.GOYO_GLB&&window.GOYO_GLB[u];if(!b64)throw new Error(u);const bs=atob(b64),ua=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)ua[i]=bs.charCodeAt(i);const buf=ua.buffer,dv=new DataView(buf);let o=12,J,B;
 while(o<buf.byteLength){const n=dv.getUint32(o,true),ty=dv.getUint32(o+4,true);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,n)));else if(ty===0x004E4942)B=buf.slice(o+8,o+8+n);o+=8+n}
 const acc=i=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];return new T.BufferAttribute(new C(B,(v.byteOffset||0)+(a.byteOffset||0),a.count*k),k)};
 const SH={Eye:60,EyeHi:60,Glasses:40,Ceramic:30,Band:20,Saucer:20,Onggi:10,OnggiRim:10};
 const mt=(J.materials||[]).map(m=>{const p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1],c=new T.Color(f[0],f[1],f[2]).convertLinearToSRGB();
  if(m.name==='Glow')return G(c.getHex(),.35);
  const e={color:c,shininess:SH[m.name]||0,specular:SH[m.name]?0x2a2a2a:0};
  if(f[3]<1||m.alphaMode==='BLEND')Object.assign(e,{transparent:true,opacity:Math.max(f[3],.22),depthWrite:false,side:T.DoubleSide,shininess:60,specular:0xffffff});
  const x=new T.MeshPhongMaterial(e);x.name=m.name;return x});
 const ms=J.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();g.setAttribute('position',acc(p.attributes.POSITION));if(p.attributes.NORMAL!==undefined)g.setAttribute('normal',acc(p.attributes.NORMAL));else g.computeVertexNormals();
  if(p.indices!==undefined)g.setIndex(acc(p.indices));const x=new T.Mesh(g,p.material!==undefined?mt[p.material]:M(0xffffff,false));x.castShadow=x.receiveShadow=!x.material.transparent;return x}));
 const N={},mk=i=>{const d=J.nodes[i],g=new T.Group();g.name=d.name||'';if(d.mesh!==undefined)ms[d.mesh].forEach(x=>g.add(x.clone()));
  if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);(d.children||[]).forEach(c=>g.add(mk(c)));N[g.name]=g;return g};
 (J.scenes[J.scene||0].nodes).forEach(mk);return N};
const geoOf=n=>{let g=null;n.traverse(x=>{if(x.isMesh&&!g)g=x.geometry});return g};
GLB('treeparts').then(N=>{[[blobs,'canopy'],[cones,'pinetier'],[trunks,'trunk'],[rocks,'rock']].forEach(([im,n])=>{const g=geoOf(N[n]);if(g)im.geometry=g})}).catch(e=>console.warn('tree models',e));
let CHN=null,meKind='f';
const ME_LOOK={f:{hair:0x8a6450,cloth:0xfdf3e6,apron:0xf8dc97,pants:0xe9dccb,hat:0xf4a77e},m:{hair:0x4a382e,cloth:0xcfe4ef,apron:0xf8dc97,pants:0xbcd3e0,hat:0}};
// 한 덩어리로 만든 바지와 신발에서 한쪽 다리(k=-1은 x<0, 1은 x>0)만 떼어 엉덩이 기준으로 옮긴다. 같은 모델은 한 번만 자른다
const LEGG=new Map(),legHalf=(g0,k,pv)=>{const key=g0.uuid+k;if(LEGG.has(key))return LEGG.get(key);const g=g0.index?g0.toNonIndexed():g0,P=g.attributes.position,names=Object.keys(g.attributes),out={};names.forEach(n=>out[n]=[]);
 for(let i=0;i<P.count;i+=3){if((P.getX(i)+P.getX(i+1)+P.getX(i+2))*k<=0)continue;
  for(let j=0;j<3;j++)names.forEach(n=>{const A=g.attributes[n];for(let q=0;q<A.itemSize;q++)out[n].push(A.array[(i+j)*A.itemSize+q])})}
 const h=new T.BufferGeometry();names.forEach(n=>h.setAttribute(n,new T.Float32BufferAttribute(out[n],g.attributes[n].itemSize)));h.translate(-pv.x,-HIP,-pv.z);LEGG.set(key,h);return h};
const dressC=c=>{if(!CHN)return;const N=CHN,o=c.o,k=c===lib?'danbi':(c===me&&meKind==='m')?'guestm':'guest',ak=k==='guestm'?'guest':k;
 const dress=src=>{const x=src.clone();x.position.set(0,0,0);const cm={Skin:o.skin,Cloth:o.cloth,Apron:o.apron,Pants:o.pants,Hair:o.hair,Hat:o.hat||0xf4a77e};
  x.traverse(m=>{if(!m.isMesh)return;m.castShadow=m.receiveShadow=true;if(cm[m.material.name]!==undefined){m.material=m.material.clone();m.material.color.setHex(cm[m.material.name]);if(m.material.name==='Skin'&&m.material.emissive){m.material.emissive.setHex(0xffd9c4);m.material.emissiveIntensity=.2}}});return x};
 (c.mdl||[]).forEach(x=>x.parent&&x.parent.remove(x));
 c.b.children.filter(x=>x.isMesh).forEach(x=>c.b.remove(x));[c.aL,c.aR,c.lL,c.lR].forEach(a=>a.children.filter(x=>x.isMesh).forEach(x=>a.remove(x)));
 const body=dress(N[k+'_body']),legs=[],halves=[];body.traverse(m=>{if(m.isMesh&&(m.material.name==='Pants'||m.material.name==='Shoe'))legs.push(m)});
 legs.forEach(m=>{m.parent.remove(m);[[c.lL,-1],[c.lR,1]].forEach(([l,k])=>{const x=new T.Mesh(legHalf(m.geometry,k,l.position),m.material);x.castShadow=x.receiveShadow=true;halves.push([l,x])})});
 c.mdl=[...halves,[c.b,body],[c.aL,dress(N[ak+'_armL'])],[c.aR,dress(N[ak+'_armR'])]];
 if(k!=='danbi'&&o.hat)c.mdl.push([c.b,dress(N.guest_hat)]);
 c.mdl=c.mdl.map(([p,x])=>(p.add(x),x))};
const setMe=k=>{meKind=k==='m'?'m':'f';Object.assign(me.o,ME_LOOK[meKind]);if(!me.o.hat)delete me.o.hat;dressC(me);try{localStorage.setItem('gy-avatar',meKind)}catch(e){}};
GLB('chars').then(N=>{CHN=N;all.forEach(dressC)}).catch(e=>console.warn('character models',e));
GLB('props').then(N=>{
 if(BENCH.g){BENCH.objs.forEach(x=>x.visible=false);const b=N.bench.clone();b.position.set(0,0,.4);BENCH.g.add(b)}
 LANT.forEach(L=>{L.objs.forEach(x=>x.visible=false);const p=N.lantern_pole.clone();p.position.set(L.x,0,L.z);p.scale.set(1,L.h,1);L.par.add(p);const h=N.lantern_head.clone();h.position.set(L.x,L.h,L.z);L.par.add(h)});
 GHS.cases.forEach(([x,o])=>{o.visible=false;if(x!==null){const s=N.shelf.clone();s.position.set(x,.2,-4);GHS.g.add(s)}})}).catch(e=>console.warn('prop models',e));
GLB('glasshouse').then(N=>{GHS.shell.forEach(x=>x.visible=false);['gh_frame','gh_glass'].forEach(n=>{const o=N[n].clone();o.traverse(m=>{if(m.isMesh&&m.material.transparent)m.castShadow=false});GHS.g.add(o)})}).catch(e=>console.warn('glasshouse model',e));
GLB('cups').then(N=>{[[mug,[0,2,3],'cup_mug'],[tea,[0,2,3],'cup_tea'],[bowl,[0,2],'cup_bowl'],[ice,[0],'cup_ice']].forEach(([v,hide,n])=>{const old=hide.map(i=>v.children[i]);old.forEach(x=>x.visible=false);const o=N[n].clone();o.position.set(0,0,0);const noS=n==='cup_mug'?['Saucer']:n==='cup_tea'?['Ceramic','Band']:[];o.traverse(m=>{if(m.isMesh&&noS.includes(m.material.name))m.visible=false});v.add(o)})}).catch(e=>console.warn('cup models',e));

const HINT0=document.getElementById('hint').innerHTML;
window.GY=window.GY||{};
