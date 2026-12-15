import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {localBucket} from '../dev.mjs';

function studyHarness(t){
  const dir=mkdtempSync(join(tmpdir(),'water-study-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const env={BUCKET:localBucket(dir),TEACHER_GATEWAY_SECRET:crypto.randomUUID()};
  let now=Date.UTC(2026,10,1);
  const context=vm.createContext({crypto,TextEncoder,Headers,Request,URL,Date:{now:()=>now},
    json:(data,status=200)=>Response.json(data,{status}),teacherOwnerEmail:'study@example.test',
    waterHintDashboard:async()=>[],waterHintPurge:async()=>{},waterHintForAttempt:async()=>null});
  for(const name of ['frontend/scripts/reading-rules.js','server/server-access.js','frontend/scripts/water-study-rules.js','server/water-study-server.js'])
    vm.runInContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),context);
  const origin='http://localhost',owner={'x-eduverse-gateway-key':env.TEACHER_GATEWAY_SECRET,'oai-authenticated-user-email':'study@example.test','oai-authenticated-user-id':'teacher-a'};
  async function api(action,headers={},body,id){
    const method=action==='delete'?'DELETE':body?'POST':'GET';
    const url=new URL('/api/water-study',origin);url.searchParams.set('action',action);
    if(id)url.searchParams.set('id',id);
    const request=new Request(url,{method,headers:{origin,...headers},body:body?JSON.stringify(body):undefined});
    return context.waterStudyRequest(await context.gatewayRequest(request,env),url,env);
  }
  return {api,env,owner,context,advance:ms=>{now+=ms}};
}
const day=86400000;
test('a full class gets different readings per pupil at each stage',async t=>{
  const {api,env,owner}=studyHarness(t);
  const school=await (await api('create',owner,{consent:true,platform:30,usual:30})).json();
  const {people}=await (await env.BUCKET.get('water-pilot/v1/'+school.id)).json();
  const signature=rows=>JSON.stringify([...rows].sort((a,b)=>a[0]-b[0]));
  for(const stage of ['pre','practice','post'])
    assert.equal(new Set(people.map(p=>signature(p.questions[stage]))).size,60);
});
function correct(view){
  const values=view.rows.map(([litres,rate])=>litres*rate/100);
  return {stage:view.stage,values,choice:values.indexOf(Math.max(...values)),reason:'قارنت عدد اللترات.'};
}
function rateError(view){
  const values=view.rows.map(r=>r[1]);
  return {stage:view.stage,values,choice:values.indexOf(Math.max(...values)),reason:'اخترت النسبة الأعلى.'};
}

test('school consent, teacher isolation, issued secrets and actual removal',async t=>{
  const {api,owner,env,context,advance}=studyHarness(t);
  assert.equal((await api('create',owner,{platform:1,usual:1})).status,400);
  assert.equal((await api('list')).status,403);
  assert.equal((await api('create',{...owner,origin:'http://elsewhere'},{consent:true,platform:1,usual:1})).status,403);
  const school=await (await api('create',owner,{consent:true,platform:1,usual:0})).json();
  const secret=school.codes[0].code,student={'X-Study-Code':secret};
  const saved=await (await env.BUCKET.get('water-pilot/v1/'+school.id)).text();
  assert.ok(!saved.includes(secret));
  assert.equal((await api('mine',{'X-Study-Code':secret.replace(/.$/,secret.endsWith('0')?'1':'0')})).status,403);
  const other={'x-eduverse-gateway-key':env.TEACHER_GATEWAY_SECRET,'oai-authenticated-user-email':'other@example.test','oai-authenticated-user-id':'teacher-b'};
  await env.BUCKET.put('access/teachers/'+await context.digestKey('other@example.test'),JSON.stringify({id:'teacher-b'}));
  assert.deepEqual((await (await api('list',other)).json()).studies,[]);
  assert.equal((await api('review',other,null,school.id)).status,403);
  assert.equal((await api('delete',other,null,school.id)).status,403);
  assert.equal((await api('delete',owner,null,school.id)).status,200);
  assert.equal((await api('mine',student)).status,404);
  const expiring=await (await api('create',owner,{consent:true,platform:1,usual:0})).json();
  advance(30*day);
  assert.equal((await api('mine',{'X-Study-Code':expiring.codes[0].code})).status,404);
  assert.equal(await env.BUCKET.get('water-pilot/v1/'+expiring.id),null);
});

test('comparable forms reverse the percentage shortcut in both groups; outcome uses paired scores only',async t=>{
  const {api,owner,advance}=studyHarness(t);
  const school=await (await api('create',owner,{consent:true,platform:2,usual:1})).json();
  const headers=school.codes.map(c=>({'X-Study-Code':c.code}));
  const mine=async i=>(await api('mine',headers[i])).json();
  const answer=async(i,data)=>(await api('answer',headers[i],data)).json();
  const review=async()=>(await api('review',owner,null,school.id)).json();
  const pre=await Promise.all([mine(0),mine(1),mine(2)]);
  for(const q of pre){
    assert.equal(q.stage,'pre');assert.notEqual(correct(q).choice,rateError(q).choice);
    assert.equal(q.values,undefined);assert.equal(q.hint,undefined);
  }
  advance(45000);
  const [first,second,control]=await Promise.all([answer(0,rateError(pre[0])),answer(1,rateError(pre[1])),answer(2,correct(pre[2]))]);
  assert.equal(control.stage,'waiting');assert.equal(control.rows,undefined);
  assert.equal(first.stage,'practice');assert.notDeepEqual(first.rows,pre[0].rows);
  assert.deepEqual((await answer(0,correct(pre[0]))).rows,first.rows);
  const retry=await answer(0,rateError(first));
  assert.equal(retry.stage,'retry');assert.equal(retry.hintSource,'rule');
  assert.deepEqual(retry.rows,first.rows);assert.ok(retry.hint);
  assert.equal((await answer(0,correct(retry))).stage,'waiting');
  await answer(1,correct(second));
  const before=await review();assert.equal(before.students[0].pre.seconds,45);
  assert.equal(before.students[0].practice.issue,'percent');assert.equal(before.students[0].retry.score,3);
  assert.equal(before.groups.platform.pairedGain,null);
  assert.equal((await api('answer',headers[0],{...correct(first),stage:'post'})).status,409);
  advance(7*day-1);assert.equal((await mine(0)).stage,'waiting');
  advance(1);
  const [postA,postB,postC]=await Promise.all([mine(0),mine(1),mine(2)]);
  for(const [i,q] of [postA,postB,postC].entries()){
    assert.equal(q.stage,'post');assert.equal(q.hint,undefined);assert.notDeepEqual(q.rows,pre[i].rows);
  }
  advance(60000);
  await Promise.all([answer(0,correct(postA)),answer(1,rateError(postB)),answer(2,correct(postC))]);
  const result=await review();assert.equal(result.groups.platform.independent,1);
  assert.equal(result.groups.platform.postSeconds,60);assert.equal(result.groups.platform.pairedGain,1.5);
  assert.equal(result.groups.usual.pairedGain,0);
  assert.equal(result.students[1].post.issue,'percent');assert.equal(result.students[0].post.score,3);
  assert.equal((await mine(0)).stage,'done');
});


test('ten synthetic pupils across a week and class-only field evidence',async t=>{
  const {api,owner,context,advance}=studyHarness(t);
  const study=await (await api('create',owner,{consent:true,platform:6,usual:4})).json();
  const roster=vm.runInContext('waterPilotExample',context);
  function scripted(q,score){
    const a=correct(q);
    if(score===2)return {...a,choice:1-a.choice};
    return score===0?{...rateError(q),choice:1-a.choice}:a;
  }
  const codes=new Map(study.codes.map(s=>[s.label,{'X-Study-Code':s.code}]));
  for(const [label,group,before] of roster){
    const h=codes.get(label);
    const pre=await (await api('mine',h)).json();
    let next=await (await api('answer',h,scripted(pre,before))).json();
    if(group==='platform'){
      next=await (await api('answer',h,scripted(next,0))).json();
      await api('answer',h,correct(next));
    }
  }
  const activity={id:crypto.randomUUID(),loss:12.1,share:33.3};
  assert.equal((await api('field-answer',{},activity)).status,403);
  assert.equal((await api('field-demo',{},activity)).status,200);
  const h=codes.get('P01');
  const sent=await (await api('field-answer',h,activity)).json();
  assert.deepEqual(sent,{saved:true,score:2});
  assert.equal((await (await api('field-answer',h,activity)).json()).duplicate,false);
  assert.equal((await (await api('field-answer',h,{...activity,id:crypto.randomUUID(),loss:0})).json()).duplicate,true);
  advance(7*day);
  for(const [label,,,after] of roster){
    if(after===null)continue;
    const h=codes.get(label),q=await (await api('mine',h)).json();
    assert.equal(q.stage,'post');
    await api('answer',h,scripted(q,after));
  }
  const report=await (await api('review',owner,null,study.id)).json();
  assert.equal(report.groups.platform.paired,5);
  assert.equal(report.groups.usual.paired,3);
  assert.equal(report.groups.platform.pairedGain,1.6);
  assert.equal(report.groups.usual.pairedGain,1);
  assert.equal(report.students.filter(s=>s.field).length,1);
  assert.equal(report.students.find(s=>s.field).field.score,2);
});
