import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {localBucket} from '../dev.mjs';
import {fixtureEvents,mockHub} from '../integration/mock-hub.mjs';
import schedule from '../integration/fixtures/education.facility.context.json' with {type:'json'};
import schemas from '../integration/contracts.json' with {type:'json'};
import {eduFingerprint,eduReceiptMatches,eduMapKey} from '../integration/contract-rules.js';
import {mapEvidence} from '../integration/map-view.js';

const clock = '2026-12-05T10:42:00+02:00';
const fixture = id => fixtureEvents().find(e => e.relationship_id === id);
const read = file => readFileSync(new URL('../integration/'+file, import.meta.url),'utf8');
const source = read('contract-rules.js').split('export {')[0] + read('education-hub.js');

function setup(t, items) {
  const dir = mkdtempSync(join(tmpdir(),'maydan-check-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const env = {BUCKET:localBucket(dir), HUB_URL:'https://hub.test', HUB_API_KEY:'fixture', EDUCATION_TEST_CLOCK:clock};
  const log = {items, waits:[], sent:[], cursors:[], registrations:[]};
  const json = (body,status=200) => Response.json(body,{status});
  async function hub(path,init) {
    const url = new URL(path);
    const event = init.body && JSON.parse(init.body);
    if (url.pathname === '/health') return json({version:log.version||'3.0',status:'ok',time:clock},log.health || 200);
    assert.equal(init.headers['X-API-Key'],env.HUB_API_KEY);
    if (url.pathname === '/v1/agents') {
      log.registrations.push(event.agent_id);
      return json({agent_id:event.agent_id,registered:true});
    }
    if (init.method === 'GET') {
      log.cursors.push(url.searchParams.get('since'));
      return json({items:log.items, next_cursor:'after /page+A'});
    }
    log.sent.push(event);
    if (event.payload.action === 'validated_dataset' && log.fail) return log.fail(event);
    return json({message_id:event.message_id,accepted:true},202);
  }
  const ctx=vm.createContext({eduSchemas:schemas.$defs,crypto,AbortSignal,URL,TextEncoder,json,fetch:hub,
    setTimeout:(f,ms)=>{log.waits.push(ms);f()},siteOwner:()=>true});
  vm.runInContext(source,ctx);
  async function call(action='sync',body={}) {
    const health=action==='health';
    const url=new URL(health?'/health':'/api/education/hub/'+action,'https://education.test');
    const req=new Request(url,{method:health?'GET':'POST',headers:{origin:url.origin},
      body:health?undefined:typeof body==='string'?body:JSON.stringify(body)});
    const r=await ctx.educationIntegration(req,url,env);
    return {status:r.status,...await r.json()};
  }
  return {call,log,env};
}

for(const route of ['R04','R10','R15','R19','R23','R24','R25']){
 test(route+' · ED1 accepts once, rejects missing, stale, future, unauthorized and conflicting events',async t=>{
  const good=fixture(route),freshId=()=>({...structuredClone(good),message_id:crypto.randomUUID()});
  const replay=Object.fromEntries(Object.entries(good).reverse());
  const missing=freshId();
  delete missing.payload[route==='R23'?'approval_ref':'source_ref'];
  const old={...freshId(),timestamp:'2026-12-04T08:41:59Z'};
  const future={...freshId(),timestamp:'2026-12-05T08:47:01Z'};
  const unauthorized={...freshId(),source_agent_id:'education.assessment'};
  const conflict={...good,payload:{...good.payload,dataset_id:'EDITED-ROW'}};
  const {call,log}=setup(t,[good,replay,missing,old,future,unauthorized,conflict]);
  const report=await call();
  assert.equal(report.received,1);
  assert.equal(report.duplicates,1);
  assert.deepEqual(report.items,[good]);
  assert.deepEqual(report.rejected.map(r=>[r.relationship_id,r.code]),[
   [route,'INVALID_MESSAGE'],[route,'STALE_DATA'],[route,'STALE_DATA'],
   [route,'UNAUTHORIZED_DIRECTION'],[route,'CONFLICT']
  ]);
  assert.equal(log.sent.filter(e=>e.payload.action==='validated_dataset').length,1);
  assert.equal(log.sent.some(e=>JSON.stringify(e).includes('EDITED-ROW')),false);
  const failed=await call('step',{ids:[old.message_id],step:'design'});
  assert.equal(failed.error.code,'UNKNOWN_MESSAGE');
 });
}

test('Each ED1 receipt locates its own source, including concurrent messages with the same correlation ID',async t=>{
 const events=fixtureEvents();
 const {call,log}=setup(t,events);
 const batch=await call();
 assert.equal(batch.map_references.length,10);
 const receipts=log.sent.filter(e=>e.payload.action==='validated_dataset');
 assert.equal(receipts.length,10);
 for(const original of events){
  const matches=receipts.filter(a=>eduReceiptMatches(original,a));
  assert.equal(matches.length,1);
  const [activity]=matches;
  const key=({R04:'zone_id',R10:'facility_group',R15:'facility_group',R19:'zone_id',R24:'zone_id',R25:'zone_id'})[original.relationship_id];
  const reference=batch.map_references.find(r=>r.message_id===original.message_id);
  assert.equal(reference.state,key?'matched':'not_spatial');
  assert.equal(reference.timestamp,original.timestamp);
  assert.equal(reference.source_agent_id,original.source_agent_id);
  assert.deepEqual(Object.keys(activity.payload).sort(),['action','related_message_id','summary']);
  assert.ok(!('location' in activity));
  if(key){
   assert.equal(reference[key],original.payload[key]);
   assert.equal(reference.source_ref,original.payload.source_ref);
   assert.ok(activity.payload.summary.includes(original.payload[key]));
  }else{
   assert.equal(original.relationship_id,'R23');
   assert.ok(!('zone_id' in reference||'facility_group' in reference||'summary' in reference));
   assert.equal(activity.payload.summary,'validated_dataset');
  }
  const other={...activity,payload:{...activity.payload,related_message_id:crypto.randomUUID()}};
  assert.equal(eduReceiptMatches(original,other),false);
  assert.equal(eduReceiptMatches(original,{...activity,scenario_id:'SCN-other'}),false);
  assert.equal(eduReceiptMatches(original,{...activity,status:'error'}),false);
 }
 const water=fixture('R19'),health=fixture('R10');
 assert.equal(water.correlation_id,health.correlation_id);
 assert.equal(mapEvidence([water],'configured-hub',batch.map_references.filter(r=>r.message_id===health.message_id)).state,'unconfirmed');
});

test('Unknown GIS IDs, swapped kinds, stale messages and unapproved coordinates cannot create map matches',async t=>{
 const bad=fixtureEvents().map(e=>{
  const key=eduMapKey(e);
  if(key)e.payload[key]=key==='zone_id'?'SCHOOL-DEMO':'ZONE-DEMO-01';
  else e.location={lat:0,lon:0};
  return e;
 });
 const expired={...fixture('R04'),message_id:crypto.randomUUID(),timestamp:'2025-01-01T00:00:00Z'};
 const {call,log}=setup(t,[...bad,expired]);
 const report=await call();
 assert.equal(report.received,0);
 assert.deepEqual(report.map_references,[]);
 assert.equal(report.rejected.filter(r=>r.code==='UNKNOWN_GIS_ID').length,9);
 assert.equal(report.rejected.find(r=>r.relationship_id==='R23').code,'INVALID_MESSAGE');
 assert.equal(report.rejected.at(-1).code,'STALE_DATA');
 assert.ok(log.sent.every(e=>!JSON.stringify(e).includes('DEMO')&&e.payload.action!=='validated_dataset'));
 assert.equal(mapEvidence([bad.find(e=>e.relationship_id==='R19')]).state,'unregistered');
});

test('A configured GIS registry replaces demo IDs and applies to the returned R15 schedule, audit and cached readings',async t=>{
 const energy=fixtureEvents().filter(e=>e.relationship_id==='R15');
 const water=fixture('R19');
 water.payload.zone_id='ZONE-TRAIN-02';
 for(const e of energy)e.payload.facility_group='EDU-TRAIN-05';
 const {call,log,env}=setup(t,[...energy,water,fixture('R24')]);
 env.EDUCATION_GIS_REGISTRY=JSON.stringify({zone_id:['ZONE-TRAIN-02'],facility_group:['EDU-TRAIN-05']});
 const first=await call();
 assert.equal(first.received,3);
 assert.equal(first.rejected[0].code,'UNKNOWN_GIS_ID');
 assert.ok(first.map_references.every(r=>r.registry==='configured'));
 const messages=[{message_id:water.message_id,hash:await eduFingerprint(water)}];
 const audit=async()=>(await call('audit',{messages})).results[0];
 const proof=await audit();
 assert.equal(proof.map_reference.zone_id,'ZONE-TRAIN-02');
 assert.equal(proof.map_reference.education_activity_id,proof.activity.message_id);
 const ids=energy.map(e=>e.message_id);
 for(const step of ['design','guide','assess','assess'])assert.equal((await call('step',{ids,step})).status,200);
 const schedules=log.sent.filter(e=>e.event_type==='education.facility.context');
 assert.equal(schedules.length,1);
 assert.equal(schedules[0].payload.facility_group,'EDU-TRAIN-05');
 assert.equal(schedules[0].correlation_id,energy[0].correlation_id);
 assert.deepEqual(Object.keys(schedules[0].payload).sort(),['facility_group','schedule_label','source_ref','window_end','window_start']);
 log.items=[];
 env.EDUCATION_TEST_CLOCK='2026-12-07T08:42:00Z';
 assert.equal((await audit()).map_reference.state,'stale');
 assert.deepEqual((await call()).map_references,[]);
 env.EDUCATION_TEST_CLOCK=clock;
 delete env.EDUCATION_GIS_REGISTRY;
 const changed=await call();
 assert.equal(changed.items.length,0);
 assert.equal(changed.excluded.filter(e=>e.code==='UNKNOWN_GIS_ID').length,3);
 assert.equal((await audit()).map_reference.state,'unregistered');
 assert.equal((await call('step',{ids,step:'assess'})).error.code,'UNKNOWN_GIS_ID');
});

test('Invalid GIS configuration stops registration and polling without exposing its contents',async t=>{
 const {call,env,log}=setup(t,[]);
 for(const invalid of ['PRIVATE','null','{}','{"zone_id":["ZONE-DEMO-01"],"facility_group":[" "]}']){
  env.EDUCATION_GIS_REGISTRY=invalid;
  const check=await call('health');
  assert.equal(check.status,503);
  assert.equal(check.error.details.reason,'INVALID_GIS_REGISTRY');
  assert.ok(!JSON.stringify(check).includes('PRIVATE'));
  assert.equal((await call()).error.code,'INVALID_GIS_REGISTRY');
 }
 assert.equal(log.cursors.length,0);
 assert.equal(log.registrations.length,0);
});

test('one durable effect per ID, opaque cursor and a separate replay count',async t=>{
  const first=fixture('R04');
  const {call,log}=setup(t,[first,first]);
  const result=await call();
  assert.equal(result.received,1);
  assert.equal(result.duplicates,1);
  assert.equal(result.items.length,1);
  log.items=[first];
  assert.equal((await call()).received,0);
  assert.deepEqual(log.cursors,['0','after /page+A']);
  assert.equal(log.sent.filter(e=>e.payload.action==='validated_dataset').length,1);
});

test('unacknowledged delivery cannot start ED2, retries reuse the same ID and cursor',async t=>{
  const f=fixture('R04');
  const {call,log}=setup(t,[f]);
  log.fail=()=>Response.json({},{status:503});
  assert.equal((await call()).status,503);
  assert.deepEqual(log.waits,[2000,10000,30000]);
  const blocked=await call('step',{ids:[f.message_id],step:'design'});
  assert.equal(blocked.error?.code,'RECEIVE_PENDING');
  log.fail=e=>Response.json({accepted:true,message_id:e.message_id},{status:200});
  assert.equal((await call()).status,503);
  log.fail=()=>Response.json({accepted:true,message_id:crypto.randomUUID()},{status:202});
  assert.equal((await call()).error.code,'INVALID_HUB_ACK');
  log.fail=null;
  assert.equal((await call()).received,1);
  assert.deepEqual(log.cursors,['0','0','0','0']);
  const attempts=log.sent.filter(e=>e.payload.action==='validated_dataset');
  assert.equal(attempts.length,7);
  assert.equal(new Set(attempts.map(e=>e.message_id)).size,1);
  assert.equal((await call('step',{ids:[f.message_id],step:'design'})).status,200);
});

test('health reflects the current Hub, registers each agent once per configuration and fails closed',async t=>{
  const {call,log,env}=setup(t,[]);
  assert.equal((await call('health')).version,'3.0');
  log.health=503;
  assert.equal((await call('health')).status,503);
  log.health=200;
  assert.equal((await call('health')).version,'3.0');
  assert.equal(log.registrations.length,5);
  env.HUB_URL='https://new-hub.test';
  assert.equal((await call('health')).version,'3.0');
  assert.equal(log.registrations.length,10);
  env.HUB_URL='http://new-hub.test';
  assert.equal((await call('health')).status,503);
});

test('ED1 rejects ambiguous R23 approvals, invalid values and nonconforming bodies without exposing payloads',async t=>{
  const r=fixture('R23');
  r.payload.approval_ref=r.payload.source_ref;
  const numeric=fixture('R10');
  numeric.payload.available_beds=Number.MAX_VALUE;
  const {call,log}=setup(t,[r,numeric,null]);
  const batch=await call();
  assert.equal(batch.items.length,0);
  assert.equal(batch.rejected.length,3);
  assert.equal(batch.rejected[0].relationship_id,'R23');
  assert.ok(!JSON.stringify(batch).includes(r.payload.summary));
  assert.ok(log.sent.some(e=>e.status==='error'&&e.payload.related_message_id===r.message_id));
  for(const path of ['audit','sync','step','context']){
    const malformed=await call(path,'{');
    assert.equal(malformed.status,400);
    assert.equal(malformed.error.code,'INVALID_MESSAGE');
  }
});

test('ED1 explains missing fields using schema names only',async t=>{
  const row=fixture('R23');
  delete row.payload.approval_ref;
  row.payload.extra='not for storage';
  const {call}=setup(t,[row]);
  const result=await call();
  assert.equal(result.rejected[0].field,'approval_ref');
  assert.ok(!JSON.stringify(result).includes('not for storage'));
});

test('all agents report lifecycle states and each handoff is delivered once',async t=>{
  const first=fixture('R04');
  const {call,log}=setup(t,[first]);
  await call();
  const send=step=>call('step',{ids:[first.message_id],step});
  assert.equal((await send('guide')).status,409);
  for(const step of ['design','guide','assess','assess'])assert.equal((await send(step)).status,200);
  const trace=log.sent.filter(x=>x.correlation_id===first.correlation_id);
  assert.equal(trace.filter(e=>e.status==='sending').length,8);
  assert.equal(new Set(trace.filter(e=>e.status==='completed').map(e=>e.source_agent_id)).size,5);
  assert.ok(trace.some(e=>e.status==='waiting'));
});

test('local Hub enforces agent registration, R15 shape and idempotent 202 responses',async t=>{
  let deliveries=0;
  let unavailable=true;
  const hub=mockHub('local',[],async()=>{
    await new Promise(ok=>setTimeout(ok,40));
    if(unavailable)throw Error('simulated offline');
    deliveries++;
  });
  await new Promise(ok=>hub.server.listen(0,'127.0.0.1',ok));
  t.after(()=>hub.server.close());
  const url='http://127.0.0.1:'+hub.server.address().port;
  async function send(body,path='events',key='local'){
    const response=await fetch(url+'/v1/'+path,{method:'POST',headers:{'X-API-Key':key,'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(response.status>=400)assert.ok((await response.json()).error?.code);
    return response.status;
  }
  const agent={agent_id:schedule.source_agent_id,module_id:'education',display_name:'ED1',role:'Data'};
  assert.equal(await send(agent,'agents',''),401);
  assert.equal(await send({...agent,agent_id:'education.unknown'},'agents'),403);
  assert.equal(await send(agent,'agents'),200);
  assert.equal(await send({...schedule,target_module:'other'}),403);
  assert.equal(await send({...schedule,payload:{...schedule.payload,source_ref:''}}),400);
  assert.equal(await send({...schedule,payload:{...schedule.payload,extra:1}}),400);
  assert.equal(await send(schedule),503);
  unavailable=false;
  const replay=Object.fromEntries(Object.entries(schedule).reverse());
  assert.deepEqual(await Promise.all([send(schedule),send(replay)]),[202,202]);
  assert.equal(await send(replay),202);
  assert.equal(await send({...schedule,payload:{...schedule.payload,schedule_label:'new'}}),409);
  assert.equal(deliveries,1);
});

test('a lost Hub registration is retried on the next readiness check',async t=>{
  const {call,log}=setup(t,[fixture('R04')]);
  log.fail=()=>Response.json({},{status:403});
  assert.equal((await call()).status,403);
  log.fail=null;
  assert.equal((await call('health')).version,'3.0');
  assert.equal(log.registrations.length,10);
  assert.equal((await call()).received,1);
});

test('sync and step refuse mismatched Hub versions and clocks without offsets',async t=>{
  const {call,env,log}=setup(t,[]);
  log.version='2.0';
  assert.equal((await call()).status,503);
  assert.equal((await call('step',{ids:[crypto.randomUUID()],step:'design'})).status,503);
  log.version='3.0';
  env.EDUCATION_TEST_CLOCK='2026-12-05';
  assert.equal((await call('health')).status,503);
  assert.equal(log.registrations.length,0);
  assert.equal(log.sent.length,0);
});

test('corrected rejected content needs a new message ID',async t=>{
  const valid=fixture('R19'),bad=structuredClone(valid);
  delete bad.payload.source_ref;
  const {call,log}=setup(t,[bad,valid]);
  const result=await call();
  assert.deepEqual(result.rejected.map(r=>r.code),['INVALID_MESSAGE','CONFLICT']);
  assert.equal(result.items.length,0);
  log.items=[{...valid,message_id:crypto.randomUUID()}];
  assert.equal((await call()).received,1);
});

test('missing Hub settings and self-references stop before transport and recover when configured',async t=>{
 const {call,log,env}=setup(t,[fixture('R15')]);
 const purpose='diagnostic-test-key';
 env.HUB_API_KEY=purpose;
 for(const [address,reason] of [
  ['', 'HUB_NOT_CONFIGURED'],
  ['https://education.test/', 'INVALID_HUB_CONFIG'],
  ['http://hub.test', 'INVALID_HUB_CONFIG'],
  ['https://hub.test/?secret='+purpose, 'INVALID_HUB_CONFIG']
 ]){
  env.HUB_URL=address;
  const check=await call('health');
  assert.equal(check.status,503);
  assert.equal(check.error.code,'SERVICE_UNAVAILABLE');
  assert.deepEqual(check.error.details,{reason});
  assert.ok(!JSON.stringify(check).includes(purpose));
  assert.equal((await call()).error.code,reason);
 }
 env.HUB_URL='https://hub.test///';env.HUB_API_KEY=' ';
 assert.equal((await call('health')).error.details.reason,'HUB_NOT_CONFIGURED');
 assert.deepEqual([log.registrations.length,log.sent.length,log.cursors.length],[0,0,0]);
 env.HUB_API_KEY=purpose;
 assert.equal((await call('health')).version,'3.0');
 assert.equal(log.registrations.length,5);
 assert.equal((await call()).received,1);
 assert.equal(log.registrations.length,5);
});

test('readiness distinguishes an unavailable Hub, denied access and wrong V3 version',async t=>{
 const {call,log}=setup(t,[]);
 for(const [status,reason] of [[503,'HUB_UNAVAILABLE'],[401,'HUB_ACCESS_DENIED'],[403,'HUB_ACCESS_DENIED']]){
  log.health=status;
  assert.deepEqual((await call('health')).error.details,{reason});
 }
 log.health=200;log.version='2.0';
 assert.equal((await call('health')).error.details.reason,'HUB_PROTOCOL_ERROR');
 assert.equal(log.registrations.length,0);
 log.version='3.0';
 assert.equal((await call('health')).status,'ok');
 assert.equal(log.registrations.length,5);
});
