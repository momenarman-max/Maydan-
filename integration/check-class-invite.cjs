const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
const host='http://127.0.0.1:'+Number(process.env.PORT||4173),b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
try{
const mobile={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
const tc=await b.newContext(mobile),sc=await b.newContext(mobile);await tc.grantPermissions(['clipboard-read','clipboard-write'],{origin:host});
const t=await tc.newPage(),s=await sc.newPage();t.setDefaultTimeout(6000);s.setDefaultTimeout(6000);
const button=(p,name)=>p.getByRole('button',{name,exact:true}).filter({visible:true}).first();
const input=(p,name)=>p.locator('dialog label').filter({hasText:name}).locator('input,textarea,select').first();
await t.goto(host+'/dev/teacher');
await button(t,'ابدأ حصّة').tap();
await input(t,'درس الحصّة').selectOption('energy');
await button(t,'ابدأ حصّة').tap();
await button(t,'نسخ رابط الحصّة').tap();
const link=await t.evaluate(()=>navigator.clipboard.readText());assert.equal(new URL(link).origin,host);assert.ok(new URL(link).searchParams.has('room'));
await s.goto(link);
await input(s,'اسم العرض').fill('طالب التجربة');
await s.locator('dialog[open]').getByRole('button',{name:'ابدأ الدرس',exact:true}).tap();
await input(s,'اختياري').selectOption('1');
const chosen=await input(s,'اختياري').locator('option:checked').innerText(),reason='قارنت القدرة مضروبة في زمن التشغيل.';
await input(s,'كيف عرفت؟').fill(reason);await button(s,'سلّم إجابتي').tap();
await s.getByText('وصلت إجابتك.',{exact:false}).waitFor();
await button(t,'تحديث سجلّ الحصّة').tap();const card=t.locator('article').filter({has:t.getByRole('heading',{name:'طالب التجربة',exact:true})});assert.ok((await card.innerText()).includes(chosen));assert.ok((await card.innerText()).includes(reason));
await input(t,'الغلطة التي شرحتها').fill('الخلط بين القدرة والاستهلاك');
await button(t,'إرسال سؤال الخروج لهذه الحصّة').tap();
await button(s,'تحديث الحصّة').tap();
const exit='تستهلك المروحة ٣ كيلوواط ساعة والمضخة ٢ كيلوواط ساعة.';
await input(s,'إجابتي وتفسيري').fill(exit);await button(s,'سلّم تفسيرك الجديد').tap();await s.getByText(exit,{exact:true}).waitFor();
await button(t,'تحديث سجلّ الحصّة').tap();await card.getByText(exit,{exact:true}).waitFor();await card.getByRole('button',{name:'فهم الفكرة',exact:true}).tap();await card.getByText('فسّر الفكرة باستقلالية').waitFor();
await s.reload();await s.getByText(exit,{exact:true}).waitFor();
if(process.argv[2]){
 const out=process.argv[2];
 const {mkdir,writeFile}=require('node:fs/promises');
 await mkdir(out+'/screens',{recursive:true});await mkdir(out+'/results',{recursive:true});
 await card.screenshot({path:out+'/screens/assessment.jpg',quality:92});
 await writeFile(out+'/results/invite.json',JSON.stringify({
  environment:'local rehearsal',viewport:mobile.viewport,separateSessions:tc!==sc,
  sameOriginInvitation:true,chosen,reason,exit,assessment:'فسّر الفكرة باستقلالية',retainedAfterReload:true
 },null,2)+'\n');
}
console.log('PASS 390x844: teacher created energy class, copied invite, separate student entered only a nickname, submitted answer and exit task, teacher saw matching answers and saved assessment, student reloaded with identity intact.');
}finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
