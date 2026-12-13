// Independent Three.js viewer, no external models, textures or animation loop.
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {scaleGeometry} from "./scale-3d-model.mjs";
export function mountScaleViewport(host,{heightCm=150,quality="low",onLost=()=>{}}={}){
 const start=scaleGeometry(heightCm);
 let renderer,controls,observer,scene,camera,disposed=false,qualityMode=quality,beam;
 const geoms=new Set(),materials=new Set(),textures=new Set(),bands=new Map();
 const dispose=()=>{
  if(disposed)return;disposed=true;observer?.disconnect();controls?.dispose();
  if(renderer){renderer.domElement.removeEventListener("webglcontextlost",lost);renderer.setAnimationLoop(null);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}
  for(const g of geoms)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
 };
 const lost=event=>{event.preventDefault();dispose();onLost();};
 try{
  scene=new THREE.Scene();scene.background=new THREE.Color(0x122435);
  const material=(color,opts={})=>{const m=new THREE.MeshBasicMaterial({color,...opts});materials.add(m);return m;};
  const box=(w,h,d,x,y,z,mat)=>{const g=new THREE.BoxGeometry(w,h,d);geoms.add(g);const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);scene.add(o);return o;};
  // Labels are generated from the same numerical data; no image/model assets.
  const label=(value,x,y,z,scale=.36)=>{
   const c=document.createElement("canvas");c.width=256;c.height=128;const ctx=c.getContext("2d");
   ctx.fillStyle="#172b3b";ctx.fillRect(0,0,256,128);ctx.strokeStyle="#e7dfca";ctx.lineWidth=5;ctx.strokeRect(3,3,250,122);
   ctx.font="bold 52px sans-serif";ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(value,128,64,230);
   const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
   const m=new THREE.SpriteMaterial({map:texture,depthTest:true});materials.add(m);
   const sprite=new THREE.Sprite(m);sprite.scale.set(scale*2,scale,1);sprite.position.set(x,y,z);scene.add(sprite);
  };
  const base=material(0x324759),tick=material(0xa2b7c5),rail=material(0x728796),ref=material(0xeeeece);
  box(4.9,.035,1.8,0,-.0175,0,base);
  for(let i=0;i<=4;i++){
   // 1m ticks at true vertical coordinates.
   box(.22,.016,.035,0,i,.05,tick);label(i+"m",.32,i,.12,.18);
   if(i<4)for(let j=1;j<10;j++)box(.12,.008,.025,0,i+j/10,.05,tick);
  }
  box(.035,4,.035,0,2,0,rail);
  box(.07,start.referenceHeight,.07,-2.05,start.referenceHeight/2,.35,ref);
  box(.18,.025,.18,-2.05,start.referenceHeight,.35,ref);
  for(const b of start.bands){
   box(.045,start.axisHeight,.045,b.x,start.axisHeight/2,0,rail);
   const mat=material(b.x<0?0xe5b36a:0x7bbdb5,{transparent:true,opacity:.85});
   const mesh=box(.55,b.height,.42,b.x,b.center,0,mat);
   const edgeGeom=new THREE.EdgesGeometry(mesh.geometry);geoms.add(edgeGeom);
   const edgeMat=new THREE.LineBasicMaterial({color:0xffffff});materials.add(edgeMat);
   const edge=new THREE.LineSegments(edgeGeom,edgeMat);mesh.add(edge);
   bands.set(b.id,{mesh,mat});label(b.x<0?"A":"B",b.x,.12,.42,.25);
  }
  beam=box(3.1,.035,.06,0,start.rulerY,.34,material(0xffe9a3));
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
  renderer.domElement.addEventListener("webglcontextlost",lost);
  renderer.domElement.setAttribute("aria-label","肩高の資料範囲を表す3D測定柱。数値と説明は下の資料欄にもあります。");
  renderer.domElement.setAttribute("tabindex","0");
  host.replaceChildren(renderer.domElement);
  camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,100);
  const target=new THREE.Vector3(0,2,0);
  camera.position.set(5,3.8,8);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;controls.enableDamping=false;controls.enableZoom=true;
  controls.minZoom=.65;controls.maxZoom=2;controls.minPolarAngle=.45;controls.maxPolarAngle=Math.PI/2;
  controls.target.copy(target);controls.update();
  const render=()=>{if(!disposed)renderer.render(scene,camera);};
  controls.addEventListener("change",render);
  const resize=()=>{
   if(disposed)return;
   const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),a=w/h,half=Math.max(2.7,2.9/a);
   camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,qualityMode==="high"?1.5:1));renderer.setSize(w,h,false);render();
  };
  observer=new ResizeObserver(resize);observer.observe(host);resize();
  function setHeight(cm){
   if(disposed)return;
   const d=scaleGeometry(cm);beam.position.y=d.rulerY;
   for(const b of d.bands)bands.get(b.id).mat.opacity=b.contains?1:.55;
   render();
  }
  function move(action){
   if(disposed)return;
   if(action==="front"||action==="reset"){
    camera.position.copy(action==="front"?new THREE.Vector3(0,2,9):new THREE.Vector3(5,3.8,8));camera.zoom=1;controls.target.copy(target);
   }else if(action==="in"||action==="out"){camera.zoom=THREE.MathUtils.clamp(camera.zoom*(action==="in"?1.2:1/1.2),.65,2);}
   else{
    const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if(action==="left")s.theta-=Math.PI/12;if(action==="right")s.theta+=Math.PI/12;
    if(action==="up")s.phi=Math.max(.45,s.phi-Math.PI/18);if(action==="down")s.phi=Math.min(Math.PI/2,s.phi+Math.PI/18);
    camera.position.setFromSpherical(s).add(controls.target);
   }
   camera.updateProjectionMatrix();controls.update();render();
  }
  renderer.domElement.addEventListener("keydown",ev=>{const actions={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down","+":"in","-":"out",Home:"reset"};if(actions[ev.key]){ev.preventDefault();move(actions[ev.key]);}});
  setHeight(heightCm);
  return {move,setHeight,dispose,setQuality:q=>{qualityMode=q==="high"?"high":"low";resize();},stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,pixelRatio:renderer.getPixelRatio(),camera:camera.position.toArray(),zoom:camera.zoom,rulerY:beam.position.y,bands:[...bands.values()].map(b=>({center:b.mesh.position.y,height:b.mesh.geometry.parameters.height}))})};
 }catch(err){dispose();throw err;}
}
