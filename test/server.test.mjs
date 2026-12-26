import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {localBucket} from '../dev.mjs';
import {sqliteBucket} from '../server/sqlite-bucket.mjs';
import {fixtureEvents,mockHub} from '../integration/mock-hub.mjs';
execFileSync(process.execPath,['build.mjs'],{env:{...process.env,TEACHER_OWNER_EMAIL:'owner@example.test'}});
const worker=(await import('../dist/server/index.js')).default;

test('Vercel publishes the built site and its media without publishing the Worker or hosting config',async()=>{
  const {outputDirectory:dir,routes}=JSON.parse(readFileSync('vercel.json','utf8'));
  assert.ok(existsSync(dir),'Missing Vercel output directory: '+dir);
  for(const path of ['/','/health','/api/transport-example','/api/education/hub/sync']){
    assert.equal(routes.find(r=>new RegExp(r.src).test(path))?.dest,'/api/maydan',path);
  }
  for(const path of ['server/index.js','.openai/hosting.json','.env','build.mjs','offline/start.html']){
    assert.ok(!existsSync(join(dir,path)),path);
  }
  for(const path of ['district.html','index.html','council.html','education-v8.html','review.html','sectors.html','energy-task.html','water-field.html']){
    const html=readFileSync(join(dir,path),'utf8');
    assert.equal(html,await (await worker.fetch(new Request('https://maydan.test/'+path),{})).text());
    for(const [,asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)){
      assert.ok(existsSync(join(dir,asset)),asset);
    }
  }
  for(const path of ['district/school.jpg','activity-images/energy.jpg','integration/RESULTS-ar.pdf','experiment-report/en/experiments.pdf']){
    assert.deepEqual(readFileSync(join(dir,path)),readFileSync(path));
  }
});

test('Vercel preserves the district home, classroom links and public API with no external configuration',async()=>{
  const {default:app}=await import('../api/maydan.js');
  const request=(path,options)=>app.fetch(new Request('https://maydan.test'+path,options));
  assert.match(await (await request('/')).text(),/\/assets\/district\./);
  assert.match(await (await request('/?room=ABC1234')).text(),/\/assets\/classroom\./);
  assert.equal((await (await request('/api/transport-example')).json()).data_mode,'demo');
  assert.equal((await request('/api/class',{headers:{'oai-authenticated-user-id':'fake','oai-authenticated-user-email':'owner@example.test'}})).status,401);
  assert.equal((await request('/dev/teacher')).status,404);
  const login=await request('/signin-with-chatgpt?return_to=%2Fdistrict.html%23teacher');
  assert.equal(login.status,401);
  assert.match(await login.text(),/https:\/\/madinati-city-learning-lab\.wael2yasser3\.chatgpt\.site\/signin-with-chatgpt\?return_to=%2Fdistrict.html%23teacher/);
  const fallback=await request('/signin-with-chatgpt?return_to=https://example.test/unknown');
  assert.doesNotMatch(await fallback.text(),/example\.test/);
  if(!process.env.POSTGRES_URL&&!process.env.DATABASE_URL){
    const attempt=await request('/api/attempt',{method:'POST',
      headers:{origin:'https://maydan.test','X-Learner-Key':crypto.randomUUID()},
      body:JSON.stringify({name:'Test',activity:'energy',rows:[]})});
    assert.equal(attempt.status,503);
    assert.equal((await attempt.json()).error,'STORAGE_NOT_CONFIGURED');
  }
});

const gatewaySecret=crypto.randomUUID();
const gateway={'x-eduverse-gateway-key':gatewaySecret};
const base='http://127.0.0.1:4173',owner={...gateway,'oai-authenticated-user-id':'t1','oai-authenticated-user-email':'owner@example.test'},guest={...gateway,'oai-authenticated-user-id':'t2','oai-authenticated-user-email':'t2@example.test'};
test('the built Worker resumes its Hub cursor and deduplicates persisted readings after reopening SQLite',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'maydan-sync-')),file=join(dir,'team.sqlite');
  const key=crypto.randomUUID(),items=fixtureEvents(),hub=mockHub(key,items);
  await new Promise(ok=>hub.server.listen(0,'127.0.0.1',ok));
  const env={TEACHER_GATEWAY_SECRET:gatewaySecret,BUCKET:sqliteBucket(file),HUB_API_KEY:key,
    HUB_URL:'http://127.0.0.1:'+hub.server.address().port,EDUCATION_TEST_CLOCK:'2026-12-05T10:42:00+02:00'};
  t.after(()=>{hub.server.close();env.BUCKET.close();rmSync(dir,{recursive:true,force:true})});
  const sync=async()=>{
    const response=await worker.fetch(new Request(base+'/api/education/hub/sync',{
      method:'POST',headers:{origin:base,...owner,'Content-Type':'application/json'},body:'{}'}),env);
    assert.equal(response.status,200);
    return response.json();
  };
  assert.equal((await sync()).received,10);
  env.BUCKET.close();
  env.BUCKET=sqliteBucket(file);
  items.push(items[0],{...items[0],message_id:crypto.randomUUID()});
  const batch=await sync();
  assert.equal(batch.received,1);
  assert.equal(batch.duplicates,1);
  assert.equal(batch.items.length,11);
  assert.equal([...hub.events.values()].filter(e=>e.payload.action==='validated_dataset').length,11);
});
test('a configured V3 server disables direct partner writes and key issuance',async()=>{
  const env={HUB_URL:'https://hub.test',TEACHER_GATEWAY_SECRET:gatewaySecret};
  for(const [path,method] of [['/api/transport/key','POST'],['/api/sector-inbox?key=1','POST'],['/api/transport','PUT'],['/api/sector-inbox','PUT']]){
    const req=new Request(base+path,{method,headers:{origin:base,...owner}});
    const result=await worker.fetch(req,env);
    assert.equal(result.status,403);
    assert.equal((await result.json()).error.code,'HUB_REQUIRED');
  }
});
test('API responses, room isolation and write limits',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'eduverse-test-'));t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const env={BUCKET:localBucket(dir),TEACHER_GATEWAY_SECRET:gatewaySecret};
  const req=(url,method='GET',headers={},body)=>worker.fetch(new Request(base+url,{method,headers:{origin:base,...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
  for(const proof of [undefined,'incorrect']) {
    const identityHeaders={...owner};
    delete identityHeaders['x-eduverse-gateway-key'];
    if(proof)identityHeaders['x-eduverse-gateway-key']=proof;
    assert.equal((await req('/api/teachers','GET',identityHeaders)).status,403);
  }
  const list=()=>req('/api/sessions?action=list','GET',guest);
  assert.equal((await list()).status,403);
  assert.equal((await req('/api/teachers','POST',owner,{action:'grant',email:guest['oai-authenticated-user-email']})).status,200);
  const create=async who=>(await (await req('/api/sessions?action=create','POST',who,{lesson:'energy',place:'school'})).json()).code;
  const one=await create(owner),two=await create(guest);
  assert.ok(one&&two&&one!==two);assert.deepEqual((await (await list()).json()).map(r=>r.code),[two]);
  assert.equal((await req('/api/sessions?action=review&code='+one,'GET',guest)).status,403);
  assert.equal((await req('/api/class?key=class/'+('a'.repeat(64))+'/shelter','PATCH',owner,'{')).status,400);
  assert.equal((await req('/api/teachers','POST',owner,{action:'revoke',email:guest['oai-authenticated-user-email']})).status,200);assert.equal((await list()).status,403);
  const page=await req('/');assert.match(page.headers.get('content-security-policy'),/frame-ancestors/);assert.equal(page.headers.get('x-content-type-options'),'nosniff');
  const answer={name:'اختبار',activity:'energy',rows:[]},learner={'X-Learner-Key':crypto.randomUUID(),'cf-connecting-ip':'local-test'};
  for(let n=0;n<80;n++)assert.equal((await req('/api/attempt','POST',learner,answer)).status,200);
  const address='shared-school',bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(address)),ipHash=Buffer.from(bytes).toString('hex');
  await env.BUCKET.put('limits/ip/'+ipHash,JSON.stringify({count:299,until:Date.now()+60000}));
  for(const status of [200,429])assert.equal((await req('/api/attempt','POST',{'X-Learner-Key':crypto.randomUUID(),'cf-connecting-ip':address},answer)).status,status);
  const limit=await req('/api/attempt','POST',learner,answer);assert.equal(limit.status,429);assert.ok(Number(limit.headers.get('retry-after'))>0);
});

test('runtime owner and the managed Sites origin are deployment-specific',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'eduverse-ingress-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const env={BUCKET:localBucket(dir),EDUVERSE_SITES_ORIGIN:'https://example.chatgpt.site',TEACHER_OWNER_EMAIL:'runtime@example.test'};
  const access=(origin,email,config)=>worker.fetch(new Request(origin+'/api/teachers',{
    headers:{'oai-authenticated-user-id':'fixture-teacher','oai-authenticated-user-email':email}
  }),config);
  assert.equal((await access(env.EDUVERSE_SITES_ORIGIN,env.TEACHER_OWNER_EMAIL,env)).status,200);
  assert.equal((await access(env.EDUVERSE_SITES_ORIGIN,'owner@example.test',env)).status,403);
  assert.equal((await access(base,env.TEACHER_OWNER_EMAIL,env)).status,403);
  assert.equal((await access(env.EDUVERSE_SITES_ORIGIN,env.TEACHER_OWNER_EMAIL,{BUCKET:env.BUCKET})).status,403);
});

test('a scheduled water task retains its exact readings through correction and a second check',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'eduverse-recall-'));t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const env={BUCKET:localBucket(dir),TEACHER_GATEWAY_SECRET:gatewaySecret},token=crypto.randomUUID(),student=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
  await env.BUCKET.put('class/'+student+'/water','{}');
  const teacherQuery='?class&activity=water&student='+student,studentQuery='?activity=water';
  async function call(query,method,body){
    const response=await worker.fetch(new Request(base+'/api/recall'+query,{method,headers:{origin:base,...(query.includes('class')?owner:{'X-Learner-Key':token})},body:body===undefined?undefined:JSON.stringify(body)}),env);
    assert.equal(response.status,200);return response.json();
  }
  const key='recall/'+student+'/water';
  async function makeDue(stage){
    const record=await (await env.BUCKET.get(key)).json();
    (stage==='initial'?record:record[stage]).due=Date.now()-1;
    await env.BUCKET.put(key,JSON.stringify(record));
  }
  const first=await call(teacherQuery,'POST');
  assert.deepEqual((await call(teacherQuery,'POST')).readings,first.readings);
  assert.deepEqual(await call('','GET'),[]);
  await makeDue('initial');
  const [issued]=await call('','GET');
  assert.equal(issued.prompt,(await call(teacherQuery,'GET')).prompt);
  assert.equal(issued.values,undefined);
  assert.equal((await call(studentQuery,'POST',{values:[0,0],choice:0,reason:'test'})).status,'review');
  for(const stage of ['repair','recheck']){
    await call(teacherQuery+'&'+stage,'POST');
    if(stage==='recheck')await makeDue(stage);
    const record=await call(teacherQuery,'GET'),rows=record.readings[stage];
    assert.notDeepEqual(rows,record.readings.initial);
    const question=(await call('','GET')).find(q=>q[stage]);
    assert.equal(question.prompt,record.stagePrompts[stage==='repair'?0:1]);
    const values=rows.map(([litres,percent])=>litres*percent/100);
    assert.equal((await call(studentQuery+'&'+stage,'POST',{values,choice:values.indexOf(Math.max(...values)),reason:'test'})).status,'retained');
  }
});
test('Synthetic teacher portfolio: isolated access, retry, concurrent edits and restore',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'progress-lab-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const env={BUCKET:localBucket(dir),TEACHER_GATEWAY_SECRET:gatewaySecret};
 const request=(code,body,who=owner)=>worker.fetch(new Request(base+'/api/training?code='+code,{method:body?'POST':'GET',headers:{origin:base,...who},body:body&&JSON.stringify(body)}),env);
 assert.equal((await request('D100',null,{})).status,403);
 assert.equal((await request('D100',null,guest)).status,403);
 assert.equal((await request('realname')).status,400);
 const r={subject:'science',date:'2026-11-08',grade:55,present:3,bus:'overlap',check:'pending',action:null,due:null};
 const save={mode:'append',rows:[r],version:null};
 for(const invalid of [{...r,present:5},{...r,date:'2026-02-30'},{...r,grade:null},{...r,name:'extra'}])assert.equal((await request('D100',{...save,rows:[invalid]})).status,400);
 const one=await(await request('D100',save)).json();
 assert.deepEqual(await(await request('D100',save)).json(),one);
 const decide=action=>({mode:'decide',rows:[{...r,action,due:'2026-11-15'}],version:one.version});
 const results=await Promise.all(['individual','lab'].map(a=>request('D100',decide(a))));
 assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
 const now=await(await request('D100')).json();
 await worker.fetch(new Request(base+'/api/teachers',{method:'POST',headers:{origin:base,...owner},body:JSON.stringify({action:'grant',email:guest['oai-authenticated-user-email']})}),env);
 assert.deepEqual((await(await request('D100',null,guest)).json()).rows,[]);
 const restore={mode:'restore',rows:now.rows,version:null};
 assert.deepEqual((await(await request('D101',restore)).json()).rows,now.rows);
 assert.equal((await request('D101',{...restore,rows:[r]})).status,409);
});
