// Create isolated school lessons on the development server only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base='http://127.0.0.1:4173']=process.argv.slice(2);
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const errors=[];
const view=async()=>{
 const p=await browser.newPage({viewport:{width:375,height:840}});
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(7500);
 return p;
};
try{
 const teacher=await view();
 await teacher.goto(base+'/dev/teacher');
 const classrooms=[];
 for(const key of ['water','energy','shelter','waste','crisis','health','waitmean','insulate','factopinion']){
  const r=await teacher.request.post(base+'/api/sessions?action=create',{headers:{Origin:base},data:{lesson:key,place:'school'}});
  assert.ok(r.ok());classrooms.push(await r.json());
 }
 await teacher.goto(base+'/index.html?view=class');
 await teacher.locator('.pulse-heading select').waitFor();
 await teacher.waitForFunction(()=>document.querySelectorAll('.pulse-heading option').length===9);
 const picker=teacher.locator('.teacher-sections select');
 await picker.selectOption('1');
 assert.equal(await teacher.locator('.teacher-sections button').nth(1).getAttribute('aria-pressed'),'true');
 await picker.selectOption('0');
 for(const width of [320,375,1280]){
  await teacher.setViewportSize({width,height:840});
  assert.equal(await picker.isVisible(),width<761);
  assert.ok(await teacher.locator('dialog[open]').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
 }
 await teacher.setViewportSize({width:375,height:840});
 await teacher.locator('.teacher-commands button').first().click();
 await teacher.locator('.lesson-room').nth(8).waitFor();
 assert.equal(await teacher.locator('.lesson-rooms>h4').count(),3);
 assert.equal(await teacher.locator('.lesson-room').count(),9);
 assert.ok(await teacher.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
 for(const {code,lesson} of classrooms){
  const row=teacher.locator('.lesson-room').filter({hasText:code});
  assert.equal(await row.count(),1);
  const p=await view();
  await p.goto(base+'/');
  await p.click('[data-do=join]');
  if(lesson==='water'){
   await p.fill('#roomCode','12X');
   await p.click('#joinForm button');
   assert.equal(await p.getAttribute('#roomCode','aria-invalid'),'true');
   assert.ok(await p.innerText('#joinState'));
  }
  await p.fill('#roomCode',code.toLowerCase().replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[Number(n)]));
  assert.equal(await p.inputValue('#roomCode'),code);
  assert.equal(await p.getAttribute('#roomCode','aria-invalid'),null);
  await p.click('#joinForm button');
  const title=await p.innerText('dialog section h3');
  assert.ok((await row.innerText()).includes(title));
  assert.equal(new URL(p.url()).searchParams.get('room'),code);
  const summary=async()=>await(await teacher.request.get(base+'/api/sessions?action=review&code='+code)).json();
  assert.equal((await summary()).students.length,0);
  await p.locator('dialog form input').first().fill('طالب الاختبار');
  await p.getByRole('dialog').getByRole('button',{name:'ابدأ الدرس',exact:true}).click();
  const task=p.locator('dialog form').filter({hasText:'سلّم إجابتي'});
  await task.locator('select').selectOption('1');
  await task.locator('textarea').fill('قارنت المعطيات في الدرس.');
  await task.locator('button').click();
  await p.getByText(/وصلت إجابتك/).first().waitFor();
  const data=await summary();
  assert.equal(data.room.lesson,lesson);
  assert.equal(data.students.length,1);
  assert.equal(data.students[0].initial.reason,'قارنت المعطيات في الدرس.');
  console.log('PASS',lesson);
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
