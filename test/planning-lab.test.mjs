import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const rules=vm.createContext({});
for(const file of ['frontend/scripts/hebron-rules.js','frontend/scripts/lab-rules.js','server/storage-pages.js']){
  vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),rules);
}

test('Hebron validates inputs and resolves competing alerts and timetable conflicts',()=>{
  const base={place:'school',alerts:[],slot:9};
  assert.ok(rules.validHebronInputs(base));
  for(const invalid of [{slot:8},{access:8},{alerts:['water','water']},{alerts:['unknown']},{format:'unknown'},{room:'yes'}]){
    assert.equal(rules.validHebronInputs({...base,...invalid}),false);
  }
  for(const [changes,mode,reason,hour,conflict] of [
    [{},'onsite','regular',9,0],
    [{alerts:['energy','emergency'],connected:true},'hold','warning',null,0],
    [{alerts:['transport'],format:'lab'},'reschedule','equipment',null,0],
    [{alerts:['energy'],connected:true,slot:10},'remote','facility',11,10],
    [{alerts:['health']},'offline','gathering',null,0],
    [{alerts:['transport'],access:12},'delay','arrival',13,12],
    [{alerts:['water'],room:true},'onsite','alternative',9,0]
  ]){
    const result=rules.hebronDecision({...base,...changes});
    assert.deepEqual([result.mode,result.reason,result.hour,result.conflict],[mode,reason,hour,conflict]);
  }
});

test('road lab distinguishes clock time, duration, marker errors and delayed eligibility',()=>{
  const answer=(text,start=525)=>rules.roadResult('first',{start,end:550,answer:text});
  for(const n of ['٢٥','۲۵','25'])assert.equal(answer(n).correct,true);
  assert.equal(answer('٩：١٠').issue,'closing-clock');
  assert.equal(answer('25',524).issue,'markers');
  assert.equal(answer('20').issue,'duration');
  for(const n of ['24:01','9:60','abc'])assert.equal(answer(n),null);
  const lab={first:{correct:false},independent:{time:100}};
  assert.equal(rules.roadStageAllowed('corrected',lab,100),true);
  assert.equal(rules.roadStageAllowed('independent',lab,100),false);
  const due=100+48*60*60*1000;
  assert.equal(rules.roadStageAllowed('delayed',lab,due-1),false);
  assert.equal(rules.roadStageAllowed('delayed',lab,due),true);
});

test('storage listing follows cursors and preserves metadata options',async()=>{
  const calls=[],bucket={list:async options=>{
    calls.push(options);
    return options.cursor?{objects:['last'],truncated:false}:{objects:['first'],truncated:true,cursor:'next'};
  }};
  const rows=[];
  for await(const row of rules.storageObjects(bucket,{prefix:'recall/',include:['customMetadata']}))rows.push(row);
  assert.deepEqual(rows,['first','last']);
  assert.equal(calls[1].prefix,'recall/');
  assert.deepEqual(calls[1].include,['customMetadata']);
});
