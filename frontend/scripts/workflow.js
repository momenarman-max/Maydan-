const shelterWorkflow = (() => {
  const schoolName=/المدرسة|\bschool\b|школ/iu;
  const clinicName=/المركز الصحي|health\s+cent(?:er|re)|\bclinic\b|медичн|поліклінік|амбулатор/iu;
  const rationale=/لأن|لان|لذلك|لذا|بسبب|الأولوية|لخدمة|\b(?:because|since|therefore|so that|to serve|to help)\b|оскільки|тому|адже|щоб|(?:^|\s)бо(?:\s|$)/iu;
  function curriculum(goal, lesson) {
    return {goal, lesson, criteria:['تحديد الموقع','ذكر دليل عددي','تفسير الأولوية']};
  }
  function integrate(exchange) {
    const municipality=exchange('municipal_services',{action:'get_shelter_options',scenario_id:'shelter-01'});
    const ids=municipality.eligible_stops.map(stop=>stop.stop_id);
    const transport=exchange('transportation',{action:'get_waiting_statistics',stop_ids:ids,period:{from:'2026-11-01',to:'2026-11-07'}});
    const options=municipality.eligible_stops.map(stop=>{
      const readings=transport.stops.find(row=>row.stop_id===stop.stop_id);
      if(!readings)throw Error('تنقص بيانات أحد الموقفين');
      return {...stop,...readings};
    });
    return {daily_service_target:municipality.daily_service_target,funded_shelters:municipality.funded_shelters,options,period:transport.period,data_mode:'demo',sources:[municipality.in_reply_to,transport.in_reply_to]};
  }
  function design(objective,context){
    return {objective,context,prompt:'أوصِ المجلس البلدي بموقع للمظلّة. استشهد ببيانات الموقفين واشرح سبب اختيارك.'};
  }
  function inspect(text,activity){
    const normalized=text.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    const options=activity.context.options;
    const numbers=(normalized.match(/\d+/g)||[]).map(Number);
    const evidence=options.flatMap(s=>[s.avg_wait_minutes,s.avg_daily_waiting_people]);
    evidence.push(Math.abs(options[0].avg_daily_waiting_people-options[1].avg_daily_waiting_people));
    const chosen=schoolName.test(text)&&!clinicName.test(text)?options[0]:clinicName.test(text)&&!schoolName.test(text)?options[1]:null;
    const metrics=[[/انتظار|دقيق|دقائق|wait|minute|хвилин/iu,'avg_wait_minutes'],[/منتظر|مستفيد|شخص|شخصًا|passenger|people|пасажир|люд/iu,'avg_daily_waiting_people']];
    const named=metrics.filter(([pattern])=>pattern.test(text));
    const linked=chosen&&named.length?named.some(([,key])=>numbers.includes(chosen[key])):null;
    return {mentions_site:schoolName.test(text)||clinicName.test(text),uses_city_number:linked===null?numbers.some(n=>evidence.includes(n)):linked,explains_priority:rationale.test(text),linked_evidence:linked};
  }
  function coach(draft,activity){
    const signals=inspect(draft,activity);
    const [school,clinic]=activity.context.options;
    let question='كيف تفسّر أولويتك لعضو في المجلس يفضّل الموقع الآخر؟';
    const normalized=draft.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    if(!signals.mentions_site)question='أيّ موقف تختار للمظلّة؟ اذكر اسمه.';
    else if(!signals.uses_city_number)question='قارن عدد المنتظرين: '+school.avg_daily_waiting_people.toLocaleString('ar-EG')+' عند المدرسة و'+clinic.avg_daily_waiting_people.toLocaleString('ar-EG')+' عند المركز الصحي. كيف تؤثر المقارنة في اختيارك؟';
    else if(school.avg_wait_minutes!==clinic.avg_wait_minutes && schoolName.test(normalized)&&!clinicName.test(normalized)&&new RegExp('\\b'+clinic.avg_wait_minutes+'\\s*(?:دق|min|хв)','iu').test(normalized))question='راجع صفّ المدرسة. لأيّ موقف تعود مدة الانتظار التي ذكرتها؟';
    else if(!signals.explains_priority)question='ذكرت رقمًا من الجدول. لماذا يجعلك هذا الرقم تعطي موقعك الأولوية؟';
    else question='متوسط الانتظار عند المدرسة '+school.avg_wait_minutes.toLocaleString('ar-EG')+' دقائق وعند المركز الصحي '+clinic.avg_wait_minutes.toLocaleString('ar-EG')+' دقائق. كيف توازن بين المدة وعدد المستفيدين؟';
    return {question,signals};
  }
  function evaluate(draft,revision,activity){
    return {criteria:activity.objective.criteria,before:inspect(draft,activity),after:inspect(revision,activity),changed:draft.trim()!==revision.trim()};
  }
  return {curriculum,integrate,design,coach,evaluate};
})();


