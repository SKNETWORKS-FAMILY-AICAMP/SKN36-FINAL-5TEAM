// 시점: 숲에서는 아바타 뒤를 따라가고, 온실에 들어가면 시점도 온실 안으로 들어간다
// 아바타는 도착하면 천천히 돌아서 보는 사람을 바라본다 (faceT: 바라볼 방향)
let faceT=null;
// 온실 안에서 단비와 마주할 때의 자리: 카메라(p)와 바라보는 곳(l). GH 기준
const SHOT={p:new T.Vector3(-1.5,2.75,3.1),l:new T.Vector3(3,1.72,1.1),z:1,on:false,k:0},gCam=new T.Vector3(),gLook=new T.Vector3(),gTmp=new T.Vector3();
const miniEl=document.getElementById('minifold');let inK=0,chatW=0,chatH=0,shX=0,shY=0,camZ=1;
// 대화창이 가리는 만큼 그림을 옆이나 위로 밀어, 단비와 아바타가 남은 자리 가운데에 보이게 한다
if(window.ResizeObserver)new ResizeObserver(()=>{chatW=chat.offsetWidth;chatH=chat.offsetHeight}).observe(chat);
const meetDanbi=now=>{SHOT.on=true;if(now){SHOT.k=1;inK=1}
 // 단비 쪽과 보는 사람 쪽 사이로 비스듬히 선다. 단비가 책을 꺼내러 갔어도 돌아올 자리를 본다
 const a=Math.atan2(HOME.x-me.g.position.x,HOME.z-me.g.position.z),c=Math.atan2(GH.x+SHOT.p.x-me.g.position.x,GH.z+SHOT.p.z-me.g.position.z);let d=c-a;d=Math.atan2(Math.sin(d),Math.cos(d));faceT=a+d*.62;yawT=c;if(now){me.g.rotation.y=faceT;faceT=null;yaw=c;yawT=null}}; // 둘러보는 방향도 같은 쪽으로 맞춰, 걷기 시작해도 화면이 튀지 않는다
const stepView=(dt,moving)=>{const hp=me.g.position,e=reduce?1:Math.min(1,dt*2.4),inside=inGHp(hp);
 if(moving)faceT=null;
 if(faceT!==null){let d=faceT-me.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));me.g.rotation.y+=d*Math.min(1,dt*4);if(Math.abs(d)<.01)faceT=null}
 if(!inside||moving||(drag&&drag.moved>8))SHOT.on=false;
 inK+=((inside?1:0)-inK)*e;SHOT.k+=((SHOT.on?1:0)-SHOT.k)*(SHOT.on||reduce?e:e*.6);
 gCam.set(hp.x+Math.sin(yaw)*dist,hp.y+2.3+dist*.17,hp.z+Math.cos(yaw)*dist);gLook.set(hp.x,hp.y+2,hp.z);
 if(inK>.01)ghLight.intensity-=.9*nightT*inK; // 밤에 안에서 보면 등불이 너무 밝아 줄인다
 if(inK>.001){ // 벽 안쪽으로 당긴다
  gTmp.set(Math.max(GH.x-5.6,Math.min(GH.x+5.6,gCam.x)),Math.min(gCam.y,3.5),Math.max(GH.z-3.4,Math.min(GH.z+4.2,gCam.z)));gCam.lerp(gTmp,inK);gLook.y-=.45*inK}
 if(SHOT.k>.001){gCam.lerp(gTmp.set(GH.x+SHOT.p.x,SHOT.p.y,GH.z+SHOT.p.z),SHOT.k);gLook.lerp(gTmp.set(GH.x+SHOT.l.x,SHOT.l.y,GH.z+SHOT.l.z),SHOT.k)}
 camera.position.copy(gCam);camera.lookAt(gLook);
 const W=innerWidth,H=innerHeight,ph=W<=600,on=(SHOT.on||walk&&walk.p===LIB_SPOT)&&chat.classList.contains('on');
 shX+=((on&&!ph?(chatW-(miniEl.offsetParent?236:0))/2:0)-shX)*e;shY+=((on&&ph?chatH/2:0)-shY)*e;
 const zt=1+((ph?.48:.92)*SHOT.z-1)*SHOT.k;
 if(Math.abs(zt-camZ)>.001||shX>.5||shY>.5||camera.view){camZ=zt;camera.zoom=zt;if(shX>.5||shY>.5)camera.setViewOffset(W,H,shX,shY,W,H);else camera.clearViewOffset();camera.updateProjectionMatrix();if(shX<=.5&&shY<=.5)camera.view=null}};
