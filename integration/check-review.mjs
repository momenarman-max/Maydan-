import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {cases} from '../council-model.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base='http://127.0.0.1:4173',folder='run/review']=process.argv.slice(2);
if(new URL(base).hostname!=='127.0.0.1')throw Error('Use a fresh local rehearsal.');
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const errors=[],results={mode:'synthetic local rehearsal',separateContexts:2,proof:[],outcomes:[]};
const ok=name=>{results.outcomes.push(name);console.log(name)};
await mkdir(folder,{recursive:true});
const page=async width=>{
 const p=await b.newPage({viewport:{width,height:875}});
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);return p;
};
const add=async(p,n,days=5)=>{
 await p.fill('[name=grade]',n);await p.fill('[name=present]',String(days));await p.click('#add button');
};
const wait=async(p,s)=>p.waitForFunction(s=>document.getElementById('status').innerText.includes(s),s);
const open=async(p,code='D087')=>{
 await p.fill('#code',code);await p.click('#lookup button');await wait(p,'تم فتح');
};
try{
 const p=await page(1280),q=await page(360);
 const health=await p.request.get(base+'/health');assert.equal(health.status(),200);
 await p.goto(base+'/review.html#live');
 assert.equal(await p.locator('#proof').evaluate(node=>node.open),false);
 await p.click('#proof summary');
 for(const k of Object.keys(cases)){
  await p.selectOption('#channel',String(Object.keys(cases).indexOf(k)));
  assert.ok((await p.innerText('#archiveName')).includes(cases[k].name));
  assert.equal(await p.locator('#facts strong').nth(2).innerText(),'8');
  for(let n=0;n<5;n++){
   await p.click('[data-agent="'+n+'"]');
   assert.match(await p.locator('.callout').innerText(),/education\./);
  }
  if(k==='energy')await p.screenshot({path:folder+'/agents.jpg',fullPage:true});
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
  const evidence=JSON.parse(await readFile(await d.path(),'utf8'));
  assert.equal(evidence.independentBrowserRun.status,'passed');
  assert.equal(evidence.partner,'awaiting_joint_test');
  assert.equal(evidence.trace.filter(t=>t.status==='sending').length,8);
  results.proof.push(k);
 }
 ok('Eight cases with eight paired handoffs per case, recorded in the mock Hub');
 await p.click('a[href="#student"]');
 await p.click('[data-pupil="lina"]');
 assert.match(await p.innerText('#record'),/مستوى منخفض/);
 assert.match(await p.innerText('#record'),/بانتظار القياس التالي/);
 await p.click('[data-pupil="adam"]');
 await p.selectOption('[name=check]','confirmed');
 await p.click('#approve button');await add(p,'65',4);
 const text=await p.innerText('#record');
 for(const s of ['+10','-15','+1','55','2026-11-15'])assert.ok(text.includes(s));
 assert.equal(await p.locator('.plan li').count(),8);
 await p.pdf({path:folder+'/teacher.pdf',format:'A4',printBackground:true});
 ok('Two profiles, missing versus low, +10 from decision and -15 from baseline');
 assert.equal((await q.request.get(base+'/api/training?code=D087')).status(),403);
 for(const t of [p,q]){await t.goto(base+'/dev/training');await open(t)}
 assert.match(await p.innerText('#record'),/سجل فارغ/);
 await p.context().setOffline(true);await add(p,'80');await wait(p,'تعذّر الاتصال');
 assert.equal(await p.inputValue('[name=grade]'),'80');await p.context().setOffline(false);
 await p.click('#add button');await wait(p,'حُفظ');
 await add(q,'52');await wait(q,'تغيّر السجلّ');
 await open(q);assert.match(await q.innerText('#record'),/80/);
 await q.selectOption('[name=bus]','overlap');await add(q,'55',3);await wait(q,'حُفظ');
 await q.selectOption('[name=check]','confirmed');await q.click('#approve button');await wait(q,'حُفظ');
 await q.click('[data-sub=math]');await add(q,'82');await wait(q,'حُفظ');
 await open(p);assert.match(await p.innerText('#record'),/تحقّق المعلّم/);
 await add(p,'65',4);await wait(p,'حُفظ');
 await open(q);assert.match(await q.innerText('#record'),/\+10/);
 assert.equal(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await q.screenshot({path:folder+'/teacher-mobile.jpg',fullPage:true});
 ok('Visitor denied, offline retry kept input, conflicting update blocked, decision read from second browser context');
 const [backup]=await Promise.all([p.waitForEvent('download'),p.click('#backup')]);
 const backupPath=await backup.path();
 await open(p,'D088');
 await p.setInputFiles('#upload',backupPath);await wait(p,'حُفظ');
 const read=async c=>(await(await p.request.get(base+'/api/training?code='+c)).json()).rows;
 assert.deepEqual(await read('D087'),await read('D088'));
 ok('Restored four rows including decision to a separate training record');
 await q.goto(base+'/education-v8.html?sector=waste&scenario=SCN-waste-learning&run=valid&lang=ar');
 for(const lang of ['ar','en','uk']){
  await q.selectOption('#lang',lang);
  assert.deepEqual(await q.locator('#readings strong').allTextContents(),['40 kg','55 kg']);
  assert.equal(await q.getAttribute('html','lang'),lang);
 }
 const answer=async n=>{await q.fill('#activity input',n);await q.click('#activity form button')};
 await q.selectOption('#lang','ar');await answer('55');assert.match(await q.innerText('#activity'),/القراءة النهائية/);
 await answer('15');await answer('15');assert.match(await q.innerText('#activity'),/قيمة الفرق/);
 await answer('27.27');assert.match(await q.innerText('#activity'),/القراءة الأخيرة/);
 await answer('37.5');await answer('10');assert.doesNotMatch(await q.innerText('#activity'),/جرّبت القسمة|قيمة الفرق/);
 await answer('25');
 assert.match(await q.locator('#learningNote').textContent(),/أول محاولة مستقلة/);
 ok('R24 values preserved in three languages, three specific hints, no independent hints');
 assert.deepEqual(errors,[]);
 await writeFile(folder+'/checks.json',JSON.stringify(results,null,2));
}finally{await b.close()}
