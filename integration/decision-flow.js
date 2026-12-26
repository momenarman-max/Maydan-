import energy from './fixtures/energy.consumption.summary.json' with {type:'json'};
import contracts from './contracts.json' with {type:'json'};
import {teamSession} from './agent-team.js';
import {eduSchedule,eduEnvelope,eduHandoffs,eduRoster,eduReceiptMatches,eduFingerprint,eduUUID} from './contract-rules.js';
import {groups} from './readings.js';
import {energyDecision,rejectionCopy} from './partner-rehearsal.js';
import {labOptions} from '../district/lab-load.js';

export function example(reading='120'){
 const pair=structuredClone(energy);
 if(reading==='missing')pair[1]=rejectionCopy(pair[1]);
 else if(reading!=='120'){
  if(!['140','170'].includes(reading))throw Error('UNKNOWN_SAMPLE');
  pair[1].payload.energy_kwh=Number(reading);
  pair[1].payload.dataset_id='LAB-'+reading;
  const id=crypto.randomUUID();
  for(const e of pair){e.correlation_id=id;e.message_id=crypto.randomUUID()}
 }
 return pair;
}

export function energyPair(items){
 const pairs=groups(items.filter(m=>m.relationship_id==='R15'))
  .filter(pair=>pair.length===2)
  .sort((a,b)=>Date.parse(b[1].payload.window_end)-Date.parse(a[1].payload.window_end));
 for(const pair of pairs){
  try{teamSession(pair);return pair}catch{/* Look for another comparable pair. */}
 }
 throw Error('NO_PAIR');
}

// A handoff requires both directions of activity for this specific input and phase.
export function matchedHandoffs(trace,base,phase){
 const links=[];
 for(const [from,to] of eduHandoffs[phase]){
  const find=(a,b,status)=>trace.find(e=>e.status===status&&e.message_type==='agent_activity'&&
   e.schema_version==='3.0'&&e.simulated===true&&e.source_module==='education'&&e.target_module==='platform'&&
   e.correlation_id===base.correlation_id&&e.scenario_id===base.scenario_id&&e.incident_id===base.incident_id&&
   e.payload?.related_message_id===base.message_id&&e.payload.action===phase&&eduUUID.test(e.message_id)&&
   e.source_agent_id==='education.'+eduRoster[a]&&e.payload.counterpart_agent_id==='education.'+eduRoster[b]);
  const s=find(from,to,'sending'),r=find(to,from,'processing');
  if(!s||!r||s.message_id===r.message_id)throw Error('TRACE_MISMATCH');
  links.push({phase,from:'ED'+(from+1),to:'ED'+(to+1),send:s.message_id,receive:r.message_id});
 }
 if(new Set(links.flatMap(x=>[x.send,x.receive])).size!==links.length*2)throw Error('TRACE_MISMATCH');
 return links;
}

export function validReturn(event,base,receipt){
 eduEnvelope(event,contracts.$defs,'out');
 if(event.correlation_id!==base.correlation_id||event.scenario_id!==base.scenario_id||
    event.incident_id!==base.incident_id||event.payload.facility_group!==base.payload.facility_group||
    Date.parse(event.payload.window_start)<Date.parse(base.payload.window_end))throw Error('RETURN_MISMATCH');
 if(!receipt)return 'pending';
 if(receipt.related_message_id!==event.message_id||receipt.correlation_id!==event.correlation_id||
    receipt.scenario_id!==event.scenario_id||receipt.source_agent_id!=='energy.energy-analysis'||
    !eduUUID.test(receipt.message_id)||!Number.isFinite(Date.parse(receipt.timestamp))||
    Date.parse(receipt.timestamp)<Date.parse(event.timestamp))throw Error('RETURN_MISMATCH');
 return receipt.status==='completed'?'completed':receipt.status==='error'?'error':'pending';
}

export function decisionRound(pair,hub=null){
 const team=teamSession(pair),data=team.current().data;
 if(data.route!=='R15')throw Error('ENERGY_PAIR_REQUIRED');
 const base=data.events[1],ids=data.ids;
 const proof={environment:hub?.environment??'browser-simulation',external_approval:null,
  relationship_id:'R15',correlation_id:base.correlation_id,inputs:ids,phases:[],handoffs:[],trace:[],returnStatus:'waiting'};
 let audited=false;
 function state(lang,cloud,count){
  const current=team.current(lang);
  const {options,best}=labOptions(current.data,cloud);
  return {...current,options,best,selected:options.find(p=>p.count===count)};
 }
 async function relay(){
  const {next}=team.current();
  const phases=next.mode==='complete'?['design','guide','assess']:next.turn?['design','guide']:['design'];
  if(hub&&!audited){
   const messages=await Promise.all(data.events.map(async e=>({message_id:e.message_id,hash:await eduFingerprint(e)})));
   const audit=await hub.post('audit',{messages});
   if(audit.environment!==proof.environment||!data.events.every((e,i)=>audit.results.some(r=>
    r.message_id===e.message_id&&r.hash===messages[i].hash&&r.status==='accepted'&&eduReceiptMatches(e,r.activity))))throw Error('AUDIT_FAILED');
   proof.intake=audit.results.map(r=>r.activity.message_id);
   audited=true;
  }
  for(const step of phases){
   if(proof.phases.includes(step))continue;
   if(hub){
    const {trace}=await hub.post('step',{ids,step});
    const links=matchedHandoffs(trace,base,step);
    if(step==='assess'){
     const event=trace.find(e=>e.event_type==='education.facility.context');
     validReturn(event,base);
     proof.schedule=event;
    }
    proof.handoffs.push(...links);proof.trace.push(...trace);
   }else if(step==='assess'){
    const event=eduSchedule(base,base.timestamp);
    const reply=energyDecision(event,data.events);
    const receipt={...reply,related_message_id:reply.payload.related_message_id};
    proof.returnStatus=validReturn(event,base,receipt);
    proof.schedule=event;proof.receipt=receipt;
   }
   proof.phases.push(step);
  }
  if(hub&&proof.schedule){
   proof.returnStatus='pending';
   proof.receipt=null;
   const {event,receipts}=await hub.post('context',{ids});
   if(event?.message_id!==proof.schedule.message_id)throw Error('RETURN_MISMATCH');
   const latest=receipts.at(-1);
   proof.returnStatus=validReturn(proof.schedule,base,latest);
   proof.receipt=latest??null;
  }
 }
 return {state,answer:raw=>team.answer(raw),relay,evidence:()=>structuredClone(proof)};
}
