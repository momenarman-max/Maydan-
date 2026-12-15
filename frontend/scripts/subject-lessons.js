
const subjectLessons={
  "water": {
    "sub": "math",
    "title": "النسبة المئوية من كميّة",
    "idea": "النسبة بتوصف جزءًا من كل مئة. لمعرفة كمية الماء، نحتاج النسبة وحجم الاستهلاك معًا.",
    "model": "توفر مدرسة ١٥٪ من ٢٠٠ لتر. كل ١٠٠ لتر توفّر ١٥ لترًا، إذن التوفير ٢ × ١٥ = ٣٠ لترًا.",
    "q": "أيّهما يوفّر أكثر: ١٠٪ من ٥٠٠ لتر أم ٢٠٪ من ٢٠٠ لتر؟",
    "choices": [
      "١٠٪ من ٥٠٠ لتر",
      "٢٠٪ من ٢٠٠ لتر"
    ],
    "why": "الأول يوفّر ٥٠ لترًا، والثاني ٤٠. النسبة الأصغر وفّرت أكثر لأن الكمية الأصلية أكبر.",
    "right": 0
  },
  "energy": {
    "sub": "science",
    "title": "القدرة والطاقة الكهربائية",
    "idea": "القدرة بتخبرنا بسرعة استهلاك الطاقة. عند ثبات القدرة، الطاقة بالكيلوواط ساعة تساوي القدرة بالكيلوواط مضروبة بزمن التشغيل بالساعات.",
    "model": "مدفأة قدرتها ٢ كيلوواط تعمل نصف ساعة. استهلاكها ٢ × ٠٫٥ = ١ كيلوواط ساعة.",
    "q": "أيّهما يستهلك أكثر: جهاز ٣ كيلوواط لساعة أم جهاز ٢ كيلوواط لساعتين؟",
    "choices": [
      "الجهاز الأول",
      "الجهاز الثاني"
    ],
    "why": "الأول يستهلك ٣ كيلوواط ساعة والثاني ٤. اذكر زمن التشغيل لما تفسّر اختيارك.",
    "right": 1
  },
  "shelter": {
    "sub": "arabic",
    "title": "كتابة فقرة إقناعية",
    "idea": "ابدأ بموقف واضح، ثم استشهد بدليل، واشرح كيف يدعم الدليل اقتراحك. يستطيع قارئك عندها أن يقيّم حجّتك.",
    "model": "«أقترح إنارة ممرّ المدرسة أولًا؛ يستخدمه ٦٠ طالبًا صباحًا، لذا يستفيد من إنارته عدد أكبر من المارّة». الجملة الأخيرة تربط الرقم بالقرار.",
    "q": "أيّ جملة تقوّي طلب إضافة مقعد لموقف الحافلة؟",
    "choices": [
      "المقعد فكرة جميلة.",
      "ينتظر الركّاب هنا ٢٠ دقيقة، فيتيح لهم المقعد الاستراحة."
    ],
    "why": "مدّة الانتظار دليل، والاستراحة تفسّر أهمية الدليل للقارئ. جرّب كتابة تعليل مختلف بكلماتك.",
    "right": 1
  },
  "waste": {
    "sub": "math",
    "title": "قراءة التغيّر بين قياسين",
    "idea": "احسب مقدار الزيادة لكل مادة بطرح الوزن الأول من الأخير، ثم قارن الزيادتين.",
    "model": "زاد الورق من ٣٠ إلى ٣٨ كغ؛ الزيادة ٨ كغ.",
    "q": "زاد الزجاج من ١٠ إلى ٢١ كغ. أيّ المادتين زادت أكثر؟",
    "choices": [
      "الورق",
      "الزجاج"
    ],
    "why": "زاد الزجاج ١١ كغ والورق ٨، رغم أنّ وزن الورق النهائي أكبر.",
    "right": 1
  },
  "crisis": {
    "sub": "math",
    "title": "حساب الزمن المنقضي",
    "idea": "قسّم الفترة عند رأس الساعة حتى يسهل جمع الدقائق.",
    "model": "من ٨:٥٠ إلى ٩:١٥ تمرّ ١٠ دقائق ثم ١٥ دقيقة، أي ٢٥ دقيقة.",
    "q": "كم دقيقة مرّت من ١٠:٤٥ إلى ١١:٠٥؟",
    "choices": [
      "٢٠ دقيقة",
      "٤٠ دقيقة"
    ],
    "why": "١٥ دقيقة حتى الحادية عشرة، ثم ٥ دقائق. مجموعهما ٢٠.",
    "right": 0
  },
  "health": {
    "sub": "arabic",
    "title": "استخراج المعلومة من إعلان",
    "idea": "حدّد ما يسأل عنه القارئ، ثم استخرج المعلومة من العبارة المناسبة في الإعلان.",
    "model": "«يبدأ اللقاء الساعة ٩ وينتهي الساعة ١١». إذا سأل زميلك متى يحضر، فاكتب ساعة البدء.",
    "q": "«من العاشرة حتى الثانية عشرة». متى يبدأ اللقاء؟",
    "choices": [
      "العاشرة",
      "الثانية عشرة"
    ],
    "why": "تدلّ «من» هنا على البداية، وتحدّد «حتى» النهاية.",
    "right": 0
  }
};
const subjectNames={math:'الرياضيات',science:'العلوم',arabic:'اللغة العربية'};
function fillSubjectLesson(host,id,teacher){
  const lesson=subjectLessons[id];
  make(host,'h3',lesson.title);curriculumCard(host,id,teacher);
  make(host,'h4','الفكرة');make(host,'p',lesson.idea);
  if(id==='energy')energyDiscussionLink(host);
  if(!teacher)lessonLab(host,id);
  const model=make(host,'section');model.className='worked-example';
  make(model,'h4','مثال محلول');make(model,'p',lesson.model);
  const check=make(host,'fieldset');make(check,'legend','جرّب قبل النشاط');make(check,'p',lesson.q);
  const options=make(check,'div');options.className='concept-choices';
  const feedback=make(check,'p');feedback.setAttribute('role','status');feedback.dataset.entrance='rise';
  for(const [i,c] of lesson.choices.entries()){
    const button=make(options,'button',c);button.type='button';
    button.onclick=()=>{
      for(const other of options.children)other.setAttribute('aria-pressed',String(other===button));
      feedback.dataset.motionCue=String(i);feedback.dataset.act='highlight';feedback.replaceChildren();make(feedback,'strong',i===lesson.right?'اختيار صحيح':'راجع المثال وجرّب مجددًا');
      if(i===lesson.right)make(feedback,'span',' '+lesson.why);
    };
  }
  if(teacher){
    make(host,'h4','معيار نجاح الطالب');
    make(host,'p',lesson.task?'يختار الإجابة ويدعمها بدليل يتصل بالسؤال.':id==='shelter'?'يحدّد موقعًا ويستشهد برقم ويشرح كيف يدعم الرقم اقتراحه.':id==='health'?'يستخرج وقت البدء الصحيح لكل لقاء ويحدّد الأسبق.':'يحسب القيمتين بوحدتهما الصحيحة ويعلّل اختياره من البيانات.');
    const url=new URL(location.pathname,location.origin);url.searchParams.set('lesson',id);
    const link=make(host,'a','رابط للطلاب');link.href=url.href;link.target='_blank';link.rel='noopener';link.className='story-link';addExample(host,id);if(lesson.task)extraTeacher(host,id);
  }else make(host,'button','ابدأ التطبيق').onclick=()=>lesson.task?extraApplication(id):id==='shelter'?run():startCase(id);
}
function openSubjectLesson(id){
  if(!Object.hasOwn(subjectLessons,id))return;
  show(subjectNames[subjectLessons[id].sub]);
  const body=el('section','');body.className='subject-lesson';fillSubjectLesson(body,id,false);
}
function teacherSubjectLibrary(host){
  make(host,'h3','دروس المواد');const tabs=make(host,'div');tabs.className='subject-tabs';
  const content=make(host,'section');content.className='subject-lesson';
  function showSubject(key){
    for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(btn.dataset.key===key));
    content.dataset.entrance='slide';content.dataset.motionCue=key;content.replaceChildren();const entries=Object.entries(subjectLessons).filter(([,l])=>l.sub===key);
    const select=pickField(content,'اختر الدرس',entries.map(([id,l])=>[id,l.title]));
    const lesson=make(content,'div');const draw=()=>{lesson.dataset.entrance='fade';lesson.dataset.motionCue=select.value;lesson.replaceChildren();fillSubjectLesson(lesson,select.value,true)};
    select.onchange=draw;draw();
  }
  for(const [key,name] of Object.entries(subjectNames)){const btn=make(tabs,'button',name);btn.dataset.key=key;btn.onclick=()=>showSubject(key)}
  showSubject('math');
}

document.addEventListener('DOMContentLoaded',()=>{const id=new URLSearchParams(location.search).get('lesson');if(!modal.open&&id)openSubjectLesson(id)});
