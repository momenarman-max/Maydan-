// Run only with a dedicated empty energy room. Do not publish evidence before closing it.
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {lessons, order} from '../district/model.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base, out, mode='rehearsal']=process.argv.slice(2);
assert.ok(out && ['rehearsal','students','closed','imports'].includes(mode));
const local=mode==='rehearsal';
if(local) assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
else assert.equal(base,'https://madinati-city-learning-lab.wael2yasser3.chatgpt.site');
for(const sub of ['results','cards','screens']) await mkdir(out+'/'+sub,{recursive:true});
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const errors=[];
const report={base,mode,started:new Date().toISOString(),browser:b.version(),errors};
const page=async (width=390,height=844)=>{
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width<500?2:1});
 p.setDefaultTimeout(13000);
 p.on('pageerror',e=>errors.push(e.message));
 return p;
};
const click=(p,name)=>p.locator('[data-do="'+name+'"]:visible').first().click();
const shot=async(p,name,fullPage=false)=>{
 await p.evaluate(()=>document.fonts.ready);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.screenshot({path:out+'/screens/'+name+'.jpg',quality:90,animations:'disabled',fullPage});
};
const targets={energy:1,water:1.5,transportation:10,agriculture:27,waste:14,healthcare:2,emergency:2,market:27};
const response=p=>p.waitForResponse(r=>r.url()===base+'/api/district-room' && r.request().method()==='POST');
async function join(code,invite,closed=false,capture=false){
 assert.match(code,/^[0-9A-F]{8}$/);
 const p=await page();
 await p.goto(base+(invite?'/district.html#join-'+code:'/'));
 if(invite) assert.equal(await p.inputValue('#roomCode'),code);
 else{
  await click(p,'join');
  await p.fill('#roomCode','A12');
  await p.click('#joinForm button');
  assert.ok(await p.locator('#roomCode:invalid').count());
  await p.fill('#roomCode',code.toLowerCase());
 }
 if(capture) await shot(p,'join');
 const [r]=await Promise.all([response(p),p.click('#joinForm button')]);
 if(closed){
  assert.ok([404,410].includes(r.status()));
  await p.getByText(/قد تكون الحصّة انتهت/).waitFor();
  report.closedStatus=r.status();
  if(!local) await shot(p,'closed');
 }else{
  assert.ok(r.ok(),String(r.status()));
  await p.locator('#sheet').waitFor({state:'hidden'});
 }
 return p;
}
async function solve(p,k,save,wrong=false,capture=false){
 const c=lessons[k];
 await click(p,'answer:'+(wrong?1-c.correct:c.correct));
 await click(p,'next');
 if(wrong){
  await click(p,'sun');await click(p,'check');
  assert.ok(await p.innerText('#adjust'));
  if(capture) await shot(p,'retry',true);
  await click(p,'cloud');
 }
 await p.locator('#dial').fill(String(targets[k]));
 await click(p,'check');await click(p,'answer:'+c.best);await click(p,'finish');
 await p.waitForSelector('.finish');
 const [d]=await Promise.all([p.waitForEvent('download'),click(p,'download')]);
 const card=JSON.parse(await readFile(await d.path(),'utf8'));
 assert.equal(card.key,k);assert.equal(card.last,c.best);assert.equal(card.first===c.correct,!wrong);
 assert.equal(card.tries>1,wrong);
 assert.deepEqual(Object.keys(card).sort(),'first id key last time tries v x'.split(' '));
 if(save) await d.saveAs(out+'/cards/'+save+'.json');
 return card;
}
async function submit(p,capture){
 const [r]=await Promise.all([response(p),click(p,'submitRoom')]);
 assert.ok(r.ok(),String(r.status()));
 const button=p.locator('[data-do=submitRoom]:disabled');
 await button.filter({hasText:'أُضيفت إلى الحصّة'}).waitFor();
 const keys=Object.keys(r.request().postDataJSON()).sort();
 assert.deepEqual(keys,'action code first id key last repeat'.split(' '));
 if(capture) await shot(p,'sent',true);
 return {status:r.status(),fields:keys};
}
async function students(code){
 const a=await join(code,false,false,true), second=await join(code,true);
 const one=await solve(a,'energy','energy-first');
 const two=await solve(second,'energy','energy',true,true);
 assert.notEqual(one.id,two.id);
 report.students=[];
 for(const [p,card,path] of [[a,one,'manual'],[second,two,'link']]){
  const receipt=await submit(p,path==='link');
  report.students.push({path,tries:card.tries,correctFirst:card.first===lessons.energy.correct,correctLast:card.last===lessons.energy.best,...receipt});
 }
}
async function fieldwork(){
 const p=await page();
 await p.goto(base+'/water-field.html');
 const fill=(name,value)=>p.fill('[name='+name+']',value);
 await p.selectOption('[name=mode]','class');
 assert.ok(await p.locator('[name=code]:required').isVisible());
 await p.selectOption('[name=mode]','demo');
 await fill('loss','abc');await fill('share','33.3');
 await p.click('form button');
 await p.locator('#result').filter({hasText:/صالح/}).waitFor();
 await fill('loss','12.1');
 await p.click('form button');
 await p.locator('#result').filter({hasText:/التجريبية/}).waitFor();
 report.water=await p.innerText('#result');
 assert.match(report.water,/·\s*[2٢]$/);
 await shot(p,'water-field',true);
 await p.goto(base+'/energy-task.html');
 await fill('name','طالب التجربة');await fill('science','١٢');await fill('arts','١٠');
 await p.selectOption('[name=unit]','kwh');await p.selectOption('[name=choice]','science');
 await fill('reason','ضربت قدرة كل قاعة في ساعات التشغيل. استهلكت العلوم ١٢ كيلوواط ساعة والفنون ١٠.');
 await p.reload();assert.equal(await p.inputValue('[name=science]'),'١٢');
 await p.context().setOffline(true);await p.click('form button');
 await p.locator('#status').filter({hasText:/محفوظة/}).waitFor();
 await p.context().setOffline(false);
 await p.locator('#status').filter({hasText:/وصلت/}).waitFor();
 report.energy=await p.innerText('#status');report.sentAfterReconnect=true;
 await shot(p,'energy-field',true);
 await p.close();
}
async function imports(){
 const p=await page(1366,950);
 await p.goto(base+'/');
 for(const k of order.filter(k=>k!=='energy')){
  await click(p,'pick:'+k);await click(p,'start');await solve(p,k,k);await click(p,'home');
 }
 await click(p,'teacher');
 await p.selectOption('#choose','energy');
 const file=(name,buffer)=>({name:name+'.json',mimeType:'application/json',buffer});
 const cards=await Promise.all([...order,'energy-first'].map(async k=>file(k,await readFile(out+'/cards/'+k+'.json'))));
 const other=JSON.parse(cards[0].buffer);
 const bad={
  truncated:'{"v":',
  unknown:JSON.stringify({...other,key:'unknown',id:'fedcba123456'}),
  oversized:JSON.stringify({...other,id:'abcdef234567'}).padEnd(4096,' ')
 };
 const invalid=Object.entries(bad).map(([name,text])=>file(name,Buffer.from(text)));
 const imported=async(batch,expected)=>{
  await p.setInputFiles('#files',batch);
  await p.locator('#notice').filter({hasText:expected}).waitFor();
  return p.innerText('#notice');
 };
 report.batch=await imported([...cards,file('copy',cards[0].buffer),...invalid],/٩.*١.*٣/);
 await shot(p,'import',true);
 report.replay=await imported(cards,/٠.*٩.*٠/);
 await shot(p,'duplicate',true);
 report.limit=await imported(Array.from({length:201},(_,i)=>file('card-'+i,cards[0].buffer)),/٢٠٠/);
 await p.reload();report.afterReload={};
 for(const k of order){
  await p.selectOption('#choose',k);
  const bars=await p.locator('.bars b').allInnerTexts();
  const expected=k==='energy'?['١ من ٢','١ من ٢','٢ من ٢']:['١ من ١','٠ من ١','١ من ١'];
  assert.deepEqual(bars,expected);report.afterReload[k]=bars;
 }
 for(const f of invalid){
  const type=f.name.split('.')[0];
  const notice=await imported([f],/٠.*٠.*١/);
  report[type]={bytes:f.buffer.length,notice};
  await p.reload();
 }
 await p.selectOption('#choose','energy');
 await click(p,'clearRoom');await click(p,'confirm:clearRoom');
 await p.reload();await p.locator('#choose').waitFor();assert.equal(await p.locator('.bars').count(),0);
 report.cleared=true;
}
async function rehearsal(){
 await fieldwork();
 const host=await page(1280,890);
 await host.goto(base+'/dev/district');
 report.rooms=[];
 const count=async expected=>{
  await host.waitForFunction(n=>document.querySelector('.counts b')?.innerText===n,expected[0]);
  assert.deepEqual(await host.locator('.counts b').allInnerTexts(),expected);
 };
 for(const k of order){
  await host.selectOption('#choose',k);await click(host,'host');
  const code=await host.innerText('dialog[open] .roomCode');
  if(k==='energy'){
   await host.reload();await click(host,'host');
   assert.equal(await host.innerText('dialog[open] .roomCode'),code);
   report.resumed=true;
  }
  const p=await join(code,false);
  await solve(p,k,null);
  const second=k==='energy'?await join(code,true):null;
  if(second) await solve(second,k,null,true);
  // Wait for a new dashboard read with both final answers still private.
  await host.waitForResponse(r=>r.url()===base+'/api/district-room' && r.request().postDataJSON().action==='read');
  await count(['٠','٠','٠','٠']);
  await submit(p,false);
  if(second) await submit(second,false);
  const totals=second?['٢','١','١','٢']:['١','١','٠','١'];
  await count(totals);
  await click(host,'endRoom');await host.waitForSelector('#sheet',{state:'hidden'});
  const retired=await join(code,true,true);
  report.rooms.push({mission:k,beforeShare:0,totals,closedStatus:report.closedStatus});
  for(const student of [p,second,retired].filter(Boolean)) await student.close();
  console.log('Room closed and re-entry refused:',k);
 }
}
try{
 if(mode==='students') await students(process.env.DEMO_ROOM);
 if(mode==='closed') await join(process.env.DEMO_ROOM,true,true);
 if(mode==='imports') await imports();
 if(local) await rehearsal();
 assert.deepEqual(errors,[]);
 await writeFile(out+'/results/'+mode+'.json',JSON.stringify(report,null,2)+'\n');
 console.log(report);
}finally{await b.close()}
