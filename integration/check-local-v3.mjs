// Classroom interactions only. Block network writes in every browser context.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {records} from '../council-model.js';
import {waterPair} from './readings.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base='http://127.0.0.1:4173',out='run/local-v3',demo]=process.argv.slice(2);
const url=new URL('/education-v8.html',base).href;
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const cases=[
 ['waste',['15','37.5','25']],['energy',['20','20',['20','25']]],
 ['transportation',['2','4','6']],['healthcare',['3','6','9']],
 ['water',['4','50','40']],['emergency',['APR-DEMO-01','APR-DEMO-01','reject']],
 ['agriculture',['30000','60000','90000']]
];
const expected=['ED1 → ED2','ED1 → ED3','ED2 → ED3','ED2 → ED4','ED3 → ED4','ED2 → ED5','ED3 → ED5','ED4 → ED5'];
const failures=[],writes=[],report={url,browser:browser.version(),input:demo?'education-json-demo':'repository',cases:[],checks:[]};
const file=events=>({name:'lesson.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(events))});
const ok=name=>{report.checks.push(name);console.log(name)};
async function pageFor(topic){
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>failures.push(e.message));
 await p.route('**/*',route=>{
  if(['GET','HEAD'].includes(route.request().method()))return route.continue();
  writes.push(route.request().method());return route.abort();
 });
 await p.goto(url,{waitUntil:'domcontentloaded'});
 await p.selectOption('#sector',String(topic));
 return p;
}
async function answer(p,value){
 const form=p.locator('#activity form');
 if(await form.locator('select').count())await form.locator('select').selectOption(value);
 else for(const [i,n] of [value].flat().entries())await form.locator('input').nth(i).fill(n);
 await form.locator('button').click();
}
async function trace(p){
 if(!await p.locator('#partner-trace').evaluate(n=>n.open))await p.click('#partnerTraceTitle');
 const saved=p.waitForEvent('download');await p.click('#partnerTraceSave');
 return JSON.parse(await readFile(await (await saved).path(),'utf8'));
}
async function upload(p,files){
 await p.setInputFiles('#incoming',files);
 // File.text() is asynchronous. Wait for the importer to render its verdict.
 await p.evaluate(()=>importQueue);
}
await mkdir(out,{recursive:true});
try{
 for(const [i,[sector,answers]] of cases.entries()){
  const samples=sector==='water'?waterPair:records[sector];
  const modes=samples.length===1?['single']:['combined','together','sequential'];
  for(const mode of modes){
   const p=await pageFor(i);
   const source=(name,payload)=>demo?join(demo,sector,name+'.json'):file(payload);
   if(mode==='single')await upload(p,source('reading',samples[0]));
   else if(mode==='combined')await upload(p,source('both',samples));
   else{
    const pair=samples.map((e,i)=>source('reading-'+(i+1),e));
    if(mode==='together')await upload(p,pair.reverse());
    else{
     await upload(p,pair[0]);
     assert.equal(await p.isVisible('#activity'),sector==='water');
     await upload(p,pair[1]);
    }
   }
   assert.equal(await p.getAttribute('#notice','data-hold'),'false',sector+' '+mode);
   for(const value of answers)await answer(p,value);
   await p.locator('.adaptive-round').waitFor();
   const delivered=await trace(p);
   assert.equal(delivered.status,'accepted');
   assert.equal(delivered.readings.length,samples.length);
   assert.ok(delivered.readings.every(v=>v.origin==='file'));
   const panel=p.locator('#educationMap'),spatial=sector!=='emergency';
   assert.equal(delivered.map.state,spatial?'matched':'not_spatial');
   assert.equal(await panel.getAttribute('data-state'),delivered.map.state);
   assert.equal(delivered.map.references.length,spatial?samples.length:0);
   for(const [index,ref] of delivered.map.references.entries()){
    assert.equal(ref.message_id,delivered.readings[index].message_id);
    assert.equal(ref.zone_id,samples[index].payload.zone_id);
    assert.equal(ref.facility_group,samples[index].payload.facility_group);
    assert.equal(ref.registry,'v3-demo');
    assert.ok(!('education_activity_id' in ref));
   }
   if(sector==='waste'&&mode==='combined'){
    await p.setViewportSize({width:360,height:1120});
    await panel.locator('summary').click();
    await panel.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    await panel.screenshot({path:join(out,'map-lab.png')});
    for(const [lang,label] of [['en','City map'],['uk','Карта міста'],['ar','خريطة المدينة']]){
     await p.selectOption('#lang',lang);
     assert.ok((await panel.innerText()).includes(label));
     assert.ok((await panel.innerText()).includes('ZONE-DEMO-01'));
    }
   }
   assert.deepEqual(delivered.trace.map(line=>line.split(' · ').at(-1)),expected);
   assert.equal(delivered.partner_acknowledgement,null);
   assert.equal(delivered.return_message?.event_type,sector==='energy'?'education.facility.context':undefined);
   assert.doesNotMatch(JSON.stringify(delivered),/"(?:answer|learner|token|attempts|student_id|mastery)"/);
   report.cases.push({sector,mode,relation:delivered.relationship_id,stages:3,local_handoffs:8,map_state:delivered.map.state});
   console.log(sector,mode,'passed');
   await p.close();
  }
 }
 const p=await pageFor(1),round=p.locator('.adaptive-round');
 await upload(p,file(records.energy));
 await p.fill('#activity input','٢٠');
 await p.selectOption('#lang','en');
 assert.equal(await p.inputValue('#activity input'),'٢٠');
 for(const v of cases[1][1])await answer(p,v);
 await round.locator(':scope > summary').click();
 await answer(p,'16.67');
 assert.match(await round.innerText(),/denominator/);
 await round.locator('input').fill('20');
 await p.selectOption('#lang','uk');
 assert.equal(await round.locator('input').inputValue(),'20');
 assert.match(await round.innerText(),/знаменник/);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await round.screenshot({path:join(out,'adaptive-uk.png')});
 await answer(p,'20');
 assert.equal(await round.locator('.callout').count(),0);
 await p.selectOption('#lang','ar');
 assert.equal(await p.locator('html').getAttribute('dir'),'rtl');
 assert.match(await round.innerText(),/اختبار بأرقام جديدة/);
 assert.match(await round.locator('.teamWork > p').first().innerText(),/من 80 إلى 112/);
 assert.match(await round.locator('[data-role=ED1]').innerText(),/100 ثم 120/);
 await p.setViewportSize({width:390,height:1160});
 await round.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await round.screenshot({path:join(out,'adaptive-ar.png')});
 ok('ED4 translated the same hint and retained the draft, then hid hints on transfer');
 const replay=records.energy.map(e=>Object.fromEntries(Object.entries(e).reverse()));
 await upload(p,file(replay));await round.waitFor();
 assert.equal((await trace(p)).trace.length,8);
 const conflict=structuredClone(records.energy);conflict[1].payload.energy_kwh=130;
 await upload(p,file(conflict));
 assert.equal((await trace(p)).diagnostic,'fileConflict');
 assert.equal(await p.isVisible('#activity'),false);
 await p.click('#diagnosis button');await round.waitFor();
 conflict[1].message_id=crypto.randomUUID();
 await upload(p,file(conflict));
 assert.equal(await round.count(),0);
 await answer(p,'30');await answer(p,'30');
 assert.equal(await p.locator('#activity form input').count(),2);
 ok('Reordered replay retained progress, conflicting IDs stopped and a new ID recalculated the task');
 await p.close();
 const invalid=await pageFor(5);
 for(const [diagnostic,mutate] of [
  ['badApproval',e=>delete e.payload.approval_ref],['badApproval',e=>e.payload.approval_ref=e.payload.source_ref],
  ['staleFile',e=>e.timestamp='2024-01-02T08:00:00Z'],['staleFile',e=>e.timestamp='2099-01-01T08:00:00Z'],
  ['fields',e=>e.payload.student_id='WITHHELD']
 ]){
  const e=structuredClone(records.emergency[0]);
  e.payload.summary='WITHHELD';mutate(e);
  await upload(invalid,file(e));
  assert.equal(await invalid.isVisible('#activity'),false);
  const log=await trace(invalid);
  assert.equal(log.diagnostic,diagnostic);
  assert.equal(log.map.state,'blocked');assert.deepEqual(log.map.references,[]);
  assert.ok(!JSON.stringify(log).includes('WITHHELD'));
  assert.ok(!(await invalid.innerText('body')).includes('WITHHELD'));
 }
 ok('Rejected missing and ambiguous approvals, expired and future files and extra fields without disclosing the summary');
 await invalid.close();
 assert.deepEqual(failures,[]);assert.deepEqual(writes,[]);
 report.networkWrites=writes.length;
 report.completed=new Date().toISOString();
 await writeFile(join(out,'local-v3.json'),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close()}
