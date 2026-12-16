import {test} from 'node:test';
import assert from 'node:assert/strict';
import {teamSession,assess,intake} from '../integration/agent-team.js';
import {records} from '../council-model.js';
import {groups} from '../integration/live-team.js';
import {energyDecision,rejectionCopy} from '../integration/partner-rehearsal.js';
import schedule from '../integration/fixtures/education.facility.context.json' with {type:'json'};
import {eduFingerprint} from '../integration/contract-rules.js';

test('ED1 groups by sector, scenario and context, sorts periods, and stops invalid messages',()=>{
 const data=Object.values(records).flat();
 assert.equal(groups(data).length,8);
 for(const pair of Object.values(records)){
  assert.equal(intake([...pair].reverse()).ids[0],pair[0].message_id);
  assert.throws(()=>teamSession([rejectionCopy(pair[0])]),/INVALID_MESSAGE/);
 }
 const changed=structuredClone(records.energy);changed[1].payload.facility_group='OTHER';
 assert.equal(groups(changed).length,2);
 assert.throws(()=>intake(changed),/INVALID_COMPARISON/);
 assert.throws(()=>intake([changed[0]]),/MISSING_READING/);
 assert.throws(()=>intake([changed[0],changed[0]]),/CONFLICT/);
});
test('ED2 and ED3 select a defined skill and fresh tasks on zero, decline, and non-fixture inputs',()=>{
 const data=structuredClone(records.waste);
 data[0].payload.weight_kg=0;
 const zero=teamSession(data).current();assert.equal(zero.next.skill,'delta');assert.equal(zero.task.answer,55);
 data[0].payload.weight_kg=80;
 const diff=teamSession(data);
 assert.equal(diff.current().task.answer,-31.25);
 assert.equal(diff.answer('−٣١٫٢٥').next.mode,'transfer');
 assert.throws(()=>diff.answer(''),/INVALID_ANSWER/);
});
test('ED4 identifies the denominator, no hints on transfer, ED5 uses independent evidence',()=>{
 const t=teamSession(records.energy);
 const wrong=t.answer('16.67');
 assert.match(wrong.advice,/مقام/);
 const next=t.answer('20');
 assert.equal(next.advice,'');assert.equal(next.next.mode,'transfer');
 assert.equal(next.history.at(-1).coached,true);
 const missed=t.answer('32');assert.match(missed.advice,/مقدار/);
 assert.equal(missed.task.text,next.task.text);
 assert.equal(t.answer('40').next.mode,'transfer');
 const task={answer:40};
 assert.ok(assess(task,{mode:'coach',prior:.4},40).mastery<assess(task,{mode:'probe',prior:.4},40).mastery);
});
test('All eight teaching cases close only after consecutive independent results',()=>{
 for(const messages of Object.values(records)){
  const session=teamSession(messages);
  let state=session.current();
  const first=state.task.text;
  for(let i=0;i<8&&state.task;i++){
   state=session.answer(state.task.answer);
   if(i===0)assert.notEqual(state.task.text,first);
  }
  assert.equal(state.next.mode,'complete');
  assert.ok(state.history.slice(-2).every(r=>r.correct&&!r.coached));
  assert.throws(()=>session.answer('0'),/COMPLETE/);
 }
});
test('Energy receiver approves the matching schedule only and never echoes the body',()=>{
 const ok=energyDecision(schedule,records.energy);assert.equal(ok.status,'completed');
 for(const key of ['facility_group','window_end','window_start','source_ref']){
  const bad=structuredClone(schedule);bad.payload[key]='';
  assert.equal(energyDecision(bad,records.energy).status,'error');
 }
 const bad=structuredClone(schedule);bad.payload.extra='PRIVATE';
 const blocked=energyDecision(bad,records.energy);
 assert.equal(blocked.status,'error');assert.ok(!JSON.stringify(blocked).includes('PRIVATE'));
 assert.equal(energyDecision(schedule,records.waste).status,'error');
});
test('Sender matching ignores JSON key order and detects a one-unit edit',async()=>{
 const e=records.water[0],copy=structuredClone(e);
 const id=await eduFingerprint(e);
 assert.equal(id,await eduFingerprint(Object.fromEntries(Object.entries(copy).reverse())));
 copy.payload.volume_m3++;
 assert.notEqual(id,await eduFingerprint(copy));
});
