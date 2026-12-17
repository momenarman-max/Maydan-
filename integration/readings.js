import contracts from './contracts.json' with {type:'json'};
import {eduEnvelope,eduFreshAt,eduComparison,eduStable} from './contract-rules.js';
import waterPair from './samples/water-pair.json' with {type:'json'};
export {waterPair};

// Use the same V3 envelope checks for imported files and the server.
export function verifyReading(event){
 eduEnvelope(event,contracts.$defs);
}

// A file can replay the documented V3 exercise clock or carry recent simulated data.
// Only the supplied two-day water exercise has its own later classroom clock.
// No browser replay exception is applied to the Hub or to saved offline lessons.
export const sharedExerciseTime=Date.parse('2026-12-05T10:42:00+02:00');
export function importClock(events,now=Date.now()){
 if(events.every(e=>eduFreshAt(e,now)))return 'device';
 const shared=sharedExerciseTime;
 if(events.every(e=>['FIX-LEARN-01','FIX-MAP-01'].includes(e.payload.source_ref)&&eduFreshAt(e,shared)))return 'reference';
 if(events.every(e=>waterPair.some(w=>eduStable(w)===eduStable(e))))return 'water';
 throw Error('staleFile');
}

// Resolve key reordering to the original message, so a replay cannot reset an assessment.
export function resolveFile(events,known,now=Date.now()){
 importClock(events,now);
 return events.map(e=>{
  const previous=known.get(e.message_id);
  if(!previous)return e;
  if(eduStable(previous)!==eduStable(e))throw Error('fileConflict');
  return previous;
 });
}
export function verifyComparison(events){
 eduComparison(events);
}

export function groups(items){
 const byKey=new Map(),result=[];
 for(const e of items){
  const p=e.payload,key=JSON.stringify([e.relationship_id,e.scenario_id,e.correlation_id,e.incident_id,p.zone_id,p.facility_group,p.material,p.source_ref,p.data_kind]);
  if(!byKey.has(key))byKey.set(key,[]);
  byKey.get(key).push(e);
 }
 for(const data of byKey.values()){
  data.sort((a,b)=>Date.parse(a.payload.window_start)-Date.parse(b.payload.window_start));
  if(['R15','R24','R19'].includes(data[0].relationship_id)&&data.length>1){
   for(let i=1;i<data.length;i++)result.push(data.slice(i-1,i+1));
  }else for(const e of data)result.push([e]);
 }
 return result;
}
