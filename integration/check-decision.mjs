import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {records} from '../council-model.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base,out='run/final-decision']=process.argv.slice(2);
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
await mkdir(out,{recursive:true});
try{
 for(const offline of [true,false]){
  const name=offline?'browser':'hub',posts=[],errors=[];
  const p=await b.newPage({viewport:{width:1366,height:768},offline});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.method()==='POST')posts.push(r.postData())});
  p.setDefaultTimeout(8000);
  const small=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const submit=async v=>{
   await p.fill('#answer',v);await p.click('#submit');
   await p.locator('#download:enabled').waitFor();
  };
  await p.goto(offline?pathToFileURL('dist/offline/decision.html').href:base+'/dev/decision');
  await p.selectOption('#language','en');await small();
  if(!offline){
   await p.fill('#answer','20');
   await p.route('**/health',r=>r.fulfill({status:503,json:{error:{details:{reason:'HUB_NOT_CONFIGURED'}}}}),{times:1});
   await p.click('#sync');
   await p.locator('#sync:enabled').waitFor();
   assert.match(await p.innerText('#syncStatus'),/Education key/);
   assert.equal(await p.inputValue('#answer'),'20');
   assert.equal(await p.isEnabled('#submit'),true);
   assert.deepEqual(posts,[]);
   await p.route('**/hub/sync',r=>r.fulfill({status:403,json:{}}),{times:1});
   await p.click('#sync');
   await p.locator('#sync:enabled').waitFor();
   assert.match(await p.innerText('#syncStatus'),/authorized teacher/);
   assert.equal(await p.inputValue('#answer'),'20');
   await p.click('#sync');
   await p.locator('#sync:enabled').waitFor();
   assert.equal(await p.isVisible('#syncStatus'),false);
   assert.match(await p.innerText('#receipt'),/3 of 8/);
   await p.route('**/hub/step',r=>r.abort(),{times:1});
  }
  assert.match(await p.innerText('#verdict'),/20 kWh/);
  await p.click('#plans [value="1"]');
  assert.match(await p.innerText('#verdict'),/140 kWh/);
  await p.click('#sun');await p.click('#plans [value="2"]');
  assert.match(await p.innerText('#verdict'),/130 kWh/);
  await p.click('#cloud');await submit('١٦٫٦٧');
  if(!offline){
   await p.locator('#retry:visible').waitFor();
   assert.equal(await p.isDisabled('#submit'),true);
   await p.click('#retry');await p.locator('#download:enabled').waitFor();
   assert.match(await p.innerText('#receipt'),/5 of 8/);
  }
  assert.match(await p.innerText('[data-agent="ED4"]'),/denominator/);
  await p.screenshot({path:out+'/'+name+'-hint.png',fullPage:true});
  await p.fill('#answer','20');await p.selectOption('#language','uk');
  assert.equal(await p.inputValue('#answer'),'20');
  assert.match(await p.innerText('[data-agent="ED4"]'),/знаменник/);
  assert.equal(await p.getAttribute('html','dir'),'ltr');
  await p.selectOption('#language','ar');assert.equal(await p.inputValue('#answer'),'20');
  assert.match(await p.innerText('[data-agent="ED4"]'),/مقام/);
  for(const n of ['20','40','-10'])await submit(n);
  assert.match(await p.innerText('#stage'),/اكتملت/);
  await p.click('#events summary');await p.click('#history summary');
  await p.screenshot({path:out+'/'+name+'-complete.png',fullPage:true});
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
  const proof=JSON.parse(await readFile(await d.path(),'utf8'));
  assert.equal(proof.external_approval,null);
  assert.equal(proof.environment,offline?'browser-simulation':'local-rehearsal');
  assert.equal(proof.handoffs.length,offline?0:8);
  assert.equal(proof.returnStatus,'completed');assert.equal(proof.receipt.related_message_id,proof.schedule.message_id);
  assert.doesNotMatch(JSON.stringify([posts,proof]),/mastery|coached|answers|advice|16\.67|student/);
  await writeFile(out+'/'+name+'.json',JSON.stringify(proof,null,2));
  for(const width of [320,390,768,1280]){
   await p.setViewportSize({width,height:812});
   for(const code of ['uk','en','ar']){await p.selectOption('#language',code);await small()}
  }
  await p.selectOption('#example','missing');assert.equal(await p.isVisible('#experiment'),false);
  assert.match(await p.innerText('#problem'),/ED1/);
  await p.selectOption('#example','170');await p.click('#compare summary');
  assert.match(await p.innerText('#strategy'),/لا تنجح/);
  assert.equal(await p.isVisible('#attempt'),true);
  if(offline){
   assert.deepEqual(posts,[]);await p.click('#network');
   const old=structuredClone(records.energy);
   for(const e of old)e.timestamp='2022-01-01T10:00:00Z';
   await p.setInputFiles('#senderCopy',{name:'expired.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});
   await p.locator('#teamRun .bad').waitFor();assert.equal(await p.locator('#teamRun form').count(),0);
  }
  assert.deepEqual(errors,[]);console.log(name,'OK');await p.close();
 }
}finally{await b.close()}
