import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import {fixtureEvents,mockHub} from '../integration/mock-hub.mjs';
import {localBucket} from '../dev.mjs';
import {eduFingerprint} from '../integration/contract-rules.js';

test('seven education links: registration, scoped polling, rejection, restart-safe delivery and four scenario assignments',async t=>{
 const fixtures=fixtureEvents();
 const harvest=fixtures.find(e=>e.scenario_id==='SCN-harvest-market');
 assert.equal(harvest.source_agent_id,'agriculture.yield-prediction');
 assert.equal(harvest.payload.data_kind,'forecast');
 assert.equal(harvest.payload.harvest_kg,30);
 const incident='INC-20261205-0007';
 for(const event of fixtures.filter(e=>e.source_module==='energy'||e.source_module==='emergency'))event.incident_id=incident;
 fixtures.find(e=>e.source_module==='transportation').payload.data_kind='forecast';
 const wrongIncident={...fixtures[0],incident_id:'free text',message_id:crypto.randomUUID()};
 const wrongDirections=fixtures.map(e=>({...e,message_id:crypto.randomUUID(),target_module:'platform'}));
 const invalid=fixtures.map(e=>{const copy=structuredClone(e);copy.message_id=crypto.randomUUID();delete copy.payload[copy.source_module==='emergency'?'approval_ref':'source_ref'];return copy});
 const unauthorized={...fixtures[0],source_agent_id:'test.other'},stale={...fixtures[0],timestamp:'2026-01-01T00:00:00Z'};
 const conflict=structuredClone(fixtures[0]);conflict.payload.dataset_id+='-conflict';
 const batch=[...fixtures,...invalid,...wrongDirections,wrongIncident,fixtures[0],unauthorized,stale,conflict];
 const hub=mockHub('local-test',batch);await new Promise(r=>hub.server.listen(0,'127.0.0.1',r));t.after(()=>hub.server.close());
 const dir=mkdtempSync(join(tmpdir(),'education-hub-test-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const env={BUCKET:localBucket(dir),HUB_URL:'http://127.0.0.1:'+hub.server.address().port,HUB_API_KEY:'local-test',EDUCATION_TEST_CLOCK:'2026-12-05T10:42:00+02:00'};
 const sandbox=vm.createContext({TextEncoder,eduSchemas:JSON.parse(readFileSync('integration/contracts.json')).$defs,crypto,AbortSignal,fetch,URL,setTimeout,json:(v,status=200)=>Response.json(v,{status}),siteOwner:r=>r.headers.get('test-owner')==='true'});
 vm.runInContext(readFileSync('integration/contract-rules.js','utf8').split('export {')[0]+readFileSync('integration/education-hub.js','utf8'),sandbox);
 const call=async(path,body,owner=true)=>{
  const url=new URL(path,'https://edu.test'),req=new Request(url,{method:body?'POST':'GET',headers:{origin:url.origin,'test-owner':String(owner)},body:body&&JSON.stringify(body)});
  return sandbox.educationIntegration(req,url,env);
 };
 const health=await call('/health');assert.equal(health.status,200);assert.equal(hub.agents.size,5);
 const path='/api/education/hub/sync';assert.equal((await call(path,{},false)).status,403);
 const result=await(await call(path,{})).json();
 assert.equal(result.items.length,fixtures.length);assert.equal(result.rejected.length,invalid.length+wrongDirections.length+4);
 for(const code of ['CONFLICT','UNAUTHORIZED_DIRECTION','STALE_DATA','INVALID_MESSAGE'])assert.ok(result.rejected.some(x=>x.code===code));
 assert.equal((await(await call(path,{})).json()).received,0);
 const audit='/api/education/hub/audit';
 const auditQuery=async rows=>({messages:await Promise.all(rows.map(async e=>({message_id:e.message_id,hash:await eduFingerprint(e)})))});
 assert.equal((await call(audit,{},false)).status,403);
 assert.equal((await call(audit,{messages:[]})).status,400);
 const altered=structuredClone(fixtures[0]);altered.payload.dataset_id='UNSEEN-CONTENT';
 const checked=await (await call(audit,await auditQuery([...fixtures,...invalid,altered,conflict]))).json();
 assert.ok(checked.results.slice(0,fixtures.length).every(x=>x.status==='accepted'&&x.activity.payload.related_message_id===x.message_id));
 assert.ok(checked.results.slice(fixtures.length,-2).every(x=>x.status==='rejected'&&x.errors[0].code==='INVALID_MESSAGE'&&!x.activity));
 assert.equal(checked.results.at(-2).status,'conflict');
 assert.equal(checked.results.at(-1).errors[0].code,'CONFLICT');
 assert.ok(!JSON.stringify(checked).includes('UNSEEN-CONTENT'));
 for(const correlation of new Set(fixtures.map(e=>e.correlation_id))){
  const workflow=fixtures.filter(e=>e.correlation_id===correlation);
  for(const type of new Set(workflow.map(e=>e.event_type))){
   const messages=workflow.filter(e=>e.event_type===type),ids=messages.map(e=>e.message_id);
   for(const step of ['design','guide','assess','assess'])assert.equal((await call('/api/education/hub/step',{ids,step})).status,200);
  }
 }
 const schedules=[...hub.events.values()].filter(e=>e.event_type==='education.facility.context');
 const contextPath='/api/education/hub/context';
 const energyIds=fixtures.filter(e=>e.event_type==='energy.consumption.summary').map(e=>e.message_id);
 assert.equal((await call(contextPath,{ids:energyIds},false)).status,403);
 assert.deepEqual((await (await call(contextPath,{ids:energyIds})).json()).event,schedules[0]);
 const evidence=async()=> (await call(contextPath,{ids:energyIds})).json();
 assert.deepEqual((await evidence()).incoming.map(e=>e.payload.related_message_id),energyIds);
 assert.deepEqual((await evidence()).receipts,[]);
 const receiptPath=new URL('/api/education/hub/energy-receipt','https://edu.test');
 const submit=(body,token)=>sandbox.educationIntegration(new Request(receiptPath,{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(body)}),receiptPath,env);
 const context=schedules[0];
 const receipt={schema_version:'3.0',message_type:'agent_activity',source_module:'energy',source_agent_id:'energy.energy-analysis',target_module:'platform',message_id:crypto.randomUUID(),simulated:true,incident_id:incident,correlation_id:context.correlation_id,scenario_id:context.scenario_id,timestamp:context.timestamp,status:'processing',payload:{action:'received_schedule',summary:'Received schedule',related_message_id:context.message_id}};
 assert.equal((await submit(receipt,'local-energy')).status,503);
 env.ENERGY_RECEIPT_KEY='local-energy';
 assert.equal((await submit(receipt,'local-energy')).status,503);
 env.REHEARSAL_MODE=true;
 assert.equal((await submit(receipt,'wrong-key')).status,403);
 assert.equal((await submit({...receipt,correlation_id:crypto.randomUUID()},'local-energy')).status,409);
 assert.equal((await submit({...receipt,payload:{...receipt.payload,related_message_id:crypto.randomUUID()}},'local-energy')).status,404);
 assert.equal((await submit({...receipt,source_module:'education'},'local-energy')).status,400);
 for(let attempt=0;attempt<2;attempt++)assert.equal((await submit(receipt,'local-energy')).status,200);
 assert.equal((await submit({...receipt,status:'error'},'local-energy')).status,409);
 const logs=(await evidence()).receipts;
 assert.equal(logs.length,1);assert.equal(logs[0].related_message_id,context.message_id);
 assert.equal(logs[0].message_id,receipt.message_id);
 assert.equal((await (await call(contextPath,{ids:[...energyIds].reverse()})).json()).event,null);
 assert.equal((await call(contextPath,{ids:[energyIds[0],energyIds[0]]})).status,400);
 assert.equal(schedules[0]?.incident_id,incident);
 assert.equal(schedules[0]?.payload.source_ref,'FIX-LEARN-01');
 assert.ok([...hub.events.values()].some(e=>e.message_type==='agent_activity'&&e.incident_id===incident));
 assert.equal(schedules.length,1);assert.deepEqual(Object.keys(schedules[0].payload).sort(),['facility_group','schedule_label','source_ref','window_end','window_start']);
 assert.equal(new Set(fixtures.map(e=>e.relationship_id)).size,7);
 assert.equal(new Set(fixtures.map(e=>e.scenario_id)).size,4);
 // Valid syntax does not authorize a relationship in an unrelated scenario.
 const wrongScenario={...fixtures[0],scenario_id:'SCN-energy-learning',message_id:crypto.randomUUID()};
 const badDate={...fixtures[0],timestamp:'2026-02-31T10:42:00+02:00',message_id:crypto.randomUUID()};
 batch.push(wrongScenario,badDate);
 assert.deepEqual((await(await call(path,{})).json()).rejected.map(x=>x.code),['INVALID_MESSAGE','INVALID_MESSAGE']);
 const firstTime=env.EDUCATION_TEST_CLOCK;
 env.EDUCATION_TEST_CLOCK='2026-12-08T10:42:00+02:00';
 const expired=await(await call(path,{})).json();
 assert.equal(expired.items.length,0);
 assert.equal(expired.rejected.length,0);
 assert.equal(expired.excluded.length,fixtures.length);
 assert.ok(expired.excluded.every(x=>x.code==='STALE_DATA'));
 assert.equal((await(await call('/api/education/hub/step',{ids:energyIds,step:'design'})).json()).error.code,'STALE_DATA');
 env.EDUCATION_TEST_CLOCK=firstTime;
 for(const f of fixtures){
  const incoming=[...hub.events.values()].filter(e=>e.payload.related_message_id===f.message_id&&e.payload.action==='validated_dataset');
  assert.equal(incoming.length,1);
 }
 if(process.env.SAVE_EDUCATION_MOCK_EVIDENCE==='1'){
  const links=[...new Set(fixtures.map(e=>e.relationship_id))].map(id=>({
   relationship_id:id,accepted:fixtures.filter(e=>e.relationship_id===id).map(e=>e.message_id),
   rejected:result.rejected.filter(r=>invalid.some(e=>e.relationship_id===id&&e.message_id===r.message_id)),partner_status:'awaiting_joint_test'
  }));
  writeFileSync('integration/evidence/mock-results.json',JSON.stringify({environment:'local mock Hub',clock:env.EDUCATION_TEST_CLOCK,scenarios:[...new Set(fixtures.map(e=>e.scenario_id))],agents:[...hub.agents.values()],links,rejections:result.rejected,trace:[...hub.events.values()]},null,2)+'\n');
 }
});
