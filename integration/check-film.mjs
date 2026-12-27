import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const [base,out]=process.argv.slice(2);
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch(),size={width:1600,height:900};
try{
 const p=await browser.newPage({viewport:size,recordVideo:{dir:out,size}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/dev/decision');await p.selectOption('#language','en');
 await p.evaluate(async()=>{
  await document.fonts.ready;
  const bar=document.createElement('div');
  bar.id='subtitles';document.body.append(bar);
 });
 await p.addStyleTag({content:`
  .wrap{width:1320px}.hero{padding:17px 28px;margin-top:12px}
  .controls{padding:10px 0}.desk,.agents{padding:18px 25px}
  body{padding-bottom:95px}
  #subtitles{position:fixed;inset:auto 0 0;background:#061f2b;color:#fff;font-weight:520;
   border-top:4px solid #ffbe66;display:flex;align-items:center;justify-content:center;
   height:84px;font-size:26px;z-index:40}
  .focusVideo{outline:4px solid #f4aa41!important;outline-offset:5px;border-radius:6px}
  #roster .focusVideo{padding-bottom:0;margin-bottom:12px}
 `});
 const markers=[];
 async function hold(selector,text,ms=4200){
  await p.evaluate(({selector,text})=>{
   document.querySelector('#subtitles').textContent=text;
   document.querySelector('.focusVideo')?.classList.remove('focusVideo');
   if(selector)document.querySelector(selector).classList.add('focusVideo');
  },{selector,text});
  markers.push(text);
  await p.waitForTimeout(ms);
 }
 await hold(null,'Two classes need computer labs. Can the school stay below 150 kWh in each hour?',4600);
 await p.selectOption('#example','missing');
 await hold('#problem','ED1 rejects a reading with no source. The other agents wait.',3800);
 await p.click('#sync');await p.locator('#sync:enabled').waitFor();
 assert.match(await p.innerText('#receipt'),/3 of 8/);
 await hold('[data-agent="ED1"]','A local Hub supplies two simulated meter readings, 100 and 120 kWh.');
 await hold('#chart','With cloud cover, opening both labs now puts the first hour 20 kWh over the limit.');
 await p.click('#plans [value="1"]');
 await hold('#chart','One lab each hour brings the peak down from 170 to 140 kWh. Total draw stays at 270.');
 await p.click('#sun');await p.click('#plans [value="2"]');
 await hold('#chart','With more sunlight, both classes can start now. The peak is 130 kWh.');
 await p.click('#cloud');await p.click('#plans [value="1"]');
 await p.evaluate(()=>document.querySelector('.grid').scrollIntoView({block:'start',behavior:'smooth'}));
 await hold('#prompt','ED2 selects percentage change. ED3 asks about the original meter readings.',3600);
 async function answer(v){
  await p.locator('#answer').pressSequentially(v,{delay:180});await p.waitForTimeout(450);await p.click('#submit');
  await p.locator('#download:enabled').waitFor();
 }
 await answer('16.67');
 await hold('[data-agent="ED4"]','ED4 spots a likely mistake. Dividing by 120 instead of 100 gives 16.67%.',4700);
 await answer('20');
 await hold('[data-agent="ED5"]','ED5 gives a coached answer less weight. ED2 asks for a new problem.');
 await answer('40');
 await hold('#progress','One correct answer without help. Can the learner also handle a decrease?',3400);
 await answer('-10');await p.click('#history summary');
 await p.evaluate(()=>document.querySelector('.agents').scrollIntoView({block:'start',behavior:'smooth'}));
 await hold('#progress','Two independent answers and an estimate above 90% complete the round.',4000);
 await p.click('#events summary');
 await p.evaluate(()=>document.querySelector('#delivery').scrollIntoView({block:'start',behavior:'smooth'}));
 assert.match(await p.innerText('#receipt'),/8 of 8/);
 await hold('#receipt','All eight handoffs match. The simulated energy partner confirms the timetable.',4200);
 await p.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'}));
 await hold('footer','Answers stay in the classroom. Joint testing with the city teams is still pending.',4400);
 assert.deepEqual(errors,[]);
 const video=p.video();await p.close();
 await video.saveAs(out+'/demo.webm');
 await writeFile(out+'/captions.json',JSON.stringify(markers,null,2));
}finally{await browser.close()}
