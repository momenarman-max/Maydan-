// Wire contracts and fixture envelopes come from the same catalogue as the activity.
const eduRoles=['Validate city readings','Define learning skills','Design activities','Guide practice','Assess learning'];
const eduPrefix='education/hub-v3/';
function eduTime(env){return env.EDUCATION_TEST_CLOCK||new Date().toISOString()}
function eduFresh(env,e){
 return eduFreshAt(e,Date.parse(eduTime(env)),Number(env.EDUCATION_MAX_AGE_SECONDS||86400));
}
// Keep diagnostics free of addresses, credentials, upstream bodies and exceptions.
function eduHubBase(env,origin){
 if(!env.HUB_URL?.trim()||!env.HUB_API_KEY?.trim())throw eduFault('HUB_NOT_CONFIGURED',503);
 let u;
 try{u=new URL(env.HUB_URL.trim())}catch{throw eduFault('INVALID_HUB_CONFIG',503)}
 const local=u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname);
 if((u.protocol!=='https:'&&!local)||u.username||u.password||u.search||u.hash||
    u.origin===origin||u.origin===env.EDUVERSE_SITES_ORIGIN||/[\r\n]/.test(env.HUB_API_KEY.trim())){
  throw eduFault('INVALID_HUB_CONFIG',503);
 }
 return u.origin+u.pathname.replace(/\/+$/,'');
}
function eduHubReason(code){
 if(['HUB_NOT_CONFIGURED','INVALID_HUB_CONFIG','REGISTRATION_FAILED','INVALID_CLOCK_POLICY','INVALID_GIS_REGISTRY'].includes(code))return code;
 if(code==='HUB_401'||code==='HUB_403')return 'HUB_ACCESS_DENIED';
 if(['INVALID_HUB_HEALTH','INVALID_HUB_RESPONSE','INVALID_HUB_STATUS','INVALID_HUB_ACK','INVALID_HUB_BATCH'].includes(code))return 'HUB_PROTOCOL_ERROR';
 return 'HUB_UNAVAILABLE';
}
async function eduCall(env,path,body){
 const base=eduHubBase(env);
 const probe=path==='/health';
 const options={method:body?'POST':'GET',redirect:'error',
  headers:probe?{}:{'X-API-Key':env.HUB_API_KEY.trim(),'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined};
 for(const delay of probe?[0]:[0,2000,10000,30000]){
 if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
 let res;
 try{
  res=await fetch(base+path,{...options,signal:AbortSignal.timeout(8000)});
 }catch{
  if(probe||delay===30000)throw eduFault('SERVICE_UNAVAILABLE',503);
  continue;
 }
 if(!probe&&(res.status===429||res.status>=500)&&delay<30000)continue;
 if(res.status===401||res.status===403)eduRegistrations.delete(env.BUCKET);
 if(!res.ok)throw eduFault('HUB_'+res.status,res.status>=500?503:res.status);
 const expected=body&&path==='/v1/events'?202:200;
 if(res.status!==expected)throw eduFault('INVALID_HUB_STATUS',503);
 const reply=await res.json().catch(()=>null);
 if(!reply||typeof reply!=='object'||Array.isArray(reply))throw eduFault('INVALID_HUB_RESPONSE',503);
 return reply;
 }
}
async function eduOnce(bucket,key,make){
 const path=eduPrefix+key,existing=await bucket.get(path);
 if(existing)return existing.json();
 const value=make();
 if(await bucket.put(path,JSON.stringify(value),{onlyIf:{etagDoesNotMatch:'*'}}))return value;
 return (await bucket.get(path)).json();
}
function eduActivity(env,base,agent,status,action,to){
 const payload={action,summary:action};if(to)payload.counterpart_agent_id='education.'+to;
 if(base.message_id)payload.related_message_id=base.message_id;
 // The platform joins via related_message_id. The summary is only for people reading the trace.
 const field=eduMapKey(base);
 if(field&&base.payload&&status!=='error')payload.summary=action+' · '+base.relationship_id+' · '+field+' '+base.payload[field]+' · '+base.source_agent_id+' · '+base.timestamp;
 return {schema_version:'3.0',message_type:'agent_activity',message_id:crypto.randomUUID(),correlation_id:base.correlation_id,...(base.incident_id?{incident_id:base.incident_id}:{}),scenario_id:base.scenario_id,source_module:'education',source_agent_id:'education.'+agent,target_module:'platform',timestamp:eduTime(env),simulated:true,status,payload};
}
async function eduSend(env,key,create){
 const bucket=env.BUCKET;
 const event=await eduOnce(bucket,'out/'+key,create);
 if(event.event_type==='education.facility.context'){
  eduEnvelope(event,eduSchemas,'out');
  eduCheckMapId(event,eduMapRegistry(env.EDUCATION_GIS_REGISTRY));
  await eduOnce(bucket,'schedule-index/'+event.message_id,()=>key);
 }
 if(await bucket.get(eduPrefix+'ack/'+key))return event;
 const ack=await eduCall(env,'/v1/events',event);
 if(ack.accepted!==true||ack.message_id!==event.message_id)throw eduFault('INVALID_HUB_ACK',503);
 await bucket.put(eduPrefix+'ack/'+key,'true');return event;
}
async function energyReceipt(request,env){
 if(request.method!=='POST')throw eduFault('METHOD_NOT_ALLOWED',405);
 if(env.REHEARSAL_MODE!==true||!env.ENERGY_RECEIPT_KEY)throw eduFault('RECEIPT_CHANNEL_UNCONFIGURED',503);
 if(request.headers.get('Authorization')!=='Bearer '+env.ENERGY_RECEIPT_KEY)throw eduFault('FORBIDDEN',403);
 const raw=await request.text();
 if(raw.length>8192)throw eduFault('INVALID_RECEIPT',400);
 let e;try{e=JSON.parse(raw)}catch{throw eduFault('INVALID_RECEIPT')}
 const related=e?.payload?.related_message_id;
 if(!eduUUID.test(related)||!eduUUID.test(e?.message_id)||related===e.message_id||e.schema_version!=='3.0'||
    e.source_module!=='energy'||e.source_agent_id!=='energy.energy-analysis'||e.target_module!=='platform'||
    e.message_type!=='agent_activity'||e.simulated!==true||!['active','processing','completed','error'].includes(e.status)||
    typeof e.payload.action!=='string'||!e.payload.action.trim()||typeof e.payload.summary!=='string'||!e.payload.summary.trim()||
    !eduDated(e.timestamp))throw eduFault('INVALID_RECEIPT');
 const bucket=env.BUCKET,index=await bucket.get(eduPrefix+'schedule-index/'+related);
 const key=index&&await index.json(),out=key&&await bucket.get(eduPrefix+'out/'+key);
 if(!out)throw eduFault('UNKNOWN_MESSAGE',404);
 const schedule=await out.json();
 if(schedule.correlation_id!==e.correlation_id||schedule.scenario_id!==e.scenario_id||schedule.incident_id!==e.incident_id||
    Date.parse(e.timestamp)<Date.parse(schedule.timestamp)||Date.parse(e.timestamp)>Date.parse(eduTime(env))+300000)throw eduFault('RECEIPT_MISMATCH',409);
 // Keep only the identifiers and status needed to demonstrate the handoff.
 const receipt={message_id:e.message_id,related_message_id:related,correlation_id:e.correlation_id,
   source_agent_id:e.source_agent_id,timestamp:e.timestamp,status:e.status,scenario_id:e.scenario_id};
 const saved=await eduOnce(bucket,'energy-log/'+e.message_id,()=>receipt);
 if(eduStable(saved)!==eduStable(receipt))throw eduFault('CONFLICT',409);
 // Keep each observation, including a subsequent processing error.
 await eduOnce(bucket,'receipts/'+related+'/'+e.message_id,()=>receipt);
 return json({received:true,message_id:e.message_id});
}
async function energyEvidence(env,ids){
 const bucket=env.BUCKET,key=ids.join('_')+'/assess/context';
 async function acknowledged(k){
  if(!await bucket.get(eduPrefix+'ack/'+k))return null;
  return (await bucket.get(eduPrefix+'out/'+k))?.json();
 }
 const incoming=await Promise.all(ids.map(id=>acknowledged(id+'/receive')));
 const event=await acknowledged(key),receipts=[];
 if(event){
  await eduOnce(bucket,'schedule-index/'+event.message_id,()=>key);
  let cursor;
  do{const page=await bucket.list({prefix:eduPrefix+'receipts/'+event.message_id+'/',cursor});
   for(const o of page.objects)receipts.push(await (await bucket.get(o.key)).json());
   cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
 }
 return {event:event||null,incoming,receipts:receipts.sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))};
}
const eduRegistrations=new WeakMap();
async function eduRegister(env,origin){
 eduHubBase(env,origin);
 const maxAge=Number(env.EDUCATION_MAX_AGE_SECONDS||86400);
 if(!eduDated(eduTime(env))||!Number.isFinite(maxAge)||maxAge<=0)throw eduFault('INVALID_CLOCK_POLICY',503);
 const registry=eduMapRegistry(env.EDUCATION_GIS_REGISTRY);
 const hub=await eduCall(env,'/health');
 if(hub.status!=='ok'||hub.version!=='3.0'||!eduDated(hub.time))throw eduFault('INVALID_HUB_HEALTH',503);
 const previous=eduRegistrations.get(env.BUCKET);
 if(previous?.url===env.HUB_URL&&previous.key===env.HUB_API_KEY){await previous.ready;return registry}
 const registration={url:env.HUB_URL,key:env.HUB_API_KEY};
 registration.ready=(async()=>{
  const run=crypto.randomUUID();
  for(const [i,name] of eduRoster.entries()){
   const agent_id='education.'+name;
   const reply=await eduCall(env,'/v1/agents',{agent_id,module_id:'education',display_name:'ED'+(i+1)+' '+name,role:eduRoles[i]});
   if(reply.agent_id!==agent_id||reply.registered!==true)throw eduFault('REGISTRATION_FAILED',503);
   await eduSend(env,'startup/'+run+'/'+name,()=>eduActivity(env,{correlation_id:run,scenario_id:'SCN-education-startup'},name,'idle','registered'));
  }
 })().catch(err=>{
  if(eduRegistrations.get(env.BUCKET)===registration)eduRegistrations.delete(env.BUCKET);
  throw err;
 });
 eduRegistrations.set(env.BUCKET,registration);
 await registration.ready;
 return registry;
}
async function eduConsume(env,e,registry){
 eduEnvelope(e,eduSchemas);
 if(!eduFresh(env,e))throw eduFault('STALE_DATA');
 eduCheckMapId(e,registry);
 const fingerprint=await eduFingerprint(e);
 const original=await eduOnce(env.BUCKET,'identity/'+e.message_id,()=>fingerprint);
 if(original!==fingerprint)throw eduFault('CONFLICT',409);
 const stored=await eduOnce(env.BUCKET,'in/'+e.message_id,()=>e);
 if(eduStable(stored)!==eduStable(e))throw eduFault('CONFLICT',409);
 const key=e.message_id+'/receive';
 if(await env.BUCKET.get(eduPrefix+'ack/'+key))return false;
 await eduSend(env,key,()=>eduActivity(env,e,'city-data','processing','validated_dataset'));
 return true;
}
async function eduPoll(env,registry){
 const bucket=env.BUCKET,key=eduPrefix+'cursor',old=await bucket.get(key),since=old?await old.text():'0';
 const batch=await eduCall(env,'/v1/events?since='+encodeURIComponent(since));
 if(!Array.isArray(batch.items)||typeof batch.next_cursor!=='string')throw eduFault('INVALID_HUB_BATCH',503);
 const rejected=[];
 let duplicates=0;
 for(const e of batch.items){try{if(!await eduConsume(env,e,registry))duplicates++}catch(err){
  if(!['INVALID_MESSAGE','UNAUTHORIZED_DIRECTION','STALE_DATA','CONFLICT','AMBIGUOUS_APPROVAL','OUT_OF_RANGE','UNKNOWN_GIS_ID'].includes(err.code))throw err;
  const reason={message_id:typeof e?.message_id==='string'&&eduUUID.test(e.message_id)?e.message_id:null,code:err.code};
  const schema=eduSchema(e,eduSchemas);
  const route=schema?.properties?.relationship_id?.const;
  if(route&&route===e.relationship_id)reason.relationship_id=route;
  if(schema&&err.code==='INVALID_MESSAGE'){
   const missing=schema.properties.payload.required.find(k=>!Object.hasOwn(e.payload||{},k));
   if(missing)reason.field=missing;
  }
  if(reason.message_id){
   const hash=await eduFingerprint(e);
   if(err.code!=='UNAUTHORIZED_DIRECTION'&&e.schema_version==='3.0'&&e.simulated===true){
    await eduOnce(bucket,'identity/'+reason.message_id,()=>hash);
   }
   const key='reject/'+reason.message_id+'/'+hash+'/'+err.code;
   await eduOnce(bucket,key,()=>({...reason,hash,time:eduTime(env)}));
   // Only correlate a failure to a known direction. Never forward the rejected payload.
   if(err.code!=='UNAUTHORIZED_DIRECTION'&&e.schema_version==='3.0'&&e.simulated===true&&
      typeof e.correlation_id==='string'&&eduUUID.test(e.correlation_id)&&
      schema?.properties?.scenario_id.enum.includes(e.scenario_id)){
    const base={message_id:e.message_id,scenario_id:e.scenario_id,correlation_id:e.correlation_id};
    if(typeof e.incident_id==='string'&&/^INC-\d{8}-\d{4}$/.test(e.incident_id))base.incident_id=e.incident_id;
    await eduSend(env,key,()=>eduActivity(env,base,'city-data','error',err.code));
   }
  }
  rejected.push(reason);
 }}
 const saved=await bucket.put(key,batch.next_cursor,{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
 if(!saved)throw eduFault('SYNC_CONFLICT',409);
 return {received:batch.items.length-rejected.length-duplicates,duplicates,rejected,
  environment:env.REHEARSAL_MODE?'local-rehearsal':'configured-hub',time:eduTime(env)};
}
const eduPhases={
 design:{pairs:eduHandoffs.design,states:[
  ['city-data','completed','dataset_handed_off'],['activity-design','waiting','awaiting_first_attempt']]},
 guide:{prior:'design',pairs:eduHandoffs.guide,states:[['guidance','waiting','awaiting_independent_attempt']]},
 assess:{prior:'guide',pairs:eduHandoffs.assess,states:[
  ['curriculum','completed','objective_delivered'],['activity-design','completed','activity_delivered'],
  ['guidance','completed','guidance_finished'],['assessment','completed','independent_check_recorded']]}
};
async function eduStep(env,body,registry){
 const ids=body?.ids;
 if(!Array.isArray(ids)||!ids.length||ids.length>2||!ids.every(id=>typeof id==='string'&&eduUUID.test(id))||new Set(ids).size!==ids.length)throw eduFault('INVALID_MESSAGE');
 const events=await Promise.all(ids.map(async id=>(await env.BUCKET.get(eduPrefix+'in/'+id))?.json()));
 if(events.some(e=>!e))throw eduFault('UNKNOWN_MESSAGE',404);
 for(const id of ids){
  if(!await env.BUCKET.get(eduPrefix+'ack/'+id+'/receive'))throw eduFault('RECEIVE_PENDING',409);
 }
 const first=events[0],last=events.at(-1);
 if(events.some(e=>!eduFresh(env,e)))throw eduFault('STALE_DATA');
 if(events.some(e=>!eduSchemas[e.event_type]?.properties.scenario_id.enum.includes(e.scenario_id)))throw eduFault('INVALID_MESSAGE');
 for(const e of events)eduCheckMapId(e,registry);
 eduComparison(events);
 if(!Object.hasOwn(eduPhases,body.step))throw eduFault('INVALID_STEP');
 const {pairs,prior,states}=eduPhases[body.step];
 const trace=[],base=ids.join('_'),key=base+'/'+body.step;
 if(prior&&!await env.BUCKET.get(eduPrefix+'step/'+base+'/'+prior))throw eduFault('STEP_OUT_OF_ORDER',409);
 for(const [from,to] of pairs){
  for(const [agent,status,other] of [[from,'sending',to],[to,'processing',from]]){
   const row=await eduSend(env,key+'/'+from+to+status,()=>eduActivity(env,last,eduRoster[agent],status,body.step,eduRoster[other]));trace.push(row);
  }
 }
 for(const [agent,status,action] of states){
  const stateKey=agent==='assessment'?key+'/completed':key+'/'+agent+'/'+status;
  trace.push(await eduSend(env,stateKey,()=>eduActivity(env,last,agent,status,action)));
 }
 if(body.step==='assess'){
  if(last.event_type==='energy.consumption.summary'&&events.length===2){
   const start=Date.parse(last.payload.window_end);
   trace.push(await eduSend(env,key+'/context',()=>({schema_version:'3.0',message_id:crypto.randomUUID(),correlation_id:last.correlation_id,...(last.incident_id?{incident_id:last.incident_id}:{}),message_type:'event',event_type:'education.facility.context',relationship_id:'R15',source_module:'education',source_agent_id:'education.city-data',target_module:'energy',simulated:true,timestamp:eduTime(env),scenario_id:last.scenario_id,payload:{facility_group:last.payload.facility_group,window_start:new Date(start).toISOString(),window_end:new Date(start+52*60000).toISOString(),schedule_label:'class session',source_ref:'FIX-LEARN-01'}})));
  }
 }
 await env.BUCKET.put(eduPrefix+'step/'+key,'true');
 return trace;
}
// The sender keeps the payload. Return evidence only for exactly matching bytes
// after canonical JSON serialization, including the negative test.
async function eduAudit(env,body){
 const list=body?.messages;
 if(!Array.isArray(list)||!list.length||list.length>40)throw eduFault('INVALID_MESSAGE');
 const registry=eduMapRegistry(env.EDUCATION_GIS_REGISTRY);
 const results=[];
 for(const item of list){
  const id=item?.message_id,hash=item?.hash;
  if(typeof id!=='string'||!eduUUID.test(id)||typeof hash!=='string'||!/^([0-9a-f]{64})$/.test(hash))throw eduFault('INVALID_MESSAGE');
  const b=env.BUCKET,stored=await (await b.get(eduPrefix+'in/'+id))?.json();
  const exact=stored&&await eduFingerprint(stored)===hash;
  const ack=exact&&await b.get(eduPrefix+'ack/'+id+'/receive');
  const activity=ack?await (await b.get(eduPrefix+'out/'+id+'/receive'))?.json():null;
  const page=await b.list({prefix:eduPrefix+'reject/'+id+'/'+hash+'/'});
  const errors=await Promise.all(page.objects.map(async o=>(await b.get(o.key)).json()));
  const matched=activity&&!errors.length&&eduReceiptMatches(stored,activity);
  const reference=matched?eduMapReference(stored,registry,Date.parse(eduTime(env)),Number(env.EDUCATION_MAX_AGE_SECONDS||86400)):null;
  results.push({message_id:id,hash,activity:activity||null,errors,
   ...(reference?{map_reference:{...reference,education_activity_id:activity.message_id}}:{}),
   status:activity&&errors.length?'mixed':activity?'accepted':errors.length?'rejected':exact?'pending':stored?'conflict':'missing'});
 }
 return {environment:env.REHEARSAL_MODE?'local-rehearsal':'configured-hub',results};
}
async function educationIntegration(request,url,env){
 try{
  if(url.pathname==='/health'){
   if(request.method!=='GET')throw eduFault('METHOD_NOT_ALLOWED',405);
   try{
    await eduRegister(env,url.origin);
   }catch(err){
    return json({error:{code:'SERVICE_UNAVAILABLE',message:'Education integration is not ready',details:{reason:eduHubReason(err.code)}}},503);
   }
   const response=json({status:'ok',version:'3.0',time:eduTime(env)});
   response.headers.set('X-Education-Mode',env.REHEARSAL_MODE===true?'local-rehearsal':'configured-hub');
   return response;
  }
  if(url.pathname==='/api/education/hub/energy-receipt')return await energyReceipt(request,env);
  if(!siteOwner(request))throw eduFault('FORBIDDEN',403);
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin)throw eduFault('FORBIDDEN',403);
  const body=await request.json().catch(()=>null);
  if(!body||Array.isArray(body)||typeof body!=='object')throw eduFault('INVALID_MESSAGE');
  if(url.pathname==='/api/education/hub/audit')return json(await eduAudit(env,body));
  if(url.pathname==='/api/education/hub/context'){
   const {ids}=body;
   if(!Array.isArray(ids)||ids.length!==2||!ids.every(id=>typeof id==='string'&&eduUUID.test(id))||ids[0]===ids[1])throw eduFault('INVALID_MESSAGE');
   return json(await energyEvidence(env,ids));
  }
  if(url.pathname==='/api/education/hub/step'){
   if(Object.keys(body).some(k=>k!=='step'&&k!=='ids')||typeof body.step!=='string')throw eduFault('INVALID_MESSAGE');
   const registry=await eduRegister(env,url.origin);
   return json({trace:await eduStep(env,body,registry)});
  }
  if(url.pathname!=='/api/education/hub/sync')throw eduFault('NOT_FOUND',404);
  if(Object.keys(body).length)throw eduFault('INVALID_MESSAGE');
  const registry=await eduRegister(env,url.origin);
  const result=await eduPoll(env,registry),items=[],excluded=[],map_references=[];
  let cursor;
  do{const page=await env.BUCKET.list({prefix:eduPrefix+'in/',cursor});
   for(const o of page.objects){
    const entry=await(await env.BUCKET.get(o.key)).json();
    if(!await env.BUCKET.get(eduPrefix+'ack/'+entry.message_id+'/receive'))continue;
    const ref=eduMapReference(entry,registry,Date.parse(result.time),Number(env.EDUCATION_MAX_AGE_SECONDS||86400));
    if(!eduSchemas[entry.event_type]?.properties.scenario_id.enum.includes(entry.scenario_id)){
     excluded.push({message_id:entry.message_id,code:'INVALID_MESSAGE'});
    }else if(ref.state==='stale'||ref.state==='unregistered'||!eduFresh(env,entry)){
     excluded.push({message_id:entry.message_id,code:ref.state==='unregistered'?'UNKNOWN_GIS_ID':'STALE_DATA'});
    }else{items.push(entry);map_references.push(ref)}
   }
   cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  return json({...result,items,excluded,map_references});
 }catch(err){return json({error:{code:err.code||'SERVICE_UNAVAILABLE',message:err.code||'Integration Hub unavailable',details:{}}},err.status||503)}
}

