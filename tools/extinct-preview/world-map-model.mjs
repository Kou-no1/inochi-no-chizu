// Phase107b: a present-day land reference and explicitly non-location UI anchors.
import {worldRegions,worldRegionCounts} from "./world-explorer.mjs";
import {worldLandMeta,worldLandPaths} from "./world-land.mjs";
export {worldLandMeta,worldLandPaths};
export const worldMapSize=Object.freeze({width:720,height:360});
// Coordinates place region-entry buttons. They are not specimen localities,
// distribution centroids, fossil localities or precise animal positions.
const positions=[
 ["north-america",-110,45],["central-south-america",-73,-12],
 ["north-atlantic",-38,50],["northern-eurasia",68,55],
 ["north-pacific",166,60],["japan",140,34],
 ["oceania",145,-27],["indian-ocean",57,-20]
];
export const worldMapAnchors=Object.freeze(positions.map(([id,lon,lat],i)=>Object.freeze({id,number:i+1,lon,lat,purpose:"region-navigation-only"})));
export function projectAnchor(lon,lat){
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon< -180||lon>180||lat< -90||lat>90)throw Error("invalid map anchor");
 return {x:(lon+180)*2,y:(90-lat)*2};
}
export function validateWorldMap(anchors=worldMapAnchors){
 if(!Array.isArray(anchors)||anchors.length!==worldRegions.length)throw Error("incomplete map anchors");
 const ids=new Set(),numbers=new Set(),points=[];
 for(const a of anchors){
  if(Object.keys(a).some(k=>!["id","number","lon","lat","purpose"].includes(k))||!worldRegions.some(r=>r.id===a.id)||ids.has(a.id)||numbers.has(a.number)||!Number.isInteger(a.number)||a.number<1||a.number>worldRegions.length||a.purpose!=="region-navigation-only")throw Error("invalid map anchor identity");
  ids.add(a.id);numbers.add(a.number);
  const p=projectAnchor(a.lon,a.lat);
  // At the minimum 720px viewport, a 48px marker must fit with room
  // for its outline and must not cover another marker.
  if(p.x<26||p.x>694||p.y<26||p.y>334)throw Error("map control outside frame");
  if(points.some(q=>Math.abs(q.x-p.x)<52&&Math.abs(q.y-p.y)<52))throw Error("overlapping region controls");
  points.push(p);
 }
 return true;
}
validateWorldMap();
export function worldMapMarkers(era="all"){
 const counts=new Map(worldRegionCounts(era).map(r=>[r.id,r]));
 return worldMapAnchors.map(a=>{
  const p=projectAnchor(a.lon,a.lat),r=counts.get(a.id);
  return {id:a.id,number:a.number,label:r.label,count:r.count,xPercent:p.x/worldMapSize.width*100,yPercent:p.y/worldMapSize.height*100};
 });
}
export function mapNumber(id){return worldMapAnchors.find(a=>a.id===id)?.number??null;}
