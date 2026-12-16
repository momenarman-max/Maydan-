import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { localBucket } from '../dev.mjs';

const source=readFileSync(new URL('../server/water-hints-server.js',import.meta.url),'utf8');
const env={OPENAI_API_KEY:'test-only'}, study={id:'pilot-local-test',hintPilot:true,expires:Date.now()+1000000};
function pilot(t,provider){
  const dir=mkdtempSync(join(tmpdir(),'water-hint-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const ctx=vm.createContext({crypto,Date,AbortSignal,TextEncoder,Response,fetch:provider,json:(v,s=200)=>Response.json(v,{status:s})});
  vm.runInContext(source,ctx);
  const bucket=localBucket(dir);
  return {ctx,bucket,review:(operation,version,extra={})=>ctx.waterHintReview({operation,issue:'percent',version,...extra},env,study,bucket)};
}
function modelOutput(plan){
  return Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(plan)}]}]});
}
test('water pilot sends only anonymous concepts, gates drafts on review and records stable alternate/rule cohorts',async t=>{
  let calls=0;
  const {ctx,bucket,review}=pilot(t,async(url,request)=>{
    ++calls;assert.equal(url,'https://api.openai.com/v1/responses');
    assert.ok(!request.body.includes('نور')&&!request.body.includes('secret-student')&&!request.body.includes(study.id));
    const body=JSON.parse(request.body);assert.equal(body.store,false);
    assert.equal(body.text.format.strict,true);
    return modelOutput({question:'base',check:'units'});
  });
  assert.equal((await review('generate',undefined,{name:'نور',reason:'secret-student'})).status,200);
  assert.equal((await review('generate')).status,409);
  const [draft]=await ctx.waterHintDashboard(study,bucket);
  assert.equal(draft.status,'draft');
  assert.equal(await ctx.waterHintForAttempt(study,bucket,'percent','P01'),null);
  assert.equal((await review('approve','stale-version')).status,409);
  assert.equal((await review('approve',draft.version)).status,200);
  const deliver=id=>ctx.waterHintForAttempt(study,bucket,'percent',id);
  const hints=await Promise.all(Array.from({length:30},(_,i)=>deliver('P'+i)));
  const index=hints.findIndex(Boolean);assert.ok(index>=0&&hints.some(h=>!h));
  const approved=hints[index];assert.equal(approved.source,'teacher-approved-model');
  assert.equal(approved.hint,draft.hint);assert.deepEqual(await deliver('P'+index),approved);
  assert.equal(await ctx.waterHintForAttempt({...study,hintPilot:false},bucket,'percent','P'+index),null);
  assert.equal((await review('reject',approved.variant)).status,200);
  assert.equal(await deliver('P'+index),null);assert.equal(calls,1);
  await ctx.waterHintPurge(study,bucket);assert.equal((await bucket.list({prefix:'water-pilot-hints/'})).objects.length,0);
});
test('unconfigured, refused, failed and out-of-vocabulary responses remain rules-only',async t=>{
  let reply=modelOutput({question:'the answer is 90 litres',check:'units'});
  const {ctx,bucket,review}=pilot(t,async()=>{if(!reply)throw Error('offline');return reply});
  assert.equal((await ctx.waterHintReview({issue:'percent',operation:'generate'}, {}, study,bucket)).status,503);
  assert.equal((await review('generate')).status,503);
  assert.equal((await review('approve','anything')).status,409);
  reply=Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'refusal',refusal:'refused'}]}]});
  assert.equal((await review('generate')).status,503);
  reply=null;
  assert.equal((await review('generate')).status,503);
  assert.equal((await review('generate',undefined,{issue:'unknown'})).status,400);
  assert.equal((await ctx.waterHintReview({issue:'percent',operation:'generate'},env,{...study,hintPilot:false},bucket)).status,403);
  assert.equal((await ctx.waterHintDashboard(study,bucket))[0].status,'unavailable');
});
