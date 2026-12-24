// Only static, bounded, locally selected PNG/JPEG/WebP raster candidates.
import {MAX_ART_BYTES,printResolution} from "./reconstruction-plans.mjs";
const req=(v,msg)=>{if(!v)throw Error(msg);};
const ascii=(b,o,n)=>String.fromCharCode(...b.subarray(o,o+n));
export function inspectRasterHeader(buffer){
 req(buffer instanceof ArrayBuffer&&buffer.byteLength>=24&&buffer.byteLength<=MAX_ART_BYTES,"画像容量または形式を確認してください。");
 const b=new Uint8Array(buffer),v=new DataView(buffer);
 let mime,width,height;
 if([137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x)){
  req(v.getUint32(8)===13&&ascii(b,12,4)==="IHDR"&&b.length>=33,"PNGヘッダーが不正です。");
  mime="image/png";width=v.getUint32(16);height=v.getUint32(20);
  let o=8,ended=false;
  while(o+12<=b.length){
   const n=v.getUint32(o),type=ascii(b,o+4,4);req(o+12+n<=b.length,"PNGチャンクが不正です。");
   req(type!=="acTL","アニメーション画像は対象外です。");
   o+=12+n;if(type==="IEND"){req(n===0&&o===b.length,"PNG終端が不正です。");ended=true;break;}
  }
  req(ended,"PNG終端を確認できません。");
 }else if(b[0]===255&&b[1]===216){
  mime="image/jpeg";let o=2;
  const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  while(o+4<=b.length){
   req(b[o]===255,"JPEGマーカーが不正です。");
   while(o<b.length&&b[o]===255)o++;
   const m=b[o++];if(m===0xda||m===0xd9)break;
   req(o+2<=b.length,"JPEGセグメントが不正です。");const n=v.getUint16(o);req(n>=2&&o+n<=b.length,"JPEGセグメントが不正です。");
   if(sof.has(m)){req(n>=8,"JPEG寸法が不正です。");height=v.getUint16(o+3);width=v.getUint16(o+5);break;}
   o+=n;
  }
 }else if(ascii(b,0,4)==="RIFF"&&ascii(b,8,4)==="WEBP"){
  mime="image/webp";req(v.getUint32(4,true)+8===b.length,"WebPサイズが不正です。");
  let o=12,frames=0,canvas=null,frame=null;
  const u24=p=>b[p]+b[p+1]*256+b[p+2]*65536;
  while(o+8<=b.length){
   const type=ascii(b,o,4),n=v.getUint32(o+4,true),p=o+8;req(p+n+(n%2)<=b.length,"WebPチャンクが不正です。");
   req(type!=="ANIM"&&type!=="ANMF","アニメーション画像は対象外です。");
   if(type==="VP8X"){req(n===10&&canvas===null&&!(b[p]&2),"WebP拡張ヘッダーが不正です。");canvas=[u24(p+4)+1,u24(p+7)+1];}
   if(type==="VP8 "){req(n>=10&&!(b[p]&1)&&b[p+3]===157&&b[p+4]===1&&b[p+5]===42,"WebPフレームが不正です。");frame=[v.getUint16(p+6,true)&0x3fff,v.getUint16(p+8,true)&0x3fff];frames++;}
   if(type==="VP8L"){req(n>=5&&b[p]===47,"WebPフレームが不正です。");const bits=v.getUint32(p+1,true);frame=[(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];frames++;}
   o=p+n+(n%2);
  }
  req(o===b.length&&frames===1&&frame&&(!canvas||(canvas[0]===frame[0]&&canvas[1]===frame[1])),"WebP静止画の構成が不正です。");
  [width,height]=canvas||frame;
 }else throw Error("PNG・JPEG・WebPの静止画を選んでください。");
 const resolution=printResolution(width,height);
 return {mime,width,height,bytes:buffer.byteLength,resolution};
}
export async function inspectArtFile(file){
 req(file&&Number.isInteger(file.size)&&file.size>0&&file.size<=MAX_ART_BYTES,"画像は20 MiB以内にしてください。");
 const bytes=await file.arrayBuffer(),header=inspectRasterHeader(bytes);
 req(globalThis.crypto?.subtle,"安全な画像ハッシュを取得できません。HTTPSまたはローカルサーバーで開いてください。");
 const bitmap=await createImageBitmap(new Blob([bytes],{type:header.mime}),{imageOrientation:"none"});
 try{
  req(bitmap.width===header.width&&bitmap.height===header.height,"画像の回転情報または寸法がヘッダーと一致しません。");
  const sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
  return {file:{name:file.name,mime:header.mime,width:header.width,height:header.height,bytes:header.bytes,sha256},resolution:header.resolution,bitmap};
 }catch(err){bitmap.close();throw err;}
}
