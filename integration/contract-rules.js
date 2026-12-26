const eduUUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function eduFault(code,status=400){return Object.assign(new Error(code),{status,code})}
function eduDated(value){
 return typeof value==='string'&&/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value.slice(0,10)).toISOString().slice(0,10)===value.slice(0,10);
}
function eduStable(v){return !v||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(eduStable).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+eduStable(v[k])).join(',')+'}'}
const eduRoster=['city-data','curriculum','activity-design','guidance','assessment'];
const eduHandoffs={design:[[0,1],[0,2],[1,2]],guide:[[1,3],[2,3]],assess:[[1,4],[2,4],[3,4]]};
// R15 returns only the timetable context. No class answers or facility commands.
function eduSchedule(last,timestamp){
 const start=Date.parse(last.payload.window_end);
 return {schema_version:'3.0',message_id:crypto.randomUUID(),correlation_id:last.correlation_id,
  ...(last.incident_id?{incident_id:last.incident_id}:{}),message_type:'event',event_type:'education.facility.context',
  relationship_id:'R15',source_module:'education',source_agent_id:'education.city-data',target_module:'energy',
  simulated:true,timestamp,scenario_id:last.scenario_id,payload:{facility_group:last.payload.facility_group,
   window_start:new Date(start).toISOString(),window_end:new Date(start+52*60000).toISOString(),
   schedule_label:'class session',source_ref:'FIX-LEARN-01'}};
}
function eduFreshAt(e,now,maxAgeSeconds=86400){
 const age=now-Date.parse(e.timestamp);
 return Number.isFinite(age)&&age>=-300000&&age<=maxAgeSeconds*1000;
}
function eduSchema(e,schemas){
 return typeof e?.event_type==='string'&&Object.hasOwn(schemas,e.event_type)?schemas[e.event_type]:null;
}
function eduEnvelope(e,eduSchemas,direction='in'){
 const schema=eduSchema(e,eduSchemas),p=e?.payload;
 const outbound=e?.event_type==='education.facility.context';
 if(!schema||outbound!==(direction==='out')||['target_module','source_agent_id','source_module','relationship_id'].some(k=>e[k]!==schema.properties[k].const))throw eduFault('UNAUTHORIZED_DIRECTION',403);
 if(typeof e.scenario_id!=='string'||!eduUUID.test(e.message_id)||!eduUUID.test(e.correlation_id)||e.simulated!==true||e.schema_version!=='3.0'||e.message_type!=='event'||!/^SCN-[\w-]+$/.test(e.scenario_id)||!p||typeof p!=='object'||Array.isArray(p))throw eduFault('INVALID_MESSAGE');
 if(!schema.properties.scenario_id.enum.includes(e.scenario_id)||typeof e.message_id!=='string'||typeof e.correlation_id!=='string')throw eduFault('INVALID_MESSAGE');
 if('incident_id' in e&&(typeof e.incident_id!=='string'||!/^INC-\d{8}-\d{4}$/.test(e.incident_id)))throw eduFault('INVALID_MESSAGE');
 if(Object.keys(e).some(k=>!Object.hasOwn(schema.properties,k)))throw eduFault('INVALID_MESSAGE');
 const def=schema.properties.payload.properties;
 if(Object.keys(p).some(k=>!Object.hasOwn(def,k)))throw eduFault('INVALID_MESSAGE');
 for(const [name,rule] of Object.entries(def)){
  const value=p[name];
  if(rule.type==='string'?typeof value!=='string'||!value.trim():!Number.isFinite(value)||value<0||rule.type==='integer'&&!Number.isInteger(value))throw eduFault('INVALID_MESSAGE');
 }
 if(!eduDated(e.timestamp)||!eduDated(p.window_start)||!eduDated(p.window_end)||Date.parse(p.window_end)<=Date.parse(p.window_start))throw eduFault('INVALID_MESSAGE');
 if(def.data_kind&&!(def.data_kind.enum||[def.data_kind.const]).includes(p.data_kind))throw eduFault('INVALID_MESSAGE');
 if(e.relationship_id==='R23'&&p.approval_ref.trim()===p.source_ref.trim())throw eduFault('AMBIGUOUS_APPROVAL');
 if(Object.values(p).some(x=>typeof x==='number'&&x>Number.MAX_SAFE_INTEGER/10000))throw eduFault('OUT_OF_RANGE');
}
function eduComparison(events){
 const first=events[0],last=events.at(-1);
 if(events.length===2&&!['R15','R24','R19'].includes(first.relationship_id))throw eduFault('INVALID_COMPARISON');
 if(events.length===2&&(first.incident_id!==last.incident_id||first.event_type!==last.event_type||first.correlation_id!==last.correlation_id||first.scenario_id!==last.scenario_id||['facility_group','zone_id','source_ref','material','data_kind'].some(k=>first.payload[k]!==last.payload[k])||first.payload.dataset_id===last.payload.dataset_id||Date.parse(last.payload.window_start)<Date.parse(first.payload.window_end)||Date.parse(last.payload.window_end)-Date.parse(last.payload.window_start)!==Date.parse(first.payload.window_end)-Date.parse(first.payload.window_start)))throw eduFault('INVALID_COMPARISON');
 if(events.length===2){
  const field={R24:'weight_kg',R15:'energy_kwh',R19:'volume_m3'}[first.relationship_id];
  const a=first.payload[field],b=last.payload[field];
  // ED3 rounds to two decimals. Refuse percentages that overflow this precision.
  if(a!==0&&Math.abs((b-a)*100/a)>Number.MAX_SAFE_INTEGER/100)throw eduFault('OUT_OF_RANGE');
 }
 if(['energy.consumption.summary','waste.collection.summary'].includes(first.event_type)&&events.length!==2)throw eduFault('MISSING_READING');
}
async function eduFingerprint(e){
 const bytes=new TextEncoder().encode(eduStable(e));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
}
// GIS owns geometry. These are the shared V3 exercise IDs from §9, not coordinates.
// A supplied registry replaces both lists. Never treat a group ID as a zone ID.
function eduMapRegistry(raw){
 const configured=raw!==undefined&&raw!=='';
 let ids={zone_id:['ZONE-DEMO-01'],facility_group:['SCHOOL-DEMO']};
 if(configured){
  try{ids=JSON.parse(raw)}catch{throw eduFault('INVALID_GIS_REGISTRY',503)}
  const valid=list=>Array.isArray(list)&&list.length>0&&list.every(id=>typeof id==='string'&&id.trim()===id&&id.length>0&&!/[\x00-\x1f\x7f]/.test(id));
  if(!ids||Object.keys(ids).length!==2||!valid(ids.zone_id)||!valid(ids.facility_group))throw eduFault('INVALID_GIS_REGISTRY',503);
 }
 return {kind:configured?'configured':'v3-demo',zone_id:new Set(ids.zone_id),facility_group:new Set(ids.facility_group)};
}
function eduMapKey(e){
 if(['R04','R19','R24','R25'].includes(e.relationship_id))return 'zone_id';
 if(['R10','R15'].includes(e.relationship_id))return 'facility_group';
 // The emergency teaching summary has no location, even inside a shared workflow.
 return null;
}
function eduCheckMapId(e,registry){
 const key=eduMapKey(e);
 if(key&&!registry[key].has(e.payload[key]))throw eduFault('UNKNOWN_GIS_ID');
}
// Local evidence only. Never append this projection to V3 event or activity payloads.
function eduMapReference(e,registry,now,maxAge=86400){
 const field=eduMapKey(e);
 const base={message_id:e.message_id,relationship_id:e.relationship_id,correlation_id:e.correlation_id,
  scenario_id:e.scenario_id,source_agent_id:e.source_agent_id,timestamp:e.timestamp,checked_at:new Date(now).toISOString()};
 if(!field)return {...base,state:'not_spatial'};
 if(!registry[field].has(e.payload[field]))return {...base,state:'unregistered',registry:registry.kind};
 return {...base,state:eduFreshAt(e,now,maxAge)?'matched':'stale',registry:registry.kind,
  [field]:e.payload[field],source_ref:e.payload.source_ref};
}
// correlation_id alone is not unique. Several sources share a city-learning scenario.
function eduReceiptMatches(e,activity){
 return activity?.schema_version==='3.0'&&activity.message_type==='agent_activity'&&activity.simulated===true&&
  activity.source_module==='education'&&activity.source_agent_id==='education.city-data'&&activity.target_module==='platform'&&
  activity.status==='processing'&&activity.payload?.action==='validated_dataset'&&activity.payload.related_message_id===e.message_id&&
  activity.correlation_id===e.correlation_id&&activity.scenario_id===e.scenario_id&&activity.incident_id===e.incident_id&&
  eduUUID.test(activity.message_id);
}
export {eduEnvelope,eduComparison,eduFingerprint,eduStable,eduRoster,eduUUID,eduDated,eduFreshAt,eduHandoffs,eduMapRegistry,eduMapKey,eduCheckMapId,eduMapReference,eduReceiptMatches,eduSchedule};
