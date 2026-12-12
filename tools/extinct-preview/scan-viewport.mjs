// Local development-preview dependency: three@0.180.0.
// No external scripts or model URLs are loaded by this viewer.
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {DRACOLoader} from "three/addons/loaders/DRACOLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {inspectGlb} from "./scan-candidate.mjs";

export async function mountScanViewport(host,bytes){
 inspectGlb(bytes);
 let renderer,controls,scene,model,observer,draco,disposed=false;
 const disposeMaterials=(material,seen=new Set())=>{
  for(const m of Array.isArray(material)?material:[material]){
   if(!m||seen.has(m))continue;seen.add(m);
   for(const value of Object.values(m))if(value?.isTexture){if(!seen.has(value)){seen.add(value);value.image?.close?.();value.dispose();}}
   m.dispose?.();
  }
 };
 const dispose=()=>{
  if(disposed)return;disposed=true;
  observer?.disconnect();controls?.dispose();draco?.dispose();
  const seen=new Set();
  model?.traverse(o=>{if(o.isMesh){if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}disposeMaterials(o.material,seen);}});
  renderer?.setAnimationLoop(null);renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();
 };
 try{
  const decoderPath=new URL("../../node_modules/three/examples/jsm/libs/draco/gltf/",import.meta.url).href;
  const manager=new THREE.LoadingManager();
  manager.setURLModifier(url=>{
   if(url.startsWith("blob:")||url.startsWith(decoderPath))return url;
   throw Error("モデルから外部URLは読み込みません。");
  });
  draco=new DRACOLoader(manager).setDecoderPath(decoderPath);
  const gltf=await new GLTFLoader(manager).setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,"");
  model=gltf.scene;
  if(!model)throw Error("表示できる3Dシーンがありません。");
  model.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3()),dims=box.getSize(new THREE.Vector3());
  const span=Math.max(dims.x,dims.y,dims.z);
  if(!Number.isFinite(span)||span<=0||!center.toArray().every(Number.isFinite))throw Error("モデルの形状を確認できません。");
  const pivot=new THREE.Group();
  // Normalize display coordinates; never infer real dimensions from bounds.
  model.position.sub(center);pivot.add(model);pivot.scale.setScalar(2/span);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x102233);
  scene.add(pivot);
  scene.add(new THREE.HemisphereLight(0xf6f2df,0x475d71,2.3));
  const key=new THREE.DirectionalLight(0xffedd4,2.7);key.position.set(4,5,6);scene.add(key);
  const fill=new THREE.DirectionalLight(0xaccde0,1.1);fill.position.set(-3,2,-4);scene.add(fill);
  // Neutral material is an explicit shape-only display, not specimen color.
  const original=new Set();
  model.traverse(o=>{if(o.isMesh){disposeMaterials(o.material,original);o.material=new THREE.MeshStandardMaterial({color:0xd8c4a0,roughness:.86,metalness:0,side:THREE.DoubleSide});}});
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const camera=new THREE.PerspectiveCamera(40,1,.05,100);
  camera.position.set(3.1,2,4.5);
  renderer.domElement.setAttribute("aria-label","形状確認用の3D表示。実寸・色彩再現ではありません。");
  host.replaceChildren(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;controls.enableDamping=false;controls.minDistance=1.6;controls.maxDistance=12;
  controls.target.set(0,0,0);controls.update();
  const render=()=>{if(!disposed)renderer.render(scene,camera);};
  controls.addEventListener("change",render);
  const resize=()=>{if(disposed)return;const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();};
  observer=new ResizeObserver(resize);observer.observe(host);resize();
  const reset=()=>{camera.position.set(3.1,2,4.5);controls.target.set(0,0,0);controls.update();render();};
  function move(action){
   if(disposed)return;
   if(action==="reset"){reset();return;}
   const spherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
   if(action==="left")spherical.theta-=Math.PI/12;
   if(action==="right")spherical.theta+=Math.PI/12;
   if(action==="up")spherical.phi=Math.max(.12,spherical.phi-Math.PI/12);
   if(action==="down")spherical.phi=Math.min(Math.PI-.12,spherical.phi+Math.PI/12);
   if(action==="in")spherical.radius=Math.max(controls.minDistance,spherical.radius*.8);
   if(action==="out")spherical.radius=Math.min(controls.maxDistance,spherical.radius*1.25);
   camera.position.setFromSpherical(spherical).add(controls.target);controls.update();render();
  }
  return {move,dispose,view:()=>camera.position.toArray(),stats:()=>({triangles:renderer.info.render.triangles,calls:renderer.info.render.calls})};
 }catch(error){dispose();throw error;}
}
