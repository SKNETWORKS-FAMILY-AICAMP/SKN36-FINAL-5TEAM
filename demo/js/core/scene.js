// three.js 무대: 화면, 카메라, 하늘, 빛, 재료, 도형을 만드는 짧은 도구
const T=THREE,PI=Math.PI;
let s=21;const rnd=()=>(s=s*16807%2147483647)/2147483647;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const WX={k:'clear'};
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,260);
scene.fog=new T.Fog(0xe6ecd6,16,72);

const skyU={top:{value:new T.Color(0xbfe0ee)},bot:{value:new T.Color(0xeef1dc)}};
scene.add(new T.Mesh(new T.SphereGeometry(140,24,12),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 p;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(bot,top,smoothstep(0.,.5,h)),1.);}'})));
const hemi=new T.HemisphereLight(0xfff6e8,0xa9c98e,.58);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff0d2,.66);sun.position.set(18,30,10);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:90});sun.shadow.bias=-.0006;scene.add(sun,sun.target);

const mats={};
const M=(c,flat=true)=>mats[c+'_'+flat]||(mats[c+'_'+flat]=new T.MeshPhongMaterial({color:c,flatShading:flat,shininess:0,specular:0}));
const glows=[];const G=(c,k)=>{const m=new T.MeshPhongMaterial({color:c,emissive:c,emissiveIntensity:k,shininess:0,specular:0});glows.push([m,k]);return m};
const add=(geo,mat,x,y,z,par)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(par||scene).add(m);return m};
const grp=(x,z,ry)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry||0;scene.add(g);return g};
const signTex=(txt,w,h,fs)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const t=new T.CanvasTexture(c);
 const d=()=>{x.fillStyle='#fffaf0';x.fillRect(0,0,w,h);x.strokeStyle='#d9bd94';x.lineWidth=10;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#5f7d55';x.font=`700 ${fs}px "Gowun Batang", serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+4);t.needsUpdate=true};
 const f=()=>document.fonts.load(`700 ${fs}px "Gowun Batang"`,txt).then(d).catch(()=>{}); // 쓸 글자를 알려 줘야 그 글자의 글꼴까지 받는다
 d();if(document.fonts){f();addEventListener('load',f)}return t};
