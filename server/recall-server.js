const recallTasks={
  water:{prompt:'حديقة الزيتون تستهلك ٧٠٠ لتر وتوفّر ٢٠٪. حديقة الورد تستهلك ٤٠٠ لتر وتوفّر ٣٠٪. احسب الوفر لكل حديقة واختر الأكبر.',labels:['الزيتون','الورد'],values:[140,120],choice:0},
  waste:{prompt:'ارتفع الورق من ٤٨ إلى ٦٧ كغ والبلاستيك من ١٨ إلى ٤٢ كغ. احسب الزيادتين واختر الأكبر.',labels:['الورق','البلاستيك'],values:[19,24],choice:1},
  energy:{prompt:'تعمل المكتبة بقدرة ٥ كيلوواط لساعتين والمسرح بقدرة ٣ كيلوواط لأربع ساعات. احسب الطاقة لكل مبنى واختر الأكبر.',labels:['المكتبة','المسرح'],values:[10,12],choice:1},
  health:{prompt:'لقاء الشرق من التاسعة إلى الحادية عشرة، ولقاء الغرب من الثامنة إلى العاشرة. اكتب ساعة البدء لكل مركز واختر الأسبق.',labels:['الشرق','الغرب'],values:[9,8],choice:1},
  crisis:{prompt:'أُغلق طريق السوق من ٨:٤٥ إلى ٩:١٥، وطريق الجامعة من ٩:١٠ إلى ٩:٥٠. احسب الدقائق لكل طريق واختر المدة الأطول.',labels:['طريق السوق','طريق الجامعة'],values:[30,40],choice:1},
  shelter:{prompt:'عند الحديقة ٨٥ منتظرًا ومتوسط انتظار ٧ دقائق. عند المتحف ٥٥ منتظرًا ومتوسط انتظار ١٦ دقيقة. أوصِ بموقع مظلّة وادعم اختيارك بدليل وسبب.'}
};
const waterRepair={prompt:'حديقة الزيتون تستهلك ٣٠٠ لتر وتوفّر ٣٠٪. حديقة الورد تستهلك ٨٠٠ لتر وتوفّر ١٥٪. كم لترًا توفّر كل حديقة؟ اختر الأكبر واشرح.',labels:['الزيتون','الورد'],values:[90,120],choice:1};
async function recallSummary(bucket){
  const rows=[];
  for await(const o of storageObjects(bucket,{prefix:'recall/',include:['customMetadata']})){
      const [,student,activity]=o.key.split('/');
      const meta=o.customMetadata?.stages==='1'?o.customMetadata:await (await bucket.get(o.key))?.json();
      if(meta)rows.push({student,activity,status:meta.status,due:Number(meta.due),repair:meta.repair?.status||meta.repair,recheck:meta.recheck?.status||meta.recheck,recheckDue:Number(meta.recheck?.due||meta.recheckDue||0)});
  }
  return json(rows);
}
const waterCheck={prompt:'حديقة الزيتون تستهلك ٩٠٠ لتر وتوفّر ١٢٪. حديقة الورد تستهلك ٤٠٠ لتر وتوفّر ٢٤٪. كم لترًا توفّر كل حديقة؟ اختر الحديقة التي توفّر أكثر وفسّر اختيارك.',labels:waterRepair.labels,values:[108,96],choice:0};
const followTasks={
  water:[waterRepair,waterCheck],
  energy:[
    {prompt:'المكتبة: ٤ كيلوواط × ٣ ساعات. المسرح: ٧ كيلوواط × ساعة واحدة. احسب الاستهلاك بالكيلوواط ساعة واختر الأعلى.',labels:recallTasks.energy.labels,values:[12,7],choice:0},
    {prompt:'المكتبة تعمل بقدرة ٦ كيلوواط لساعتين، والمسرح بقدرة ٣ كيلوواط لخمس ساعات. كم استهلك كل مبنى؟ اختر الأعلى وفسّر.',labels:recallTasks.energy.labels,values:[12,15],choice:1}
  ],
  waste:[
    {prompt:'ارتفع الورق من ٦٠ إلى ٧٢ كغ والبلاستيك من ٢٤ إلى ٥٠ كغ. احسب الزيادتين واختر الأكبر.',labels:recallTasks.waste.labels,values:[12,26],choice:1},
    {prompt:'ارتفع الورق من ٢٠ إلى ٥٢ كغ والبلاستيك من ٧٠ إلى ٨٦ كغ. كم زاد فرز كل مادة؟ اختر الزيادة الأكبر.',labels:recallTasks.waste.labels,values:[32,16],choice:0}
  ],
  health:[
    {prompt:'لقاء الشرق من ١٠ إلى ١٢، والغرب من ٩ إلى ١٣. سجّل ساعة بدء كل لقاء واختر الأسبق.',labels:recallTasks.health.labels,values:[10,9],choice:1},
    {prompt:'لقاء الشرق من ٨ إلى ١٤، والغرب من ١١ إلى ١٢. متى يبدأ كل لقاء وأيّهما أسبق؟',labels:recallTasks.health.labels,values:[8,11],choice:0}
  ],
  crisis:[
    {prompt:'طريق السوق مغلق من ٨:٥٠ إلى ٩:٢٥، وطريق الجامعة من ٩:٢٠ إلى ٩:٤٠. احسب المدتين بالدقائق واختر الأطول.',labels:recallTasks.crisis.labels,values:[35,20],choice:0},
    {prompt:'طريق السوق مغلق من ١٠:١٥ إلى ١٠:٤٠، وطريق الجامعة من ١١:٤٥ إلى ١٢:٣٠. كم دقيقة لكل طريق وأي إغلاق أطول؟',labels:recallTasks.crisis.labels,values:[25,45],choice:1}
  ],
  shelter:[
    {prompt:'عند المكتبة ١٠٠ منتظر لمدة ٦ دقائق، وعند الحديقة ٦٠ لمدة ١٥ دقيقة. أوصِ بموقع للمظلّة وفسّر كيف يدعم الدليل اختيارك.'},
    {prompt:'عند السوق ٧٥ منتظرًا لمدة ١٤ دقيقة، وعند الملعب ١٢٠ لمدة ٥ دقائق. اختر موقع المظلّة واكتب توصية مدعومة بدليل وتعليل.'}
  ]
};
// A missing snapshot identifies an assignment already issued with the original wording.
function recallTaskFor(record,stage='initial'){
  const id=record.activity,data=record.readings?.[stage];
  return data?issuedRecall(id,data):stage==='initial'?recallTasks[id]:followTasks[id][stage==='repair'?0:1];
}
function issueRecallRows(id,previous=[]){
  for(let i=0;i<12;i++){
    const {data}=learnerRound(id,crypto.randomUUID());
    if(!previous.some(old=>JSON.stringify(old)===JSON.stringify(data)))return data;
  }
  throw Error('Could not issue distinct readings');
}
function recallInbox(record,now){
  return ['initial','repair','recheck'].flatMap(stage=>{
    const state=stage==='initial'?record:record[stage];
    if(!state||now<(state.due||record.due))return [];
    const {prompt,labels}=recallTaskFor(record,stage);
    return [{activity:record.activity,prompt,labels,status:state.status,recall:true,[stage]:true}];
  });
}
async function recallRequest(req,url,bucket){
  const teacher=url.searchParams.has('class'),id=url.searchParams.get('activity'),method=req.method;
  if(method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({},403);
  let student=url.searchParams.get('student');
  if(teacher){
    if(!siteOwner(req))return json({},403);
    if(method==='GET'&&url.searchParams.has('summary'))return recallSummary(bucket);
    if(!/^[0-9a-f]{64}$/.test(student||'')||!Object.hasOwn(recallTasks,id))return json({},400);
  }else{
    const token=req.headers.get('X-Learner-Key')||'';if(!/^[a-f0-9-]{36}$/.test(token))return json({},403);
    student=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('');
  }
  const prefix='recall/'+student+'/';
  if(!teacher&&method==='GET'){
    const page=await bucket.list({prefix});const records=await Promise.all(page.objects.map(async o=>(await bucket.get(o.key))?.json()));
    return json(records.filter(Boolean).flatMap(r=>recallInbox(r,Date.now())));
  }
  if(!Object.hasOwn(recallTasks,id))return json({},400);
  const key=prefix+id,item=await bucket.get(key),record=item?await item.json():null;
  if(url.searchParams.has('repair')||url.searchParams.has('recheck')){
    const delayed=url.searchParams.has('recheck'),stage=delayed?'recheck':'repair';
    if(delayed&&record?.repair?.status!=='retained')return json({},403);
    if(!record?.answer||record.status!=='review')return json({},403);
    const grading=teacher&&method==='PATCH'&&id==='shelter'&&record[stage]?.answer;
    if(method!=='POST'&&!grading)return json({},405);
    let repair;
    if(grading){
      const {status}=await req.json();
      if(!['retained','review'].includes(status)||(!delayed&&record.recheck))return json({},400);
      repair={...record[stage],status};
    }else if(teacher){
      if(record[stage])return json(record[stage]);
      repair=delayed?{status:'pending',due:Date.now()+48*3600000}:{status:'pending'};
    }else{
      if(!record[stage]||(delayed&&Date.now()<record[stage].due))return json({},403);
      if(record[stage].answer)return json({status:record[stage].status});
      const a=await req.json();
      if(typeof a?.reason!=='string'||!a.reason.trim()||a.reason.length>500)return json({},400);
      const task=recallTaskFor(record,stage);
      const answer={reason:a.reason.trim()};let status='ungraded';
      if(task.values){
        if(!Array.isArray(a.values)||a.values.length!==2||!a.values.every(Number.isFinite)||![0,1].includes(a.choice))return json({},400);
        Object.assign(answer,{values:a.values,choice:a.choice});
        status=a.values.every((v,i)=>v===task.values[i])&&a.choice===task.choice?'retained':'review';
      }
      repair={...record[stage],submitted:Date.now(),status,answer};
    }
    const next={...record,[stage]:repair};
    if(teacher&&!grading)next.readings={...record.readings,[stage]:issueRecallRows(id,Object.values(record.readings||{}))};
    const saved=await bucket.put(key,JSON.stringify(next),{onlyIf:{etagMatches:item.etag},customMetadata:{stages:'1',status:next.status,due:String(next.due),repair:next.repair?.status||'',recheck:next.recheck?.status||'',recheckDue:String(next.recheck?.due||0)}});
    return json(repair,saved?200:409);
  }
  if(teacher&&method==='PATCH'&&id==='energy'&&url.searchParams.has('reason')){
    if(!record?.answer)return json({},409);
    const {reasonReview}=await req.json();if(!['grounded','revise'].includes(reasonReview))return json({},400);
    const saved=await bucket.put(key,JSON.stringify({...record,reasonReview}),{onlyIf:{etagMatches:item.etag},customMetadata:item.customMetadata});
    return json({reasonReview},saved?200:409);
  }
  if(teacher&&method==='GET')return json(record?{...record,stagePrompts:['repair','recheck'].map(stage=>record[stage]?recallTaskFor(record,stage).prompt:'—'),prompt:recallTaskFor(record).prompt,expected:record.answer?recallTaskFor(record).values:undefined}:null);
  if(teacher&&method==='POST'){
    if(record)return json(record);
    if(!await bucket.get('class/'+student+'/'+id))return json({},404);
    const next={activity:id,readings:{initial:issueRecallRows(id)},due:Date.now()+48*3600000,status:'pending'};
    await bucket.put(key,JSON.stringify(next),{onlyIf:{etagDoesNotMatch:'*'},customMetadata:{status:'pending',due:String(next.due)}});
    return json(await (await bucket.get(key)).json());
  }
  if(teacher&&method==='PATCH'&&id==='shelter'&&record?.answer&&!record.repair){
    const {status}=await req.json();if(!['retained','review'].includes(status))return json({},400);
    const saved=await bucket.put(key,JSON.stringify({...record,status}),{onlyIf:{etagMatches:item.etag},customMetadata:{status,due:String(record.due)}});return json({},saved?200:409);
  }
  if(teacher||method!=='POST')return json({},405);
  if(!record||Date.now()<record.due)return json({},403);
  if(record.answer)return json({status:record.status});
  const a=await req.json(),task=recallTaskFor(record);
  if(typeof a?.reason!=='string'||!a.reason.trim()||a.reason.length>500)return json({},400);
  const answer={reason:a.reason.trim()};let status='ungraded';
  if(task.labels){
    if(!Array.isArray(a.values)||a.values.length!==2||!a.values.every(Number.isFinite)||![0,1].includes(a.choice))return json({},400);
    answer.values=a.values;answer.choice=a.choice;
    status=task.values.every((v,i)=>v===a.values[i])&&task.choice===a.choice?'retained':'review';
  }
  const saved=await bucket.put(key,JSON.stringify({...record,answer,status,submitted:Date.now()}),{onlyIf:{etagMatches:item.etag},customMetadata:{status,due:String(record.due)}});
  return json({status},saved?200:409);
}