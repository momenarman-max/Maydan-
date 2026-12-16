function practicePromptText(q){return q.prompts?.[document.documentElement.lang]||q.prompt}
const practiceLabels={pending:'بانتظار الحل',improved:'تحسّن في تمرين المتابعة',practice:'لسّه بحاجة لشرح'};
async function practiceApi(teacher,body){
  const headers=teacher?{}:{'X-Learner-Key':learner.token};
  const options={headers};
  if(body){headers['Content-Type']='application/json';options.method='POST';options.body=JSON.stringify(body)}
  const res=await fetch('/api/practice'+(teacher?'?class=1':''),options);
  if(!res.ok)throw Error();
  return res.json();
}
function teacherPractice(overview,filters){
  const preview=document.createElement('section'),history=document.createElement('details'),outcomes=document.createElement('section');
  history.className='team-work';history.hidden=true;
  make(history,'summary','نتائج تمارين المتابعة والتفسيرات');history.append(outcomes);
  filters.before(preview,history);
  let catalog=[],signature;
  async function refresh(){
    const data=await practiceApi(true);
    if(!outcomes.isConnected)return;
    catalog=data.catalog;
    const next=JSON.stringify(data.records);
    if(signature===next)return;
    signature=next;outcomes.replaceChildren();
    history.hidden=!data.records.length;
    if(!data.records.length)return;
    make(outcomes,'h3','نتائج تمارين المتابعة');
    for(const q of catalog.filter(q=>!q.parent)){
      const records=data.records.filter(r=>r.id===q.id);if(!records.length)continue;
      make(outcomes,'h4',(cases[q.activity]?.title||'مظلّة واحدة')+' · '+q.error);
      const finished=records.filter(r=>r.status!=='pending');
      make(outcomes,'p','تحسّن في التمرين الأول · '+num(finished.filter(r=>r.status==='improved').length)+' / '+num(finished.length));
      for(const [status,label] of Object.entries(practiceLabels)){
        const names=records.filter(r=>r.status===status&&!data.records.some(n=>n.parent===q.id&&n.student===r.student)).map(r=>r.name+' · '+r.student.slice(0,4));
        if(names.length)make(outcomes,'p',label+' ('+num(names.length)+') — '+names.join('، '));
      }
      const nextQ=catalog.find(n=>n.parent===q.id);
      if(!nextQ)continue;
      for(const first of records.filter(r=>r.status==='practice')){
        const second=data.records.find(n=>n.id===nextQ.id&&n.student===first.student);
        const who=first.name+' · '+first.student.slice(0,4);
        make(outcomes,'p',who+' — التمرين الأول: '+(first.answerText||'إجابة غير صحيحة'));
        if(second){
          make(outcomes,'p','التلميح المُرسل: '+second.hint);
          make(outcomes,'p',second.status==='pending'?'بانتظار حلّ التمرين الثاني':(second.status==='improved'?'تحسّن بعد التلميح':'ما زال بحاجة لشرح بعد التلميح')+' — '+second.answerText);
          const solo=data.records.find(r=>r.independent&&r.student===first.student&&r.parent===second.id);
          if(solo){
            make(outcomes,'h4','التمرين الثالث دون مساعدة · '+first.name);
            make(outcomes,'p',practicePromptText(solo));
            make(outcomes,'p',solo.status==='pending'?'بانتظار الحلّ المستقل':(solo.status==='improved'?'حسب الزيادة باستقلالية':'لم يحسب الزيادة بشكل صحيح دون مساعدة')+' — '+solo.answerText);
            if(solo.status==='practice')make(outcomes,'p','للحصة الجاية: مثّل الوزن الأول والأخير على خطّ أعداد واحسب المسافة بينهما، ثم جرّب مثالًا آخر.');
            if(solo.status==='improved'){
              const exercise=catalog.find(n=>n.comparison),sent=data.records.find(n=>n.id===exercise?.id&&n.student===solo.student);
              if(!sent&&exercise)make(outcomes,'button','توصية الحصّة: قارن زيادة الورق والزجاج وفسّر اختيارك').onclick=()=>{
                preview.replaceChildren();const h=make(preview,'h3','تمرين المقارنة · '+solo.name);h.tabIndex=-1;h.focus();
                make(preview,'small','مثال على التمرين');make(preview,'p',practicePromptText(exercise));
                const send=make(preview,'button','إرسال تمرين المقارنة إلى '+solo.name),message=make(preview,'p');
                send.onclick=async()=>{send.disabled=true;try{await practiceApi(true,{id:exercise.id,students:[solo.student]});message.textContent='وصل التمرين إلى «تماريني».';await refresh()}catch{send.disabled=false;message.textContent='تعذّر تأكيد الإرسال. أعد المحاولة.'}};
              };
              if(sent){
                make(outcomes,'h4','مقارنة الورق والزجاج · '+solo.name);
                if(!sent.answer)make(outcomes,'p','بانتظار إجابة المقارنة وتفسير الاختيار.');
                else{
                  const a=sent.answer;
                  make(outcomes,'p','الزيادة المحسوبة: الورق '+num(a.paper)+' كغ، والزجاج '+num(a.glass)+' كغ.');
                  make(outcomes,'p','الأثقل في النهاية: '+a.heaviest+' · الأكبر زيادة: '+a.growth);
                  make(outcomes,'p',sent.checks.choices?'ميّز في اختياريه بين الوزن النهائي ومقدار الزيادة.':'راجع معه ترتيب المادتين حسب الوزن النهائي ثم حسب الزيادة.');
                  make(outcomes,'p',sent.checks.values?'حساب الزيادتين صحيح.':'لنطرح وزن البداية من وزن النهاية لكل مادة في هذا السؤال.');
                  make(outcomes,'h4','مراجعة وكيل التقييم للتفسير');
                  for(const [i,review] of (sent.reviews||[]).entries()){
                    make(outcomes,'strong',i?'تعديل التفسير '+num(i):'التفسير الأول');
                    make(outcomes,'blockquote',review.reason).translate=false;make(outcomes,'p',review.note);
                    if(review.hint)make(outcomes,'p','التلميح المتاح للطالب: '+review.hint);
                  }
                  const fresh=data.records.find(r=>r.soloComparison&&r.student===solo.student);
                  if(fresh){
                    make(outcomes,'h4','المقارنة الجديدة دون تلميح · '+solo.name);
                    make(outcomes,'p',practicePromptText(fresh));
                    if(!fresh.answer)make(outcomes,'p','بانتظار المقارنة المستقلة بعد تعديل التفسير.');
                    else{
                      const b=fresh.answer;
                      make(outcomes,'p','الزيادة: الورق '+num(b.paper)+' كغ، الزجاج '+num(b.glass)+' كغ. الأثقل في النهاية: '+b.heaviest+' · الأكبر زيادة: '+b.growth);
                      make(outcomes,'blockquote',b.reason).translate=false;make(outcomes,'strong',fresh.finding);
                    }
                  }
                }
              }
            }
          }
        }else make(outcomes,'button','تلميح وتمرين ثانٍ لـ '+who).onclick=()=>nextExercise(first,nextQ);
      }
    }
  }
  function nextExercise(first,q){
    preview.replaceChildren();
    const title=make(preview,'h3','متابعة ثانية · '+first.name);title.tabIndex=-1;title.focus();
    const hint=make(make(preview,'label','تلميح المعلّم'),'textarea');hint.value=q.hint;hint.maxLength=160;
    make(preview,'small','مثال على التمرين');make(preview,'p',practicePromptText(q));const choices=make(preview,'ul');q.choices.forEach(c=>make(choices,'li',c));
    const send=make(preview,'button','إرسال التلميح والتمرين الثاني'),notice=make(preview,'p');
    send.onclick=async()=>{
      if(!hint.value.trim()){hint.focus();return}
      send.disabled=true;
      try{const res=await practiceApi(true,{id:q.id,students:[first.student],hint:hint.value.trim()});
        if(!res.count)throw Error();notice.textContent='وصل التلميح والتمرين الثاني إلى '+first.name;await refresh();
      }catch{send.disabled=false;notice.textContent='تعذّر تأكيد الإرسال. أعد المحاولة.'}
    };
  }
  async function open(activity,error,records){
    preview.replaceChildren();
    const title=make(preview,'h3','تمرين متابعة · '+error);
    title.tabIndex=-1;title.focus();title.scrollIntoView({block:'nearest'});
    try{
      if(!catalog.length)await refresh();
      if(!title.isConnected)return;
      const q=catalog.find(item=>item.activity===activity&&item.error===error);
      const targets=records.filter(r=>r.activity===activity&&learningSignals(r).errors.includes(error));
      make(preview,'small','مثال على التمرين');make(preview,'p',practicePromptText(q));const list=make(preview,'ul');for(const answer of q.choices)make(list,'li',answer);
      make(preview,'p','سيصل إلى '+targets.map(r=>r.name+' · '+r.key.split('/')[1].slice(0,4)).join('، '));
      const send=make(preview,'button','إرسال التمرين للطلاب المحدّدين'),notice=make(preview,'p');notice.setAttribute('role','status');
      send.onclick=async()=>{
        send.disabled=true;
        try{const result=await practiceApi(true,{id:q.id,students:targets.map(r=>r.key.split('/')[1])});
          notice.textContent='التمرين متاح في «تماريني» لدى '+num(result.count)+' من الطلاب. تُحفظ النتائج السابقة عند تكرار الإرسال.';
          await refresh();
        }catch{send.disabled=false;notice.textContent='تعذّر تأكيد الإرسال. يمكنك إعادة المحاولة بأمان.'}
      };
    }catch{if(title.isConnected)make(preview,'p','تعذّر تحميل التمرين. اضغط على الخطأ للمحاولة مجددًا.')}
  }
  return {refresh,preview:open,clear(){preview.replaceChildren();outcomes.replaceChildren()}};
}
function installPracticeInbox(){
  const inbox=document.createElement('button');inbox.className='outline';profileButton.before(inbox);inbox.textContent='تماريني';
  let rows=[],listNode;
  function list(){
    listNode.replaceChildren();
    if(!rows.length)make(listNode,'p','ستظهر هنا تمارين المتابعة التي يرسلها المعلّم.');
    for(const q of rows){
      if(q.recall){
        make(listNode,'h3',(q.recheck?'مسألة مستقلة بعد التصحيح':q.repair?repairTitle(q.activity):'متابعة بعد يومين')+' · '+(cases[q.activity]?.title||catalogue[0].title));
        if(q.status==='pending')make(listNode,'button','حلّ المسألة دون تلميح').onclick=()=>solveRecall(q,open);
        else make(listNode,'p',q.repair?repairLabel(q.status):recallLabels[q.status]);continue;
      }
      if(q.comparison){
        if(q.soloComparison){
          make(listNode,'h3','المقارنة الجديدة دون تلميح');
          if(q.status==='pending')make(listNode,'button','حلّ المقارنة المستقلة').onclick=()=>compare(q);
          else make(listNode,'p','تم تسليم المقارنة المستقلة وتفسيرها.');
          continue;
        }
        make(listNode,'h3','مقارنة زيادة الورق والزجاج');
        if(q.status==='pending')make(listNode,'button','حلّ تمرين المقارنة').onclick=()=>compare(q);
        else{
          const last=q.reviews?.at(-1);
          make(listNode,'p',last?.note||'وصلت إجابتك وتفسيرك إلى المعلّم.');
          if(last?.hint)make(listNode,'p','تلميح وكيل التقييم: '+last.hint);
          if(last)make(listNode,'button','تعديل تفسيري').onclick=()=>revise(q);
        }
        continue;
      }
      make(listNode,'h3',(q.independent?'التمرين الثالث · ':q.parent?'التمرين الثاني · ':'')+(cases[q.activity]?.title||'مظلّة واحدة')+' · '+q.error);
      if(q.status==='pending')make(listNode,'button',q.independent?'حلّ التمرين الثالث دون مساعدة':q.parent?'حلّ التمرين الثاني':'حلّ التمرين').onclick=()=>solve(q);
      else make(listNode,'p',practiceLabels[q.status]);
    }
  }
  async function update(){
    const [practice,recalls]=await Promise.all([practiceApi(false),recallApi('')]);const next=[...recalls,...practice];
    rows=next;const pending=rows.filter(r=>r.status==='pending').length;
    inbox.textContent=pending?'تماريني ('+num(pending)+')':'تماريني';
    if(listNode?.isConnected)list();
  }
  function revise(q){
    const last=q.reviews.at(-1);
    show('تعديل تفسير المقارنة');el('p',practicePromptText(q));
    el('p','إجابتي المسجّلة: زيادة الورق '+num(q.answer.paper)+' كغ، وزيادة الزجاج '+num(q.answer.glass)+' كغ.');
    el('h3','مراجعة وكيل التقييم');el('p',last.note);if(last.hint)el('blockquote',last.hint);
    const field=make(el('label','تفسيري المعدّل'),'textarea');field.maxLength=800;field.value=last.reason;
    const send=el('button','تسليم التفسير المعدّل'),note=el('p','');
    send.onclick=async()=>{
      if(!field.value.trim()||last.reason===field.value.trim()){note.textContent='عدّل التفسير قبل التسليم.';return}
      send.disabled=true;
      try{
        const {review}=await practiceApi(false,{id:q.id,revision:field.value,previousCount:q.reviews.length});
        show('مراجعة التفسير المعدّل');el('p',review.note);
        if(review.hint){el('h3','تلميح وكيل التقييم');el('blockquote',review.hint)}
        action('تماريني',open);await update();
      }catch{send.disabled=false;note.textContent='تعذّر حفظ التعديل. افتح تماريني للتحقّق من أحدث نسخة.'}
    };
  }
  function compare(q){
    show(q.soloComparison?'المقارنة الجديدة دون تلميح':'مقارنة زيادة الورق والزجاج');el('p',practicePromptText(q));
    const form=el('form','');
    for(const [key,label] of [['paper','زيادة الورق بالكيلوغرام'],['glass','زيادة الزجاج بالكيلوغرام']]){
      const input=make(make(form,'label',label),'input');input.name=key;input.inputMode='numeric';input.pattern='[0-9٠-٩]+';input.maxLength=8;input.required=true;
    }
    for(const [key,label] of [['heaviest','أيّ مادة كانت أثقل في النهاية؟'],['growth','أيّ مادة زاد وزنها أكثر؟']]){
      const select=make(make(form,'label',label),'select');select.name=key;select.required=true;
      make(select,'option','اختر المادة').value='';for(const name of ['الورق','الزجاج'])make(select,'option',name).value=name;
    }
    const reason=make(make(form,'label','فسّر اختيارك بالأرقام'),'textarea');reason.name='reason';reason.required=true;reason.maxLength=800;
    const submit=make(form,'button','تسليم المقارنة والتفسير'),notice=make(form,'p');
    form.onsubmit=async e=>{
      e.preventDefault();if(!reason.value.trim()){reason.focus();return}submit.disabled=true;
      const answer=Object.fromEntries(new FormData(form));
      for(const key of ['paper','glass'])answer[key]=Number(answer[key].replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n)));
      try{const {review}=await practiceApi(false,{id:q.id,answer});if(form.isConnected){show('تم تسليم المقارنة');el('p','وصل حسابك واختيارك وتفسيرك إلى المعلّم.');if(review){el('h3','مراجعة وكيل التقييم');el('p',review.note);if(review.hint)el('blockquote',review.hint)}action('تماريني',open)}await update()}
      catch{submit.disabled=false;notice.textContent='تعذّر تأكيد التسليم. أعد المحاولة.'}
    };
  }
  function solve(q){
    show(q.independent?'التمرين الثالث دون مساعدة':q.parent?'التمرين الثاني':'تمرين متابعة');if(q.hint){el('h3','تلميح المعلّم');el('p',q.hint)}el('p',practicePromptText(q));
    const form=el('form',''), group=make(form,'fieldset');make(group,'legend',q.independent?'اكتب إجابتك':'اختر إجابتك');
    if(q.independent){
      const input=make(make(group,'label','الزيادة بالكيلوغرام'),'input');input.name='choice';input.inputMode='numeric';input.pattern='[0-9٠-٩]+';input.maxLength=8;input.required=true;
    }
    q.choices?.forEach((choice,i)=>{
      const label=make(group,'label'),radio=make(label,'input');radio.type='radio';radio.name='choice';radio.value=i;radio.required=true;
      label.append(document.createTextNode(' '+choice));radio.style.width='auto';
    });
    const submit=make(form,'button','تسليم حلّي'),msg=make(form,'p');msg.setAttribute('role','status');
    form.onsubmit=async e=>{
      e.preventDefault();submit.disabled=true;
      try{const value=new FormData(form).get('choice').replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n));const result=await practiceApi(false,{id:q.id,answer:Number(value)});
        if(form.isConnected){show('نتيجة تمرين المتابعة');el('p',result.status==='improved'?'إجابة صحيحة. ظهر تحسّنك للمعلّم.':'وصلت إجابتك للمعلّم حتى يراجع معك هذه النقطة.');action('تماريني',open)}
        await update();
      }catch{submit.disabled=false;msg.textContent='تعذّر تأكيد التسليم. أعد المحاولة.'}
    };
  }
  async function open(){
    show('تماريني');listNode=el('section','');make(listNode,'p','جارٍ تحميل التمارين…');
    try{await update()}catch{if(listNode.isConnected){listNode.replaceChildren();make(listNode,'p','تعذّر تحميل تمارينك.');make(listNode,'button','إعادة المحاولة').onclick=open}}
  }
  inbox.onclick=open;
  const check=()=>{if(!document.hidden)update().catch(()=>{})};
  check();setInterval(check,10000);document.addEventListener('visibilitychange',check);
}
