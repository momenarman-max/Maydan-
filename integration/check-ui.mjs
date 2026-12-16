import assert from 'node:assert/strict';
import {copyFile, readFile, unlink, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [base = 'http://127.0.0.1:4173', output] = process.argv.slice(2);
const cases = [
  ['energy','SCN-energy-learning','R15','badSpan',['20','20',['20','25']]],
  ['waste','SCN-waste-learning','R24','badMaterial',['15','37.5','25']],
  ['transportation','SCN-city-learning','R04','badTime',['2','4','6']],
  ['healthcare','SCN-city-learning','R10','badUnit',['3','6','9']],
  ['water','SCN-city-learning','R19','badUnit',['8000','16000','24000']],
  ['emergency','SCN-city-learning','R23','badApproval',['APR-DEMO-01','APR-DEMO-01','reject']],
  ['agriculture','SCN-city-learning','R25','badUnit',['30000','60000','90000']],
  ['agriculture','SCN-harvest-market','R25','badSource',['30000','60000','90000']]
];

async function answer(activity, value) {
  const form = activity.locator('form');
  if (await form.locator('select').count()) await form.locator('select').selectOption(value);
  else {
    for (const [i, text] of [value].flat().entries()) await form.locator('input').nth(i).fill(text);
  }
  await form.locator('button').click();
}
async function download(page,button) {
  const pending = page.waitForEvent('download');
  await button.click();
  const file = await pending;
  assert.equal(await file.failure(),null);
  return file.path();
}
async function openDetails(summary) {
  if (await summary.evaluate(node => !node.parentElement.open)) await summary.click();
}
async function trace(page,lab) {
  await openDetails(lab.locator('#partnerTraceTitle'));
  const path = await download(page,lab.locator('#partnerTraceSave'));
  return JSON.parse(await readFile(path,'utf8'));
}

const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE || undefined});
const report = {base,started_at:new Date().toISOString(),browser:browser.version(),viewport_width:Number(process.argv[4]||390),cases:[]};
try {
  for (const [sector,scenario,route,diagnostic,answers] of cases) {
    const ctx = await browser.newContext({viewport:{width:Number(process.argv[4]||390),height:844}});
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    const row = {sector,scenario,route};
    report.cases.push(row);
    try {
      const school={energy:'ppu',waste:'smart',transportation:'26111066',healthcare:'qou',water:'26111016',emergency:'qou',agriculture:'hu'}[sector];
      assert.equal((await page.goto(base)).status(),200);
      await page.locator('.route-primary').first().click();
      assert.equal(new URL(page.url()).hash,'#institutions');
      await page.locator('#institutionChoice').selectOption(school);
      await page.locator('#institutionActivity').waitFor();
      // Chromium omits innerText inside a collapsed details panel.
      await openDetails(page.locator('#institutionAgents summary'));
      const source=page.locator('#institutionSource');
      const alternatives=await page.locator('#institutionCase option').count();
      assert.equal(await page.locator('#institutionCase').isVisible(),alternatives>1);
      const match=async()=>{const text=await source.textContent();return text.includes(scenario)&&text.includes(route)};
      if(!await match())await page.locator('#institutionCase').selectOption('1');
      await page.waitForFunction(([scenario,route])=>{
        const text=document.querySelector('#institutionSource')?.textContent||'';
        return text.includes(scenario)&&text.includes(route);
      },[scenario,route]);
      const url=new URL(page.url());
      await openDetails(page.locator('#institutionAgents summary'));
      assert.equal(await page.locator('#institutionTrace li').count(),5);
      await page.locator('#institutionRun').click();
      const lab=page.frameLocator('#labFrame'),activity=lab.locator('#activity');
      await activity.locator('form').waitFor();
      const agents=lab.locator('#agents details');
      const states=()=>agents.evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.agent,n.dataset.state])));
      assert.ok((await lab.locator('#lessonReadingsSummary').innerText()).includes('·'));
      const start=await states();
      for(const id of ['ED1','ED2','ED3'])assert.equal(start[id],'done',id);
      await answer(activity,sector==='emergency'?'FIX-MAP-01':'-999');
      assert.equal((await states()).ED4,'guiding');
      await answer(activity,answers[0]);
      await answer(activity,answers[1]);
      assert.notEqual((await states()).ED4,'guiding');
      await answer(activity,sector==='emergency'?'allow':sector==='energy'?['20','20']:'-999');
      assert.equal((await states()).ED5,'review');
      assert.notEqual((await states()).ED4,'guiding');
      await answer(activity,answers[2]);
      await activity.locator('button').filter({hasText:'ED5'}).waitFor();
      const finish=await states();
      assert.deepEqual(Object.values(finish),Array(5).fill('done'));
      const expectedCase=scenario==='SCN-harvest-market'?'market':sector;
      assert.equal(await activity.locator('.council-link').getAttribute('href'),'council.html?case='+expectedCase);
      assert.equal(await page.locator('.actions a[href^="council.html"]').getAttribute('href'),'council.html?case='+expectedCase);
      assert.equal(await page.locator('.actions a[href^="review.html"]').getAttribute('href'),'review.html?case='+expectedCase);
      row.institution=school;row.agent_states={initial:start,after_incorrect_first:'ED4 guiding',independent:'no guidance',completed:finish};
      const completed=await trace(page,lab);
      if(sector==='energy'){
        assert.equal(completed.return_message.event_type,'education.facility.context');
        assert.equal(completed.return_message.target_module,'energy');
        assert.equal(completed.return_message.payload.source_ref,'FIX-LEARN-01');
      }else assert.ok(!completed.return_message);
      row.sector_return=completed.return_status;
      row.independent_retry='incorrect independent answer recorded for review, corrected without a hint';
      row.agent_outputs=await agents.evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.agent,n.querySelectorAll('dd')[2]?.textContent])));
      assert.ok(Object.values(row.agent_outputs).every(Boolean));
      await page.locator('#caseBack').click();
      await page.waitForFunction(()=>document.activeElement?.id==='institutionRun');
      assert.equal(await page.locator('#scenarioIndex a').count(),8);
      await page.locator('#evidenceToggle').click();
      await page.locator('#evidenceBody[data-state="loaded"]').waitFor();
      assert.ok((await page.locator('.evidence-facts').innerText()).includes('.json'));
      if(sector==='energy'){
        assert.equal(await page.locator('.receipt-path li').count(),3);
        const report = await page.request.get(new URL('/integration/RESULTS-ar.pdf',base).href);
        assert.equal(report.status(),200);
        const bytes=await report.body();
        if(new URL(base).hostname==='127.0.0.1'){
          assert.deepEqual(bytes,await readFile(new URL('./RESULTS-ar.pdf',import.meta.url)));
        }else{
          // Published builds can lag behind this checkout. Verify the deployed PDF independently.
          assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
          assert.ok(bytes.subarray(-64).includes('%%EOF'));
          const digest=(await import('node:crypto')).createHash('sha256').update(bytes).digest('hex');
          if(digest!=='1739f31981a804c65249fba71bd0808f7f8180a01f37f9349fd9eedd0f87f84c')
            assert.deepEqual(bytes,await readFile(new URL('./RESULTS-ar.pdf',import.meta.url)));
          row.report_sha256=digest;
        }
      }
      const full=new URL(await page.locator('#fullLab').getAttribute('href'),url);
      assert.equal(full.searchParams.get('scenario'),scenario);
      const standalone=await ctx.newPage();
      await standalone.goto(full.href);
      assert.equal(await standalone.locator('#scenarioChoice').inputValue(),scenario);
      assert.equal(await standalone.locator('html').getAttribute('lang'),'ar');
      await standalone.close();
      // Each locale gets a clean session and the same numeric answers.
      row.completed_languages=['ar'];
      for(const language of ['en','uk']){
        const translated=await browser.newPage({viewport:{width:report.viewport_width,height:844}});
        translated.setDefaultTimeout(6000);
        try{
          await translated.goto(full.href);
          await translated.selectOption('#lang',language);
          assert.equal(await translated.locator('html').getAttribute('lang'),language);
          assert.equal(await translated.locator('#scenarioChoice').inputValue(),scenario);
          const exercise=translated.locator('#activity');
          for(const value of answers)await answer(exercise,value);
          await exercise.locator('button').filter({hasText:'ED5'}).waitFor();
          const copy=await trace(translated,translated);
          assert.equal(copy.relationship_id,route);
          assert.deepEqual(copy.readings.map(p=>p.message_id),completed.readings.map(p=>p.message_id));
          row.completed_languages.push(language);
        }finally{await translated.close()}
      }
      row.case_evidence_and_navigation='passed';
      await openDetails(page.locator('#exchangeTitle'));
      await page.locator('#reject').click();
      await lab.locator('#notice[data-hold="true"]').waitFor();
      assert.equal(await activity.isVisible(),false);
      const rejected = await trace(page,lab);
      assert.equal(rejected.diagnostic,diagnostic);
      assert.equal(rejected.status,'rejected');
      row.rejection = diagnostic;
      await lab.locator('#diagnosis button').click();
      // Restoring the reference dataset also restores its completed assessment.
      await activity.locator('button').filter({hasText:'ED5'}).waitFor();
      row.recovered = true;

      // Import the checked-in exchange file through the same control used in class.
      const file = scenario==='SCN-harvest-market'?'agriculture.harvest-market.json':rejected.readings[0].event_type+'.json';
      await page.locator('#files').click();
      await lab.locator('#incoming').setInputFiles(fileURLToPath(new URL('./fixtures/'+file,import.meta.url)));
      await lab.locator('#partnerTraceBody strong').filter({hasText:'ملف مرفوع'}).first().waitFor();
      if(sector==='energy') {
        await activity.locator('form').waitFor();
        row.new_file_after_completed_demo='started at first question';
      }
      await answer(activity,sector==='emergency'?'FIX-MAP-01':'-999');
      for (const value of answers) await answer(activity,value);
      await activity.locator('button').filter({hasText:'ED5'}).waitFor();
      const accepted = await trace(page,lab);
      assert.equal(accepted.status,'accepted');
      assert.equal(accepted.relationship_id,route);
      assert.ok(accepted.readings.every(p=>p.scenario_id===scenario&&p.origin==='file'));
      assert.equal(accepted.partner_acknowledgement,null);
      if(sector==='energy')assert.equal(accepted.return_message.correlation_id,accepted.readings[0].correlation_id);
      row.imported = file;
      row.answers = answers;
      row.return_status = accepted.return_status;
      row.independent_check = 'passed after a deliberately incorrect first-stage answer';
      await page.locator('#journey').click();
      assert.deepEqual(await lab.locator('#agents details').evaluateAll(nodes=>nodes.map(n=>n.dataset.agent)),['ED1','ED2','ED3','ED4','ED5']);
      assert.equal(await lab.locator('#agents [data-agent="ED5"]').getAttribute('data-state'),'done');
      row.agents = 5;
      {
        const saved = await download(page,lab.locator('#offline'));
        const local = await ctx.newPage();
        await ctx.setOffline(true);
        const offlinePath = saved+'.html';
        await copyFile(saved,offlinePath);
        try {
          await local.goto(pathToFileURL(offlinePath).href);
          assert.equal(await local.locator('#scenarioChoice').inputValue(),scenario);
          await local.locator('#activity form').waitFor();
          for (const v of answers) await answer(local.locator('#activity'),v);
          await local.locator('#activity button').filter({hasText:'ED5'}).waitFor();
          row.offline = 'downloaded and solved without network';
        } finally {
          await local.close();
          await unlink(offlinePath);
        }
      }
      assert.deepEqual(errors,[]);
      row.status = 'passed';
    } catch (error) {
      row.status = 'failed';
      row.error = error.stack;
      process.exitCode = 1;
    } finally {
      console.log(sector,scenario,row.status,row.error||'');
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  report.finished_at = new Date().toISOString();
  if(output) await writeFile(resolve(output),JSON.stringify(report,null,2)+'\n');
}
