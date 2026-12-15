// This panel describes the decisions made by the lab for its current dataset.
function renderAgentJourney(key,events,failure,waiting,rows,scheduleResult){
 const L=local, panel=get('agentJourney'),list=get('agents');
 const available=!failure&&!waiting;
 const packets=importIssue?rejectedPackets:events;
 const names=[
  L('بيانات المدينة والربط','City data and integration','Міські дані та інтеграція'),
  L('المنهاج','Curriculum','Навчальна програма'),
  L('تصميم النشاط','Activity design','Розробка вправи'),
  L('الإرشاد','Guidance','Підказки'),
  L('التقييم','Assessment','Оцінювання')];
 const labels=[L('استلم','Input','Вхід'),L('عمله','Action','Дія'),L('سلّم','Output','Результат'),L('طريقة القرار','Decision method','Спосіб ухвалення рішення')];
 const downstream=L('بانتظار ED1','Waiting for ED1','Очікує на ED1');
 const activeStage=available?stages.find(s=>!rows.some(r=>r.stage===s&&r.correct)):null;
 const checks=available?rows.filter(r=>r.stage==='check'):[];
 const last=available?rows.at(-1):null;
 const visibleHint=activeStage==='practice'||(activeStage==='first'&&last?.stage==='first'&&!last.correct);
 const guidedResponse=available?rows.findLast(r=>r.stage!=='check'):null;
 const done=available&&!activeStage;
 const state=(status,...fields)=>({status,fields});
 const reading=packets.map(e=>{
  if(!e||typeof e!=='object')return '';
  const value=e.payload?.[topics[topic][4]],unit=topics[topic][5];
  const display=typeof value==='number'?new Intl.NumberFormat(lang).format(value):typeof value==='string'?value:'';
  return [e.source_agent_id,e.payload?.dataset_id,[display,display&&unit].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
 }).filter(Boolean).join('\n')||L('تعذّر قراءة الرسالة','Message could not be read','Не вдалося прочитати повідомлення');
 const skills={
  'transportation.delay.summary':L('تحويل متوسط التأخير من ثوانٍ إلى دقائق','Convert average delay from seconds to minutes','Перевести середню затримку із секунд у хвилини'),
  'healthcare.capacity.summary':L('حساب عدد الأسرّة المتبقية بعد حجز افتراضي','Calculate remaining beds after a hypothetical reservation','Обчислити залишок ліжок після умовного резервування'),
  'water.consumption.summary':L('تحويل حجم المياه من م³ إلى لترات','Convert water volume from m³ to litres','Перевести об’єм води з м³ у літри'),
  'emergency.teaching.summary':L('تمييز مرجع الموافقة على الاستخدام الصفّي من مرجع المصدر','Distinguish classroom approval from provenance','Відрізнити дозвіл на використання від посилання на джерело'),
  'agriculture.harvest.summary':L('تحويل وزن الحصاد من كغ إلى غرام مع إبقاء وسم التوقّع','Convert harvest kilograms to grams while retaining the forecast label','Перевести кілограми врожаю у грами та зберегти позначку прогнозу')
 };
 let skill=skills[key];
 if(available&&events.length===2)skill=events[0].payload[topics[topic][4]]===0
  ?L('قياس التغيّر بوحدة القراءة عند البدء من صفر','Measure change in the original unit from a zero baseline','Обчислити зміну в початкових одиницях від нульового значення')
  :L('حساب الفرق ونسبته إلى القراءة الأولى','Calculate the change and its percentage of the first reading','Обчислити різницю та її відсоток від першого показання');
 const verdict=failure?t(failure):waiting?t('waiting'):L('قراءات صالحة للنشاط','Readings accepted for the activity','Показання прийнято для вправи');
 let returned='';
 if(scheduleResult.delivery==='local_generation')returned=L('وُلّدت رسالة جدول التعليم للطاقة محليًا','Schedule for Energy generated locally','Розклад для енергетики сформовано локально');
 if(scheduleResult.delivery==='awaiting_hub')returned=L('رسالة الجدول تنتظر إقرار المركز','Schedule awaiting Hub acknowledgement','Розклад очікує підтвердження центру');
 if(scheduleResult.delivery==='hub_ack')returned=L('أقرّ المركز رسالة الجدول الموجّهة إلى الطاقة','Hub acknowledged the schedule for Energy','Центр підтвердив розклад для енергетики');
 const cards=[state(failure?'blocked':waiting?'waiting':'done',reading,t('agents1'),[verdict,returned,scheduleResult.reply?.message_id].filter(Boolean).join('\n'))];
 if(available){
  const current=activeStage||'check',q=question(events,current);
  const evidence=checks.at(-1);
  cards.push(state('done',topics[topic][languages.indexOf(lang)+1]+' · '+events[0].scenario_id,t('agents2'),skill));
  cards.push(state('done',skill,t('agents3'),t(current)+' · '+q.text));
  const independent=L('الاختبار المستقل دون تلميح','Independent check without a hint','Самостійна перевірка без підказки');
  cards.push(state(visibleHint?'guiding':activeStage==='first'?'waiting':'done',
   guidedResponse?t(guidedResponse.stage)+' · '+(['allow','reject'].includes(guidedResponse.value)?t(guidedResponse.value):guidedResponse.value):t('empty'),
   t('agents4'),visibleHint?t(last?.stage===activeStage&&last.hint||q.hint):activeStage==='first'?L('ينتظر المحاولة الأولى','Awaiting the first attempt','Очікує першої спроби'):independent));
  const pair=evidence?.pair?evidence.value.split(' kWh · '):null;
  const assessment=[
   ...(pair?[L('المقدار','Amount','Величина')+' · '+t(energyNumber(pair[0])===20?'yes':'no'),L('النسبة','Percentage','Відсоток')+' · '+t(energyNumber(pair[1].replace(/%$/,''))===25?'yes':'no')]:[]),
   t('attempts')+' · '+rows.length,
   t('guided')+' · '+rows.filter(r=>r.hint).length,
   evidence?t('check')+' · '+t(evidence.correct?'yes':'no'):L('لم تُسجَّل نتيجة مستقلة بعد','No independent result recorded yet','Самостійного результату ще немає')
  ].join('\n');
  cards.push(state(done?'done':evidence?'review':'waiting',
   evidence?t('check')+' · '+(['allow','reject'].includes(evidence.value)?t(evidence.value):evidence.value):t('pendingCheck'),
   t('agents5'),assessment));
 }else{
  for(let i=1;i<names.length;i++)cards.push(state('inactive',downstream,t('agents'+(i+1)),L('لم تُنفّذ هذه الخطوة','Step has not run','Цей крок не виконано')));
 }
 const statuses={blocked:L('أوقف النشاط','Blocked activity','Вправу зупинено'),waiting:L('ينتظر','Waiting','Очікує'),done:L('اكتمل','Complete','Завершено'),guiding:L('يعرض تلميحًا','Showing a hint','Показує підказку'),review:L('تحتاج المحاولة إلى مراجعة','Attempt needs review','Спробу слід переглянути'),inactive:L('لم يبدأ','Not started','Не розпочато')};
 const identity=JSON.stringify([key,...packets.map(e=>e?.message_id),failure||'',Boolean(waiting)]);
 const same=list.dataset.case===identity,open=new Set([...list.querySelectorAll('details[open]')].map(n=>n.dataset.agent));
 const focus=list.contains(document.activeElement)?document.activeElement.closest('details')?.dataset.agent:null;
 list.dataset.case=identity;
 list.replaceChildren(...cards.map(({status,fields},i)=>{
  const id='ED'+(i+1),li=el('li',''),details=el('details',''),head=el('summary',''),values=el('dl','');
  details.dataset.agent=id;details.dataset.state=status;details.open=same?open.has(id):i===0;
  head.append(el('bdi',id),el('strong',names[i]),el('span',statuses[status]));
  const methods=[
   L('قواعد التحقق من مصدر الرسالة ووحدتها وسياقها','Rules for source, units and context','Правила перевірки джерела, одиниць і контексту'),
   L('ربط نوع القراءة بمهارة محددة في المنهاج','Reading type mapped to a curriculum skill','Зіставлення типу показання з навчальною навичкою'),
   L('قالب سؤال يستخدم قيم القراءات أو أرقام الاختبار المستقل','Question template using readings or independent test values','Шаблон запитання з показаннями або числами самостійної перевірки'),
   L('تلميح مكتوب مسبقًا يختاره النظام حسب المهارة والمحاولة','Prewritten hint selected by skill and attempt','Заздалегідь написана підказка за навичкою та спробою'),
   key==='energy.consumption.summary'?L('تصحيح حسابي. يتطلّب الاختبار المستقل صحّة المقدار والنسبة معًا.','Arithmetic check. Both the amount and the percentage must be correct.','Арифметична перевірка. Потрібні правильні приріст і відсоток.'):L('مطابقة الإجابة بقاعدة التقييم الخاصة بالسؤال','Answer checked against the rule for this question','Перевірка відповіді за правилом запитання')
  ];
  for(const [j,value] of [...fields,methods[i]].entries())values.append(el('dt',labels[j]),el('dd',value));
  details.append(head,values);li.append(details);return li;
 }));
 if(focus)list.querySelector('[data-agent="'+focus+'"] summary')?.focus({preventScroll:true});
 const summary=failure?'ED1 · '+verdict:waiting?'ED1 · '+t('waiting'):done?'ED5 · '+t('check')+' · '+t('yes'):t(activeStage);
 get('agentNow').textContent=summary;
 if(failure&&panel.dataset.failure!==failure)panel.open=true;
 panel.dataset.failure=failure||'';
 const trail=available?actualTrace.get(version(key))||[]:[];
 get('traceEvents').hidden=!trail.length;
 get('traceEventsTitle').textContent=L('سجلّ خطوات النشاط','Activity step log','Журнал кроків вправи');
 get('activityTrace').replaceChildren(...trail.map(item=>el('li',item)));
}
