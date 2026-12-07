import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {species} from "../data.mjs";
import {dangerEntries} from "../danger-data.mjs";
import {hasPhoto,hasLocalPhoto} from "../media.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
export function catalogStatus(endemic=species,danger=dangerEntries,allow=read("./photo-allowlist.json").photos,reviewQueue=read("./illustration-queue.json").items){
 const known=new Map(allow.map(e=>[e.id,e])),reviews=new Map(reviewQueue.map(e=>[e.id,e]));
 const entries=[...endemic,...danger];const rows=entries.filter(e=>!hasPhoto(e)).map(e=>{
 const approval=known.get(e.id),review=reviews.get(e.id);
 return {id:e.id,name:e.name,scientific:e.scientific||null,exhibit:e.kind?"danger":"endemic",group:e.group||e.kind,source:e.kind?e.source.url:e.source,photoCandidate:approval?.source||null,stage:approval?"import-pending":review?.stage==="revision-required"?"illustration-revision":review?.stage==="draft-review"?"illustration-review-pending":"photo-search",illustrationPolicy:e.kind?"real-photo-only":"photo-first-illustration-after-source-and-independent-review"};
 });
 return {target:200,total:entries.length,remainingToTarget:Math.max(0,200-entries.length),endemic:endemic.length,danger:danger.length,photos:entries.filter(hasPhoto).length,local:entries.filter(hasLocalPhoto).length,missing:rows.length,rows};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(catalogStatus(),null,2));
