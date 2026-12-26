import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {records,cases} from '../council-model.js';
import {eduFingerprint} from './contract-rules.js';
import {rejectionCopy} from './partner-rehearsal.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [url='http://127.0.0.1:4173',out='run/team']=process.argv.slice(2);
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(url))throw Error('Use local rehearsal only.');
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const p=await browser.newPage({viewport:{width:1240,height:880}});
const errors=[],casesSeen=[],requests=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('request',r=>{if(r.url().includes('/api/education/hub/'))requests.push(r.postData())});
p.setDefaultTimeout(6500);
await mkdir(out,{recursive:true});
const answer=async value=>{
 if(await p.locator('#teamRun select').count())await p.selectOption('#teamRun select',value);
 else await p.fill('#teamRun input',value);
 await p.click('#teamRun button');
};
async function download(){
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#saveAudit')]);
 return JSON.parse(await readFile(await d.path(),'utf8'));
}
const upload=messages=>p.setInputFiles('#senderCopy',{name:'sender.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(messages))});
try{
 await p.goto(url+'/dev/training');await p.goto(url+'/review.html#live');
 await p.click('#checkHub');
 await p.waitForFunction(()=>document.getElementById('hubReadiness').textContent.includes('محاكاة محلية فقط'));
 assert.equal(requests.length,0,'readiness must not consume or send practice data');
 await p.click('#syncTeam');
 await p.waitForFunction(()=>document.getElementById('origin').innerText.includes('محاكون'));
 const batchText=await p.innerText('#syncStatus');
 assert.match(batchText,/قُبلت 10 جديدة .*تكرّرت 0 .*رُفضت 10/);
 assert.equal(await p.locator('#rejectedMessages li').count(),10);
 await p.click('#rejections summary');
 assert.match(await p.innerText('#rejectedMessages'),/R23 .*approval_ref/);
 assert.match(await p.innerText('#rejectedMessages'),/R24 .*source_ref/);
 await p.screenshot({path:out+'/batch.png'});
 await p.click('#rejections summary');
 const options=await p.locator('#channel option').allTextContents();
 assert.equal(options.length,8);
 const correct={energy:['16.67','20','40','-10'],waste:['37.5','-25'],transportation:['2','2.5'],healthcare:['3','5'],water:['8000','9000'],emergency:['permit','hold','permit'],agriculture:['30000','31000'],market:['30000','31000']};
 for(const [key,answers] of Object.entries(correct)){
  const messages=records[key],first=messages[0];
  const i=options.findIndex(s=>s.startsWith(cases[key].name+' · '));
  assert.notEqual(i,-1);
  await p.selectOption('#channel',String(i));
  await p.click('#badTeam');
  const negative=await download();
  assert.equal(negative.audit[0].status,'rejected');assert.equal(negative.trace.length,0);
  assert.equal(negative.map.state,'blocked');assert.deepEqual(negative.map.references,[]);
  assert.equal(negative.audit[0].hash,await eduFingerprint(rejectionCopy(first)));
  assert.equal(negative.audit[0].errors[0].code,'INVALID_MESSAGE');
  await upload(messages);
  await p.locator('#teamRun form').waitFor();
  for(const v of answers){
   if(!await p.locator('#teamRun form').count())break;
   await answer(v);
   if(v==='16.67'){
    assert.match(await p.innerText('[data-role=ED4]'),/مقام/);
    await p.screenshot({path:out+'/coaching.png',fullPage:true});
   }
  }
  assert.match(await p.innerText('#teamRun'),/اكتملت الجولة/);
  const positive=await download();
  assert.equal(positive.environment,'local-rehearsal');assert.equal(positive.external_approval,null);
  assert.equal(positive.scenario,first.scenario_id);
  assert.equal(positive.audit.length,messages.length);
  const spatial=first.relationship_id!=='R23';
  assert.equal(positive.map.state,spatial?'matched':'not_spatial');
  assert.equal(positive.map.references.length,spatial?messages.length:0);
  assert.equal(positive.map.mode,'local-rehearsal');
  assert.equal(await p.getAttribute('#educationMap','data-state'),positive.map.state);
  for(const [j,row] of positive.audit.entries()){
   assert.equal(row.hash,await eduFingerprint(messages[j]));
   assert.equal(row.activity.payload.related_message_id,messages[j].message_id);
   assert.equal(row.status,'accepted');
   if(spatial){
    const match=positive.map.references.find(r=>r.message_id===messages[j].message_id);
    assert.equal(match.education_activity_id,row.activity.message_id);
    assert.equal(match.timestamp,messages[j].timestamp);
    assert.equal(match.source_ref,messages[j].payload.source_ref);
    assert.equal(match.zone_id,messages[j].payload.zone_id);
    assert.equal(match.facility_group,messages[j].payload.facility_group);
    assert.ok(!('location' in row.activity));
   }
  }
  const sends=positive.trace.filter(t=>t.status==='sending');
  assert.equal(sends.length,8);
  for(const s of sends){
   assert.ok(positive.trace.some(r=>r.status==='processing'&&r.source_agent_id===s.payload.counterpart_agent_id&&r.payload.counterpart_agent_id===s.source_agent_id&&r.payload.action===s.payload.action&&r.correlation_id===first.correlation_id));
  }
  if(key==='energy'){
   assert.equal(positive.schedule.payload.facility_group,positive.map.references.at(-1).facility_group);
   await p.click('#educationMap summary');
   await p.locator('#educationMap').evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
   await p.locator('#educationMap').screenshot({path:out+'/map-audit.png'});
   await p.click('#educationMap summary');
   assert.equal(positive.receipts.length,1);assert.equal(positive.receipts[0].status,'completed');
   assert.equal(positive.receipts[0].related_message_id,positive.schedule.message_id);
   await p.screenshot({path:out+'/energy-receipt.png',fullPage:true});
   await p.click('#handoffs summary');
   assert.equal(await p.locator('#handoffs li').count(),8);
   const trace=await p.innerText('#handoffs');
   assert.ok(trace.includes(first.correlation_id)&&sends.every(s=>trace.includes(s.message_id)));
   await p.locator('#handoffs').evaluate(e=>e.scrollIntoView());
   await p.screenshot({path:out+'/handoffs.png'});
  }else assert.ok(!positive.schedule);
  const changed=structuredClone(messages);changed[0].payload.dataset_id+='-CHANGED';
  await upload(changed);
  await p.locator('#checks [data-outcome="conflict"]').first().waitFor();
  assert.equal(await p.locator('#teamRun form').count(),0,'a conflicting copy must never start a lesson');
  const conflict=await download();
  assert.equal(conflict.audit[0].status,'conflict');assert.equal(conflict.trace.length,0);
  assert.equal(conflict.map.state,'blocked');
  casesSeen.push({key,positive,negative,modified_copy:conflict.audit[0].status});
  console.log('Passed',key);
 }
 assert.ok(!requests.some(x=>x&&/16\.67|mastery|advice|coached|CHANGED/.test(x)));
 await p.setViewportSize({width:360,height:800});
 await p.click('#newTeam');
 await p.waitForFunction(()=>!document.getElementById('saveAudit').disabled);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.click('#handoffs summary');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.screenshot({path:out+'/mobile.png',fullPage:true});
 await p.route('**/api/education/hub/sync',route=>route.abort());
 await p.click('#syncTeam');
 await p.waitForFunction(()=>document.getElementById('syncStatus').textContent.includes('انقطع الاتصال'));
 assert.equal(await p.getAttribute('#educationMap','data-state'),'unconfirmed');
 assert.ok(await p.isEnabled('#syncTeam'));
 await p.unroute('**/api/education/hub/sync');
 await p.click('#syncTeam');
 await p.waitForFunction(()=>document.getElementById('syncStatus').textContent.includes('قُبلت 0 جديدة'));
 assert.ok(await p.isHidden('#rejections'));
 await p.route('**/api/education/hub/sync',route=>route.fulfill({json:{time:new Date().toISOString(),received:0,duplicates:0,rejected:[],items:[]}}));
 await p.click('#syncTeam');
 await p.waitForFunction(()=>document.getElementById('syncStatus').textContent.includes('لا توجد قراءات سارية'));
 assert.deepEqual(errors,[]);
 await writeFile(out+'/exchanges.json',JSON.stringify({external_approval:null,cases:casesSeen},null,2));
 const evidence=casesSeen.map(({key,positive,negative,modified_copy})=>({
  key,relationship_id:positive.route,scenario:positive.scenario,map:positive.map,
  rejected:negative.map.state,modified_copy,
  schedule:positive.schedule?{message_id:positive.schedule.message_id,correlation_id:positive.schedule.correlation_id,
   facility_group:positive.schedule.payload.facility_group}:null
 }));
 await writeFile(out+'/verification.json',JSON.stringify({environment:'local-rehearsal',external_approval:null,evidence},null,2)+'\n');
} finally {await browser.close()}
