import {test} from 'node:test';
import assert from 'node:assert/strict';
import {records} from '../council-model.js';
import {eduFreshAt,eduHandoffs} from '../integration/contract-rules.js';
import {teamSession,intake} from '../integration/agent-team.js';
import {resolveFile,importClock,waterPair,verifyReading} from '../integration/readings.js';

const langs=['ar','en','uk'];
const now=Date.parse('2026-12-17T10:00:00Z');
test('Every local case keeps the same numbers, choice IDs and assessment in all three languages',()=>{
 for(const messages of [...Object.values(records),waterPair]){
  const team=teamSession(messages);
  let state=team.current();
  for(let turn=0;turn<8&&state.task;turn++){
   const variants=langs.map(l=>team.current(l));
   assert.equal(new Set(variants.map(v=>v.task.text)).size,3);
   for(const variant of variants){
    assert.deepEqual(variant.data.ids,state.data.ids);
    assert.deepEqual(variant.data.values,state.data.values);
    assert.equal(variant.task.answer,state.task.answer);
    assert.deepEqual(variant.task.choices?.map(c=>c[0]),state.task.choices?.map(c=>c[0]));
    assert.doesNotMatch(variant.task.text,/undefined|NaN|Infinity/);
    assert.equal(variant.advice,'');
   }
   state=team.answer(state.task.answer,langs[turn%3]);
  }
  assert.equal(state.next.mode,'complete');
  assert.equal(state.history.slice(-2).every(h=>h.correct&&!h.coached),true);
 }
});

test('ED4 follows the exact version through a locale change and removes help on transfer',()=>{
 const round=teamSession(records.energy);
 assert.match(round.answer('١٦٫٦٧').advice,/مقام/);
 assert.match(round.current('en').advice,/denominator/);
 assert.match(round.current('uk').advice,/знаменник/);
 assert.equal(round.current('en').history.length,1);
 assert.equal(round.answer('20','uk').advice,'');
 const second=structuredClone(records.energy);
 second[1].payload.energy_kwh=130;
 second[1].message_id=crypto.randomUUID();
 const next=teamSession(second).current('en');
 assert.equal(next.task.answer,30);
 assert.equal(next.history.length,0);
 assert.equal(next.advice,'');
});

test('Import keeps rehearsal and device clocks separate and rejects stale or future timestamps',()=>{
 for(const events of Object.values(records)){
  assert.equal(importClock(events,now),'reference');
  for(const e of events){
   const timed=ms=>({...e,timestamp:new Date(now+ms).toISOString()});
   assert.equal(eduFreshAt(e,now),false);
   assert.equal(importClock([timed(300000)],now),'device');
   assert.equal(importClock([timed(-86400000)],now),'device');
   for(const ms of [300001,-86400001])assert.throws(()=>importClock([timed(ms)],now),/staleFile/);
   assert.throws(()=>importClock([e,timed(0)],now),/staleFile/);
  }
 }
 const [event]=records.healthcare;
 const known=new Map([[event.message_id,event]]);
 const replay=Object.fromEntries(Object.entries(event).reverse());
 assert.equal(resolveFile([replay],known,now)[0],event);
 assert.throws(()=>resolveFile([{...replay,payload:{...replay.payload,available_beds:6}}],known,now),/fileConflict/);
});

test('R19 accepts two classroom days in chronological order and requires matching zone, duration and provenance',()=>{
 waterPair.forEach(verifyReading);
 assert.equal(importClock(waterPair,now),'water');
 const pair=teamSession([...waterPair].reverse()).current();
 assert.deepEqual(pair.data.values,[8,12]);
 assert.equal(pair.task.answer,50);
 for(const [field,value] of [['zone_id','OTHER'],['source_ref','OTHER'],['window_end','2026-12-06T08:51:00Z']]){
  const altered=structuredClone(waterPair);
  altered[1].payload[field]=value;
  assert.throws(()=>intake(altered),/INVALID_COMPARISON/);
 }
 const overflow=structuredClone(waterPair);
 overflow[0].payload.volume_m3=1e-320;
 assert.throws(()=>intake(overflow),/OUT_OF_RANGE/);
});

test('V3 local workflow implements the eight directed handoffs at the correct stages',()=>{
 assert.deepEqual(eduHandoffs,{design:[[0,1],[0,2],[1,2]],guide:[[1,3],[2,3]],assess:[[1,4],[2,4],[3,4]]});
});
