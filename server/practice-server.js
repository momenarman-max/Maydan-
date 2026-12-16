// A separate item for each observable error, including tied errors in one activity.
const drills={
  shelter_site:['shelter','غياب الموقع المقترح','المجلس سيضع مظلّة عند البريد أو المكتبة. أيّ جملة تحدّد موقعًا يستطيع الفريق تنفيذه؟',['نحتاج مظلّة قريبًا.','ضعوا المظلّة عند مدخل المكتبة.','الانتظار طويل.'],1],
  shelter_number:['shelter','غياب دليل رقمي','ينتظر ٤٥ شخصًا عند البريد و٢٠ عند الحديقة. أيّ دليل يدعم اختيار البريد لخدمة عدد أكبر؟',['البريد مكان مزدحم.','الحديقة أبعد.','عدد المنتظرين عند البريد يزيد عن الحديقة بـ٢٥ شخصًا.'],2],
  shelter_reason:['shelter','غياب تعليل الأولوية','الانتظار عند السوق ١٦ دقيقة وعند المكتبة ٧. أيّ تعليل يدعم إعطاء السوق الأولوية؟',['لأن من ينتظر وقتًا أطول يستفيد من الظل مدة أطول.','لأن المكتبة بجوار مدرسة.','لأن في المدينة موقفين.'],0],
  water_value:['water',errorLabels.water,'تستهلك الحديقة ٤٠٠ لتر. كم لترًا توفّر إذا خفّضت الاستهلاك بنسبة ١٥٪؟',['١٥ لترًا','٦٠ لترًا','٣٤٠ لترًا'],1],
  water_choice:['water','اختيار الحديقة غير المناسب','توفر حديقة السرو ٢٠٪ من ٦٠٠ لتر، وحديقة الليمون ٣٠٪ من ٣٠٠ لتر. أيّهما أولى إذا أردنا توفير لترات أكثر؟',['الليمون لأن النسبة أكبر','توفّران الكمية نفسها','السرو لأنها توفر ١٢٠ لترًا مقابل ٩٠'],2],
  waste_value:['waste',errorLabels.waste,'ارتفع وزن الورق المفروز من ٤٨ إلى ٧٣ كغ. ما مقدار الزيادة؟',['٢٥ كغ','٧٣ كغ','١٢١ كغ'],0],
  waste_choice:['waste','اختيار المادة غير المناسب','ارتفع الزجاج من ٢٠ إلى ٥٠ كغ والورق من ٨٠ إلى ٩٠ كغ. أي مادة حقّقت زيادة أكبر؟',['الورق','الزجاج','الزيادة متساوية'],1],
  health_value:['health',errorLabels.health,'لقاء الحي يبدأ ١٤:٠٠ وينتهي ١٦:٠٠. ما الوقت الذي تكتبه للأهالي للحضور عند البداية؟',['١٦:٠٠','١٥:٠٠','١٤:٠٠'],2],
  health_choice:['health','اختيار المركز غير المناسب','لقاء الشمال من ٩ إلى ١٣، ولقاء الجنوب من ١٠ إلى ١١. أين يبدأ اللقاء أبكر؟',['الشمال','الجنوب','يبدآن معًا'],0],
  crisis_value:['crisis',errorLabels.crisis,'أُغلق الطريق الساعة ١٠:٤٥ وفُتح ١١:١٠. كم دقيقة استمر الإغلاق؟',['٣٥ دقيقة','٢٥ دقيقة','٦٥ دقيقة'],1],
  crisis_choice:['crisis','اختيار الطريق غير المناسب','أغلق طريق السوق من ٨:٥٠ إلى ٩:١٥، وطريق الجامعة من ٩:٢٠ إلى ٩:٤٠. أيهما استمر إغلاقه أطول؟',['الجامعة','المدتان متساويتان','السوق'],2],
  energy_value:['energy',errorLabels.energy,'تعمل مضخّة قدرتها ٣ كيلوواط لمدة ٤ ساعات. كم تستهلك من الطاقة؟',['١٢ كيلوواط ساعة','٧ كيلوواط ساعة','٣ كيلوواط ساعة'],0],
  energy_choice:['energy','اختيار المبنى غير المناسب','في المكتبة جهاز قدرته ٥ كيلوواط يعمل ساعتين، وفي المسرح جهاز قدرته ٢ كيلوواط يعمل ٦ ساعات. أيّهما يستهلك طاقة أكبر؟',['المكتبة','المسرح','الاستهلاك متساوٍ'],1]
};
const secondRound={
  waste_value:{id:'waste_value_next',hint:'حدّد وزن البداية ووزن النهاية. اطرح وزن البداية من وزن النهاية حتى تجد مقدار الزيادة.',prompt:'زاد وزن الزجاج المفروز من ٣٦ كغ إلى ٥٨ كغ. كم كيلوغرامًا أُضيف؟',choices:['٥٨ كغ','٢٢ كغ','٩٤ كغ'],correct:1},
  waste_choice:{id:'waste_choice_next',hint:'احسب الفرق بين النهاية والبداية لكل مادة أولًا، ثم قارن الزيادتين.',prompt:'زاد الورق من ٣٠ إلى ٥٦ كغ والزجاج من ٦٠ إلى ٧١ كغ. أيّ مادة زادت أكثر؟',choices:['الورق','الزجاج','الزيادة متساوية'],correct:0}
};
for(const [parent,q] of Object.entries(secondRound))drills[q.id]=[...drills[parent].slice(0,2),q.prompt,q.choices,q.correct];
const independentSort={id:'waste_value_solo',activity:'waste',error:errorLabels.waste,parent:'waste_value_next',independent:true,prompt:'سجّلت المدرسة ٦٤ كغ من الكرتون المفروز يوم الأحد و٩٥ كغ يوم الخميس. كم كيلوغرامًا زادت كمية الكرتون المفروز؟'};
const comparison={id:'waste_compare_transfer',activity:'waste',parent:independentSort.id,comparison:true,error:'مقارنة الورق والزجاج',prompt:'ارتفع وزن الورق من ٢٠ إلى ٥٠ كغ، ووزن الزجاج من ٨٠ إلى ٩٠ كغ. قارن الزيادتين وفسّر اختيارك.'};
const soloComparison={comparison:true,soloComparison:true,id:'waste_compare_solo',parent:comparison.id,activity:'waste',error:'مقارنة مستقلة',prompt:'في أسبوع جديد، ارتفع وزن الورق من ٧٠ إلى ٨٢ كغ، والزجاج من ٢٤ إلى ٥٦ كغ. قارن الزيادتين وفسّر اختيارك بكلماتك.'};
function validComparison(a){
  return a&&[a.paper,a.glass].every(v=>Number.isSafeInteger(v)&&v>=0)&&
    [a.heaviest,a.growth].every(v=>['الورق','الزجاج'].includes(v))&&typeof a.reason==='string'&&a.reason.trim()&&a.reason.length<=800;
}
// Map the comparison vocabulary to the same rubric while retaining the submitted text.
function comparisonClauses(reason){
  return reason.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670ـ]/g,'')
    .replace(/لل(ورق|زجاج)/g,'ال$1').replace(/[أإآ]/g,'ا').replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n))
    .replace(/\bpaper\b|пап(?:ір|ер)[а-яіїєґ]*/gu,'الورق')
    .replace(/\bglass\b|(?:скло|скла|склу|склом)(?![а-яіїєґ])/gu,'الزجاج')
    .replace(/\b(?:increased?|grew|gained|added|growth|gain|difference|rose)\b|(?:збільш|зрос|зріс|приріс|дода|приріст|прирост|різниц)[а-яіїєґ]*/gu,'زاد')
    .replace(/\b(?:final|end|ended|heavier|heaviest)\b|(?:кінцев|наприкінці|важч|найважч|підсумков)[а-яіїєґ]*/gu,'النهائي')
    .split(/[.,;،؛!؟\n]|بينما|ولكن|لكن|\b(?:whereas|while|but)\b|(?:^|\s)(?:але|проте|тоді як)\s/u);
}
const originalComparison={paper:[20,50],glass:[80,90]},originalSolo={paper:[70,82],glass:[24,56]};
function comparisonFacts(v){
  const paper=v.paper[1]-v.paper[0],glass=v.glass[1]-v.glass[0];
  return {paper,glass,heaviest:v.paper[1]>v.glass[1]?'الورق':'الزجاج',growth:paper>glass?'الورق':'الزجاج'};
}
function learnerReadings(student){
  const n=i=>parseInt(student.slice(i,i+2),16);
  const a=65+n(0)%30,b=12+n(2)%18,small=5+n(4)%11,large=24+n(6)%15;
  const heavy=[a,a+small],light=[b,b+large];
  return n(8)%2?{paper:heavy,glass:light}:{paper:light,glass:heavy};
}
function independentExercise(q,student,v=learnerReadings(student)){
  const [a,b]=v.paper,[c,d]=v.glass;
  if(q.id===independentSort.id)return {...q,variant:v,prompt:'وزن الورق في البداية '+a+' كغ، وفي النهاية '+b+' كغ. كم كيلوغرامًا زاد؟',prompts:{en:'Paper weighed '+a+' kg initially and '+b+' kg at the end. How many kilograms did it gain?',uk:'Спочатку папір важив '+a+' кг, а наприкінці '+b+' кг. На скільки кілограмів зросла вага?'}};
  return {...q,variant:v,prompt:'الورق من '+a+' إلى '+b+' كغ، والزجاج من '+c+' إلى '+d+' كغ. قارن الزيادتين وفسّر اختيارك.',prompts:{en:'Paper went from '+a+' to '+b+' kg, and glass from '+c+' to '+d+' kg. Compare the gains and explain your choice.',uk:'Маса паперу зросла з '+a+' до '+b+' кг, а скла — з '+c+' до '+d+' кг. Порівняй приріст і поясни вибір.'}};
}
function comparisonEvidence(clauses,material,value,concept){
  return clauses.some(c=>c.includes(material)&&concept.test(c)&&new RegExp('\\b'+value+'\\b').test(c));
}
function assessSolo(a,v=originalSolo){
  const expected=comparisonFacts(v);
  if(a.heaviest!==expected.heaviest||a.growth!==expected.growth)return 'تحتاج المقارنة بين الوزن النهائي والزيادة إلى مراجعة.';
  if(a.paper!==expected.paper||a.glass!==expected.glass)return 'اختار المادتين بشكل صحيح. راجع حساب الزيادتين معه.';
  return assessExplanation(a.reason,v).kind==='supported'?'ميّز بين الوزن النهائي والزيادة دون تلميح، ودعم المقارنة بالأرقام.':'الحساب والاختياران صحيحان. اقرأ التفسير للتحقّق من طريقة المقارنة.';
}
function assessExplanation(reason,v=originalComparison){
  const clauses=comparisonClauses(reason),f=comparisonFacts(v);
  const heavierKey=f.heaviest==='الورق'?'paper':'glass',growth=/زاد|زياد|اضف|الفرق/,end=/اثقل|النهاي|النهائي/;
  const materialNames={paper:'الورق',glass:'الزجاج'};
  const mistaken=clauses.find(c=>{
    if(/ليس|ليست|لم يكن|لا يعني|لا اعتمد|\bnot\b|(?:^|\s)не\s/.test(c))return false;
    if(/لانه|لانها|لانو|because|оскільки|тому/iu.test(c)&&end.test(c)&&/اختار|اختر|اكبر زياد|اكثر زياد|chose|обра/.test(c))return true;
    for(const [key,name] of Object.entries(materialNames)){
      if(key!==(f.growth==='الورق'?'paper':'glass')&&new RegExp(name+' (?:هو )?(?:الذي )?(?:زاد (?:وزنه )?اكثر|الاكثر زيادة|الاكبر زيادة)').test(c))return true;
      if(new RegExp('(?:زيادة (?:وزن )?'+name+'|زاد (?:وزن )?'+name+'|'+name+' زاد)\\s*(?:كانت |هي |بمقدار |by |на |بـ?\\s*)?'+v[key][1]+'(?:\\D|$)').test(c))return true;
    }
    return false;
  });
  if(mistaken)return {kind:'mixed',note:'التفسير يخلط بين الوزن النهائي ومقدار الزيادة.',hint:'الأثقل في النهاية قد يبدأ بوزن أكبر. لنطرح وزن البداية من وزن النهاية لكل مادة، ثم نقارن الزيادتين.'};
  if(comparisonEvidence(clauses,'الورق',f.paper,growth)&&comparisonEvidence(clauses,'الزجاج',f.glass,growth)&&comparisonEvidence(clauses,f.heaviest,v[heavierKey][1],end))
    return {kind:'supported',note:'ربط التفسير بين الوزن النهائي ومقدار الزيادة بالأرقام.'};
  return {kind:'review',note:'يحتاج التفسير إلى مراجعة المعلّم للتحقّق من الربط بين كل مادة وفرق وزنيها.',hint:'لنذكر زيادة كل مادة والوزن النهائي للمادة الأثقل.'};
}
function comparisonChecks(answer,readings){
  const f=comparisonFacts(readings);
  return {choices:answer.heaviest===f.heaviest&&answer.growth===f.growth,values:answer.paper===f.paper&&answer.glass===f.glass};
}
function reasonHistory(data,readings){
  return (data.reasons||[data.answer.reason]).map(reason=>({reason,...assessExplanation(reason,readings)}));
}
function question(id){
  if(id===soloComparison.id)return soloComparison;
  if(id===comparison.id)return comparison;
  if(id===independentSort.id)return independentSort;
  const [activity,error,prompt,choices]=drills[id];
  const parent=Object.keys(secondRound).find(k=>secondRound[k].id===id);
  return {id,activity,error,prompt,choices,parent,hint:parent?secondRound[parent].hint:undefined};
}
async function listPractice(bucket,prefix){
  const records=[];
  for await(const obj of storageObjects(bucket,{prefix,include:['customMetadata']})){
      const [,student,id]=obj.key.split('/');
      const m=obj.customMetadata,base=question(id);
      let q=m.readings&&base.comparison?independentExercise(base,student,JSON.parse(m.readings)):m.variant==='v1'?independentExercise(base,student):base;
      if(m.drill){const {prompt,choices}=drillFromReadings(id,JSON.parse(m.drill));q={...q,prompt,choices}}
      if(q.comparison){
        const data=m.status==='pending'?null:await (await bucket.get(obj.key)).json();
        records.push({...q,student,name:decodeURIComponent(m.name),status:m.status,answer:data?.answer,checks:data&&!q.soloComparison?comparisonChecks(data.answer,q.variant||originalComparison):undefined,reviews:data&&!q.soloComparison?reasonHistory(data,q.variant||originalComparison):[],finding:q.soloComparison&&data?assessSolo(data.answer,q.variant||originalSolo):undefined});continue;
      }
      const answerText=q.independent?Number(m.answer).toLocaleString('ar-EG')+' كغ':q.choices[Number(m.answer)];
      records.push({...q,student,name:decodeURIComponent(m.name),status:m.status,hint:m.hint?decodeURIComponent(m.hint):q.hint,answerText:m.answer!==undefined?answerText:undefined});
  }
  const completed=new Set(records.filter(r=>r.independent).map(r=>r.student));
  for(const r of records.filter(r=>r.id===independentSort.parent&&r.status==='improved'&&!completed.has(r.student))){
    records.push({...independentExercise(independentSort,r.student),student:r.student,name:r.name,status:'pending'});
  }
  const done=new Set(records.filter(r=>r.soloComparison).map(r=>r.student));
  for(const r of records.filter(r=>r.id===comparison.id&&r.reviews?.length>1&&!done.has(r.student))){
    records.push({...independentExercise(soloComparison,r.student),student:r.student,name:r.name,status:'pending'});
  }
  return records;
}
async function practiceRequest(req,url,bucket){
  const method=req.method, teacher=url.searchParams.has('class');
  if(method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({},403);
  if(teacher){
    if(!siteOwner(req))return json({},403);
    if(method==='GET')return json({catalog:[...Object.keys(drills).map(question),comparison],records:await listPractice(bucket,'practice/')});
    if(method!=='POST')return json({},405);
    const {id,students,hint}=await req.json();
    if(id===comparison.id){
      if(!Array.isArray(students)||students.length!==1||!/^[0-9a-f]{64}$/.test(students[0]))return json({},400);
      const prefix='practice/'+students[0]+'/';
      const prior=await bucket.get(prefix+comparison.parent);
      if(prior?.customMetadata.status!=='improved')return json({},409);
      await bucket.put(prefix+id,'{}',{customMetadata:{name:prior.customMetadata.name,status:'pending',readings:JSON.stringify(learnerReadings(crypto.randomUUID().replaceAll('-','')))},onlyIf:{etagDoesNotMatch:'*'}});
      return json({count:1});
    }
    if(!Object.hasOwn(drills,id)||!Array.isArray(students)||students.some(s=>typeof s!=='string'||!/^[0-9a-f]{64}$/.test(s)))return json({},400);
    const [activity,error]=drills[id];
    const q=question(id);
    if(q.parent&&(students.length!==1||typeof hint!=='string'||!hint.trim()||hint.length>160))return json({},400);
    let count=0;
    for(const student of new Set(students)){
      const attempt=await bucket.get('class/'+student+'/'+activity);
      if(!attempt)continue;
      const record=await attempt.json();
      if(!learningSignals(record).errors.includes(error))continue;
      const metadata={name:encodeURIComponent(record.name),status:'pending'};
      const snapshot=issueDrill(id);
      if(snapshot)metadata.drill=JSON.stringify(snapshot);
      if(q.parent){
        const first=await bucket.get('practice/'+student+'/'+q.parent);
        if(first?.customMetadata.status!=='practice')return json({},409);
        metadata.hint=encodeURIComponent(hint.trim());
      }
      await bucket.put('practice/'+student+'/'+id,'{}',{customMetadata:metadata,onlyIf:{etagDoesNotMatch:'*'}});
      count++;
    }
    return json({count});
  }
  const token=req.headers.get('X-Learner-Key')||'';
  if(!/^[a-f0-9-]{36}$/.test(token))return json({},403);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  const prefix='practice/'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')+'/';
  const student=prefix.split('/')[1];
  if(method==='GET')return json(await listPractice(bucket,prefix));
  if(method!=='POST')return json({},405);
  const {id,answer,revision,previousCount}=await req.json();
  if(id===soloComparison.id){
    if(!validComparison(answer)||revision!==undefined)return json({},400);
    const prior=await bucket.get(prefix+comparison.id);
    if(!prior||((await prior.json()).reasons?.length||0)<2)return json({},403);
    const key=prefix+id,status='submitted';
    await bucket.put(key,JSON.stringify({answer:{paper:answer.paper,glass:answer.glass,heaviest:answer.heaviest,growth:answer.growth,reason:answer.reason.trim()}}),{customMetadata:{name:prior.customMetadata.name,status,variant:'v1'},onlyIf:{etagDoesNotMatch:'*'}});
    return json({status});
  }
  if(id===comparison.id){
    const item=await bucket.get(prefix+id);if(!item)return json({},404);
    const readings=item.customMetadata.readings?JSON.parse(item.customMetadata.readings):originalComparison;
    if(revision!==undefined){
      if(item.customMetadata.status==='pending'||typeof revision!=='string'||!revision.trim()||revision.length>800)return json({},400);
      const data=await item.json(),reasons=data.reasons||[data.answer.reason],next=revision.trim();
      if(reasons.at(-1)===next)return json({review:assessExplanation(next,readings)});
      if(reasons.length!==previousCount)return json({},409);
      if(reasons.length>=30)return json({},400);
      const saved=await bucket.put(prefix+id,JSON.stringify({...data,reasons:[...reasons,next]}),{customMetadata:item.customMetadata,onlyIf:{etagMatches:item.etag}});
      return saved?json({review:assessExplanation(next,readings)}):json({},409);
    }
    if(item.customMetadata.status!=='pending')return json({status:item.customMetadata.status});
    if(!validComparison(answer))return json({},400);
    const {paper,glass,heaviest,growth,reason}=answer;
    const f=comparisonFacts(readings);
    const status=paper===f.paper&&glass===f.glass&&heaviest===f.heaviest&&growth===f.growth?'improved':'practice';
    const saved=await bucket.put(prefix+id,JSON.stringify({answer:{paper,glass,heaviest,growth,reason:reason.trim()}}),{customMetadata:{...item.customMetadata,status},onlyIf:{etagMatches:item.etag}});
    return saved?json({status,review:assessExplanation(reason,readings)}):json({},409);
  }
  if(id===independentSort.id){
    if(!Number.isSafeInteger(answer)||answer<0)return json({},400);
    const previous=await bucket.get(prefix+independentSort.parent);
    if(previous?.customMetadata.status!=='improved')return json({},403);
    const v=learnerReadings(student),key=prefix+id,status=answer===v.paper[1]-v.paper[0]?'improved':'practice';
    const saved=await bucket.put(key,JSON.stringify({answer}),{customMetadata:{name:previous.customMetadata.name,status,variant:'v1',answer:String(answer)},onlyIf:{etagDoesNotMatch:'*'}});
    return saved?json({status}):json({status:(await bucket.get(key)).customMetadata.status});
  }
  if(!Object.hasOwn(drills,id)||!Number.isInteger(answer)||answer<0)return json({},400);
  const key=prefix+id,item=await bucket.get(key);
  if(!item)return json({},404);
  if(item.customMetadata.status!=='pending')return json({status:item.customMetadata.status});
  const issued=item.customMetadata.drill?drillFromReadings(id,JSON.parse(item.customMetadata.drill)):null;
  if(answer>=(issued?.choices||drills[id][3]).length)return json({},400);
  const status=answer===(issued?.answer??drills[id][4])?'improved':'practice';
  const saved=await bucket.put(key,JSON.stringify({answer}),{customMetadata:{...item.customMetadata,status,answer:String(answer)},onlyIf:{etagMatches:item.etag}});
  if(!saved)return json({},409);
  return json({status});
}
