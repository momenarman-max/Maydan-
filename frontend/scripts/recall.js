function classRetention(parent,onSelect){
  make(parent,'h3','الاستقلالية في الحصّة وبعد يومين');
  const select=make(make(parent,'label','المهارة'),'select');
  catalogue.forEach(e=>make(select,'option',cases[e.id]?.skill||e.skill).value=e.id);select.value='water';
  const content=make(parent,'section');let data=[],lookup=new Map(),last='';
  function draw(){
    content.replaceChildren();
    const group=data.filter(r=>r.activity===select.value);
    if(!group.length){make(content,'p','لم تصل محاولات');addExample(content,select.value);return}
    const table=make(content,'table'),head=table.createTHead().insertRow();
    ['الطالب','المسألة المستقلة في الحصّة','متابعة بعد يومين','تمرين تصحيح المهارة','مسألة مستقلة بعد التصحيح'].forEach(t=>make(head,'th',t));
    const body=table.createTBody();
    for(const r of group){
      const student=r.key.split('/')[1],s=learningSignals(r),later=lookup.get(student+'/'+r.activity),tr=body.insertRow();
      make(tr.insertCell(),'button',r.name+' · '+student.slice(0,4)).onclick=()=>onSelect(student,r.activity);
      tr.insertCell().textContent=!s.submitted?'بانتظار تسليم المسألة الجديدة.':s.ungraded?'بانتظار مراجعة الحجّة':s.passed?'حلّ المسألة الجديدة لحاله':'يحتاج شرحًا إضافيًا';
      tr.insertCell().textContent=!later?'لم تُجدول بعد':later.status==='pending'&&later.due>Date.now()?'مجدولة':r.activity==='energy'&&later.status==='retained'?'الحساب صحيح':recallLabels[later.status];
      tr.insertCell().textContent=later?.repair?repairLabel(later.repair):'—';
      tr.insertCell().textContent=later?.recheck?(later.recheck==='pending'&&later.recheckDue>Date.now()?'مجدولة':recallLabels[later.recheck]):'—';
    }
  }
  select.onchange=draw;
  return async records=>{
    const rows=await recallApi('?class&summary');if(!parent.isConnected)return;
    const signature=JSON.stringify([records.map(r=>r.key+r.version),rows,rows.filter(r=>r.status==='pending'&&r.due<=Date.now()).length,rows.filter(r=>r.recheck==='pending'&&r.recheckDue<=Date.now()).length]);
    if(last===signature)return rows;last=signature;data=records;lookup=new Map(rows.map(r=>[r.student+'/'+r.activity,r]));draw();return rows;
  };
}
async function recallApi(query,method='GET',body){
  const response=await fetch('/api/recall'+query,{method,headers:{'Content-Type':'application/json',...(learner?{'X-Learner-Key':learner.token}:{})},body:body?JSON.stringify(body):undefined});
  if(!response.ok)throw Error();return response.json();
}
const recallLabels={retained:'طبّق المهارة باستقلالية بعد يومين',review:'يحتاج شرحًا إضافيًا',ungraded:'بانتظار مراجعة الحجّة',pending:'بانتظار الحلّ دون تلميح'};
function repairLabel(status){return status==='retained'?'صحّح الغلطة':recallLabels[status]}
function repairTitle(id){return id==='water'?'تمرين النسبة واللترات':'تمرين تصحيح المهارة'}
function recallTeacher(parent,record){
  const host=make(parent,'section'),id=record.activity;
  const query='?class&activity='+encodeURIComponent(id)+'&student='+record.key.split('/')[1];
  let last='',busy=false;
  async function update(){
    if(!host.isConnected||busy)return;
    busy=true;
    try{
      const r=await recallApi(query);if(!host.isConnected)return;
      const signature=JSON.stringify(r);if(signature===last)return;last=signature;
      host.replaceChildren();make(host,'h3','متابعة بعد يومين');
      if(!r){
        const button=make(host,'button','جدولة مسألة بعد يومين');
        button.onclick=async()=>{button.disabled=true;try{await recallApi(query,'POST');await update()}catch{button.disabled=false;make(host,'p','تعذّر تأكيد الإرسال. أعد المحاولة.')}};
      }else{
        make(host,'p','موعد الإتاحة');make(host,'time',new Date(r.due).toLocaleString(document.documentElement.lang));
        make(host,'p',r.prompt);make(host,'strong',id==='energy'&&r.answer?(r.status==='retained'?'الحساب صحيح':'راجع الحساب والاختيار'):recallLabels[r.status]);
        if(r.answer){
          const task=cases[id];
          if(task&&r.answer.values){r.answer.values.forEach((n,i)=>make(host,'p',task.names[i]+' · '+num(n)+(r.expected&&r.expected[i]!==n?' ('+cityLanguage.translated('الصحيح')+' '+num(r.expected[i])+')':'')));make(host,'p','اختياري · '+task.names[r.answer.choice])}
          make(host,'blockquote',r.answer.reason).translate=false;
          if(id==='energy'){
            const review=make(host,'fieldset');make(review,'legend','مراجعة تفسير الطالب');
            make(review,'p',r.reasonReview==='grounded'?'ربط الزمن بالقدرة واستشهد برقم':r.reasonReview==='revise'?'التفسير يحتاج مراجعة':'التفسير بانتظار مراجعة المعلّم');
            for(const [value,label] of [['grounded','ربط الزمن بالقدرة واستشهد برقم'],['revise','التفسير يحتاج مراجعة']]){
              const btn=make(review,'button',label);btn.type='button';btn.setAttribute('aria-pressed',String(value===r.reasonReview));
              btn.onclick=async()=>{btn.disabled=true;try{await recallApi(query+'&reason','PATCH',{reasonReview:value});await update()}catch{make(review,'p','تعذّر تأكيد الإرسال. أعد المحاولة.')}finally{btn.disabled=false}};
            }
          }
          if(r.status==='review')make(host,'p',id==='water'?'لنحوّل نسبة التوفير في كل حديقة إلى لترات، ثم نقارن الكميّتين.':task?.teach||'راجع ارتباط الرقم بالموقع وسبب إعطائه الأولوية.');
          if(r.status==='review'){
            if(id==='water'&&(r.answer.values?.some((v,i)=>v===(r.readings?.initial?.[i]?.[1]??[20,30][i])&&v!==r.expected?.[i])))make(host,'p','أدخل النسبة في خانة اللترات.');
            if(!r.repair){
              const send=make(host,'button',id==='water'?'إرسال تمرين النسبة واللترات':'إرسال تمرين التصحيح');
              send.onclick=async()=>{send.disabled=true;try{await recallApi(query+'&repair','POST');await update()}catch{send.disabled=false;make(host,'p','تعذّر تأكيد الإرسال. أعد المحاولة.')}};
            }else{
              make(host,'h4',repairTitle(id));
              make(host,'strong',repairLabel(r.repair.status));
              if(r.repair.answer){r.repair.answer.values?.forEach((v,i)=>make(host,'p',task.names[i]+' · '+num(v)+' '+cityLanguage.translated(task.unit)));make(host,'blockquote',r.repair.answer.reason).translate=false}
            }
          }
          if(r.repair?.status==='retained'){
            if(!r.recheck){
              const button=make(host,'button','جدولة مسألة مستقلة بعد التصحيح');
              button.onclick=async()=>{button.disabled=true;try{await recallApi(query+'&recheck','POST');await update()}catch{button.disabled=false;make(host,'p','تعذّر تأكيد الإرسال. أعد المحاولة.')}};
            }else{
              make(host,'p','موعد الإتاحة');make(host,'time',new Date(r.recheck.due).toLocaleString(document.documentElement.lang));
            }

          }
          if(r.repair)skillAttempts(host,r,id);
          if(id==='shelter')for(const stage of ['repair','recheck']){
            if(r[stage]?.status!=='ungraded')continue;
            for(const status of ['retained','review']){
              const button=make(host,'button',stage==='repair'?repairLabel(status):recallLabels[status]);
              button.onclick=async()=>{try{await recallApi(query+'&'+stage,'PATCH',{status});await update()}catch{make(host,'p','تعذّر تأكيد الإرسال. أعد المحاولة.')}};
            }
          }
          if(id==='shelter'&&!r.repair)for(const status of ['retained','review']){
            const button=make(host,'button',recallLabels[status]);button.onclick=async()=>{try{await recallApi(query,'PATCH',{status});await update()}catch{make(host,'p','تعذّر تأكيد الإرسال. أعد المحاولة.')}};
          }
        }
      }
    }catch{if(!last&&host.isConnected){host.textContent=cityLanguage.translated('تعذّر التحديث. سنحاول مجددًا خلال ٥ ثوانٍ.')}}finally{busy=false}
  }
  update();return update;
}
function skillAttempts(host,r,id){
  const task=cases[id];
  make(host,'h4','المحاولات جنبًا إلى جنب');
  const wrap=make(host,'div');wrap.style.overflowX='auto';
  const table=make(wrap,'table'),head=table.createTHead().insertRow();
  for(const h of ['المهارة','متابعة بعد يومين',repairTitle(id),'مسألة مستقلة بعد التصحيح'])make(head,'th',h);
  const body=table.createTBody(),steps=[r,r.repair,r.recheck];
  function row(title,labels,studentText=false){
    const tr=body.insertRow();make(tr,'th',title);
    for(const label of labels){const cell=make(tr,'td',label);if(studentText&&label!=='—')cell.translate=false}
  }
  row('سؤال الطالب',[r.prompt,...r.stagePrompts]);
  for(const [i,name] of (task?.names||[]).entries()){
    row(name+' · '+cityLanguage.translated(task.unit),steps.map(s=>s?.answer?num(s.answer.values[i]):'—'));
  }
  if(task)row('اختياري',steps.map(s=>s?.answer?task.names[s.answer.choice]:'—'));
  row('كيف توصّلت إلى اختيارك؟',steps.map(s=>s?.answer?.reason||'—'),true);
  row('النتيجة',[recallLabels[r.status],repairLabel(r.repair.status),r.recheck?recallLabels[r.recheck.status]:'لم تُجدول بعد']);
}
function solveRecall(q,onDone){
  show(q.recheck?'مسألة مستقلة بعد التصحيح':q.repair?repairTitle(q.activity):'متابعة بعد يومين');el('p',q.prompt);
  const form=el('form',''),inputs=[];
  let choice;
  if(q.labels){
    for(const name of q.labels){
      const n=make(make(form,'label',name),'input');n.required=true;n.inputMode='numeric';n.pattern='[0-9٠-٩]+';inputs.push(n);
    }
    choice=make(make(form,'label','اختياري'),'select');choice.required=true;make(choice,'option','اختر من القائمة').value='';
    q.labels.forEach((name,i)=>make(choice,'option',name).value=i);
  }
  const reason=make(make(form,'label','كيف توصّلت إلى اختيارك؟'),'textarea');reason.required=true;reason.maxLength=500;
  const send=make(form,'button','تسليم المحاولة المستقلة'),message=make(form,'p');
  form.onsubmit=async e=>{e.preventDefault();if(!reason.value.trim()){reason.focus();return}send.disabled=true;
    try{await recallApi('?activity='+q.activity+(q.recheck?'&recheck':q.repair?'&repair':''),'POST',{reason:reason.value,values:inputs.map(n=>Number(n.value.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)))),choice:Number(choice?.value)});
      if(form.isConnected){show('نتيجة تمرين المتابعة');el('p','وصلت إجابتك وتفسيرك إلى المعلّم.');action('تماريني',onDone)}
    }catch{send.disabled=false;message.textContent='تعذّر تأكيد التسليم. أعد المحاولة.'}
  };
}