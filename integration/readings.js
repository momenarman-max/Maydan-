import contracts from './contracts.json' with {type:'json'};
import {eduEnvelope} from './contract-rules.js';

// Use the same V3 envelope checks for imported files and the server.
export function verifyReading(event){
 eduEnvelope(event,contracts.$defs);
}

// Keep simulated readings separate by workflow, source and measurement kind.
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
