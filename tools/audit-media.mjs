import {writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {species} from "../data.mjs";import {dangerEntries} from "../danger-data.mjs";
const out=process.argv[2]||"media-audit";
await mkdir(out,{recursive:true});
const items=[...species,...dangerEntries].filter(e=>e.media.status==="licensed-reference");
const headers={"User-Agent":"InochiNoChizu educational atlas photo audit (https://github.com/Kou-no1/inochi-no-chizu)","Accept":"image/*"};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url,headers,timeout=20000){
 for(let attempt=0;attempt<3;attempt++){
  const r=await fetch(url,{headers,signal:AbortSignal.timeout(timeout)});
  if(r.ok)return r;
  if(![429,502,503,504].includes(r.status)||attempt===2)throw Error("HTTP "+r.status);
  const raw=r.headers.get("retry-after");const seconds=raw===null?NaN:Number(raw);const dateMs=raw?Date.parse(raw)-Date.now():NaN;const delay=Number.isFinite(seconds)?seconds*1000:Number.isFinite(dateMs)?dateMs:4000*(attempt+1);
  if(delay>60000)throw Error("HTTP "+r.status+"; retry window exceeds one minute");
  console.log("Rate limit or transient error: HTTP "+r.status+"; retrying after "+Math.max(2500,delay)+" ms");
  await sleep(Math.max(2500,delay));
 }
}
const metadata=new Map(),canonical=t=>t.replace(/^File:/i,"").replace(/_/g," ").normalize("NFC");
const batchErrors=[];
for(let offset=0;offset<items.length;offset+=11){
 const batch=items.slice(offset,offset+11);
 try{
  const u=new URL("https://commons.wikimedia.org/w/api.php");
  for(const [k,v] of Object.entries({action:"query",format:"json",formatversion:"2",redirects:"1",titles:batch.map(e=>"File:"+e.media.file).join("|"),prop:"imageinfo",iiprop:"url|size|mime|sha1|extmetadata",iiurlwidth:"960"}))u.searchParams.set(k,v);
  const result=await get(u,{"User-Agent":headers["User-Agent"]});
  const json=await result.json(),q=json.query||{},pages=q.pages||[];
  const redirects=new Map([...(q.normalized||[]),...(q.redirects||[])].map(x=>[canonical(x.from),canonical(x.to)]));
  for(const e of batch){let name=canonical(e.media.file);for(let i=0;i<4&&redirects.has(name);i++)name=redirects.get(name);const p=pages.find(x=>canonical(x.title||"")===name);if(p?.imageinfo?.[0])metadata.set(e.id,p.imageinfo[0]);}
 }catch(err){batchErrors.push({ids:batch.map(e=>e.id),error:String(err.message)});console.log("Metadata batch failed: "+err.message);}
 await sleep(1500);
}
const report=[];
for(const e of items){const m=e.media,row={id:e.id,name:e.name,source:m.source,registeredUrl:m.url,status:"failed"};try{
 const info=metadata.get(e.id);if(!info)throw Error("Commons metadata unavailable or exact file title missing");
 row.apiUrl=info.url;row.apiAuthor=info.extmetadata?.Artist?.value||"";row.apiLicense=info.extmetadata?.LicenseShortName?.value||"";row.apiLicenseUrl=info.extmetadata?.LicenseUrl?.value||"";row.mime=info.mime;row.dimensions=[info.width,info.height];
 const target=info.thumburl||info.url;
 if(!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(target))throw Error("Unexpected image origin");
 const result=await get(target,headers);const bytes=Buffer.from(await result.arrayBuffer());
 if(bytes.length===0||bytes.length>30*1024*1024)throw Error("Unexpected byte length");
 if(!(/^image\/(jpeg|png|webp)/i.test(result.headers.get("content-type")||"")))throw Error("Not a supported image");
 const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255,png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),webp=bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP";if(!jpeg&&!png&&!webp)throw Error("Image magic bytes do not match");
 row.bytes=bytes.length;row.sha256=createHash("sha256").update(bytes).digest("hex");row.status="bytes-fetched-review-required";row.registeredOriginalMatches=new URL(m.originalUrl).pathname===new URL(info.url).pathname;
 console.log(e.id+": "+row.status+" / original URL "+(row.registeredOriginalMatches?"matches":"MISMATCH "+info.url)+" / "+row.apiLicense);
 }catch(err){row.error=String(err.message);console.log(e.id+": failed / "+row.error);}
 report.push(row);await sleep(1100);
}
await writeFile(out+"/report.json",JSON.stringify({generatedAt:new Date().toISOString(),note:"Byte and metadata audit only; subject identity, permissions, artist and license must be reviewed. No automatic publishing.",batchErrors,report},null,2));
console.log("Audited",report.length,"metadata records:",metadata.size,"byte fetches:",report.filter(r=>r.status==="bytes-fetched-review-required").length,"original URL mismatches:",report.filter(r=>r.registeredOriginalMatches===false).length);
