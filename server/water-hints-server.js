// A teacher requests one reusable draft per misconception. Only anonymous concept
// labels leave the Worker. The provider chooses a question and a checking strategy
// from a bounded vocabulary. Student-specific numbers and explanations stay local.
const waterHintMoves = {
  base: 'ما الكمية التي تمثّل الاستهلاك الكامل في كل حديقة؟',
  unit: 'أيّ قيمة في الجدول تمثّل نسبة، وأيّ قيمة تُقاس باللتر؟',
  hundred: 'كيف تكتب نسبة التوفير على صورة كسر مقامه مئة؟',
  parts: 'كيف تجد الجزء الموفَّر من كمية الاستهلاك الكاملة؟',
  evidence: 'أين سجّلت كمية المياه التي ستوفّرها كل حديقة؟',
  compare: 'أيّ كميتين ينبغي مقارنتهما عندما يُطلب التوفير باللتر؟',
  sketch: 'ارسم شريطًا لكل حديقة وحدّد عليه الجزء الموفَّر.',
  units: 'اكتب وحدة كل ناتج قبل أن تقارن.',
  estimate: 'تحقّق بالتقدير من أن التوفير جزء من الاستهلاك الأصلي.',
  explain: 'اشرح اختيارك باستخدام كمية التوفير في كل حديقة.'
};
const waterHintStrategy = {
  percent: {signal:'Used the larger percentage or entered a percentage as litres.',question:['base','unit'],check:['sketch','units']},
  calculation: {signal:'One or both saved volumes were calculated incorrectly.',question:['hundred','parts'],check:['estimate','sketch']},
  comparison: {signal:'The two saved volumes were computed but the choice does not follow them.',question:['evidence','compare'],check:['explain','units']}
};
function waterHintKey(study,issue){return 'water-pilot-hints/'+study.id+'/'+issue}
function waterHintRender(issue,plan){
  const strategy=waterHintStrategy[issue];
  if(!strategy||!plan||!strategy.question.includes(plan.question)||!strategy.check.includes(plan.check))return null;
  return waterHintMoves[plan.question]+' '+waterHintMoves[plan.check];
}
async function waterHintPlan(issue,env){
  const strategy=waterHintStrategy[issue];
  const format={type:'json_schema',name:'water_hint',strict:true,schema:{
    type:'object',properties:{
      question:{type:'string',enum:strategy.question},
      check:{type:'string',enum:strategy.check}
    },required:['question','check'],additionalProperties:false
  }};
  const choices=Object.fromEntries([...strategy.question,...strategy.check].map(key=>[key,waterHintMoves[key]]));
  const response=await fetch('https://api.openai.com/v1/responses',{
    method:'POST',signal:AbortSignal.timeout(8000),
    headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({model:env.WATER_HINT_MODEL||'gpt-4.1-mini',store:false,max_output_tokens:150,
      instructions:'Compose a two-part Socratic water-saving hint from the listed moves. Choose a question that addresses the diagnostic signal and a complementary check. Never give the answer.',
      input:JSON.stringify({skill:'Compare percentages of different quantities in litres',signal:strategy.signal,choices}),text:{format}})
  });
  if(!response.ok)return null;
  const result=await response.json();
  if(result.status!=='completed')return null;
  const message=result.output?.find(item=>item.type==='message'&&item.role==='assistant');
  if(message?.content?.length!==1||message.content[0].type!=='output_text')return null;
  const plan=JSON.parse(message.content[0].text);
  return waterHintRender(issue,plan)?{question:plan.question,check:plan.check}:null;
}
async function waterHintReview(body,env,study,bucket){
  const {issue,operation,version}=body;
  if(!study.hintPilot||study.expires<=Date.now())return json({},403);
  if(!Object.hasOwn(waterHintStrategy,issue)||!['generate','approve','reject'].includes(operation))return json({},400);
  const key=waterHintKey(study,issue),existing=await bucket.get(key),record=existing?await existing.json():null;
  if(operation==='generate'){
    if(!env.OPENAI_API_KEY)return json({problem:'unconfigured'},503);
    if(record?.status==='draft'||record?.status==='approved'||(record?.status==='generating'&&Date.now()-record.requested<30000))return json({},409);
    if(record?.count>=5)return json({problem:'quota'},429);
    const draft={issue,status:'generating',count:(record?.count||0)+1,requested:Date.now(),version:crypto.randomUUID()};
    const reservation=await bucket.put(key,JSON.stringify(draft),{onlyIf:existing?{etagMatches:existing.etag}:{etagDoesNotMatch:'*'}});
    if(!reservation)return json({},409);
    let plan=null;
    try{plan=await waterHintPlan(issue,env)}catch{/* A refused or unavailable draft leaves rule-based hints active. */}
    const saved=await bucket.put(key,JSON.stringify({...draft,status:plan?'draft':'unavailable',plan}),{onlyIf:{etagMatches:reservation.etag}});
    if(!saved)return json({},409);
    return plan?json({ok:true}):json({problem:'unavailable'},503);
  }
  const eligible=record?.status==='draft'||(operation==='reject'&&record?.status==='approved');
  if(!eligible||version!==record.version)return json({},409);
  const next={...record,version:crypto.randomUUID(),status:operation==='approve'?'approved':'rejected'};
  const saved=await bucket.put(key,JSON.stringify(next),{onlyIf:{etagMatches:existing.etag}});
  return json({ok:!!saved},saved?200:409);
}
async function waterHintForAttempt(study,bucket,issue,studentLabel){
  if(!study.hintPilot||study.expires<=Date.now()||!Object.hasOwn(waterHintStrategy,issue))return null;
  try{
    // Stable allocation within the platform arm. Neither the cohort id nor the
    // pseudonym is sent to the model. A missing approval always uses the rule.
    const seed=new TextEncoder().encode(study.id+'/'+studentLabel);
    const arm=new Uint8Array(await crypto.subtle.digest('SHA-256',seed))[0]%2;
    if(!arm)return null;
    const entry=await bucket.get(waterHintKey(study,issue));
    const record=entry&&await entry.json();
    const hint=record?.status==='approved'&&waterHintRender(issue,record.plan);
    return hint?{hint,source:'teacher-approved-model',variant:record.version}:null;
  }catch{return null}
}
async function waterHintDashboard(study,bucket){
  if(!study.hintPilot)return [];
  return Promise.all(Object.keys(waterHintStrategy).map(async issue=>{
    const entry=await bucket.get(waterHintKey(study,issue)),r=entry&&await entry.json();
    return {issue,status:r?.status||'none',version:r?.version,hint:waterHintRender(issue,r?.plan),count:r?.count||0};
  }));
}
async function waterHintPurge(study,bucket){
  for(const issue of Object.keys(waterHintStrategy))await bucket.delete(waterHintKey(study,issue));
}
