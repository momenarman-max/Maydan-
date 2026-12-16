import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {cases} from '../council-model.js';
import {lessons} from '../district/model.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:4173';
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const errors=[];
async function page(width,reducedMotion){
 const p=await browser.newPage({viewport:{width,height:840},reducedMotion});
 p.setDefaultTimeout(7000);
 p.on('pageerror',e=>errors.push(e.message));
 return p;
}
try{
 for(const [width,motion] of [[360,'reduce'],[1280,'no-preference']]){
  const p=await page(width,motion);
  const click=action=>p.locator('[data-do="'+action+'"]:visible').first().click();
  await p.goto(base+'/district.html#energy');
  await p.locator('[data-do=start]').press('Enter');
  await click('answer:'+lessons.energy.correct);await click('next');
  await p.locator('#dial').fill('1');
  await p.goBack();await p.locator('.response').waitFor();
  await p.goForward();await p.locator('#dial').waitFor();assert.equal(await p.inputValue('#dial'),'1');
  await click('check');
  await p.goBack();await p.locator('#dial').waitFor();assert.equal(await p.inputValue('#dial'),'1');
  await p.goForward();await click('answer:'+lessons.energy.best);await click('finish');
  await p.goBack();await p.goForward();await p.locator('.finish').waitFor();
  await click('journal');assert.equal(await p.locator('.entry').count(),1);
  await click('home');
  assert.ok(await p.locator('.tile').first().evaluate(e=>e===document.activeElement&&e.getBoundingClientRect().top>=document.getElementById('top').getBoundingClientRect().bottom));
  await p.goto(base+'/council.html');
  await p.locator('#guide').press('Enter');await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'guide');
  await p.click('[data-answer="'+cases.energy.correct+'"]');
  const played=await p.evaluate(()=>{
   document.querySelector('#stage [data-page]').click();
   return document.querySelector('#stage').getAnimations().some(a=>a.id==='step');
  });
  assert.equal(played,motion==='no-preference');
  await p.click('[data-plan="0"]');await p.click('#reveal');await p.fill('#notes','دليل تجريبي');
  await p.goBack();await p.locator('#reveal').waitFor();
  await p.goForward();await p.locator('#notes').waitFor();assert.equal(await p.inputValue('#notes'),'دليل تجريبي');
  await p.goto(base+'/sectors.html?lang=ar');
  await p.route('**/education-v8.html?*',r=>r.fulfill({status:503,contentType:'text/html',body:'<p>Unavailable</p>'}),{times:1});
  await p.click('#run');await p.locator('#activityRetry').waitFor();
  await p.click('#activityRetry');await p.frameLocator('#labFrame').locator('#activity form').waitFor();
  await p.click('#caseBack');await p.waitForFunction(()=>document.activeElement.id==='run');
  await p.goto(base+'/review.html#live');
  await p.locator('city-mast .round').first().press('Enter');
  await p.locator('city-mast dialog[open] .menuLink[aria-current]').waitFor();
  await p.keyboard.press('Escape');
  await p.evaluate(()=>localStorage.setItem('citylab-theme','dark'));
  for(const path of ['/','/district.html#calculator','/review.html#student','/council.html','/education-v8.html','/sectors.html','/energy-task.html','/water-field.html','/index.html#city']){
   await p.goto(base+path);
   await p.evaluate(()=>document.fonts.ready);
   assert.equal(await p.getAttribute('html','data-theme'),'dark',path);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow');
  }
  await p.close();console.log(width,motion,'keyboard, history, activity recovery and dark mode passed');
 }
 const p=await page(390,'reduce');
 await p.goto(base+'/dev/training');await p.goto(base+'/education-v8.html');
 await p.click('#hubTitle');await p.click('#hubSync');
 await p.locator('#hubChoice:not([hidden])').waitFor();
 const option=await p.locator('#hubChoice option').filter({hasText:'waste.collection.summary'}).first().getAttribute('value');
 await p.selectOption('#hubChoice',option);
 const steps=[];
 p.on('request',r=>{if(r.url().endsWith('/hub/step'))steps.push(r.postDataJSON().step)});
 await p.route('**/api/education/hub/step',r=>r.abort(),{times:1});
 await p.click('#hubUse');
 const retry=p.locator('#hubBox button').filter({hasText:'إعادة إرسال'});
 await retry.waitFor();
 await p.fill('#activity form input','15');
 await retry.click();
 await p.waitForFunction(()=>document.getElementById('hubState').textContent.includes('أقرّ المركز'));
 assert.equal(await p.inputValue('#activity form input'),'15');
 const complete=async s=>{
  await p.fill('#activity form input',s);
  await p.click('#activity form button');
 };
 await complete('15');await complete('37.5');await complete('25');
 await p.waitForFunction(()=>document.querySelector('#activity button')&&document.querySelector('#activity').innerText.includes('ED5'));
 await p.waitForFunction(()=>document.getElementById('partnerTraceSave').onclick!==null);
 await p.evaluate(()=>document.getElementById('partner-trace').open=true);
 await p.waitForFunction(()=>document.querySelector('#partner-trace').textContent.includes('education.assessment'));
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#partnerTraceSave')]);
 const audit=JSON.parse(await readFile(await file.path(),'utf8'));
 assert.equal(audit.trace.filter(l=>l.includes(' · sending · ')).length,8);
 assert.equal(audit.trace.filter(l=>l.includes(' · processing · ')).length,8);
 assert.deepEqual(steps,['design','design','guide','assess']);
 assert.deepEqual(errors,[]);
 console.log('Interrupted Hub step recovered once, draft retained, all eight handoffs present');
}finally{await browser.close()}
