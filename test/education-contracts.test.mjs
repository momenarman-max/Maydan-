import {test} from 'node:test';
import assert from 'node:assert/strict';
import {records} from '../council-model.js';
import schedule from '../integration/fixtures/education.facility.context.json' with {type:'json'};
import contracts from '../integration/contracts.json' with {type:'json'};
import {eduEnvelope} from '../integration/contract-rules.js';
import {verifyReading,groups} from '../integration/readings.js';

// Shared Technical Reference V3 §6, independent of the schemas generated for this project.
const routes=[
 ['energy','R15','energy.energy-analysis','energy.consumption.summary','facility_group energy_kwh data_kind'],
 ['waste','R24','waste.coordination','waste.collection.summary','zone_id material weight_kg data_kind'],
 ['transportation','R04','transportation.traffic-prediction','transportation.delay.summary','zone_id mean_delay_s data_kind'],
 ['water','R19','water.distribution-load','water.consumption.summary','zone_id volume_m3 data_kind'],
 ['healthcare','R10','healthcare.hospital-monitoring','healthcare.capacity.summary','facility_group available_beds data_kind'],
 ['emergency','R23','emergency.public-warning','emergency.teaching.summary','category summary approval_ref data_kind'],
 ['agriculture','R25','agriculture.yield-prediction','agriculture.harvest.summary','zone_id harvest_kg data_kind'],
 ['schedule','R15','education.city-data','education.facility.context','facility_group schedule_label']
];
for(const [name,route,sender,type,fields] of routes){
 test(route+' · '+type+' requires its registered sender, receiver and complete simulated payload',()=>{
  const outbound=name==='schedule';
  const check=outbound?e=>eduEnvelope(e,contracts.$defs,'out'):verifyReading;
  const expected=['source_ref','window_start','window_end',...fields.split(' ')];
  if(!outbound)expected.push('dataset_id');
  const events=outbound?[schedule]:name==='agriculture'?[...records.agriculture,...records.market]:records[name];
  for(const e of events){
   assert.equal(e.relationship_id,route);
   assert.equal(e.event_type,type);
   assert.equal(e.source_agent_id,sender);
   assert.equal(e.target_module,outbound?'energy':'education');
   assert.deepEqual(Object.keys(e.payload).sort(),expected.sort());
   assert.doesNotThrow(()=>check(e));
   assert.throws(()=>eduEnvelope(e,contracts.$defs,outbound?'in':'out'),/UNAUTHORIZED_DIRECTION/);
   for(const bad of [{source_agent_id:'unknown'},{target_module:'unknown'},{simulated:false},{scenario_id:'SCN-wrong'},{extra:true}]){
    assert.throws(()=>check({...e,...bad}));
   }
   for(const field of expected){
    const payload={...e.payload};delete payload[field];
    assert.throws(()=>check({...e,payload}),/INVALID_MESSAGE/,field);
   }
   assert.throws(()=>check({...e,payload:{...e.payload,extra:true}}),/INVALID_MESSAGE/);
  }
 });
}
test('The lab separates sources and forecast series and rejects invalid numeric or approval values',()=>{
 for(const [field,value] of [['source_ref','separate'],['data_kind','forecast']]){
  const pair=structuredClone(records.energy);pair[1].payload[field]=value;
  assert.equal(groups(pair).length,2);
 }
 const [event]=structuredClone(records.emergency);
 event.payload.approval_ref=' '+event.payload.source_ref+' ';
 assert.throws(()=>verifyReading(event),/AMBIGUOUS_APPROVAL/);
 const [reading]=structuredClone(records.water);
 reading.payload.volume_m3=Number.MAX_SAFE_INTEGER;
 assert.throws(()=>verifyReading(reading),/OUT_OF_RANGE/);
});
