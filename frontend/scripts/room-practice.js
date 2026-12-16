function roomPracticeStatus(practice){
  if(practice.follow){const f=practice.follow;
    if(f.check){
      if(f.check.decision){
        const r=f.check.decision.result;
        return r?(r.correct?'صحّح الاختيار ودعمه بدليل الطاقة':'ما زال يحتاج مراجعة التمرين الموجّه'):'بانتظار حلّ تمرين القرار';
      }
      if(f.check.result)return f.check.result.correct?'حافظ على الفهم بعد يومين':'بحاجة لمراجعة بعد يومين';
      return f.check.ready?'متابعة اليومين جاهزة للحلّ':'متابعة مجدولة بعد يومين';
    }
    if(f.result)return f.result.correct?'حلّ المسألة الجديدة لحاله':'تعثّر في المسألة الجديدة';
    return f.started?'يحلّ المسألة الجديدة':'أُرسل التلميح';
  }
  return practice.result?(practice.result.correct?'تحسّن في التمرين':'ما زال بحاجة لشرح'):'بانتظار حلّ التمرين';
}
function checkDeadline(host,check){
  const line=make(host,'p');make(line,'span','موعد الفتح بتوقيت الخليل');line.append(' · ');
  const date=new Date(check.due),stamp=make(line,'time',new Intl.DateTimeFormat(document.documentElement.lang||'ar',{timeZone:'Asia/Hebron',dateStyle:'medium',timeStyle:'short'}).format(date));stamp.dateTime=date.toISOString();
}
function energyAttemptComparison(row,s){
  const task=s.practice,f=task.follow;
  const grid=make(row,'div');grid.className='energy-attempts';
  const first=make(grid,'section');make(first,'h5','إجابة النشاط');
  const lab=s.lab?.energy;
  if(lab){make(first,'strong',lab.report.devices[lab.choice]?.name||'الاستهلاك متساوٍ');make(first,'p',lab.reason).translate=false}
  else if(s.initial)make(first,'p',s.initial.reason).translate=false;
  function resultCard(title,result,prompt,check){
    const card=make(grid,'section');make(card,'h5',title);
    if(check)checkDeadline(card,check);
    if(check&&!check.ready){make(card,'strong','متابعة مجدولة بعد يومين');return}
    make(card,'p',prompt);
    if(!result){make(card,'p','بانتظار التسليم');return}
    make(card,'strong',task.choices[result.choice]);
    for(const [label,value] of [['المكتبة',result.library],['المسرح',result.theatre]]){
      const line=make(card,'div');make(line,'span',label);make(line,'b',String(value));make(line,'small','كيلوواط ساعة');
    }
    if(Number.isInteger(result.evidence))make(card,'p',energyDecisionEvidence[result.evidence]);
  }
  resultCard('التمرين قبل التلميح',task.result,task.prompt);resultCard('مسألة جديدة بدون تلميح',f.result,roomSoloPrompt(f.readings));
  if(f.check){grid.classList.add('with-check');resultCard('متابعة بعد ٤٨ ساعة',f.check.result,roomDelayedEnergy.prompt,f.check)}
  if(f.check?.decision){grid.classList.add('with-decision');resultCard('تمرين القرار بعد المتابعة',f.check.decision.result,energyDecisionTask.prompt)}
}
function drawRoomPractice(host,issues,students,send,sendHint,schedule,sendDecision){
  const expanded=new Set([...host.querySelectorAll('details[open]')].map(n=>n.dataset.key));
  host.replaceChildren();
  const byKey=new Map(issues.map(item=>[item.key,item]));
  for(const s of students)if(s.practice&&!byKey.has(s.practice.key))byKey.set(s.practice.key,s.practice);
  host.hidden=!byKey.size;if(host.hidden)return;
  make(host,'h4','تمرين على الغلطة المتكرّرة');
  for(const [key,item] of byKey){
    const group=students.filter(s=>s.practice?s.practice.key===key:s.mistake===key);
    if(!group.length)continue;
    const details=make(host,'details');details.dataset.key=key;details.open=expanded.has(key);
    const title=make(details,'summary');make(title,'strong',item.label);make(title,'span',new Intl.NumberFormat(document.documentElement.lang).format(group.length));
    if(issues.some(i=>i.key===key))make(details,'small','مثال على التمرين');
    const prompt=make(details,'p',item.prompt);prompt.className='practice-prompt';
    if(item.energy)make(details,'small','يحسب الطالب استهلاك المبنيين ثم يختار الأعلى استهلاكًا.');
    for(const s of group){
      const row=make(details,'div');row.className='practice-person';const who=make(row,'div');
      make(who,'strong',s.name).translate=false;
      row.dataset.learner=s.id||s.name;
      const why=s.practice?.follow?null:s.lab?.energy?.reason||s.initial?.reason||s.lab?.first?.answer;if(why)make(who,'small',why).translate=false;
      const practice=s.practice;
      if(practice&&practice.prompt!==item.prompt)make(who,'p',practice.prompt);
      if(practice?.energy&&practice.result&&!practice.result.correct&&!practice.follow){
        const info=make(row,'details');info.className='hint-preview';info.dataset.key='hint-'+row.dataset.learner;info.open=expanded.has(info.dataset.key);
        make(info,'summary','ما زال بحاجة لشرح');make(info,'p',roomEnergyHint);
        roomButton(info,'أرسل التلميح لهذا الطالب',()=>sendHint(s));
      }else{
        const tag=make(row,'strong',practice?roomPracticeStatus(practice):'لم يُرسل بعد');tag.className='practice-tag';
        const result=practice?.follow?.check?.decision?practice.follow.check.decision.result:practice?.follow?.check?practice.follow.check.result:practice?.follow?practice.follow.result:practice?.result;tag.dataset.state=result?(result.correct?'ok':'again'):'pending';
      }
      if(practice?.follow){
        energyAttemptComparison(row,s);
        const check=practice.follow.check;
        if(canSendEnergyDecision(check?.result)){
          const next=make(row,'section');next.className='decision-review';
          make(next,'h5','وين رجعت الغلطة؟');make(next,'p',decisionDiagnosis(check.result));
          make(next,'h5','اقتراح للحصّة الجاية');make(next,'p',decisionLessonFor(check.result));energyDiscussionLink(next);
          if(!check.decision)roomButton(next,'أرسل تمرينًا على اختيار الجهاز الأعلى قدرة',()=>sendDecision(s));
        }
        if(practice.follow.result?.correct&&!practice.follow.check)roomButton(row,'جدول متابعة بعد يومين',()=>schedule(s));
      }
      else if(practice?.result){
        const r=practice.result,evidence=make(row,'div');evidence.className='practice-evidence';
        if(item.energy){make(evidence,'span','المكتبة');make(evidence,'b',String(r.library));make(evidence,'span','والمسرح');make(evidence,'b',String(r.theatre));make(evidence,'span','كيلوواط ساعة')}
        make(evidence,'strong',practice.choices[r.choice]);
      }
    }
    if(issues.some(i=>i.key===key)&&group.some(s=>!s.practice))roomButton(details,'أرسل التمرين للطلاب المحدّدين',()=>send(key));
  }
}
function studentRoomPractice(host,task,onAnswer,title='تمرين قصير من المعلّم'){
  const box=make(host,'article');box.className='room-practice-student';make(box,'h4',title);make(box,'p',task.prompt);
  if(task.result){make(box,'strong',roomPracticeStatus(task));return}
  const form=roomForm(box,'سلّم التمرين',async()=>{
    const data={key:task.key,choice:Number(choice.value)};
    if(task.energy){data.library=Number(labDigits(library.value));data.theatre=Number(labDigits(theatre.value))}
    if(evidence)data.evidence=Number(evidence.value);
    await onAnswer(data);
  }),fields=roomInputs(form);
  let library,theatre,evidence;
  if(task.energy){
    const number=label=>{const n=roomField(fields,label);n.inputMode='numeric';n.pattern='[0-9٠-٩۰-۹]{1,5}';return n};
    library=number('استهلاك المكتبة بالكيلوواط ساعة');theatre=number('استهلاك المسرح بالكيلوواط ساعة');
  }
  const choice=pickField(fields,'اختياري',[['','اختر إجابة'],...task.choices.map((v,i)=>[String(i),v])]);choice.required=true;
  if(task.key===energyDecisionTask.key){evidence=pickField(fields,'أيّ دليل اعتمدت عليه؟',[['','اختر إجابة'],...energyDecisionEvidence.map((v,i)=>[String(i),v])]);evidence.required=true}
}
function studentEnergyFollow(host,task,start,submit){
  if(task.follow.result){make(host,'strong',roomPracticeStatus(task));return}
  if(task.follow.started){studentRoomPractice(host,{...roomSoloEnergy,prompt:roomSoloPrompt(task.follow.readings)},submit,'مسألة جديدة بدون تلميح');return}
  const card=make(host,'article');card.className='room-energy-hint';make(card,'h4','تلميح المعلّم');make(card,'p',roomEnergyHint);
  roomButton(card,'فهمت التلميح · افتح المسألة الجديدة',start);
}
function studentEnergyCheck(host,task,open){
  const check=task.follow.check;make(host,'strong',roomPracticeStatus(task));
  if(check.result)return;
  checkDeadline(host,check);
  if(check.ready)roomButton(host,'افتح متابعة اليومين',open);
}
function sampleEnergyPractice(host){
  const demo=make(host,'details');demo.className='practice-demo';make(demo,'summary','جرّب إرسال تمرين الطاقة');
  make(demo,'small','محاكاة حصّة طاقة ببيانات توضيحية');
  const area=make(demo,'div'),key='power_only';
  const item={key,label:'اختيار الجهاز الأعلى قدرةً رغم استهلاكه طاقة أقلّ',prompt:'في المكتبة جهاز قدرته ٥ كيلوواط يعمل ساعتين، وفي المسرح جهاز قدرته ٢ كيلوواط يعمل ٦ ساعات. أيّهما يستهلك طاقة أكبر؟',choices:['المكتبة','المسرح','الاستهلاك متساوٍ'],energy:true};
  const sample=['نور','لينا'].map(name=>({name,mistake:key,initial:{reason:'اخترت المكتبة لأن قدرتها أعلى.'}}));
  const after=roomButton(demo,'اعرض تسليمَي المثال',()=>{
    sample[0].practice.result={choice:1,library:10,theatre:12,correct:true};sample[1].practice.result={choice:0,library:5,theatre:2,correct:false};draw();after.hidden=true;
  });
  after.hidden=true;
  const preview=make(demo,'section');
  roomButton(demo,'جرّب حالة لينا بعد يومين',()=>{
    sample[0].practice={...item,result:{choice:1,library:10,theatre:12,correct:true}};
    sample[1].practice={...item,result:{choice:0,library:5,theatre:2,correct:false},follow:{result:{choice:0,library:18,theatre:14,correct:true},check:{due:Date.now(),ready:true,result:{choice:0,library:16,theatre:27,correct:false}}}};
    after.hidden=true;preview.replaceChildren();draw();area.querySelector('details').open=true;
  });
  function showLearner(s){
    preview.replaceChildren();make(preview,'h4','شاشة لينا التجريبية');
    studentEnergyFollow(preview,s.practice,()=>{s.practice.follow.started=Date.now();draw();showLearner(s)},answer=>{
      s.practice.follow.result=scoreRoomSoloEnergy(answer);draw();preview.replaceChildren();
    });
  }
  function sampleCheck(s){
    const f=s.practice.follow;
    preview.replaceChildren();make(preview,'h4','شاشة لينا التجريبية');
    studentEnergyCheck(preview,s.practice,()=>{
      preview.replaceChildren();
      studentRoomPractice(preview,roomDelayedEnergy,answer=>{
        f.check.result=scoreRoomSoloEnergy(answer,true);draw();preview.replaceChildren();
      },'متابعة بعد ٤٨ ساعة');
    });
    if(!f.check.ready)roomButton(preview,'تقديم وقت العرض يومين',()=>{f.check.ready=true;draw();sampleCheck(s)});
  }
  function draw(){drawRoomPractice(area,[item],sample,()=>{for(const s of sample)s.practice={...item};draw();after.hidden=false},s=>{
    s.practice.follow={sent:Date.now()};draw();showLearner(s);preview.scrollIntoView({block:'center'});
  },s=>{s.practice.follow.check={due:s.practice.follow.result.time+48*3600000,ready:false};draw();sampleCheck(s)},s=>{
    const c=s.practice.follow.check;c.decision={result:null};draw();preview.replaceChildren();make(preview,'h4','شاشة لينا التجريبية');
    studentRoomPractice(preview,energyDecisionTask,answer=>{c.decision.result=scoreEnergyDecision(answer);draw();preview.replaceChildren()},'تمرين القرار بعد المتابعة');preview.scrollIntoView({block:'center'});
  })}
  draw();
}
