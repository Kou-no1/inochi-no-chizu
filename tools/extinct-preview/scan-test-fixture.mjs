// Synthetic tetrahedron for technical tests ONLY; not a fossil or specimen.
export function testGlb(mutate=()=>{}){
 const json={asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],buffers:[{byteLength:72}],bufferViews:[{buffer:0,byteOffset:0,byteLength:48,target:34962},{buffer:0,byteOffset:48,byteLength:24,target:34963}],accessors:[{bufferView:0,componentType:5126,count:4,type:"VEC3",min:[0,0,0],max:[1,1,1]},{bufferView:1,componentType:5123,count:12,type:"SCALAR"}]};
 mutate(json);
 const text=new TextEncoder().encode(JSON.stringify(json)),padded=Math.ceil(text.length/4)*4;
 const out=new ArrayBuffer(12+8+padded+8+72),v=new DataView(out),b=new Uint8Array(out);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,out.byteLength,true);
 v.setUint32(12,padded,true);v.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+padded);b.set(text,20);
 const offset=20+padded;
 v.setUint32(offset,72,true);v.setUint32(offset+4,0x004e4942,true);
 new Float32Array(out,offset+8,12).set([0,0,0,1,0,0,0,1,0,0,0,1]);
 new Uint16Array(out,offset+8+48,12).set([0,2,1,0,1,3,0,3,2,1,2,3]);
 return out;
}
