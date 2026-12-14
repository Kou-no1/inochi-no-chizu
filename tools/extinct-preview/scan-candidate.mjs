// Phase109c — immutable review candidate, never an adopted specimen.
export const scanCandidate=Object.freeze({
 id:"usnm-v8570-tooth",identifier:"USNM V8570",recordId:"nmnhpaleobiology_12307012",
 title:"歯の3D資料（博物館の掲載名：Smilodon fatalis）",
 institution:"Smithsonian National Museum of Natural History",
 objectUrl:"https://3d.si.edu/object/3d/19a0e367-a669-499b-b8c6-6809e5c4a249",
 catalogueUrl:"https://www.si.edu/object/smilodon-fatalis-leidy%3Anmnhpaleobiology_12307012",
 fileUrl:"https://3d-api.si.edu/content/document/3d_package:19a0e367-a669-499b-b8c6-6809e5c4a249/resources/Smilodon_fatalis_-Leidy-150k-4096_std.glb",
 licenseLabel:"博物館ページの媒体表示：Public Domain",
 licenseUrl:"https://www.si.edu/termsofuse",
 fingerprintSource:"https://huggingface.co/datasets/hugging-3d/smithsonian-open-access-3d/viewer/metadata/train?p=3",
 expectedBytes:6045060,
 expectedSha256:"4b0c2cb8ca242ee0ff30500f7741d6fef516070c1351850b472b589965c83aec",
 catalogueNames:Object.freeze(["Smilodon fatalis (Leidy)","Smilodon neogaeus","Smilodon populator","Canis dirus Leidy","Bison sp"]),
 scientificReview:"pending-independent",fileRightsReview:"pending-file-specific",scaleReview:"pending",
 status:"reference-only",publish:false,sell:false,assetPath:null,verifiedSha256:null
});
export const MAX_SCAN_BYTES=12*1024*1024;
const require=(v,message)=>{if(!v)throw Error(message);};
export function inspectGlb(bytes){
 require(bytes instanceof ArrayBuffer,"GLBのバイナリを選んでください。");
 require(bytes.byteLength>=28&&bytes.byteLength<=MAX_SCAN_BYTES,"対応するファイル容量を超えています。");
 const v=new DataView(bytes);
 require(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,"GLB 2.0のヘッダーが一致しません。");
 let pos=12,json=null,binLength=null;
 while(pos<bytes.byteLength){
  require(pos+8<=bytes.byteLength,"GLBチャンクが途中で切れています。");
  const n=v.getUint32(pos,true),type=v.getUint32(pos+4,true);pos+=8;
  require(n%4===0&&pos+n<=bytes.byteLength,"GLBチャンクの長さが不正です。");
  if(type===0x4e4f534a){
   require(json===null&&pos===20&&n<=1024*1024,"GLB JSONの構成が不正です。");
   try{json=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(bytes,pos,n)).trim());}catch{throw Error("GLB JSONを読み込めません。");}
  }else if(type===0x004e4942){
   require(json!==null&&binLength===null,"GLB BINの構成が不正です。");binLength=n;
  }else throw Error("未対応のGLBチャンクです。");
  pos+=n;
 }
 require(json?.asset?.version==="2.0"&&binLength!==null,"GLB 2.0のモデルデータがありません。");
 // GLB must be self-contained: no remote buffers or textures, including
 // data URLs. Only embedded bufferViews are accepted in this preview.
 const walk=(x,depth=0)=>{if(!x||typeof x!=="object")return;require(depth<64,"GLB構造が深すぎます。");for(const [k,val] of Object.entries(x)){require(k!=="uri","外部URIを含むモデルは読み込みません。");walk(val,depth+1);}};
 walk(json);
 require(Array.isArray(json.buffers)&&json.buffers.length===1&&Number.isInteger(json.buffers[0].byteLength)&&json.buffers[0].byteLength>0&&binLength-json.buffers[0].byteLength>=0&&binLength-json.buffers[0].byteLength<=3,"埋込みバッファが不正です。");
 require(Array.isArray(json.meshes)&&json.meshes.length>0&&json.meshes.length<=64,"対応するメッシュ数を超えています。");
 require(Array.isArray(json.accessors)&&json.accessors.length<=2048,"対応するアクセサ数を超えています。");
 let vertices=0;
 for(const m of json.meshes){
  require(Array.isArray(m.primitives)&&m.primitives.length>0&&m.primitives.length<=64,"対応するプリミティブ数を超えています。");
  for(const p of m.primitives){
   const a=json.accessors[p.attributes?.POSITION];
   require((p.mode??4)===4&&a?.type==="VEC3"&&Number.isInteger(a.count)&&a.count>0,"三角形の位置データがありません。");
   vertices+=a.count;
   if(p.indices!==undefined){const i=json.accessors[p.indices];require(i?.type==="SCALAR"&&Number.isInteger(i.count)&&i.count>0&&i.count<=1500000,"対応するインデックス数を超えています。");}
  }
 }
 require(vertices<=350000,"対応する頂点数を超えています。");
 require(!json.animations?.length&&!json.skins?.length,"動くモデルは対象外です。");
 require((json.nodes?.length||0)<=256&&(json.images?.length||0)<=16,"対応する構成数を超えています。");
 const supported=new Set(["KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_mesh_quantization","KHR_texture_transform","KHR_materials_unlit","KHR_materials_specular","KHR_materials_clearcoat","KHR_materials_ior","KHR_materials_transmission","KHR_materials_volume","KHR_materials_sheen","KHR_materials_emissive_strength","KHR_materials_anisotropy","KHR_materials_iridescence"]);
 require((json.extensionsRequired||[]).every(k=>supported.has(k)),"未対応の必須拡張を含むため、公式3Dページで確認してください。");
 return {meshes:json.meshes.length,vertices,binLength,extensions:[...(json.extensionsUsed||[])]};
}
export async function verifyScanBytes(bytes,{expectedBytes=scanCandidate.expectedBytes,expectedSha256=scanCandidate.expectedSha256}={}){
 require(bytes instanceof ArrayBuffer&&bytes.byteLength<=MAX_SCAN_BYTES,"対応するファイル容量を超えています。");
 require(bytes.byteLength===expectedBytes,"候補のファイル容量と一致しません。別の版は採用しません。");
 require(/^[0-9a-f]{64}$/.test(expectedSha256),"候補のハッシュ設定が不正です。");
 require(globalThis.crypto?.subtle,"安全なハッシュ検証を利用できません。ローカルサーバーまたはHTTPSで開いてください。");
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 require(hash===expectedSha256,"候補のSHA-256と一致しません。別の版は表示しません。");
 return {...inspectGlb(bytes),sha256:hash,bytes:bytes.byteLength};
}
