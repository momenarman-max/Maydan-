// Use the platform dictionary so changing language also updates an open hint panel.
registerCityTranslations([
  ['مقارنة تلميحات المياه (اختياري)','Compare water hints (optional)','Порівняти підказки з водозбереження (необов’язково)'],
  ['عند طلب مسوّدة، يصل إلى OpenAI نوع الغلطة وخيارات التلميح فقط. يراجع المعلّم المسوّدة قبل استخدامها.','When you request a draft, OpenAI receives only the mistake category and available hint moves. The teacher reviews it before use.','При запиті чернетки OpenAI отримує лише тип помилки й доступні підказки. Учитель перевіряє чернетку перед використанням.'],
  ['مراجعة تلميحات المياه','Review water hints','Перевірка підказок з водозбереження'],
  ['يحدّد النظام عشوائيًا لكل رمز في مجموعة المنصّة نوع التلميح عند الخطأ. يُعرض تلميح القاعدة كلّما غاب البديل المعتمد.','Each platform code is randomly assigned a hint type for mistakes. The rule hint is always used when an approved alternative is unavailable.','Кожному коду групи платформи випадково призначається тип підказки для помилок. Якщо схваленої альтернативи немає, діє базова підказка.'],
  ['الخلط بين النسبة واللترات','Confusing percentages with litres','Плутанина між відсотками та літрами'],
  ['خطأ في حساب كمية التوفير','Error calculating the amount saved','Помилка в обчисленні обсягу економії'],
  ['اختيار لا يوافق اللترات المحسوبة','Choice does not match the calculated litres','Вибір не відповідає обчисленим літрам'],
  ['طلب مسوّدة تلميح','Request a hint draft','Запросити чернетку підказки'],
  ['بانتظار مراجعة المعلّم','Awaiting teacher review','Очікує перевірки вчителем'],
  ['اعتماد هذه الصياغة','Approve this wording','Схвалити це формулювання'],
  ['استبعاد هذه الصياغة','Discard this wording','Відхилити це формулювання'],
  ['تلميح معتمد','Approved hint','Схвалена підказка'],
  ['إيقاف استخدام هذا التلميح','Stop using this hint','Припинити використання підказки'],
  ['تجهيز المسوّدة','Preparing draft','Підготовка чернетки'],
  ['استُبعدت الصياغة','Draft discarded','Чернетку відхилено'],
  ['الخدمة غير مفعّلة على الخادم. تلميح القاعدة متاح للطلاب.','The model service is not configured on this server. Students have the rule hint.','Сервіс моделі не налаштовано на сервері. Учням доступна базова підказка.'],
  ['تعذّر تجهيز المسوّدة. تلميح القاعدة متاح للطلاب.','The draft could not be prepared. Students have the rule hint.','Не вдалося підготувати чернетку. Учням доступна базова підказка.'],
  ['وصلت هذه الفئة إلى حدّ المسوّدات في التجربة.','This category has reached its draft limit for this study.','Вичерпано ліміт чернеток цієї категорії в дослідженні.'],
  ['تغيّرت المسوّدة. حدّث النتائج قبل المراجعة.','The draft changed. Refresh the results before reviewing.','Чернетка змінилася. Оновіть результати перед перевіркою.'],
  ['نتائج حسب التلميح المستلَم','Outcomes by hint received','Результати за отриманою підказкою'],
  ['نوع التلميح','Hint type','Тип підказки'],['استلموا التلميح','Received a hint','Отримали підказку'],
  ['صحّحوا / أعادوا المحاولة','Correct / retried','Правильно / повторили спробу'],
  ['صحّت الإجابة بعد أسبوع / أكملوا المتابعة','Correct after one week / completed follow-up','Правильно через тиждень / виконали повторний тест'],
  ['تلميح القاعدة','Rule hint','Базова підказка'],['مسوّدة النموذج المعتمدة','Approved model draft','Схвалена підказка моделі'],
  ['تشمل الأعداد من استلموا التلميح فعلًا. الأعداد الصغيرة وتوقيت الاعتماد يؤثّران في المقارنة.','Counts include students who actually received a hint. Small groups and approval timing affect the comparison.','До підрахунку входять учні, які отримали підказку. На порівняння впливають малі групи та час схвалення.'],
  ['ما الكمية التي تمثّل الاستهلاك الكامل في كل حديقة؟','Which quantity represents the total water use of each garden?','Яка величина показує загальне споживання води кожним садом?'],
  ['أيّ قيمة في الجدول تمثّل نسبة، وأيّ قيمة تُقاس باللتر؟','Which table value is a percentage, and which is measured in litres?','Яке значення у таблиці є відсотком, а яке вимірюється в літрах?'],
  ['كيف تكتب نسبة التوفير على صورة كسر مقامه مئة؟','How can you express the saving percentage as a fraction with a denominator of one hundred?','Як записати відсоток економії дробом зі знаменником сто?'],
  ['كيف تجد الجزء الموفَّر من كمية الاستهلاك الكاملة؟','How can you find the saved portion of the total water use?','Як знайти заощаджену частину загального обсягу води?'],
  ['أين سجّلت كمية المياه التي ستوفّرها كل حديقة؟','Where did you record how much water each garden will save?','Де записано обсяг води, який заощадить кожен сад?'],
  ['أيّ كميتين ينبغي مقارنتهما عندما يُطلب التوفير باللتر؟','Which two quantities should you compare when the saving is requested in litres?','Які дві величини порівняти, якщо економію води вимірюють у літрах?'],
  ['ارسم شريطًا لكل حديقة وحدّد عليه الجزء الموفَّر.','Draw a bar for each garden and mark the portion saved.','Намалюй смужку для кожного саду й познач заощаджену частину.'],
  ['اكتب وحدة كل ناتج قبل أن تقارن.','Write the unit of each result before comparing them.','Перед порівнянням запиши одиницю кожного результату.'],
  ['تحقّق بالتقدير من أن التوفير جزء من الاستهلاك الأصلي.','Estimate to check that the saving is a portion of the original water use.','Оціни приблизно, чи є заощаджена кількість частиною початкового обсягу.'],
  ['اشرح اختيارك باستخدام كمية التوفير في كل حديقة.','Explain your choice using the amount saved by each garden.','Обґрунтуй вибір обсягом економії в кожному саду.']
]);
function waterHintToggle(parent){
  const label=make(parent,'label'),toggle=make(label,'input');
  toggle.type='checkbox';toggle.style.width='auto';
  make(label,'span','مقارنة تلميحات المياه (اختياري)');
  make(parent,'small','عند طلب مسوّدة، يصل إلى OpenAI نوع الغلطة وخيارات التلميح فقط. يراجع المعلّم المسوّدة قبل استخدامها.');
  return toggle;
}
function waterHintTeacherPanel(parent,review,refresh){
  if(!review.hintPilot)return;
  const panel=make(parent,'details');panel.className='water-hint-review';make(panel,'summary','مراجعة تلميحات المياه');
  make(panel,'p','يحدّد النظام عشوائيًا لكل رمز في مجموعة المنصّة نوع التلميح عند الخطأ. يُعرض تلميح القاعدة كلّما غاب البديل المعتمد.');
  const titles={percent:'الخلط بين النسبة واللترات',calculation:'خطأ في حساب كمية التوفير',comparison:'اختيار لا يوافق اللترات المحسوبة'};
  const states={approved:'تلميح معتمد',draft:'بانتظار مراجعة المعلّم',rejected:'استُبعدت الصياغة',generating:'تجهيز المسوّدة',unavailable:'تعذّر تجهيز المسوّدة. تلميح القاعدة متاح للطلاب.'};
  for(const draft of review.hints||[]){
    const row=make(panel,'section');row.dataset.issue=draft.issue;const title=make(row,'h4',titles[draft.issue]);title.tabIndex=-1;
    if(states[draft.status])make(row,'p',states[draft.status]);
    if(draft.hint&&['draft','approved'].includes(draft.status))make(row,'blockquote',draft.hint);
    const note=make(row,'small');note.setAttribute('role','status');
    function action(label,operation){
      const btn=make(row,'button',label);btn.type='button';
      btn.onclick=async()=>{
        btn.disabled=true;
        try{
          const r=await fetch('/api/water-study?action=hint-review&id='+encodeURIComponent(review.id),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation,issue:draft.issue,version:draft.version})});
          if(!r.ok){
            const {problem}=await r.json();
            note.textContent=r.status===409?'تغيّرت المسوّدة. حدّث النتائج قبل المراجعة.':problem==='unconfigured'?'الخدمة غير مفعّلة على الخادم. تلميح القاعدة متاح للطلاب.':problem==='quota'?'وصلت هذه الفئة إلى حدّ المسوّدات في التجربة.':'تعذّر تجهيز المسوّدة. تلميح القاعدة متاح للطلاب.';
            return;
          }
          await refresh();
          const updated=parent.querySelector('.water-hint-review');
          if(updated){updated.open=true;updated.querySelector('[data-issue='+draft.issue+'] h4')?.focus({preventScroll:true})}
        }catch{note.textContent='تعذّر تأكيد الإرسال. أعد المحاولة.'}finally{btn.disabled=false}
      };
    }
    if(draft.status==='draft')action('اعتماد هذه الصياغة','approve');
    if(['draft','approved'].includes(draft.status))action(draft.status==='approved'?'إيقاف استخدام هذا التلميح':'استبعاد هذه الصياغة','reject');
    else if(draft.count<5)action('طلب مسوّدة تلميح','generate');
    else make(row,'small','وصلت هذه الفئة إلى حدّ المسوّدات في التجربة.');
  }
  const table=make(panel,'table');make(table,'caption','نتائج حسب التلميح المستلَم');
  const header=table.createTHead().insertRow();
  for(const label of ['نوع التلميح','استلموا التلميح','صحّحوا / أعادوا المحاولة','صحّت الإجابة بعد أسبوع / أكملوا المتابعة'])make(header,'th',label);
  const body=table.createTBody(),format=n=>n.toLocaleString(document.documentElement.lang||'ar');
  function total(rows,stage){return format(rows.filter(s=>s[stage]?.correct).length)+' / '+format(rows.filter(s=>s[stage]).length)}
  for(const [source,label] of [['rule','تلميح القاعدة'],['teacher-approved-model','مسوّدة النموذج المعتمدة']]){
    const rows=review.students.filter(s=>s.practice?.hintSource===source);
    const line=body.insertRow();make(line,'th',label);make(line,'td',format(rows.length));make(line,'td',total(rows,'retry'));make(line,'td',total(rows,'post'));
  }
  make(panel,'small','تشمل الأعداد من استلموا التلميح فعلًا. الأعداد الصغيرة وتوقيت الاعتماد يؤثّران في المقارنة.');
}
