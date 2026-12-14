const classCards={
  water:['السادس','النسبة المئوية',12,'يحسب كمية التوفير باللتر ويفسّر أثر حجم الاستهلاك.'],
  energy:['التاسع','الكهرباء والطاقة',15,'يضرب القدرة في الزمن ويقارن الاستهلاك بوحدة كيلوواط ساعة.'],
  shelter:['الثامن','التعبير الكتابي',15,'يكتب توصية ويدعمها برقم ويربط الرقم بحاجة الركّاب.'],
  waste:['الخامس','القياس والبيانات',10,'يقارن مقدار الزيادة بعد طرح الوزن الأول.'],
  crisis:['الرابع','قياس الزمن',10,'يحسب عدد الدقائق عبر بداية الساعة.'],
  health:['الخامس','فهم المقروء',10,'يستخرج وقت البداية من إعلان ويدلّ على العبارة.'],
  waitmean:['السادس','الإحصاء',12,'يقسم مجموع الدقائق على عدد الرحلات.'],
  insulate:['السابع','الحرارة والتجربة العادلة',15,'يثبّت بقية الشروط ويقارن مقدار انخفاض الحرارة.'],
  factopinion:['السادس','قراءة النصوص الإعلامية',12,'يميّز الخبر من الرأي ويسمّي مصدرًا لفحص الخبر.']
};
const roomActions={ready:'وصلتني وبقدر أنفّذها',paper:'بحاجة لنسخة ورقية'};
async function roomApi(action,code='',body){
  const identity=learner||(!learner&&code&&readStore('field-guest-'+code,null));
  const response=await fetch('/api/sessions?'+new URLSearchParams({action,code}),{cache:'no-store',method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(identity?{'X-Learner-Key':identity.token}:{})},body:body?JSON.stringify(body):undefined});
  if(!response.ok)throw Error(response.status===404?'رابط الحصّة غير صالح.':response.status===403?'تحقّق من حساب الدخول.':response.status===409?'تغيّرت الحالة. حدّث الحصّة للاطّلاع على آخر تسليم.':'تعذّر الحفظ أو التحميل. راجع الحقول والاتصال.');return response.json();
}
function roomButton(host,title,fn){
  const b=make(host,'button',title);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){make(host,'p',e.message).setAttribute('role','alert')}finally{b.disabled=false}};return b;
}
function roomField(host,label,value='',long=false){
  const n=make(make(host,'label',label),long?'textarea':'input');n.value=value;n.required=true;n.maxLength=long?600:140;return n;
}
function roomForm(host,title,handler){
  const form=make(host,'form');const btn=make(form,'button',title);form.onsubmit=async e=>{e.preventDefault();btn.disabled=true;try{await handler()}catch(err){make(form,'p',err.message).setAttribute('role','alert')}finally{btn.disabled=false}};return form;
}
function roomInputs(form){const fields=document.createElement('div');form.prepend(fields);return fields}
async function curriculumCard(host,id,teacher){
  const card=make(host,'details');card.className='curriculum-card';make(card,'summary','بطاقة الدرس والمنهاج الفلسطيني');
  const [grade,unit,minutes,goal]=classCards[id];const body=make(card,'div');
  make(body,'p','هدف التعلّم · '+subjectLessons[id].title);make(body,'p','دليل الفهم · '+goal);make(body,'p','زمن النشاط · '+minutes+' دقيقة');
  let saved;try{saved=(await roomApi('cards')).find(x=>x.lesson===id)}catch{make(body,'p','تعذّر جلب حالة المراجعة.')}
  make(body,'strong',saved?'راجعه المعلّم مع الكتاب المستخدم':'ربط مقترح بانتظار مطابقة المعلّم مع الكتاب');
  make(body,'p',(saved?.grade||grade)+' · '+(saved?.unit||unit));
  if(saved)make(body,'p',saved.book+' · ص '+saved.page);
  const ref=make(body,'a','مرجع الكتب · مركز المناهج الفلسطيني');ref.href='https://pcd.edu.ps/';ref.target='_blank';ref.rel='noopener';
  if(!teacher)return;
  const form=roomForm(body,'اعتماد مطابقة الكتاب',async()=>{await roomApi('verify','',{lesson:id,grade:g.value,unit:u.value,book:b.value,page:p.value});await curriculumCard(host,id,true);card.remove()});
  const f=roomInputs(form),g=roomField(f,'الصفّ',saved?.grade||grade),u=roomField(f,'الوحدة في الكتاب',saved?.unit||unit),b=roomField(f,'اسم الكتاب والطبعة',saved?.book||''),p=roomField(f,'صفحات الدرس',saved?.page||'');
}
const roomUrl=code=>location.origin+'/?room='+encodeURIComponent(code);
function roomHeading(host,room){lessonIdentity(host,room.lesson);make(host,'p',(room.place==='university'?'جامعة في الخليل':'مدرسة في الخليل')+' · '+new Date(room.time).toLocaleDateString() )}
function lessonIdentity(host,id){
  const lesson=subjectLessons[id];
  make(host,'strong',subjectNames[lesson.sub]);
  make(host,'h3',lesson.title);
}
function lessonCode(host,code){
  const bar=make(host,'div');bar.className='lesson-code';
  const label=make(bar,'code',code);label.dir='ltr';label.translate=false;
  const copy=roomButton(bar,'نسخ الرمز',async()=>{
    try{await navigator.clipboard.writeText(code);copy.textContent='نُسخ الرمز'}
    catch{const r=document.createRange();r.selectNodeContents(label);const selection=getSelection();selection.removeAllRanges();selection.addRange(r);copy.textContent='انسخ النص المحدّد'}
  });
}
async function teacherRooms(){
  show('حصصي');const h=el('section','');h.className='room-panel room-library';const form=roomForm(h,'ابدأ حصّة',async()=>{const r=await roomApi('create','',{lesson:lesson.value,place:place.value,field:lesson.value==='crisis'&&field.checked});await reviewRoom(r.code)});
  const f=roomInputs(form),lesson=pickField(f,'درس الحصّة',Object.entries(subjectLessons).map(([k,l])=>[k,l.title])),place=pickField(f,'المؤسسة',[['school','مدرسة في الخليل'],['university','جامعة في الخليل']]);
  const fieldLabel=make(f,'label','تجربة ميدانية في الخليل · رموز طلاب ومتابعة بعد يومين'),field=make(fieldLabel,'input');field.type='checkbox';
  const toggleField=()=>{fieldLabel.hidden=lesson.value!=='crisis';if(fieldLabel.hidden)field.checked=false};lesson.addEventListener('change',toggleField);toggleField();
  make(h,'h3','الحصص المحفوظة');const rooms=await roomApi('list');if(!rooms.length)make(h,'p','ابدأ حصّتك الأولى ليظهر رابط الدعوة هنا.');
  const list=make(h,'div');list.className='lesson-rooms';
  for(const [sub,name] of Object.entries(subjectNames)){
    const group=rooms.filter(r=>subjectLessons[r.lesson]?.sub===sub);
    if(!group.length)continue;
    make(list,'h4',name);
    for(const r of group){
      const row=make(list,'div');row.className='lesson-room';
      const open=roomButton(row,subjectLessons[r.lesson].title,()=>reviewRoom(r.code));
      open.className='lesson-review';
      const date=make(open,'small',new Intl.DateTimeFormat(document.documentElement.lang==='ar'?'ar-EG':document.documentElement.lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(r.time)));
      date.translate=false;
      lessonCode(row,r.code);
    }
  }
}
async function reviewRoom(code,focusStudent){
  const data=await roomApi('review',code),{room,students,ticket}=data,l=subjectLessons[room.lesson];show('سجلّ الحصّة');const h=el('section','');h.className='room-panel';roomHeading(h,room);lessonCode(h,code);
  const share=make(h,'details');share.open=!students.length;make(share,'summary','رابط دعوة الطلاب');const link=make(share,'a',roomUrl(code));link.href=roomUrl(code);link.dir='ltr';
  const copied=make(share,'p','');copied.setAttribute('role','status');
  roomButton(share,'نسخ رابط الحصّة',async()=>{
    try{await navigator.clipboard.writeText(link.href);copied.textContent='نُسخ رابط الحصّة.'}
    catch{copied.textContent='اضغط مطوّلًا على رابط الدعوة لنسخه.';link.focus()}
  });
  const count=students.filter(s=>s.initial&&!s.initial.correct);make(h,'h3','محاولات هذه الحصّة · '+students.length);
  if(!students.length)make(h,'p','شارك رابط الحصّة مع الطلاب. يظهر هنا كل طالب بعد انضمامه، وتبقى المحاولات محفوظة للمتابعة.');
  if(count.length)make(h,'p','اختار '+count.length+' إجابة تحتاج مراجعة · '+l.choices[count[0].initial.choice]);
  if(data.notice)make(h,'p','خطة المؤسسة · '+new Date(data.notice.approvedAt).toLocaleString()+(data.active?'':' · انتهى موعد المراجعة'));
  for(const s of students){const card=make(h,'article');const name=make(card,'h4',s.name);name.translate=false;
    if(s.id===focusStudent){card.classList.add('selected-learner');name.tabIndex=-1;requestAnimationFrame(()=>{if(name.isConnected){name.focus({preventScroll:true});card.scrollIntoView({block:'center'})}})}const grid=make(card,'div');grid.className='room-comparison';
    const a=make(grid,'section'),b=make(grid,'section');make(a,'strong','قبل الشرح');make(a,'p',s.initial?l.choices[s.initial.choice]:'بانتظار الإجابة');if(s.initial)make(a,'blockquote',s.initial.reason).translate=false;
    make(b,'strong','سؤال الخروج');make(b,'p',s.exit?.reason||'بانتظار التسليم').translate=!s.exit;
    if(s.exit){make(b,'p',s.assessment==='understood'?'فسّر الفكرة باستقلالية':s.assessment==='again'?'يحتاج مثالًا آخر':'بانتظار مراجعة التفسير');for(const [key,title] of [['understood','فهم الفكرة'],['again','يحتاج مثالًا آخر']])roomButton(b,title,async()=>{await roomApi('assess',code,{id:s.id,result:key});await reviewRoom(code)})}
    if(s.lab?.energy){const a=s.lab.energy;make(card,'h4','تجربة الطاقة');make(card,'p','توقّع استهلاك المكتبة · '+({rise:'يزداد',same:'ثابت',fall:'ينخفض'})[a.prediction]);make(card,'p',a.correct?'اختيار المبنى صحيح':'اختيار المبنى يحتاج مراجعة');make(card,'blockquote',a.reason).translate=false}
    if(!room.field&&s.lab?.first){make(card,'p','إجابة خطّ الزمن · '+s.lab.first.answer);if(s.lab.first.issue)make(card,'p',roadHints[s.lab.first.issue]);if(s.lab.independent)make(card,'p',s.lab.independent.correct?'حلّ مسألة الطريق الجديدة باستقلالية':'تحتاج المسألة الجديدة إلى مراجعة')}
    if(data.notice)make(card,'p',roomActions[s.ack]||'بانتظار تأكيد وصول الخطة');
  }
  fieldReport(h,data);discussionPanel(h,data);
  if(ticket){make(h,'h4',ticket.q).dataset.exitTicket='';make(h,'p','معيار المراجعة · '+ticket.solution)}
  else if(students.some(s=>s.initial||s.lab?.energy)){const form=roomForm(h,'إرسال سؤال الخروج لهذه الحصّة',async()=>{await roomApi('ticket',code,{mistake:m.value,q:q.value,solution:k.value});await reviewRoom(code)});form.dataset.exitTicket='';const f=roomInputs(form);make(f,'h4','بعد شرح الغلطة للصف');
    const m=roomField(f,'الغلطة التي شرحتها',count.length?l.choices[count[0].initial.choice]:''),q=roomField(f,'مسألة جديدة للطلاب',room.lesson==='energy'?'تعمل مضخة بقدرة ٤ كيلوواط نصف ساعة، ومروحة بقدرة ١ كيلوواط ثلاث ساعات. أيهما تستهلك طاقة أكثر؟ فسّر بالحساب.':'',true),k=roomField(f,'دليل الفهم المتوقع للمراجعة',room.lesson==='energy'?'المروحة ٣ كيلوواط ساعة، والمضخة ٢.':'',true);
  }
  roomButton(h,'تحديث سجلّ الحصّة',()=>reviewRoom(code));roomButton(h,'كل حصصي',teacherRooms);
}
async function studentRoom(code,openCheck=false){
  let identity=learner;
  if(!identity){
    const key='field-guest-'+code;
    identity=readStore(key,null);
    if(!identity){
      const {field,lesson}=await roomApi('entry',code);
      if(!field){
        show('الانضمام إلى الحصّة');
        const host=el('section','');host.className='lesson-entry';
        if(Object.hasOwn(subjectLessons,lesson))lessonIdentity(host,lesson);
        make(host,'p','اختر اسمًا مستعارًا يظهر للمعلّم مع إجاباتك.');
        const form=roomForm(host,'ابدأ الدرس',async()=>{
          const name=input.value.trim();
          if(!name){input.focus();return}
          appStore.setItem(key,JSON.stringify({name,token:crypto.randomUUID()}));
          await studentRoom(code);
        });
        const input=roomField(roomInputs(form),'اسم العرض');input.maxLength=60;input.dir='auto';input.autocomplete='nickname';
        return;
      }
      identity={token:crypto.randomUUID(),name:'مشارك'};
      appStore.setItem(key,JSON.stringify(identity));
    }
  }
  await roomApi('join',code,{name:identity.name});appStore.setItem('recent-room-'+identity.token,code);
  const data=await roomApi('mine',code),{room,ticket,initial,exit,notice}=data,l=subjectLessons[room.lesson];show('حصّتي');const h=el('section','');h.className='room-panel';roomHeading(h,room);
  const practiceArea=make(h,'section');
  const submit=async(action,body)=>{await roomApi(action,code,body);await studentRoom(code)};
  const openPractice=task=>{
    practiceArea.replaceChildren();
    const decision=task.follow?.check?.decision;
    if(decision&&!decision.result)studentRoomPractice(practiceArea,energyDecisionTask,answer=>submit('answer-energy-decision',answer),'تمرين القرار بعد المتابعة');
    else if(task.follow?.check)studentEnergyCheck(practiceArea,task,()=>studentRoom(code,true));
    else if(task.follow)studentEnergyFollow(practiceArea,task,()=>submit('start-energy-solo',{}),answer=>submit('answer-energy-solo',answer));
    else studentRoomPractice(practiceArea,task,answer=>submit('answer-practice',answer));
  };
  const check=data.practice?.follow?.check;
  if(openCheck&&check?.ready&&!check.result){
    studentRoomPractice(practiceArea,roomDelayedEnergy,answer=>submit('answer-energy-check',answer),'متابعة بعد ٤٨ ساعة');
    return;
  }
  if(data.practice)openPractice(data.practice);
  if(data.practice?.follow?.started&&!data.practice.follow.result)return;
  if(data.active){const a=make(h,'article');make(a,'h4','خطة استمرارية التعليم المعتمدة');const decision=hebronDecision(notice);const modes={onsite:'الحضور في الموعد',delay:'تأخير الموعد',offline:'مهمّة دون اتصال',hold:'انتظار تعليمات المؤسسة',remote:'تعليم إلكتروني',reschedule:'إعادة جدولة اللقاء'};
    make(a,'p',modes[decision.mode]+' · '+subjectLessons[notice.subject].title+(decision.hour?' · '+decision.hour+':00':''));
    if(decision.mode==='offline'&&notice.subject==='energy')make(a,'a','افتح مهمّة الطاقة التعويضية').href='/energy-task.html';
    if(data.ack)make(a,'strong',roomActions[data.ack]);for(const [answer,label] of Object.entries(roomActions))roomButton(a,label,async()=>{await roomApi('ack',code,{version:notice.approvedAt,answer});await studentRoom(code)});
  }
  const soloRoad=room.lesson==='crisis'&&(data.lab.first?.correct||data.lab.corrected?.correct);
  if(!soloRoad){make(h,'p',l.idea);make(h,'p',l.model)}
  lessonLab(h,room.lesson,code,data.lab);
  if(!initial&&!data.lab?.energy){const form=roomForm(h,'سلّم إجابتي',async()=>{await roomApi('initial',code,{choice:Number(choice.value),reason:reason.value});await studentRoom(code)});const f=roomInputs(form);make(f,'h4',l.q);const choice=pickField(f,'اختياري',[['','اختر إجابة'],...l.choices.map((v,i)=>[String(i),v])]);choice.required=true;const reason=roomField(f,'كيف عرفت؟','',true)}
  else{make(h,'h4','إجابتي الأولى');make(h,'blockquote',initial?l.choices[initial.choice]+' · '+initial.reason:data.lab.energy.reason).translate=false;
    if(!ticket)make(h,'p','وصلت إجابتك. سيظهر سؤال الخروج هنا عندما يرسله المعلّم.');
    else{make(h,'h4','سؤال الخروج');make(h,'p',ticket.q).translate=false;if(exit)make(h,'blockquote',exit.reason).translate=false;
      else{const form=roomForm(h,'سلّم تفسيرك الجديد',async()=>{await roomApi('exit',code,{reason:why.value});await studentRoom(code)}),why=roomField(roomInputs(form),'إجابتي وتفسيري','',true)}}
  }
  roomButton(h,'تحديث الحصّة',()=>studentRoom(code));
  if(initial||Object.values(data.lab).some(Boolean)){
    let practice=data.practice,hasTicket=!!ticket,loading=false;
    const timer=setInterval(async()=>{
      if(!h.isConnected||!modal.open||hasTicket&&practice&&(!practice.energy||practice.result?.correct||practice.follow?.result?.correct===false||practice.follow?.check?.result&&(!canSendEnergyDecision(practice.follow.check.result)||practice.follow.check.decision?.result))){clearInterval(timer);return}
      if(loading||document.hidden)return;loading=true;
      try{
        const fresh=await roomApi('mine',code);if(!h.isConnected||!modal.open)return;
        if(fresh.practice&&JSON.stringify(fresh.practice)!==JSON.stringify(practice)){
          practice=fresh.practice;
          if(practice.follow?.started&&!practice.follow.result){clearInterval(timer);await studentRoom(code);return}
          openPractice(practice);
        }
        if(!hasTicket&&fresh.ticket){hasTicket=true;roomButton(h,'وصل سؤال الخروج · افتحه',()=>studentRoom(code))}
      }catch{}finally{loading=false}
    },5000);
  }
}
document.addEventListener('DOMContentLoaded',()=>{const code=new URLSearchParams(location.search).get('room')?.toUpperCase();if(code)setTimeout(()=>studentRoom(code).catch(e=>{show('انضمّ إلى حصّة');el('p',e.message);action('تصفّح الدروس',()=>{modal.close();location.assign('/#lessons')})}),0)});
