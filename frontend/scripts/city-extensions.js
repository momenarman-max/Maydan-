const extraActivities={
  "waitmean": {
    "sub": "math",
    "art": "bus",
    "title": "متوسط انتظار الحافلة",
    "domain": "المواصلات",
    "idea": "لإيجاد المتوسط، اجمع أزمنة الانتظار واقسم على عدد الرحلات.",
    "model": "عند موقف في الخليل، كانت فترات الانتظار ٣ و٥ و٧ دقائق. المتوسط ١٥ ÷ ٣ = ٥ دقائق.",
    "q": "انتظر ركّاب ثلاث رحلات ٤ و٨ و١٢ دقيقة. ما متوسط الانتظار؟",
    "choices": [
      "٨ دقائق",
      "٢٤ دقيقة"
    ],
    "why": "المجموع ٢٤ دقيقة. نقسمه على ٣ رحلات فنحصل على ٨ دقائق.",
    "right": 0,
    "task": "الموقف أ: ٣ و٩ دقائق. الموقف ب: ٥ و٦ و٧ دقائق. أيّهما أقلّ متوسطًا؟ فسّر بحساب المتوسطين.",
    "options": [
      "الموقف أ",
      "الموقف ب",
      "المتوسطان متساويان"
    ],
    "answer": 2
  },
  "insulate": {
    "sub": "science",
    "art": "insulation",
    "title": "أيّ غلاف يحفظ الحرارة؟",
    "domain": "الطاقة",
    "idea": "قارن انخفاض الحرارة خلال الزمن نفسه، مع تثبيت كمية الماء وحرارته الأولى ونوع الوعاء.",
    "model": "بدأ كوبان عند ٦٠°م. بعد عشر دقائق صار الأول ٥٤°م والثاني ٥٠°م. فقد الأول ٦ درجات والثاني ١٠؛ حفظ غلاف الأول الحرارة أكثر.",
    "q": "في أي تجربة نقدر نقارن الغلافين بعدل؟",
    "choices": [
      "نغيّر الغلاف وكمية الماء معًا",
      "نغيّر الغلاف وحده"
    ],
    "why": "تثبيت بقية الشروط يساعدنا على تفسير الفرق بأثر الغلاف.",
    "right": 1,
    "task": "بدأت أكواب متطابقة عند ٥٠°م وبنفس كمية الماء. بعد ١٠ دقائق: الصوف ٤٧°م، الورق ٤٤°م، دون غلاف ٤٠°م. أيّ حالة فقدت أقل حرارة؟ استشهد بمقدار الانخفاض.",
    "options": [
      "غلاف الصوف",
      "غلاف الورق",
      "دون غلاف"
    ],
    "answer": 0
  },
  "factopinion": {
    "sub": "arabic",
    "art": "bulletin",
    "title": "الخبر والرأي في نشرة الحيّ",
    "domain": "الخدمات البلدية",
    "idea": "الخبر القابل للتحقّق يمكن فحصه بسجلّ أو ملاحظة. الرأي يعبّر عن تفضيل أو حكم شخصي.",
    "model": "«زُرعت عشر شجرات» عبارة يمكن التحقّق منها بعدّ الأشجار. «هذا أجمل شارع» تعكس ذوق الكاتب.",
    "q": "أيّ عبارة يمكن فحصها في سجلّ المكتبة؟",
    "choices": [
      "زار المكتبة ٣٠ قارئًا أمس.",
      "المكتبة أمتع مكان في الحيّ."
    ],
    "why": "عدد الزوّار يمكن مراجعته، أمّا المتعة فتختلف من شخص لآخر.",
    "right": 0,
    "task": "تريد تحرير نشرة محايدة لمدرسة في الخليل. اختر عبارة يمكن التحقّق منها، واذكر مصدرًا مناسبًا لفحصها.",
    "options": [
      "الحملة أجمل مبادرة.",
      "جمع الصف ١٨ كغ من الورق.",
      "كل الحملات مملّة."
    ],
    "answer": 1
  }
};

Object.assign(subjectLessons,extraActivities);
function extraApplication(id){
  if(!learner){tabStore.setItem('extra-resume',id);askName();return}
  const activity=extraActivities[id];show(activity.title);const body=el('section','');body.className='subject-lesson';
  make(body,'h3','التطبيق المستقل');make(body,'p',activity.task);
  const form=make(body,'form');
  const choices=pickField(form,'اختياري',[['','اختر من القائمة'],...activity.options.map((v,i)=>[String(i),v])]);choices.required=true;
  const reason=make(make(form,'label','اكتب تفسيرك'),'textarea');reason.required=true;reason.maxLength=500;
  const drafts=state.extraWork||={};const prev=drafts[id]||{};choices.value=prev.choice??'';reason.value=prev.reason||'';
  function saveDraft(){drafts[id]={choice:choices.value,reason:reason.value};save()}
  form.oninput=saveDraft;
  const send=make(form,'button','تسليم المحاولة المستقلة'),note=make(body,'p');note.setAttribute('role','status');
  form.onsubmit=async e=>{e.preventDefault();if(!reason.value.trim()){note.textContent='اختر إجابة واكتب دليلك.';return}saveDraft();send.disabled=true;
    try{const r=await fetch('/api/extension?activity='+id,{method:'POST',headers:{'Content-Type':'application/json','X-Learner-Key':learner.token},body:JSON.stringify({name:learner.name,choice:Number(choices.value),reason:reason.value})});
      if(!r.ok)throw Error();const data=await r.json();note.textContent=data.correct?'تمّ التسليم. اختيارك صحيح.':'تمّ التسليم. راجع اختيارك مع المعلّم.';
    }catch{note.textContent='تعذّر الاتصال. حاول مجددًا.'}finally{send.disabled=false}
  };
}
function extraTeacher(host,id){
  const button=make(host,'button','اعرض تسليمات هذا النشاط'),results=make(host,'section');results.setAttribute('aria-live','polite');
  button.onclick=async()=>{button.disabled=true;results.replaceChildren();try{
    const r=await fetch('/api/extension?activity='+id,{cache:'no-store'});if(r.status===401||r.status===403){make(results,'p','نتائج الصف متاحة لحساب مالك الموقع.');addExample(results,id);return}
    if(!r.ok)throw Error();const records=await r.json();if(!records.length){make(results,'p','لم تصل تسليمات بعد.');addExample(results,id)}
    for(const rec of records){const item=make(results,'article');make(item,'h4',rec.name).translate=false;make(item,'p',extraActivities[id].options[rec.choice]);make(item,'strong',rec.correct?'اختيار صحيح':'الاختيار يحتاج مراجعة');make(item,'blockquote',rec.reason).translate=false}
  }catch{make(results,'p','تعذّر الاتصال. حاول مجددًا.')}finally{button.disabled=false}};
}
for(const [id,lesson] of Object.entries(extraActivities)){
  const card=make(document.querySelector('#lesson-list'),'article');card.dataset.lesson=id;
  make(card,'small',subjectNames[lesson.sub]+' · '+lesson.domain);make(card,'h3',lesson.title);make(card,'p',lesson.idea);
  const actions=make(card,'div');actions.className='lesson-actions';
  make(actions,'button','ابدأ الدرس').onclick=()=>openSubjectLesson(id);
  const url=new URL(location.pathname,location.origin);url.searchParams.set('lesson',id);
  const link=make(actions,'a','رابط النشاط');link.href=url.href;link.className='extra-link';
}
document.addEventListener('DOMContentLoaded',()=>{const id=tabStore.getItem('extra-resume');tabStore.removeItem('extra-resume');if(learner&&Object.hasOwn(extraActivities,id))extraApplication(id)});
