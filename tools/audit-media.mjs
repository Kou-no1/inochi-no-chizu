import {writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {species} from "../data.mjs";import {dangerEntries} from "../danger-data.mjs";
const out=process.argv[2]||"media-audit";
await mkdir(out,{recursive:true});
const items=[...species,...dangerEntries].filter(e=>e.media.status==="licensed-reference");
const report=[];
const headers={"User-Agent":"InochiNoChizu educational atlas photo audit (Kou-no1/inochi-no-chizu)","Accept":"image/*"};
for(const e of items){const m=e.media;const row={id:e.id,name:e.name,source:m.source,registeredUrl:m.url,status:"failed"};try{
const u=new URL("https://commons.wikimedia.org/w/api.php");for(const [k,v] of Object.entries({action:"query",format:"json",titles:"File:"+m.file,prop:"imageinfo",iiprop:"url|size|mime|sha1|extmetadata",iiurlwidth:"960"}))u.searchParams.set(k,v);
const response=await fetch(u,{headers:{"User-Agent":headers["User-Agent"]},signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error("Commons metadata HTTP "+response.status);
const json=await response.json(),page=Object.values(json.query?.pages||{})[0],info=page?.imageinfo?.[0];if(!info)throw Error("File title not found");row.apiUrl=info.url;row.apiAuthor=info.extmetadata?.Artist?.value||"";row.apiLicense=info.extmetadata?.LicenseShortName?.value||"";row.apiLicenseUrl=info.extmetadata?.LicenseUrl?.value||"";row.mime=info.mime;row.dimensions=[info.width,info.height];
if(!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(info.thumburl||info.url))throw Error("Unexpected image origin");
const result=await fetch(info.thumburl||info.url,{headers,signal:AbortSignal.timeout(15000)});if(!result.ok)throw Error("Image HTTP "+result.status);
const bytes=Buffer.from(await result.arrayBuffer());if(bytes.length===0||bytes.length>30*1024*1024)throw Error("Unexpected byte length");if(!(/^image\/(jpeg|png|webp)/i.test(result.headers.get("content-type")||"")))throw Error("Not a supported image");
const isJpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255,isPng=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),isWebp=bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP";if(!isJpeg&&!isPng&&!isWebp)throw Error("Image magic bytes do not match");
row.bytes=bytes.length;row.sha256=createHash("sha256").update(bytes).digest("hex");row.status="bytes-fetched-review-required";row.registeredOriginalMatches=m.originalUrl===info.url;
}catch(err){row.error=String(err.message);}report.push(row);console.log(e.id+": "+row.status+(row.error?" / "+row.error:""));await new Promise(r=>setTimeout(r,700));}
await writeFile(out+"/report.json",JSON.stringify({generatedAt:new Date().toISOString(),note:"Byte and metadata audit only; subject identity, permissions, artist and license must be reviewed. No automatic publishing.",report},null,2));
console.log("Audited",report.length,"byte fetches:",report.filter(r=>r.status==="bytes-fetched-review-required").length);
