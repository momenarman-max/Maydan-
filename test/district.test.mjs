import test from 'node:test';
import assert from 'node:assert/strict';
import {order,inputs,lessons,solved,summary,validTicket,simulate} from '../district/model.js';
import {rates} from '../district/measure.js';
test('Field calculator handles Arabic numbers, different durations, and a zero baseline',()=>{
 const m=rates('water',['٨','١','١٢','٢','٥']);
 assert.equal(m.projected,30);assert.equal(m.reference,40);assert.equal(m.delta,-25);
 assert.equal(rates('energy',[0,1,5,2,1]).delta,null);
 assert.equal(rates('water',[1,0,1,1,5]),null);
 assert.equal(rates('waste',[1,1.5,1,2,5]),null);
});
test('Every task has a single reachable target, separate from its starting point',()=>{
 assert.equal(order.length,8);
 for(const key of order){
  const [,a,b,step,initial]=inputs[key],outcomes=[];
  for(let x=a;x<=b;x+=step)if(solved(key,x,true))outcomes.push(x);
  assert.equal(outcomes.length,1,key);assert.notEqual(initial,outcomes[0],key);
  const c=lessons[key];
  assert.ok(c.choices[c.best]&&c.check&&c.options[c.correct]&&c.why);
  const t={v:1,id:'ab12cd345678',time:Date.now(),key,x:outcomes[0],first:c.correct,last:1-c.best,tries:2};
  assert.ok(validTicket(t));assert.ok(!validTicket({...t,x:initial}));
  assert.deepEqual(summary([t],key),{first:1,last:0,total:1,repeat:1,next:c.tip});
 }
});
test('Both time windows are enforced and a sunny rehearsal cannot pass the cloudy task',()=>{
 assert.deepEqual(simulate('energy',2,true).bars.map(r=>r.value),[170,100]);
 assert.deepEqual(simulate('energy',0,true).bars.map(r=>r.value),[110,160]);
 assert.deepEqual(simulate('energy',1,true).bars.map(r=>r.value),[140,130]);
 assert.ok(simulate('energy',2,false).success);assert.ok(!solved('energy',2,false));
 assert.throws(()=>simulate('water',0));assert.throws(()=>simulate('transportation',.1));
});
test('Live group permissions, duplicate retries, different teachers and closure',async()=>{
 const {readFileSync,mkdtempSync,rmSync}=await import('node:fs');
 const {join}=await import('node:path'),{tmpdir}=await import('node:os');
 const {localBucket}=await import('../dev.mjs');
 const dir=mkdtempSync(join(tmpdir(),'district-test-')),bucket=localBucket(dir);
 try{
  const {runInNewContext}=await import('node:vm');
  const handler=runInNewContext(readFileSync('district/room-server.js','utf8')+';districtRoom',{crypto,json:(data,status=200)=>({data,status}),teacherRole:async r=>r.headers.get('teacher')?{id:r.headers.get('teacher')}:null,digestKey:x=>x,takeQuota:async()=>0});
  const url=new URL('https://example.invalid/api/district-room');
  const post=(body,user='')=>handler(new Request(url,{method:'POST',headers:{origin:url.origin,teacher:user},body:JSON.stringify(body)}),url,bucket);
  assert.equal((await post({action:'open',key:'water'})).status,403);
  const {data:{code}}=await post({action:'open',key:'water'},'a');
  const row={action:'share',id:'a12345678abc',code,key:'water',first:true,last:false,repeat:true};
  assert.equal((await post({...row,name:'unexpected'})).status,400);
  assert.equal((await post({...row,key:'energy'})).status,400);
  await Promise.all([post(row),post(row),post({...row,id:'f12345678abc'})]);
  assert.equal((await post({action:'read',code})).status,403);
  assert.equal((await post({action:'read',code},'b')).status,403);
  const {data}=await post({action:'read',code},'a');
  assert.equal(data.total,2);assert.equal(data.first,2);assert.equal(data.last,0);assert.ok(!data.seen);
  assert.equal((await post({action:'end',code},'a')).status,200);
  assert.equal((await post(row)).status,404);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
