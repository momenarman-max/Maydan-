const profileButton=document.createElement('button');
profileButton.className='outline';
if(learner){const name=document.createElement('bdi');name.translate=false;name.textContent=learner.name;profileButton.append(name,' · تبديل الطالب')}else profileButton.textContent='دخول الطالب';
document.querySelector('header .user').replaceWith(profileButton);
profileButton.onclick=()=>askName();
function askName(resume){
  show('دخول الطالب',false);
  el('p','يظهر هذا الرمز للمعلّم مع إجاباتك. احتفظ به أو اختر رمزًا مستعارًا آخر، وتجنّب كتابة اسمك الحقيقي.');
  const form=el('form',''), label=make(form,'label','رمز العرض'), input=make(label,'input');
  input.value='S-'+crypto.randomUUID().slice(0,8).toUpperCase();
  input.maxLength=60;input.required=true;input.autocomplete='off';input.autofocus=true;
  make(form,'button','ابدأ بهذا الرمز').className='primary-login';
  const recover=make(form,'details');make(recover,'summary','استرجاع حسابي من جهاز آخر');
  const secret=make(make(recover,'label','رمز الاسترجاع الخاص'),'input');secret.dir='ltr';secret.maxLength=22;secret.autocomplete='off';
  if(learner){const own=el('details','');make(own,'summary','رمزي الخاص للانتقال إلى جهاز آخر');make(own,'p','احتفظ بهذا الرمز لنفسك. يفتح محاولاتك من جهاز آخر.');make(own,'code',recoveryCode(learner.token)).translate=false}
  if(!localNative)el('p','التخزين الدائم غير متاح على هذا الجهاز. احتفظ برمزك لاستعادة المحاولات المرسلة.');
  // On a shared presentation device, resume an existing demo and its assigned work.
  const restore=el('button','استئناف تجربة محفوظة على هذا الجهاز');
  restore.onclick=async()=>{
    restore.disabled=true;
    const saved=el('section','');let found=0;
    try{
      for(const key of appStore.keys().filter(k=>k.startsWith('citylab-progress-'))){
        const token=key.slice('citylab-progress-'.length);
        if(token===learner?.token)continue;
        const response=await fetch('/api/practice',{headers:{'X-Learner-Key':token}});
        if(!response.ok)throw Error();
        const [record]=await response.json();
        if(!record||!record.name.endsWith('· تجربة')||!saved.isConnected)continue;
        found++;
        make(saved,'button',record.name+' · '+record.student.slice(0,4)).onclick=()=>{
          appStore.setItem('citylab-learner',JSON.stringify({name:record.name,token}));
          location.reload();
        };
      }
      if(!found)make(saved,'p','لا توجد تجربة أخرى لها تمرين محفوظ على هذا الجهاز.');
    }catch{saved.replaceChildren();restore.disabled=false;make(saved,'p','تعذّر تحميل التجارب المحفوظة.')}
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const name=input.value.trim();if(!name){input.focus();return}
    const token=secret.value.trim()?recoveryToken(secret.value.trim()):crypto.randomUUID();
    if(!token){recover.open=true;secret.setCustomValidity(cityLanguage.translated('راجع رمز الاسترجاع'));secret.reportValidity();secret.oninput=()=>secret.setCustomValidity('');return}
    const next={name,token};
    if(!learner && resume && pendingActivity==='shelter' && state.flow?.events.some(e=>e.payload.method==='GET')){
      appStore.setItem('citylab-progress-'+next.token,JSON.stringify({
        goal:state.goal,lesson:state.lesson,flow:{...state.flow,events:state.flow.events.filter(e=>e.agent<3),shelterTransfer:null},readings:state.readings
      }));
    }
    appStore.setItem('citylab-learner',JSON.stringify(next));
    if(!appStore.persistent){
      learner=next;key='citylab-progress-'+token;state=readLessonState(key);outboxKey='citylab-outbox-'+token;
      profileButton.textContent=name+' · تبديل الطالب';modal.close();
      const room=new URLSearchParams(location.search).get('room');
      if(room)studentRoom(room.toUpperCase());else if(resume){if(cases[pendingActivity])startCase(pendingActivity);else run()}
      return;
    }
    if(resume)tabStore.setItem('citylab-resume',pendingActivity);
    location.reload();
  };
  if(!modal.open)modal.showModal();
  input.focus({preventScroll:true});
}
let pendingActivity='shelter';
const syncNote=document.createElement('p');
syncNote.setAttribute('role','status');modal.append(syncNote);
let outboxKey=learner?'citylab-outbox-'+learner.token:'';
function evidenceRows(id){
  if(id==='shelter'){
    const coach=state.flow.events.findLast(e=>e.agent===3)?.payload;
    if(!coach)return [];
    const missing=Object.entries({mentions_site:'الموقع',uses_city_number:'رقم من البيانات',explains_priority:'سبب الأولوية'}).filter(([k])=>!coach.signals[k]).map(([,v])=>v);
    const follow=state.flow.shelterTransfer;
    return [...photoRows(state.flow),['المسوّدة الأولى',coach.draft],['مؤشرات تحتاج مراجعة',missing.join('، ')||'ظهرت مؤشرات الموقع والدليل والتعليل.'],['التلميح الذي أخذه',coach.question],['بعد التلميح',state.stage==='done'?state.revision:'بانتظار المراجعة'],['المسألة الجديدة دون تلميح',follow?.text||'لم تُسلّم بعد'],['نتيجة المتابعة',follow?'كتب الطالب توصيته باستقلالية. يراجع المعلّم دقّة الدليل وتعليل الاختيار.':'بانتظار المحاولة المستقلة']];
  }
  const c=cases[id], log=state.lessons[id];
  const result=a=>a.passed?'القيم والاختيار صحيحان.':a.issues.join(' ');
  const reasonRows=[['طريقة المقارنة في المحاولة الأولى',log.first],['طريقة المقارنة بعد التلميح',log.guided],['طريقة المقارنة في المسألة الجديدة',log.transfer]].filter(([,a])=>a?.basis).map(([label,a])=>[label,[a.passed?'القيم والاختيار صحيحان.':result(a),a.basis,a.reasonIssue].filter(Boolean).join(' · ')]);
  return [...reasonRows,...photoRows(log),...(log.workedSeen?[['الدعم الإضافي','راجع مثالًا محلولًا قبل المسألة الجديدة.']]:[]),...(log.prediction?[['توقّعي قبل الحلّ',[log.prediction.name,log.prediction.reason].filter(Boolean).join(' · ')]]:[]),...(log.transfer?.explanation?[['تفسيري للمسألة الجديدة',log.transfer.explanation]]:[]),['المحاولة الأولى',answerText(c,log.first)],['مراجعة المحاولة الأولى',result(log.first)],['التلميح الذي أخذه',log.hint||'لم يحتج إلى تلميح'],['بعد التلميح',log.guided?answerText(c,log.guided)+' — '+result(log.guided):log.hint?'بانتظار المحاولة التالية':'حلّها من أول مرة'],['المسألة الجديدة دون تلميح',log.transfer?answerText(c,log.transfer):'لم تُسلّم بعد'],['نتيجة المتابعة',log.transfer?(log.transfer.passed?'حلّ المسألة الجديدة باستقلالية.':result(log.transfer)):'بانتظار المحاولة المستقلة'],['اقتراح للحصة القادمة',log.transfer?.passed?'اطلب من الطالب شرح طريقته في مثال ثالث.':log.transfer?c.teach:'تابع المحاولة المستقلة قبل اختيار التمرين القادم.']];
}
const readQueue=()=>readStore(outboxKey,{});
function queueEvidence(activity){
  const queue=readQueue();
  queue[activity]={name:learner.name,activity,rows:evidenceRows(activity)};
  appStore.setItem(outboxKey,JSON.stringify(queue));
  flushEvidence();
}
let syncing=false,nextSyncAt=0;
async function flushEvidence(){
  if(!learner||syncing||Date.now()<nextSyncAt)return;
  syncing=true;
  try{
    for(let item;(item=Object.values(readQueue())[0]);){
      syncNote.textContent='جارٍ إرسال المحاولة للمعلّم…';
      const response=await fetch('/api/attempt',{method:'POST',headers:{'Content-Type':'application/json','X-Learner-Key':learner.token},body:JSON.stringify(item)});
      if(response.status===429){
        const seconds=Math.max(1,Number(response.headers.get('Retry-After'))||60);
        nextSyncAt=Date.now()+seconds*1000;syncNote.textContent='بلغت المحاولات الحدّ المؤقت. ستُرسل المحاولة بعد انتهاء المهلة.';
        setTimeout(flushEvidence,seconds*1000+50);return;
      }
      if(!response.ok)throw Error();
      const queue=readQueue();
      if(JSON.stringify(queue[item.activity])===JSON.stringify(item))delete queue[item.activity];
      appStore.setItem(outboxKey,JSON.stringify(queue));
      syncNote.textContent='وصلت المحاولة إلى شاشة المعلّم.';
    }
  }catch{syncNote.textContent='المحاولة محفوظة على الجهاز. سنعيد إرسالها عند الاتصال.';setTimeout(flushEvidence,15000)}
  finally{syncing=false}
}
addEventListener('online',flushEvidence);
flushEvidence();
function renderOverview(host,records,onError){
  host.replaceChildren();
  make(host,'h3','تفاصيل النتائج حسب النشاط');
  make(host,'p','الأخطاء من المحاولة الأولى. يُحسب كل طالب مرة لكل نوع خطأ في النشاط.');
  const wrap=make(host,'div');wrap.style.overflowX='auto';
  const table=make(wrap,'table'),header=table.createTHead().insertRow();
  for(const label of ['النشاط','أكثر خطأ شيوعًا','حلّوا باستقلالية من الذين سلّموا المسألة الجديدة','للحصة القادمة'])make(header,'th',label);
  const body=table.createTBody();
  for(const id of ['shelter',...Object.keys(cases)]){
    const group=records.filter(r=>r.activity===id).map(learningSignals),freq=new Map();
    for(const {errors} of group)for(const error of errors)freq.set(error,(freq.get(error)||0)+1);
    const max=Math.max(0,...freq.values()),top=[...freq].filter(([,n])=>n===max).map(([s])=>s);
    const submitted=group.filter(r=>r.submitted).length,passed=group.filter(r=>r.passed).length,pending=group.filter(r=>r.ungraded).length;
    const row=body.insertRow();
    make(row,'th',cases[id]?.title||'مظلّة واحدة');
    const errorsCell=make(row,'td',top.length?'':group.length?'لم يُرصد خطأ في المحاولة الأولى':'لم تصل محاولات');
    for(const s of top)make(errorsCell,'button','درّب المجموعة · '+s+' ('+num(max)+')').onclick=()=>onError(id,s);
    make(row,'td',submitted?num(passed)+' من '+num(submitted)+(pending?' · بانتظار تقييم '+num(pending):''):'لم تُسلّم مسألة جديدة');
    let advice='بانتظار إجابات الطلاب.';
    if(top.length||submitted>passed+pending)advice=cases[id]?.teach||'اكتب مع الصف توصية تسمّي الموقع وتربط رقمًا بسبب الأولوية.';
    else if(pending)advice='اقرأ الحجج المستقلة وسجّل تقديرك.';
    else if(group.length)advice=passed?'جرّب مثالًا ثالثًا واطلب تفسير الاختيار.':'تابع تسليم المسألة الجديدة.';
    make(row,'td',advice);
  }
}
function teacherAccounts(host){
  const box=make(host,'details');const title=make(box,'summary','صلاحيات المعلّمين');let ready=false;
  box.ontoggle=async()=>{
    if(!box.open||ready)return;
    const response=await fetch('/api/teachers',{cache:'no-store'});if(!response.ok){box.hidden=true;return}
    ready=true;
    make(box,'p','المعلّم المضاف يدير حصصه وطلاب تلك الحصص بعد تسجيل الدخول.');
    const form=make(box,'form'),email=roomField(form,'بريد حساب المعلّم');email.type='email';make(form,'button','أضف المعلّم');
    const list=make(box,'div'),note=make(box,'p');note.setAttribute('role','status');
    async function change(action,value){
      const saved=await fetch('/api/teachers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:value,action})});
      if(!saved.ok){note.textContent='تعذّر حفظ التغيير.';return}
      const refreshed=await fetch('/api/teachers');render(await refreshed.json());email.value='';note.textContent='تم حفظ التغيير.';
    }
    function render(emails){list.replaceChildren();for(const address of emails){const row=make(list,'p');make(row,'bdi',address).translate=false;roomButton(row,'سحب الصلاحية',()=>change('revoke',address))}}
    form.onsubmit=e=>{e.preventDefault();change('grant',email.value.trim()).catch(()=>{note.textContent='تعذّر حفظ التغيير.'})};render(await response.json());
  };
}
function classroom(){
  show('شاشة المعلّم');
  const demoAccess=demoLink(panel);
  const toolsStart=demoAccess;
  action('استوديو الحصة',lessonStudio);
  action('استمرارية التعليم',()=>{modal.close();location.hash='hebron';document.querySelector('#hebron').scrollIntoView()});
  addExperimentReportButton(()=>openExperimentReport(activity));
  const status=el('p','جارٍ تحميل المحاولات…'), overview=el('section',''),filters=el('section',''), detail=el('section','');
  const nav=document.createElement('div');nav.className='teacher-sections';
  const tools=el('div',''),summary=el('div',''),individual=el('div',''),later=el('div','');
  while(toolsStart.nextElementSibling!==status)tools.append(toolsStart.nextElementSibling);
  status.after(nav);summary.append(overview);individual.append(filters,detail);
  const library=el('div','');teacherSubjectLibrary(library);
  const banner=document.createElement('section');banner.className='teacher-banner';status.before(banner);
  const copy=make(banner,'div');copy.append(document.getElementById('dialog-title'));
  make(copy,'p','تابع إجابات حصّتك واختر الخطوة القادمة لكل طالب.');
  const commands=make(banner,'div');commands.className='teacher-commands';
  const startRoom=roomButton(commands,'حصصي ورموز الدروس',teacherRooms);startRoom.disabled=true;
  roomButton(later,'تجربة المياه · متابعة أسبوعية',()=>waterStudy.teacher());
  const browse=make(commands,'button','تصفّح الدروس');browse.onclick=()=>choose(library);

  tools.prepend(demoAccess);teacherAccounts(tools);
  let pulse,authorized=false;
  const groups=[[summary,'ملخّص الصف'],[library,'دروس المواد'],[individual,'سجلّ الطالب'],[later,'المتابعة والتعويض'],[tools,'أدوات المعلّم']];
  const picker=document.createElement('select');
  picker.setAttribute('aria-labelledby','dialog-title');
  groups.forEach(([,label],i)=>picker.add(new Option(label,String(i))));
  picker.onchange=()=>choose(groups[Number(picker.value)][0]);
  const choose=target=>{
    picker.value=String(groups.findIndex(([node])=>node===target));
    status.hidden=target===library||target===tools;
    groups.forEach(([node],i)=>{node.hidden=node!==target;nav.children[i].setAttribute('aria-pressed',String(node===target))});
    if(target===summary&&authorized)pulse?.refresh();
  };
  for(const [node,label] of groups)make(nav,'button',label).onclick=()=>choose(node);
  nav.append(picker);
  const desk=document.createElement('div');desk.className='class-desk';nav.before(desk);
  const work=document.createElement('div');work.className='class-content';desk.append(nav,work);
  for(const [node] of groups)work.append(node);
  status.className='class-sync';
  choose(new URLSearchParams(location.search).get('tab')==='lessons'?library:summary);
  const dashboard=make(summary,'div');summary.prepend(dashboard);pulse=mountTeacherDesk(dashboard,teacherRooms);
  const overall=make(summary,'details');overall.className='overall-results';make(overall,'summary','نتائج الأنشطة عبر الحصص');overall.append(overview);
  roomButton(tools,'حصصي · ابدأ حصّة أو راجعها',teacherRooms);worksheet(tools);powerEntry(tools,'teacher');
  const practice=teacherPractice(overview,filters);
  const upcoming=document.createElement('section');
  upcoming.className='next-lesson';upcoming.hidden=true;overall.before(upcoming);
  const lessonPlan=nextLessonCard(upcoming,(id,error,rows)=>practice.preview(id,error,rows));
  // Error-specific drills open from the class overview. Keep their responses beside it.
  while(individual.firstElementChild!==filters){
    const section=individual.firstElementChild;
    (section.tagName==='DETAILS'?later:summary).append(section);
  }
  let cache=new Map(),timer,student='',activity='',shown='',initial=true;
  const active=()=>modal.open&&status.isConnected;
  const select=make(make(filters,'label','الطالب'),'select'), task=make(make(filters,'label','النشاط'),'select');
  select.translate=false;filters.hidden=true;
  function options(node,pairs,value){
    const signature=JSON.stringify(pairs);
    if(node.dataset.signature!==signature){
      node.replaceChildren();for(const [v,t] of pairs)make(node,'option',t).value=v;
      node.dataset.signature=signature;
    }
    if(pairs.some(([v])=>v===value))node.value=value;
    return node.value;
  }
  const retention=el('section','');later.append(retention);
  const refreshRetention=classRetention(retention,(who,id)=>{student=who;activity=id;choose(individual);renderStudent();detail.scrollIntoView({block:'start'})});
  const sampleRecord=make(individual,'section');sampleRecord.hidden=true;addExample(sampleRecord,'energy');demoLink(sampleRecord);
  const sampleLater=make(later,'section');addExample(sampleLater,'water');demoLink(sampleLater);
  let updateRecall;
  function renderStudent(){
    const records=[...cache.values()],students=new Map();
    for(const r of records)students.set(r.key.split('/')[1],r.name);
    filters.hidden=!students.size;sampleRecord.hidden=Boolean(students.size);
    student=options(select,[...students].map(([id,n])=>[id,n+' · '+id.slice(0,4)]),student);
    const group=records.filter(r=>r.key.split('/')[1]===student);
    activity=options(task,group.map(r=>[r.activity,cases[r.activity]?.title||'مظلّة واحدة']),activity);
    const r=group.find(r=>r.activity===activity),signature=r?r.key+r.version:'';
    if(signature===shown)return;
    const expanded=detail.querySelector('details')?.open&&shown.startsWith(r?.key);
    shown=signature;detail.replaceChildren();if(!r)return;
    updateRecall=recallTeacher(detail,r);
    const e=Object.fromEntries(r.rows),s=learningSignals(r);
    make(detail,'h3',!s.submitted?'بانتظار حلّ المسألة الجديدة':s.ungraded?'الحجّة المستقلة بانتظار تقييمك':s.passed?'حلّ المسألة الجديدة لحاله':'يحتاج تدريبًا إضافيًا');
    for(const title of ['طريقة المقارنة في المحاولة الأولى','طريقة المقارنة بعد التلميح','طريقة المقارنة في المسألة الجديدة'])if(e[title]){make(detail,'h4',title);make(detail,'p',e[title])}
    const support=make(detail,'section');make(support,'h3','وكيل أداء الطالب');
    const skills=group.filter(rec=>{const x=learningSignals(rec);return x.submitted&&!x.ungraded&&!x.passed});
    make(support,'p',skills.length?'مهارات تحتاج متابعة بعد محاولة مستقلة':'لا توجد مهارة مسجّلة بإجابة مستقلة غير موفّقة');
    for(const rec of skills)make(support,'p',cases[rec.activity]?.skill||'بناء حجّة بالدليل');
    make(support,'h4','وكيل التعلّم المخصّص');
    make(support,'p',s.passed?'اشرح طريقتك لزميل ثم اختبرها في مثال جديد.':cases[activity]?.hint||'راجع ارتباط الرقم بالموقع وسبب الأولوية.');
    const photoLabels=['الصورة قبل الإجابة الأولى','الصورة بعد التلميح','الصورة في المسألة المستقلة'];
    if(photoLabels.some(label=>e[label])){
      const trace=make(detail,'section');make(trace,'h3','من استكشاف الصورة إلى الإجابة');
      for(const [clicks,answer] of photoLabels.map((l,i)=>[l,['المحاولة الأولى','بعد التلميح','المسألة الجديدة دون تلميح'][i]])){
        if(!e[clicks])continue;
        make(trace,'h4',clicks);make(trace,'p',e[clicks]);
        const response=e[answer]||(activity==='shelter'&&answer==='المحاولة الأولى'?e['المسوّدة الأولى']:'');
        if(response)make(trace,'blockquote',response);
        if(clicks===photoLabels[0]&&e[photoLabels[1]])make(trace,'p',e['التلميح الذي أخذه']);
      }
    }
    for(const label of ['توقّعي قبل الحلّ','بعد التلميح','الدعم الإضافي','تفسيري للمسألة الجديدة'])if(e[label]){make(detail,'h4',label);make(detail,'blockquote',e[label]).translate=label==='بعد التلميح'}
    make(detail,'h3','وين احتاج مساعدة؟');make(detail,'p',e['مراجعة المحاولة الأولى']||e['مؤشرات تحتاج مراجعة']);
    make(detail,'h3','تلميح المرشد');make(detail,'p',e['التلميح الذي أخذه']);
    make(detail,'p',e['اقتراح للحصة القادمة']||'راجع دقّة الدليل وعلاقته بالاختيار.');
    const more=make(detail,'details');more.open=!!expanded;make(more,'summary','اقرأ إجابات الطالب');
    for(const [h,b] of r.rows.filter(([h])=>['المحاولة الأولى','المسوّدة الأولى','بعد التلميح','المسألة الجديدة دون تلميح','نتيجة المتابعة'].includes(h))){make(more,'h3',h);const answer=make(more,'blockquote',b);if(activity==='shelter'&&['المسوّدة الأولى','بعد التلميح','المسألة الجديدة دون تلميح'].includes(h)&&!b.startsWith('بانتظار')&&b!=='لم تُسلّم بعد')answer.translate=false}
    if(activity==='shelter'&&s.submitted){
      const grade=make(make(detail,'label','تقدير الحجّة المستقلة'),'select');
      options(grade,[['','بانتظار التقييم'],['pass','حجّة مدعومة ومفسّرة'],['practice','تحتاج تدريبًا إضافيًا']],r.grade||'');
      grade.onchange=async()=>{
        grade.disabled=true;
        try{const res=await fetch('/api/class?key='+encodeURIComponent(r.key),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:r.version,grade:grade.value})});if(!res.ok)throw Error();status.textContent='حُفظ التقييم. سيظهر في الملخّص خلال ثوانٍ.'}
        catch{grade.value=r.grade||'';status.textContent='تعذّر حفظ التقييم. تحقّق من أحدث محاولة وأعد الاختيار.'}
        finally{grade.disabled=false}
      };
    }
  }
  select.onchange=()=>{student=select.value;renderStudent()};
  task.onchange=()=>{activity=task.value;renderStudent()};
  async function poll(){
    if(!active())return;
    try{
      const response=await fetch('/api/class');if(!active())return;
      if(response.status===401||response.status===403){
        lessonPlan.clear();overview.replaceChildren();retention.replaceChildren();sampleRecord.hidden=false;practice.clear();filters.hidden=true;detail.replaceChildren();
        authorized=false;pulse.example();startRoom.disabled=false;startRoom.textContent='افتح صفّ العرض';startRoom.onclick=()=>demoClass('cases');
        overall.hidden=true;status.textContent=response.status===401?'هذه بيانات صفّ تجريبي. سجّل الدخول لعرض حصصك ورموزها.':'هذا الحساب يعرض الصفّ التجريبي. اطلب من مالك المنصّة إضافة بريدك إلى المعلّمين لفتح حصصك.';
        if(response.status===401){
          const a=make(commands,'a','دخول المعلّم');
          a.className='story-link';a.target='_top';
          const tab=new URLSearchParams(location.search).get('tab');
          a.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/?view=class'+(['rooms','lessons'].includes(tab)?'&tab='+tab:''));
          commands.prepend(a);
          browse.hidden=true; // Subject lessons remain available in the section switcher.
        }
        return;
      }
      if(!response.ok)throw Error();
      if(!authorized&&new URLSearchParams(location.search).get('tab')==='rooms'){
        await teacherRooms();
        return;
      }
      authorized=true;startRoom.disabled=false;void pulse.refresh();
      if(response.headers.get('X-Class-Scope')==='rooms'){
        overall.hidden=true;status.textContent='تظهر هنا حصصك وتسليمات طلابها.';
        for(const [i,[node]] of groups.entries())if(node!==summary&&node!==library){nav.children[i].hidden=true;picker.options[i].hidden=true;picker.options[i].disabled=true}
        for(const child of summary.children)if(child!==dashboard)child.hidden=true;
        timer=setTimeout(poll,5000);return;
      }
      const list=await response.json(),next=new Map();
      for(const entry of list){
        if(!active())return;
        let rec=cache.get(entry.key);
        if(!rec||rec.version!==entry.version){
          const res=await fetch('/api/class?key='+encodeURIComponent(entry.key));if(!res.ok)throw Error();
          rec={...await res.json(),...entry};
        }
        next.set(entry.key,rec);
      }
      if(!active())return;
      if(initial||cache.size!==next.size||[...next].some(([k,v])=>cache.get(k)!==v)){
        cache=next;initial=false;renderOverview(overview,[...cache.values()],(id,error)=>practice.preview(id,error,[...cache.values()]));renderStudent();
      }
      if(!modal.querySelector('[data-energy-results]')){
        const energy=make(later,'button','إجابات مهمّة الطاقة التعويضية');energy.dataset.energyResults='true';energy.onclick=openEnergySubmissions;
        later.prepend(energy);
      }
      status.textContent='تحديث تلقائي كل ٥ ثوانٍ'+(next.size?'':' · بانتظار أول تسليم');
      await updateRecall?.();await practice.refresh();const rows=[...cache.values()];
      const [recalls,energy]=await Promise.all([refreshRetention(rows),fetch('/api/hebron-energy')]);
      if(!energy.ok)throw Error();
      const submissions=await energy.json();if(active())lessonPlan.update(rows,submissions,recalls||[]);
    }catch{if(active())status.textContent='تعذّر التحديث. سنحاول مجددًا خلال ٥ ثوانٍ.'}
    if(active())timer=setTimeout(poll,5000);
  }
  modal.addEventListener('close',()=>clearTimeout(timer),{once:true});poll();
}
document.querySelector('#teacher').onclick=()=>classroom();
if(learner)installPracticeInbox();
const resumeId=tabStore.getItem('citylab-resume');
tabStore.removeItem('citylab-resume');
if(new URLSearchParams(location.search).get('view')==='class')document.addEventListener('DOMContentLoaded',classroom,{once:true});
else if(learner&&resumeId){if(cases[resumeId])startCase(resumeId);else run()}
