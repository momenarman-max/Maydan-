// Wire contracts and fixture envelopes come from the same catalogue as the activity.
const eduRoster=['city-data','curriculum','activity-design','guidance','assessment'];
const eduRoles=['Validate city readings','Define learning skills','Design activities','Guide practice','Assess learning'];
const eduPrefix='education/hub-v3/';
function eduTime(env){return env.EDUCATION_TEST_CLOCK||new Date().toISOString()}
function eduFresh(env,e){
 const age=Date.parse(eduTime(env))-Date.parse(e.timestamp);
 return Number.isFinite(age)&&age>=-300000&&age<=Number(env.EDUCATION_MAX_AGE_SECONDS||86400)*1000;
}
function eduConfigured(env){
 try{const u=new URL(env.HUB_URL);return !!env.HUB_API_KEY&&!u.username&&!u.password&&(u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname))}catch{return false}
}
async function eduCall(env,path,body){
 if(!eduConfigured(env))throw eduFault('SERVICE_UNAVAILABLE',503);
 for(const delay of [0,2000,10000,30000]){
 if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
 let res;try{res=await fetch(env.HUB_URL.replace(/\/$/,'')+path,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'X-API-Key':env.HUB_API_KEY,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})}catch(err){if(delay===30000)throw err;continue}
 if((res.status===429||res.status>=500)&&delay<30000)continue;
 if(!res.ok)throw eduFault('HUB_'+res.status,res.status);return res.json();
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
 return {schema_version:'3.0',message_type:'agent_activity',message_id:crypto.randomUUID(),correlation_id:base.correlation_id,...(base.incident_id?{incident_id:base.incident_id}:{}),scenario_id:base.scenario_id,source_module:'education',source_agent_id:'education.'+agent,target_module:'platform',timestamp:eduTime(env),simulated:true,status,payload};
}
async function eduSend(env,key,create){
 const bucket=env.BUCKET;
 const event=await eduOnce(bucket,'out/'+key,create);
 if(event.event_type==='education.facility.context')await eduOnce(bucket,'schedule-index/'+event.message_id,()=>key);
 if(await bucket.get(eduPrefix+'ack/'+key))return event;
 const ack=await eduCall(env,'/v1/events',event);
 if(ack.accepted!==true||ack.message_id!==event.message_id)throw eduFault('INVALID_HUB_ACK',503);
 await bucket.put(eduPrefix+'ack/'+key,'true');return event;
}
async function energyReceipt(request,env){
 if(request.method!=='POST')throw eduFault('METHOD_NOT_ALLOWED',405);
 if(!env.ENERGY_RECEIPT_KEY)throw eduFault('RECEIPT_CHANNEL_UNCONFIGURED',503);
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
let eduRegistration;
async function eduRegister(env){
 if(!eduConfigured(env))throw eduFault('SERVICE_UNAVAILABLE',503);
 if(!Number.isFinite(Date.parse(eduTime(env)))||!Number.isFinite(Number(env.EDUCATION_MAX_AGE_SECONDS||86400))||Number(env.EDUCATION_MAX_AGE_SECONDS||86400)<=0)throw eduFault('INVALID_CLOCK_POLICY',503);
 if(!eduRegistration)eduRegistration=(async()=>{
  const run=crypto.randomUUID();
  for(const [i,name] of eduRoster.entries()){
   const agent_id='education.'+name;
   const reply=await eduCall(env,'/v1/agents',{agent_id,module_id:'education',display_name:'ED'+(i+1)+' '+name,role:eduRoles[i]});
   if(reply.agent_id!==agent_id||reply.registered!==true)throw eduFault('REGISTRATION_FAILED',503);
   await eduSend(env,'startup/'+run+'/'+name,()=>eduActivity(env,{correlation_id:run,scenario_id:'SCN-education-startup'},name,'idle','registered'));
  }
 })().catch(e=>{eduRegistration=null;throw e});
 await eduRegistration;
}
async function eduConsume(env,e){
 eduEnvelope(e,eduSchemas);
 if(!eduFresh(env,e))throw eduFault('STALE_DATA');
 const stored=await eduOnce(env.BUCKET,'in/'+e.message_id,()=>e);
 if(eduStable(stored)!==eduStable(e))throw eduFault('CONFLICT',409);
 await eduSend(env,e.message_id+'/receive',()=>eduActivity(env,e,'city-data','processing','validated_dataset'));
}
async function eduPoll(env){
 const bucket=env.BUCKET,key=eduPrefix+'cursor',old=await bucket.get(key),since=old?await old.text():'0';
 const batch=await eduCall(env,'/v1/events?since='+encodeURIComponent(since));
 if(!Array.isArray(batch.items)||typeof batch.next_cursor!=='string')throw eduFault('INVALID_HUB_BATCH',503);
 const rejected=[];
 for(const e of batch.items){try{await eduConsume(env,e)}catch(err){
  if(!['INVALID_MESSAGE','UNAUTHORIZED_DIRECTION','STALE_DATA','CONFLICT'].includes(err.code))throw err;
  const reason={message_id:eduUUID.test(e?.message_id)?e.message_id:null,code:err.code};
  if(reason.message_id){
   const hash=await eduFingerprint(e);
   await eduOnce(bucket,'reject/'+reason.message_id+'/'+hash+'/'+err.code,()=>({...reason,hash,time:eduTime(env)}));
  }
  rejected.push(reason);
 }}
 await bucket.put(key,batch.next_cursor,{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
 return {received:batch.items.length-rejected.length,rejected};
}
async function eduStep(env,body){
 const ids=body?.ids;
 if(!Array.isArray(ids)||!ids.length||ids.length>2||!ids.every(id=>typeof id==='string'&&eduUUID.test(id))||new Set(ids).size!==ids.length)throw eduFault('INVALID_MESSAGE');
 const events=await Promise.all(ids.map(async id=>(await env.BUCKET.get(eduPrefix+'in/'+id))?.json()));
 if(events.some(e=>!e))throw eduFault('UNKNOWN_MESSAGE',404);
 const first=events[0],last=events.at(-1);
 if(events.some(e=>!eduFresh(env,e)))throw eduFault('STALE_DATA');
 if(events.some(e=>!eduSchemas[e.event_type]?.properties.scenario_id.enum.includes(e.scenario_id)))throw eduFault('INVALID_MESSAGE');
 eduComparison(events);
 const route={design:[[0,1],[0,2],[1,2]],guide:[[1,3],[2,3]],assess:[[1,4],[2,4],[3,4]]}[body.step];
 if(!Array.isArray(route))throw eduFault('INVALID_STEP');
 const trace=[],base=ids.join('_'),key=base+'/'+body.step;
 const prior={guide:'design',assess:'guide'}[body.step];
 if(prior&&!await env.BUCKET.get(eduPrefix+'step/'+base+'/'+prior))throw eduFault('STEP_OUT_OF_ORDER',409);
 for(const [from,to] of route){
  for(const [agent,status,other] of [[from,'sending',to],[to,'processing',from]]){
   const row=await eduSend(env,key+'/'+from+to+status,()=>eduActivity(env,last,eduRoster[agent],status,body.step,eduRoster[other]));trace.push(row);
  }
 }
 if(body.step==='assess'){
  trace.push(await eduSend(env,key+'/completed',()=>eduActivity(env,last,'assessment','completed','independent_check_recorded')));
  if(last.event_type==='energy.consumption.summary'&&events.length===2){
   const start=Date.parse(last.payload.window_end);
   trace.push(await eduSend(env,key+'/context',()=>({schema_version:'3.0',message_id:crypto.randomUUID(),correlation_id:last.correlation_id,...(last.incident_id?{incident_id:last.incident_id}:{}),message_type:'event',event_type:'education.facility.context',relationship_id:'R15',source_module:'education',source_agent_id:'education.city-data',target_module:'energy',simulated:true,timestamp:eduTime(env),scenario_id:last.scenario_id,payload:{facility_group:last.payload.facility_group,window_start:new Date(start).toISOString(),window_end:new Date(start+52*60000).toISOString(),schedule_label:'class session',source_ref:'FIX-MAP-01'}})));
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
  results.push({message_id:id,hash,activity:activity||null,errors,
   status:activity&&errors.length?'mixed':activity?'accepted':errors.length?'rejected':exact?'pending':stored?'conflict':'missing'});
 }
 return {environment:env.REHEARSAL_MODE?'local-rehearsal':'configured-hub',results};
}
async function educationIntegration(request,url,env){
 try{
  if(url.pathname==='/health'){
   if(request.method!=='GET')throw eduFault('METHOD_NOT_ALLOWED',405);
   await eduRegister(env);return json({status:'ok',version:'3.0',time:eduTime(env)});
  }
  if(url.pathname==='/api/education/hub/energy-receipt')return await energyReceipt(request,env);
  if(!siteOwner(request))throw eduFault('FORBIDDEN',403);
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin)throw eduFault('FORBIDDEN',403);
  if(url.pathname==='/api/education/hub/audit')return json(await eduAudit(env,await request.json()));
  if(url.pathname==='/api/education/hub/context'){
   const {ids}=await request.json();
   if(!Array.isArray(ids)||ids.length!==2||!ids.every(id=>typeof id==='string'&&eduUUID.test(id))||ids[0]===ids[1])throw eduFault('INVALID_MESSAGE');
   return json(await energyEvidence(env,ids));
  }
  await eduRegister(env);
  if(url.pathname==='/api/education/hub/step')return json({trace:await eduStep(env,await request.json())});
  if(url.pathname!=='/api/education/hub/sync')throw eduFault('NOT_FOUND',404);
  const result=await eduPoll(env),items=[];
  let cursor;
  do{const page=await env.BUCKET.list({prefix:eduPrefix+'in/',cursor});
   for(const o of page.objects){
    const entry=await(await env.BUCKET.get(o.key)).json();
    if(eduFresh(env,entry)&&eduSchemas[entry.event_type]?.properties.scenario_id.enum.includes(entry.scenario_id))items.push(entry);
    else result.rejected.push({message_id:entry.message_id,code:eduFresh(env,entry)?'INVALID_MESSAGE':'STALE_DATA'});
   }
   cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  return json({...result,items});
 }catch(err){return json({error:{code:err.code||'SERVICE_UNAVAILABLE',message:err.code||'Integration Hub unavailable',details:{}}},err.status||503)}
}

