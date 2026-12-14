const presentationCases=[
 [
  "نور",
  "energy",
  "صحّحت تفسيرًا",
  "٦ و١٠ كيلوواط ساعة. اخترت المسرح لأنّ قدرته أعلى.",
  "القدرة في المكتبة أعلى. كم ساعة عمل كل مبنى؟",
  "المسرح يعمل ٥ ساعات؛ ٢ × ٥ = ١٠. المكتبة ٣ × ٢ = ٦.",
  "حسبت ١٢ و٨ في المسألة الجديدة. وفي متابعة اليومين قارنت ١٠ و١٢ وشرحت أثر الزمن.",
  "اطلب منها تشرح لزميلها لماذا تغيّر الاختيار."
 ],
 [
  "لينا",
  "waste",
  "رجعت لنفس الغلطة",
  "اخترت الورق لأن وزنه النهائي ٩٠ كغ.",
  "لنطرح الوزن الأول من الوزن الأخير لكل مادة.",
  "زاد الورق ١٠ كغ والبلاستيك ٢٠، إذن البلاستيك.",
  "حلّت مسألة الحصة. بعد يومين اختارت الورق لوصوله إلى ٦٧ كغ، رغم أنّ زيادته ١٩ مقابل ٢٤ للبلاستيك.",
  "أرسل تمرين تصحيح، واطلب منها تسمية الفرق بين الوزن والزيادة."
 ],
 [
  "سليم",
  "waitmean",
  "حلّ باستقلالية",
  "مجموع ٤ و٨ و١٢ هو ٢٤. قسمت على ثلاث رحلات فحصلت على ٨ دقائق.",
  "لم يحتج إلى تلميح.",
  "احتفظ بطريقته وكتب خطوات الحساب.",
  "في أ: ١٢ ÷ ٢ = ٦. في ب: ١٨ ÷ ٣ = ٦. المتوسطان متساويان.",
  "اطلب منه ابتكار موقف ثالث بمتوسط ٦ دقائق."
 ],
 [
  "مريم",
  "shelter",
  "بانتظار مراجعة الحجّة",
  "أقترح موقف السوق لأنه أفضل.",
  "أيّ رقم يدعم اقتراحك، ولماذا يهم الركّاب؟",
  "أضافت مدّة الانتظار وبيّنت فائدة الظلّ.",
  "أقترح السوق؛ ينتظر فيه ٤٠ شخصًا ١٥ دقيقة، والمظلّة تخفّف عنهم طول الانتظار.",
  "راجع دقّة الرقم وصلته بالاختيار، ثم اعتمد تقدير الحجّة."
 ],
 [
  "آدم",
  "water",
  "متابعة لم تُسلّم",
  "اخترت ٣٠٪ بدل ٢٥٪ لأنّ النسبة أكبر.",
  "احسب اللترات الموفّرة قبل مقارنة الحديقتين.",
  "ربع ٨٠٠ = ٢٠٠ لتر. و٣٠٪ من ٥٠٠ = ١٥٠ لترًا.",
  "حسب ١٢٠ و١٣٥ لترًا في الحصة. مسألة اليومين مجدولة وتنتظر إجابته.",
  "تحقّق من وصول المهمّة قبل الحكم على ثبات الفهم."
 ]
];
const otherExamples={
 "insulate": [
  "نور",
  "اخترت الصوف؛ انخفضت حرارته ٣ درجات فقط، مقابل ٦ للورق و١٠ دون غلاف."
 ],
 "factopinion": [
  "مريم",
  "جمع الصف ١٨ كغ من الورق. أتحقّق من سجلّ الوزن."
 ],
 "crisis": [
  "آدم",
  "من ٨:٥٠ إلى ٩:١٠ عشرون دقيقة. نقسم الفترة عند رأس الساعة."
 ],
 "health": [
  "سليم",
  "موعد البدء في الشرق ١٠ وفي الغرب ٩، لذلك يبدأ الغرب أولًا."
 ]
};


function exampleForActivity(id){
  const profile=presentationCases.find(s=>s[1]===id);
  return profile?[profile[0],profile[6]]:otherExamples[id];
}
function addExample(host,id){
  const data=exampleForActivity(id);if(!data)return;
  const example=make(host,'details');example.className='class-example';make(example,'summary','شاهد مثالًا');
  make(example,'strong',data[0]);make(example,'blockquote',data[1]);
}
function demoLink(host,section='cases',id=''){
  const link=make(host,'a','صفّ العرض');const url=new URL(location.pathname,location.origin);
  url.searchParams.set('view','demo');url.searchParams.set('section',section);if(id)url.searchParams.set('example',id);
  link.href=url.href;if(host.closest('dialog')){link.target='_blank';link.rel='noopener'}link.className='demo-link';return link;
}
function demoClass(section='cases',initial=''){
  show('صفّ العرض');
  const body=el('section','');body.className='sample-class';
  make(body,'p','خمسة طلاب افتراضيين. كل الإجابات والبلاغات هنا أمثلة للعرض.');
  roomButton(body,'تجربة المياه · مثال للعرض',()=>waterStudy.demo());
  const tabs=make(body,'div');tabs.className='subject-tabs';
  const panes=[['cases','جميع الحالات'],['activities','أمثلة الأنشطة التسعة'],['city','رحلة بيانات المدينة'],['guide','أدوات المعلّم']];
  const content=make(body,'section');let index=Math.max(0,presentationCases.findIndex(s=>s[1]===initial));
  function draw(){
    content.dataset.entrance='slide';content.dataset.motionCue=String(Number(content.dataset.motionCue||0)+1);
    content.replaceChildren();
    for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(btn.dataset.section===section));
    if(section==='cases'){
      make(content,'p','اختَر اسمًا لعرض إجابته والتلميح وقرار المعلّم.');
      const picker=pickField(content,'الطالب',presentationCases.map((p,i)=>[String(i),p[0]+' · '+p[2]]));picker.value=String(index);
      picker.onchange=()=>{index=Number(picker.value);draw();content.querySelector('select').focus()};
      const [name,id,state,first,hint,after,solo,plan]=presentationCases[index];
      make(content,'h3',name+' · '+subjectLessons[id].title);
      for(const [label,text] of [['المحاولة الأولى',first],['تلميح المرشد',hint],['بعد التلميح',after],['المسألة المستقلة',solo],['حصّتي القادمة',plan]]){
        const row=make(content,'article');make(row,'h4',label);make(row,'p',text);
      }
      const buttons=make(content,'div');buttons.className='subject-tabs';
      for(const [step,label] of [[-1,'الحالة السابقة'],[1,'الحالة التالية']]){const btn=make(buttons,'button',label);btn.disabled=index+step<0||index+step>=presentationCases.length;btn.onclick=()=>{index+=step;draw();content.scrollIntoView({block:'start'});content.querySelector('select').focus()}}
    }else if(section==='activities'){
      const entries=Object.entries(subjectLessons);const select=pickField(content,'اختر الدرس',entries.map(([id,l])=>[id,l.title]));
      if(Object.hasOwn(subjectLessons,initial))select.value=initial;
      const result=make(content,'article');
      const render=()=>{initial=select.value;const lesson=subjectLessons[initial],[name,answer]=exampleForActivity(initial);
        result.replaceChildren();make(result,'h4',lesson.title);make(result,'p',lesson.idea);make(result,'h4','مثال محلول');make(result,'p',lesson.model);make(result,'h4',name);make(result,'blockquote',answer)};
      select.onchange=render;render();
    }else if(section==='city'){
      for(const [title,copy] of [['صندوق بلاغات فرق الخليل','بلاغ تدريب: انقطاع الكهرباء في الجامعة. اختار المعلّم ورقة الطاقة، واعتمدت الإدارة الإشعار.'],['إشعار استمرارية التعليم','فتح الطالب الإشعار وحلّ المهمّة دون اتصال؛ وصلت الإجابة للمعلّم بعد عودة الشبكة.'],['توصية الصف','التوصية: تقليل ساعة تشغيل للمدفأة ذات القدرة ٢ كيلوواط يوفّر ٢ كيلوواط ساعة.'],['ردّ فريق الطاقة','ردّ فريق الطاقة: سنراجع أوقات تشغيل المدفأة قبل اعتماد التغيير.']]){const row=make(content,'article');make(row,'h4',title);make(row,'p',copy)}
    }else{
      for(const [title,copy] of [['ملخّص الصف',presentationCases[1][7]],['دروس المواد',subjectLessons.insulate.model],['سجلّ الطالب',presentationCases[0][6]],['المتابعة والتعويض',presentationCases[4][6]],['خطة بديلة لنفس الدرس',subjectLessons.energy.model]]){const row=make(content,'article');make(row,'h4',title);make(row,'p',copy)}
      make(content,'button','تقرير التجارب').onclick=()=>openExperimentReport('energy');
    }
  }
  if(!panes.some(([id])=>id===section))section='cases';
  for(const [key,label] of panes){const btn=make(tabs,'button',label);btn.dataset.section=key;btn.onclick=()=>{section=key;draw()}}
  draw();
}
document.addEventListener('DOMContentLoaded',()=>{
  for(const [id,section] of [['city','city'],['hebron','city'],['agents','cases']]){const h=document.querySelector('#'+id+' h2');if(h){const l=demoLink(h.parentNode,section);h.after(l)}}
  const params=new URLSearchParams(location.search);
  if(params.get('view')==='demo'){document.querySelector('#teacher').onclick=()=>demoClass();demoClass(params.get('section')||'cases',params.get('example')||'')}
});
function explainWindow(title){
  let help=modal.querySelector(':scope > .window-help');
  if(!help){help=make(modal,'details');help.className='window-help'}
  help.hidden=title==='صفّ العرض';help.open=false;help.replaceChildren();if(help.hidden)return;
  make(help,'summary','ماذا أعمل في هذه النافذة؟');
  const steps={
    'دخول الطالب':'اكتب الاسم الذي تريد أن يراه المعلّم واضغط «ابدأ باسمي». إذا انتقلت إلى جهاز آخر، افتح خيار الاسترجاع واكتب رمزك الخاص.',
    'انضمّ إلى حصّة':'يفتح الطلاب الحصّة من رابط المعلّم. أمّا رمز الاسترجاع فخاص بك وتستعمله في شاشة دخول الطالب.',
    'شاشة المعلّم':'في «نبض الحصّة»، اختر حصّتك لتعرف من سلّم ومن يحتاج متابعة. اضغط على زرّ التفاصيل بجانب اسم الطالب لقراءة محاولته.',
    'حصّتي':'اقرأ سؤال الحصّة، اختر إجابتك واكتب كيف توصّلت إليها، ثم اضغط زرّ التسليم. التمرين الذي يرسله المعلّم يظهر في هذه النافذة.',
    'حصصي':'اختر درسًا ومؤسسة واضغط «ابدأ حصّة». شارك رابط الحصّة مع الطلاب، أو افتح حصّة محفوظة للعودة إلى نتائجها.'
  };
  if(steps[title]){make(help,'p',steps[title]);return}
  const lessons=Object.entries(subjectLessons);const match=lessons.find(([id,l])=>title===l.title||cases[id]?.title===title);
  let instruction='افتح صفّ العرض لاختيار طالب، ثم قارن إجابته الأولى بنتيجته المستقلة وقرار المعلّم.';
  let section='cases';
  if(match){make(help,'p',match[1].idea);addExample(help,match[0]);section='activities'}
  else{
    if(/تقرير|معلّم|تمرين|متابعة|الحصة|الحصّة|تقييم|إجابات/.test(title)){instruction='ابدأ بالمحاولة الأولى، اقرأ التفسير، ثم قارن الأداء بعد التلميح بالحلّ المستقل.'}
    if(/بيانات|المدينة|قطاع|وكلاء|رحل|فريق|الطاقة في صفّنا/.test(title)){instruction='حدّد مصدر البيانات، افتح القراءة، ثم تتبّع أثرها على النشاط أو الإشعار.';section='city'}
    if(/دخول الطالب/.test(title))instruction='استخدم اسمًا مستعارًا لتجربة نشاطك، أو افتح حالات الطلاب الجاهزة للعرض.';
    make(help,'p',instruction);
  }
  demoLink(help,section,match?.[0]);
}
