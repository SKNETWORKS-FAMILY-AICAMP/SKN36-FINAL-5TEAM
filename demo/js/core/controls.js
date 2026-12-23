// 키보드, 마우스, 손가락으로 걷고 둘러보기
const keys={};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys[e.key.toLowerCase()]=1});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
const cvs=renderer.domElement,ray=new T.Raycaster(),v2=new T.Vector2();
const marker=new T.Mesh(new T.RingGeometry(.25,.36,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0}));marker.rotation.x=-PI/2;marker.position.y=.08;scene.add(marker);
cvs.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,moved:0};cvs.setPointerCapture(e.pointerId)});
cvs.addEventListener('pointermove',e=>{if(!drag)return;yawT=null;const dx=e.clientX-drag.x;drag.moved+=Math.abs(dx)+Math.abs(e.clientY-drag.y);yaw-=dx*.006;drag.x=e.clientX;drag.y=e.clientY});
cvs.addEventListener('pointerup',e=>{if(drag&&drag.moved<8){v2.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v2,camera);const h=ray.intersectObject(ground);if(h[0]){route=[];goal=-1;beacon.visible=false;target=h[0].point.clone();target.y=0;if(inGHp(me.g.position)&&!inGHp(target)){target.x=Math.max(GH.x-5.2,Math.min(GH.x+5.2,target.x));target.z=Math.max(GH.z-3.5,Math.min(GH.z+3.9,target.z))}marker.position.x=target.x;marker.position.z=target.z;marker.material.opacity=.9;walk=null;auto=false}}drag=null});
cvs.addEventListener('wheel',e=>{dist=Math.max(5,Math.min(14,dist+e.deltaY*.01))},{passive:true});
document.getElementById('cam').addEventListener('click',()=>{yaw=me.g.rotation.y+PI;dist=8});
document.getElementById('reset').addEventListener('click',()=>{start();target=null;route=[];zgo=-1;walk=null});
