import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {order,lessons} from '../district/model.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base='http://127.0.0.1:4173',out='run/district']=process.argv.slice(2);
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined});
const errs=[],report={offline:[],live:false,errors:errs};
const page=async width=>{
 const p=await b.newPage({viewport:{width,height:870}});
 p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(4500);
 return p;
};
const click=(p,name)=>p.locator('[data-do="'+name+'"]:visible').first().click();
const small=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url()+' overflow');
const targets={energy:1,water:1.5,transportation:10,agriculture:27,waste:14,healthcare:2,emergency:2,market:27};
async function solve(p,k,wrong=false){
 await click(p,'answer:'+(wrong?1-lessons[k].correct:lessons[k].correct));
 await click(p,'next');await small(p);
 if(k==='energy'){await click(p,'sun');await click(p,'check');assert.ok(await p.innerText('#adjust'));await click(p,'cloud')}
 await p.locator('#dial').fill(String(targets[k]));await click(p,'check');
 await click(p,'answer:'+lessons[k].best);await click(p,'finish');await small(p);
 await p.waitForSelector('.finish');
}
try{
 await mkdir(out,{recursive:true});
 const p=await page(375);
 await p.context().setOffline(true);
 await p.goto(pathToFileURL('dist/offline/start.html').href);
 assert.equal(await p.locator('.guideLink').count(),3);
 await click(p,'home');await p.locator('#missions').waitFor();
 await click(p,'landing');await small(p);
 const tickets=[];
 for(const k of order){
  await click(p,'pick:'+k);await small(p);await click(p,'start');await small(p);
  await solve(p,k,k==='energy');
  const [d]=await Promise.all([p.waitForEvent('download'),click(p,'download')]);
  const content=await readFile(await d.path());assert.equal(JSON.parse(content).key,k);
  tickets.push({name:d.suggestedFilename(),mimeType:'application/json',buffer:content});
  await click(p,'home');report.offline.push(k);
 }
 await p.reload();await click(p,'journal');assert.equal(await p.locator('.entry').count(),8);
 await click(p,'teacher');await p.selectOption('#choose','energy');
 await p.setInputFiles('#files',[...tickets,tickets[0],{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"v":1}')}]);
 assert.match(await p.innerText('#notice'),/٨.*١.*١/);
 await click(p,'worksheet');await p.pdf({path:out+'/worksheet.pdf',format:'A4',printBackground:true});
 await click(p,'teacher');await click(p,'calculator');await p.selectOption('#metric','water');
 await small(p);assert.match(await p.innerText('#comparison'),/٢٥٪/);
 await p.fill('[name=n3]','٠');assert.match(await p.innerText('#comparison'),/أكبر من صفر/);
 await p.fill('[name=n3]','٢');assert.match(await p.innerText('#comparison'),/٣٠/);
 const host=await page(1360);
 await host.goto(base+'/');await host.evaluate(()=>document.fonts.ready);
 assert.equal(await host.locator('.guideLink').count(),4);
 assert.equal(await host.locator('.tile').count(),8);
 assert.equal(await host.locator('.tab[aria-current]').innerText(),'الرئيسية');
 await host.screenshot({path:out+'/home.jpg',quality:88,fullPage:true});
 await click(host,'pin:water');assert.match(await host.innerText('h1'),/ريّ الحديقة/);
 await host.goBack();await host.waitForSelector('.guide');
 await click(host,'nextcase:energy');await host.waitForSelector('.taskhead');
 await click(host,'landing');await host.waitForSelector('.guide');
 await host.goto(base+'/dev/district');await click(host,'host');await host.waitForSelector('.roomCode');
 const code=await host.innerText('.roomCode');
 const s=await page(390);
 await s.goto(base+'/');await small(s);await s.screenshot({path:out+'/mobile.jpg',fullPage:true});
 await click(s,'join');await s.fill('#roomCode',code);await s.click('#joinForm button');
 await solve(s,'energy',true);await click(s,'submitRoom');
 await host.waitForFunction(()=>document.querySelector('.counts b')?.innerText==='١');
 await host.screenshot({path:out+'/teacher.jpg'});
 await click(host,'endRoom');await host.waitForSelector('dialog',{state:'hidden'});
 await s.pdf({path:out+'/result.pdf',format:'A4',printBackground:true});
 assert.deepEqual(errs,[]);report.live=true;
 console.log(report);await writeFile(out+'/checks.json',JSON.stringify(report,null,2));
}finally{await b.close()}
