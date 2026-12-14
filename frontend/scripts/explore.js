// The local team endpoint returns measurements only. Answer keys stay in the lesson.
function requestLessonData(request,lesson){

  const round=lesson.rounds[request.case_index];
  return {in_reply_to:request.request_id,source:request.to,data_mode:'demo',
    columns:lesson.columns,sites:lesson.names,rows:round.data};
}
function exploreActivities(){
  show('استكشف الأنشطة');modal.classList.add('replay');
  el('p','اختر المجال لتتبّع البيانات من فريق المدينة حتى تقرير المعلّم.');
  const list=el('div','');list.className='activity-picker';
  const entries=[['shelter','المواصلات والخدمات البلدية','أين نضع المظلّة؟'],
    ...Object.entries(cases).map(([id,c])=>[id,c.domain,c.title])];
  for(const [id,domain,title] of entries){
    const button=make(list,'button');make(button,'small',domain);make(button,'strong',title);
    button.onclick=()=>id==='shelter'?openAgentReplay(buildShelterFlow(state.readings),{round:1}):exploreCase(id);
  }
}
const sampleAnswers={
  water:[[25,30],1],waste:[[90,55],0],health:[[12,13],0],
  crisis:[[60,35],0],energy:[[3,2],0]
};
function exploreCase(id){
  const c=activeCase(id),traceId=Date.now().toString(36);
  const packets=c.rounds.map((r,i)=>{
    const request={request_id:traceId+'-'+i,from:'education.integration',to:id,activity:id,
      case_index:i,sites:c.names,fields:c.columns.slice(1)};
    return {request,reply:requestLessonData(request,c)};
  });
  const demo=caseEvidence(id,c);
  const {first,guided,transfer}=demo;
  const steps=[
    ['وكيل المنهاج','هدف التعلّم',()=>el('p',c.skill)],
    ['وكيل الربط','طلب بيانات المجال',()=>{el('p','يطلب وكيل الربط '+c.columns.slice(1).join(' و')+' لكلّ من '+c.names.join(' و')+'.');packet(packets[0].request)}],
    ['فريق '+(id==='water'?'المياه':c.domain),'ردّ فريق المدينة',()=>{data(0);packet(packets[0].reply)}],
    ['وكيل تصميم النشاط','مهمّة الطالب',()=>{el('p',c.prompt);data(0);el('h3','إجابة أولى توضيحية');el('blockquote',answerText(c,first))}],
    ['وكيل الإرشاد','الخطأ والتلميح',()=>{el('p',first.passed?'الإجابة الأولى صحيحة.':first.issues.join(' '));el('blockquote',demo.hint);el('h3','جواب المثال بعد التلميح');el('p',answerText(c,guided))}],
    ['وكيل التقييم','حالة جديدة دون تلميح',()=>{data(1);packet(packets[1].reply);el('h3','محاولة توضيحية مستقلة');el('blockquote',answerText(c,transfer));el('p',transfer.passed?'وافق الحساب والاختيار بيانات الحالة الجديدة.':transfer.issues.join(' '))}]
  ];
  if(id==='water'){
    const municipalRequest={request_id:traceId+'-budget',from:'education.integration',to:'municipal_services',action:'get_irrigation_budget'};
    const reply={in_reply_to:municipalRequest.request_id,source:municipalRequest.to,data_mode:'demo',funded_gardens:1};
    steps.splice(1,0,['وكيل الربط والبلدية','ميزانية تحديث الريّ',()=>{el('p','تسمح ميزانية البلدية بتحديث حديقة واحدة.');packet(municipalRequest);packet(reply)}]);
  }
  function data(i){
    const reply=packets[i].reply;roundTable({columns:reply.columns,names:reply.sites},{data:reply.rows});
  }
  function packet(payload){
    const details=el('details','');make(details,'summary',payload.in_reply_to?'بيانات الردّ · JSON':'بيانات الطلب · JSON');
    make(details,'pre',JSON.stringify(payload,null,2)).dir='ltr';
  }
  function page(i){
    show(c.title);modal.classList.add('replay');
    const [agent,title,render]=steps[i];el('small','جولة توضيحية · '+num(i+1)+' من '+num(steps.length));
    el('h3',agent+' · '+title);render();
    if(i)action('السابق',()=>page(i-1));
    action(i===steps.length-1?'شاشة المعلّم · مثال توضيحي':'التالي',()=>i===steps.length-1?teacherView(id,demo):page(i+1));
    action('تعديل بيانات المجال',()=>editCase(id));
    if(state.scenarios?.[id]?.before)action('قارن الرحلتين',()=>compareCase(id));
    action('جرّب النشاط بنفسك',()=>startCase(id));
    action('اختيار نشاط آخر',exploreActivities);
  }
  page(0);
}
function shelterTourReport(trip){
  show('شاشة المعلّم');modal.classList.add('replay');
  addExperimentReportButton(()=>openExperimentReport('shelter'));
  el('small','نشاط المظلّة · محاولة توضيحية');
  el('h3','ما الذي احتاجه الطالب؟');el('blockquote','أقترح مظلّة عند '+trip.stops[0].name+'.');
  el('p','اختار موقعًا وأغفل الدليل العددي.');
  el('h3','سؤال المرشد');el('blockquote',trip.example.question);
  el('h3','بعد التلميح');el('blockquote',trip.example.argument);
  el('h3','مسألة جديدة دون تلميح');el('p','المكتبة: ٩٠ منتظرًا و٥ دقائق. السوق: ٤٠ منتظرًا و١٥ دقيقة.');
  el('blockquote','أوصي بالسوق لأنّ مدة الانتظار فيه ١٥ دقيقة، أي ثلاثة أضعاف المكتبة. أعطي الأولوية لمن ينتظر مدة أطول.');
  el('p','تقدير توضيحي: ربط الطالب المدة بالموقع وفسّر أولويته باستقلالية. للحصة القادمة اطلب منه الدفاع عن المكتبة بمعيار عدد المنتظرين.');
  action('جرّب النشاط بنفسك',run);action('عرض محاولتي المحفوظة',()=>teacherView('shelter'));action('اختيار نشاط آخر',exploreActivities);
}
document.querySelector('#present').onclick=exploreActivities;

function activeCase(id){
  return {...cases[id],rounds:state.scenarios?.[id]?.rounds||cases[id].rounds};
}
function caseEvidence(id,c){
  const base=cases[id],firstRound=c.rounds[0],second=c.rounds[1];
  function best(r){return r.results.indexOf((r.lower?Math.min:Math.max)(...r.results))}
  const first=assess(c,firstRound,...sampleAnswers[id]);
  const guided=assess(c,firstRound,firstRound.results,best(firstRound));
  const baseline=base.rounds[1];
  const transfer=id==='energy'?assess(c,second,[2,4],1):assess(c,second,baseline.results,best(baseline));
  function cue(round,index){
    const [a,b]=round.data[index];
    const cues={water:'احسب '+a+' × '+b+' ÷ ١٠٠',energy:'اضرب '+a+' كيلوواط في '+b+' ساعات',health:'ميّز ساعة البدء '+a+' عن ساعة الانتهاء '+b,waste:'اطرح '+a+' من '+b,crisis:'احسب الفاصل بالدقائق من '+a+' إلى '+b};
    return c.names[index]+' — '+cues[id]+'.';
  }
  const missing=first.values.findIndex((v,i)=>v!==firstRound.results[i]);
  const hint=first.passed?'الحساب والاختيار صحيحان؛ انتقل إلى الحالة المستقلة.':missing<0?'الحساب صحيح. راجع معيار اختيار الموقع في السؤال.':cue(firstRound,missing);
  const retry=second.results.findIndex((v,i)=>v!==transfer.values[i]);
  const recommendation=transfer.passed?'انتقل إلى حالة ثالثة واطلب شرح طريقة المقارنة بين '+c.names.join(' و')+'.':retry<0?'درّب الطالب على تطبيق معيار الاختيار بعد الحساب.':'أعد تمثيل بيانات الحالة المستقلة مع الطالب: '+cue(second,retry);
  return {first,guided,transfer,hint,recommendation,rounds:c.rounds};
}
function editCase(id){
  const c=activeCase(id);
  show('تعديل بيانات '+c.domain);modal.classList.add('replay');
  el('p','عدّل الحالة الأولى لاختبار التلميح، أو الحالة المستقلة لاختبار توصية المعلّم. تبقى إجابات المثال ثابتة عند المقارنة.');
  const form=el('form',''),groups=[];
  for(const [index,r] of c.rounds.entries()){
    make(form,'h3',index?'المسألة المستقلة':'المحاولة الأولى');
    groups.push(r.data.map((row,i)=>{
      const fields=make(form,'fieldset');make(fields,'legend',c.names[i]);
      return row.map((value,j)=>{
        const label=make(fields,'label',c.columns[j+1]);const input=make(label,'input');
        input.required=true;input.value=value;input.dir='ltr';input.name=[id,index,i,j].join('-');
        input.type=id==='crisis'?'time':'text';if(id!=='crisis')input.inputMode='numeric';
        input.oninput=()=>input.setCustomValidity('');return input;
      });
    }));
  }
  make(form,'button','تشغيل الرحلة ومقارنة النتائج');
  form.onsubmit=e=>{
    e.preventDefault();
    const rounds=[];
    for(const [index,rows] of groups.entries()){
      const data=[];
      for(const row of rows){
        const vals=row.map(input=>input.value.trim().replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n)));
        const invalid=(input,msg)=>{input.setCustomValidity(msg);input.reportValidity();input.setCustomValidity('')};
        if(id!=='crisis'){
          for(let i=0;i<2;i++){
            if(!/^\d+$/.test(vals[i])||Number(vals[i])>1000000){invalid(row[i],'أدخل عددًا صحيحًا بين صفر ومليون.');return}
            vals[i]=Number(vals[i]);
          }
        }
        const [a,b]=vals;
        if(id==='water' && b>100){invalid(row[1],'النسبة من صفر إلى مئة.');return}
        if(id==='health'&&(a>23||b>23||b<a)){invalid(row[1],'أدخل ساعات اليوم بالترتيب من صفر إلى ٢٣.');return}
        if((id==='waste'||id==='crisis')&&b<a){invalid(row[1],'القيمة النهائية يجب أن تساوي الأولى أو تتجاوزها.');return}
        data.push(vals);
      }
      rounds.push(readingRound(id,data));
    }
    if(JSON.stringify(rounds)===JSON.stringify(c.rounds)){invalidChange();return}
    state.scenarios ||= {};state.scenarios[id]={before:c.rounds,rounds};save();
    document.dispatchEvent(new Event('scenariochange'));sendSchoolDelivery(id);
  };
  function invalidChange(){const input=groups[0][0][0];input.setCustomValidity('غيّر قيمة للمقارنة.');input.reportValidity();input.setCustomValidity('')}
  action('عودة للجولة',()=>exploreCase(id));
}
function compareCase(id){
  const c=activeCase(id),before={...c,rounds:state.scenarios[id].before};
  const old=caseEvidence(id,before),now=caseEvidence(id,c);
  show('مقارنة رحلتي '+c.domain);modal.classList.add('replay','comparison');
  el('p','الأجوبة التوضيحية نفسها في الرحلتين. القيم الملوّنة تغيّرت في ردّ الفريق.');
  const table=el('table','');table.className='trip-comparison';
  const head=table.createTHead().insertRow();['قبل التعديل','بعد التعديل'].forEach(t=>make(head,'th',t));
  const body=table.createTBody();
  function section(t){const th=make(body.insertRow(),'th',t);th.colSpan=2}
  for(const [k,title] of ['ردّ الفريق · الحالة الأولى','ردّ الفريق · المسألة المستقلة'].entries()){
    section(title);
    c.names.forEach((name,i)=>{
      const row=body.insertRow();
      for(const lesson of [before,c]){
        const cell=row.insertCell();make(cell,'b',name);
        lesson.rounds[k].data[i].forEach((v,j)=>{
          const line=make(cell,'div',c.columns[j+1]+' · ');const value=make(line,'span',String(v));
          if(lesson===c&&before.rounds[k].data[i][j]!==v)value.className='changed-reading';
        });
      }
    });
  }
  for(const [title,read] of [['تلميح المرشد',x=>x.hint],['المحاولة المستقلة',x=>x.transfer.passed?'حلّها باستقلالية.':x.transfer.issues.join(' ')],['توصية المعلّم للحصة القادمة',x=>x.recommendation]]){
    section(title);const row=body.insertRow();for(const item of [old,now])row.insertCell().textContent=read(item);
  }
  action('بيانات نشاط الطالب بعد التعديل',()=>{
    show('بيانات نشاط الطالب · '+c.domain);
    el('p',c.prompt);
    c.rounds.forEach((round,i)=>{
      const reply=requestLessonData({activity:id,to:id,request_id:id+'-preview-'+i,case_index:i},c);
      el('h3',i?'المسألة المستقلة':'المحاولة الأولى');roundTable({names:reply.sites,columns:reply.columns},{data:reply.rows});
    });
    action('العودة إلى المقارنة',()=>compareCase(id));
  });
  action('افتح الرحلة المعدّلة',()=>exploreCase(id));action('شاشة المعلّم · مثال توضيحي',()=>teacherView(id,now));action('تعديل بيانات المجال',()=>editCase(id));
}

function renderCityDomains(){
  let list=document.querySelector('#other-domain-data');
  if(!list){list=make(document.querySelector('#city'),'div');list.id='other-domain-data';list.className='activity-picker'}
  list.replaceChildren();
  for(const id of Object.keys(cases)){
    const c=activeCase(id),card=make(list,'button');
    make(card,'strong',c.domain);make(card,'small',c.names[0]+' · '+c.columns[1]+' '+c.rounds[0].data[0][0]);
    card.onclick=()=>exploreCase(id);
  }
}
document.addEventListener('scenariochange',renderCityDomains);
renderCityDomains();

function editMunicipalTarget(){
  ensureFlow();
  show('تعديل بيانات الخدمات البلدية');
  el('p','حدّد عدد المنتظرين الذين تريد البلدية خدمتهم يوميًا بالمظلّة. يقارن الطالب هدف البلدية بعدد المنتظرين عند كل موقف.');
  const form=el('form',''),label=make(form,'label','هدف الخدمة اليومي · عدد الأشخاص');
  const input=make(label,'input');input.inputMode='numeric';input.pattern='[0-9٠-٩]+';input.required=true;input.value=state.dailyTarget||0;
  input.oninput=()=>input.setCustomValidity('');
  make(form,'button','تطبيق الهدف ومقارنة الرحلتين');
  form.onsubmit=e=>{
    e.preventDefault();
    const value=Number(input.value.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
    if(!Number.isSafeInteger(value)||value===(state.dailyTarget||0)){input.setCustomValidity('أدخل هدفًا جديدًا صحيحًا.');input.reportValidity();return}
    state.previousTrip=tripSnapshot(state.flow);state.dailyTarget=value;
    if(state.stage!=='write'&&state.revision.trim())state.draft=state.revision;
    state.flow=null;state.stage='write';state.revision='';ensureFlow();sendSchoolDelivery('municipality');
  };
}


// Store the exact payloads carried by the last delivery so the school can reopen it.
function sendSchoolDelivery(id){
  const linked=id==='school'||id==='municipality';
  let packets,rows,title;
  if(linked){
    const source=id==='school'?'transportation':'municipal_services';
    const messages=state.flow.events.map(e=>e.payload);
    const reply=messages.find(p=>p.source===source);
    packets=[{request:messages.find(p=>p.request_id===reply.in_reply_to),reply}];
    title='نشاط المظلّة';
    const snapshots=[state.previousTrip,tripSnapshot(state.flow)];
    rows=snapshots[0].stops.map((s,i)=>[s.name,...snapshots.map(t=>{
      const stop=t.stops[i];return num(stop.avg_daily_waiting_people)+' منتظرًا يوميًا · '+num(stop.avg_wait_minutes)+' دقائق';
    })]);
    rows.push(['هدف البلدية',...snapshots.map(t=>t.target?num(t.target)+' شخصًا يوميًا':'غير محدّد')]);
    rows.push(['سؤال المرشد',...snapshots.map(t=>t.example.question)],['حجّة الطالب التوضيحية',...snapshots.map(t=>t.example.argument)],['توصية المعلّم',...snapshots.map(shelterAdvice)]);
  }else{
    const current=activeCase(id),prior={...current,rounds:state.scenarios[id].before};
    title=current.title;
    packets=current.rounds.map((_,i)=>{
      const request={request_id:id+'-'+Date.now()+'-'+i,from:'education.integration',to:id,activity:id,case_index:i,sites:current.names,fields:current.columns.slice(1)};
      return {request,reply:requestLessonData(request,current)};
    });
    rows=[];
    packets.forEach(({reply},i)=>reply.sites.forEach((name,j)=>{
      const values=row=>row.map((v,k)=>reply.columns[k+1]+' '+v).join(' · ');
      rows.push([(i?'المسألة المستقلة':'النشاط الأول')+' · '+name,values(prior.rounds[i].data[j]),values(reply.rows[j])]);
    }));
    const results=[caseEvidence(id,prior),caseEvidence(id,current)];
    rows.push(['تلميح المرشد',...results.map(r=>r.hint)],['المحاولة المستقلة',...results.map(r=>r.transfer.passed?'صحيحة دون تلميح':r.transfer.issues.join(' '))],['توصية المعلّم',...results.map(r=>r.recommendation)]);
  }
  keepDelivery({id,title,packets,rows,tripId:crypto.randomUUID(),savedAt:Date.now()});
}
function showSchoolDelivery(delivery){
  show('المدرسة · '+delivery.title);modal.classList.add('replay','comparison');
  el('p','بيانات مدينة تجريبية ومحاولة طالب توضيحية.');
  const table=el('table','');table.className='trip-comparison';
  const header=table.createTHead().insertRow();['قبل التعديل','بعد وصول الردّ'].forEach(t=>make(header,'th',t));
  const body=table.createTBody();
  for(const [label,before,after] of delivery.rows){
    make(body.insertRow(),'th',label).colSpan=2;
    const row=body.insertRow();row.insertCell().textContent=before;
    const cell=row.insertCell();cell.textContent=after;
    if(before!==after)cell.className='delivery-change';
    else if(label==='توصية المعلّم')make(cell,'small','بقيت التوصية نفسها.');
  }
  const details=el('details','');make(details,'summary','الطلب والردّ اللذان استند إليهما النشاط');make(details,'pre',JSON.stringify(delivery.packets,null,2)).dir='ltr';
  action('عودة إلى أرشيف المجال',()=>schoolArchive(delivery.tripId));
  action('أعد عرض رحلة البيانات',()=>{modal.close();document.dispatchEvent(new CustomEvent('schooldelivery',{detail:delivery}))});
}

