import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {cases} from '../council-model.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base='http://127.0.0.1:4173',out,example]=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const results=[];
try{
 for(const offline of [true,false]){
  const p=await b.newPage({viewport:{width:offline?360:1280,height:820}});
  p.setDefaultTimeout(4500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const check=async()=>{
   assert.deepEqual(errors,[]);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  };
  if(offline){
   await p.context().setOffline(true);
   await p.goto(new URL('../dist/offline/council.html',import.meta.url).href);
  }else{
   await p.goto(base);
   await p.locator('.guideLink[href*="council.html"]').click();
  }
  for(const [id,item] of Object.entries(cases)){
   if(id!=='energy'){
    await Promise.all([p.waitForURL(url=>url.searchParams.get('case')===id),p.selectOption('#sector',id)]);
   }
   await p.locator('[data-answer]').first().waitFor();
   assert.equal(await p.inputValue('#sector'),id);
   await check();
   await p.click('[data-answer="'+(1-item.correct)+'"]');
   await p.locator('.feedback.warn').waitFor();
   await p.click('[data-answer="'+item.correct+'"]');
   await p.click('#stage [data-page]');
   await check();
   if(id==='energy'){
    for(let i=0;i<4;i++)await p.click('[data-world="'+i+'"]');
    await p.click('[data-world="0"]');
    await p.click('[data-plan="0"]');
    await p.click('#reveal');
    await p.click('[data-final="1"]');
    await p.locator('.follow summary').click();
    await p.click('#example');
    assert.match(await p.innerText('#review'),/٢ من ٣/);
    await p.fill('#notes','أقسّم الموعد لأن السحب بعد توقّف الإنتاج ينخفض من ١٨٠ إلى ١٥٠ ك.و.س. أتأكد من ملاءمة الساعة الثانية لحافلة لينا وأقيس استهلاكها قبل اعتمادها. تجاوزنا الحدّ يومين رغم أن المتوسط يساوي الحدّ، لذا أراجع الحمل الأساسي مع فريق الطاقة.');
   }else{
    await p.click('[data-answer="'+(1-item.best)+'"]');
    await p.click('[data-answer="'+item.best+'"]');
    await p.click('#stage [data-page]');
    await p.fill('#notes','أقارن ما تغيّر في ملف '+item.name);
   }
   await check();
   await p.reload();
   assert.ok(await p.inputValue('#notes'));
   const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
   const data=JSON.parse(await readFile(await dl.path(),'utf8'));
   assert.equal(data.sector,id);
   assert.equal(data.statements['حجّتي الأولى'],item.options[1-item.correct]);
   if(id==='energy'&&offline&&example)await p.pdf({path:example,format:'A4',printBackground:true});
   await p.click('#reset');
   await p.click('[value="reset"]');
   await p.locator('[data-answer]').first().waitFor();
   await check();
   results.push({id,offline,width:p.viewportSize().width,passed:true});
   console.log(id,offline?'offline':'web','passed');
  }
  await p.close();
 }
 if(out)await writeFile(out,JSON.stringify({results},null,2)+'\n');
}finally{await b.close()}
