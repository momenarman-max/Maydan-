// Synthetic sender copies for a negative test. Distinct, stable IDs keep replay idempotent.
export function rejectionCopy(e){
 const clone=structuredClone(e);
 clone.message_id='bad0'+e.message_id.slice(4);
 delete clone.payload[e.relationship_id==='R23'?'approval_ref':'source_ref'];
 return clone;
}
export function energyDecision(schedule,readings){
 const source=readings.filter(e=>e.relationship_id==='R15'&&e.source_module==='energy'&&e.correlation_id===schedule.correlation_id&&e.scenario_id===schedule.scenario_id&&e.incident_id===schedule.incident_id)
  .sort((a,b)=>Date.parse(a.payload.window_end)-Date.parse(b.payload.window_end));
 const payload=schedule.payload,latest=source.at(-1)?.payload;
 const ok=schedule.simulated===true&&schedule.schema_version==='3.0'&&schedule.event_type==='education.facility.context'&&
  schedule.source_agent_id==='education.city-data'&&schedule.source_module==='education'&&schedule.target_module==='energy'&&
  schedule.relationship_id==='R15'&&schedule.message_type==='event'&&source.length===2&&
  Object.keys(payload||{}).sort().join(',')==='facility_group,schedule_label,source_ref,window_end,window_start'&&
  payload.facility_group===latest.facility_group&&payload.source_ref&&payload.schedule_label&&
  Date.parse(payload.window_start)>=Date.parse(latest.window_end)&&Date.parse(payload.window_end)>Date.parse(payload.window_start);
 return {schema_version:'3.0',message_type:'agent_activity',source_module:'energy',source_agent_id:'energy.energy-analysis',target_module:'platform',
  message_id:crypto.randomUUID(),simulated:true,...(schedule.incident_id?{incident_id:schedule.incident_id}:{}),
  correlation_id:schedule.correlation_id,scenario_id:schedule.scenario_id,timestamp:schedule.timestamp,status:ok?'completed':'error',
  payload:{action:ok?'received_schedule':'rejected_schedule',summary:'Local simulated energy receiver',related_message_id:schedule.message_id}};
}
