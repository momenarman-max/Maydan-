import {test} from 'node:test';
import assert from 'node:assert/strict';
import {example,decisionRound,energyPair,matchedHandoffs,validReturn} from '../integration/decision-flow.js';
import {labLoad,labOptions} from '../district/lab-load.js';
import {eduSchedule,eduEnvelope,eduHandoffs,eduRoster} from '../integration/contract-rules.js';
import {simulate} from '../district/model.js';
import contracts from '../integration/contracts.json' with {type:'json'};

test('All six settings reproduce the existing school mission and minimise peak demand',()=>{
 for(const cloud of [true,false]){
  const s=decisionRound(example()).state('en',cloud,2);
  for(const p of s.options)assert.deepEqual([p.first,p.second],simulate('energy',p.count,cloud).bars.map(b=>b.value));
  assert.equal(s.best.count,cloud?1:2);
  assert.equal(s.best.peak,cloud?140:130);
 }
 const tie=labOptions({values:[100,110],route:'R15'},false);
 assert.equal(tie.best.count,2);
 assert.throws(()=>labLoad(10,10,-1,true));
});

test('ED3 refuses all three plans when even the best exceeds the cap. Recalculation uses the changed source',()=>{
 const s=decisionRound(example('170')).state('en',true,1);
 assert.equal(s.best,null);assert.equal(s.task.answer,70);
 assert.ok(s.options.every(x=>x.over>0));
 assert.equal(decisionRound(example('140')).state('en',true,2).task.answer,40);
 assert.equal(labLoad(10,0,0,false).first,0);
});

test('ED1 stops missing sources, singletons and mismatched facilities before design',()=>{
 assert.throws(()=>decisionRound(example('missing')),/INVALID_MESSAGE/);
 const pair=example();pair[0].payload.facility_group='OTHER';
 assert.throws(()=>energyPair(pair),/NO_PAIR/);
 assert.throws(()=>decisionRound(pair),/INVALID_COMPARISON/);
 assert.throws(()=>energyPair(pair.slice(1)),/NO_PAIR/);
 assert.deepEqual(energyPair(example().reverse()),example());
});

test('The same learner can switch language and plan without losing a specific hint',async()=>{
 const t=decisionRound(example());
 await t.relay();t.answer('١٦٫٦٧');await t.relay();
 assert.match(t.state('en',true,1).advice,/denominator/);
 assert.match(t.state('ar',false,2).advice,/مقام/);
 t.answer('20');
 assert.ok(t.state('en',true,2).history.at(-1).coached);
 assert.equal(t.state('ar',true,1).advice,'');
 t.answer('40');await t.relay();
 assert.equal(t.evidence().returnStatus,'waiting');
 t.answer('-10');await t.relay();
 assert.equal(t.state('en',true,2).next.mode,'complete');
 assert.equal(t.evidence().returnStatus,'completed');
});

test('A browser return uses the V3 contract exactly once and exports no answer, grade or hint',async()=>{
 const t=decisionRound(example());
 for(const n of [20,-25]){t.answer(n);await t.relay()}
 const proof=t.evidence();await t.relay();
 assert.deepEqual(proof,t.evidence());
 assert.equal(proof.external_approval,null);
 assert.equal(proof.environment,'browser-simulation');
 eduEnvelope(proof.schedule,contracts.$defs,'out');
 assert.doesNotMatch(JSON.stringify(proof),/mastery|coached|answers|advice|history|student|learner/);
 assert.equal(proof.receipt.related_message_id,proof.schedule.message_id);
});

test('The Hub event and an Energy receipt have different meanings',()=>{
 const e=example()[1],event=eduSchedule(e,e.timestamp);
 assert.equal(validReturn(event,e,null),'pending');
 const receipt={message_id:crypto.randomUUID(),related_message_id:event.message_id,source_agent_id:'energy.energy-analysis',
  scenario_id:e.scenario_id,correlation_id:e.correlation_id,timestamp:e.timestamp,status:'error'};
 assert.equal(validReturn(event,e,receipt),'error');
 for(const field of ['source_agent_id','scenario_id','related_message_id','correlation_id','timestamp']){
  assert.throws(()=>validReturn(event,e,{...receipt,[field]:'mismatch',status:'completed'}),/RETURN_MISMATCH/);
 }
});

test('ED1 withholds design when Hub audit fails or does not match',async()=>{
 const calls=[];
 const t=decisionRound(example(),{environment:'local-rehearsal',post:async path=>{
  calls.push(path);return {environment:'local-rehearsal',results:[]};
 }});
 await assert.rejects(t.relay(),/AUDIT_FAILED/);
 assert.deepEqual(calls,['audit']);assert.deepEqual(t.evidence().phases,[]);
});

test('Only paired, distinct activity IDs for the right source count as a delivery',()=>{
 const e=example()[1];
 const trace=eduHandoffs.design.flatMap(([a,b])=>[[a,b,'sending'],[b,a,'processing']].map(([from,to,status])=>({
  schema_version:'3.0',simulated:true,source_module:'education',message_type:'agent_activity',target_module:'platform',
  message_id:crypto.randomUUID(),correlation_id:e.correlation_id,scenario_id:e.scenario_id,status,
  source_agent_id:'education.'+eduRoster[from],payload:{counterpart_agent_id:'education.'+eduRoster[to],action:'design',related_message_id:e.message_id}
 })));
 assert.equal(matchedHandoffs(trace,e,'design').length,3);
 assert.throws(()=>matchedHandoffs(trace.slice(1),e,'design'),/TRACE_MISMATCH/);
 assert.throws(()=>matchedHandoffs(trace,example()[0],'design'),/TRACE_MISMATCH/);
 trace[0].message_id=trace[2].message_id;
 assert.throws(()=>matchedHandoffs(trace,e,'design'),/TRACE_MISMATCH/);
});
