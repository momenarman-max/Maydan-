import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const context=vm.createContext({});
for(const filename of ['frontend/scripts/signals.js','frontend/scripts/reading-rules.js','server/practice-server.js','frontend/scripts/lab-rules.js','server/room-practice-server.js'])vm.runInContext(readFileSync(new URL('../'+filename,import.meta.url),'utf8'),context);
const {assessSolo,assessExplanation,learnerReadings,comparisonFacts,scoreRoomSoloEnergy}=context;
test('original comparison recognises evidence, final weight used as gain, and unclear reasoning',()=>{
  assert.equal(assessExplanation('زاد الورق ٣٠، زاد الزجاج ١٠، وزن الزجاج النهائي ٩٠').kind,'supported');
  assert.equal(assessExplanation('زاد الزجاج ٩٠').kind,'mixed');
  assert.equal(assessExplanation('المادتان مختلفتان').kind,'review');
});
test('the same rubric follows changed readings',()=>{
  const v={paper:[14,46],glass:[60,67]};
  assert.equal(assessExplanation('الورق زاد 32، الزجاج زاد 7، الوزن النهائي للزجاج 67',v).kind,'supported');
  assert.equal(assessExplanation('الزجاج زاد 67',v).kind,'mixed');
  assert.equal(assessExplanation('زاد الورق 30، زاد الزجاج 10، وزن الزجاج النهائي 90',v).kind,'review');
});
test('solo variants are repeatable per learner and both materials can be the heavier one',()=>{
  const a=learnerReadings('c2f8b39e01'.repeat(7)),b=learnerReadings('941ca17002'.repeat(7));
  assert.notDeepEqual(a,b);
  assert.deepEqual(a,learnerReadings('c2f8b39e01'.repeat(7)));
  for(const v of [a,b]){
    const f=comparisonFacts(v),end=f.heaviest==='الورق'?v.paper[1]:v.glass[1];
    const reason='زاد الورق '+f.paper+'، زاد الزجاج '+f.glass+'، الوزن النهائي '+f.heaviest+' '+end;
    assert.match(assessSolo({...f,reason},v),/دون تلميح/);
    assert.match(assessSolo({...f,reason,paper:f.paper+1},v),/حساب/);
    assert.match(assessSolo({...f,reason:'مختلف'},v),/اقرأ/);
  }
  assert.match(assessSolo({paper:12,glass:32,heaviest:'الورق',growth:'الزجاج',reason:'زاد الورق 12، زاد الزجاج 32، الوزن النهائي للورق 82'}),/دون تلميح/);
});
test('energy check uses issued readings and retains earlier fixed questions',()=>{
  assert.equal(scoreRoomSoloEnergy({key:'energy-solo-v1',choice:0,library:24,theatre:10},false,{libraryKW:3,libraryHours:8,theatreKW:5,theatreHours:2}).correct,true);
  assert.equal(scoreRoomSoloEnergy({key:'energy-solo-v1',choice:0,library:18,theatre:14}).correct,true);
});

test('the same operands determine each question, its numerical answers and its comparison',()=>{
  const examples=[
    ['water',[[600,14],[300,27]],[84,81],0],
    ['energy',[[4,2],[3,5]],[8,15],1],
    ['waste',[[21,61],[81,98]],[40,17],0],
    ['health',[[11,12],[8,14]],[11,8],1],
    ['crisis',[['08:48','09:15'],['09:33','10:22']],[27,49],1]
  ];
  for(const [id,data,values,choice] of examples){
    const card=context.issuedRecall(id,data);
    assert.deepEqual(Array.from(card.values),values);
    assert.equal(card.choice,choice);
    for(const number of data.flat())assert.ok(card.prompt.includes(String(number)));
    const key=id+'_choice',snapshot={data,order:2};
    const payload={choice,library:values[0],theatre:values[1]};
    assert.ok(context.scoreRoomPractice(key,payload,snapshot).correct);
    assert.equal(context.scoreRoomPractice(key,{...payload,choice:1-choice},snapshot).correct,false);
    const numeric=context.drillFromReadings(id+'_value',snapshot);
    assert.equal(Number(numeric.choices[numeric.answer]),values[0]);
  }
  const shelter=context.issuedRecall('shelter',[[63,8],[28,16]]);
  assert.ok(shelter.prompt.includes('63'));assert.equal(shelter.values,undefined);
});
