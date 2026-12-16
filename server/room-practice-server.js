// Class practice uses the observed response in this room, independently of the activity archive.
const roomExerciseKeys={water:'water_choice',energy:'energy_choice',shelter:'shelter_reason',waste:'waste_choice',health:'health_value',crisis:'crisis_value',waitmean:'mean_total',insulate:'fair_test',factopinion:'news_fact'};
const roomExercises={
  mean_total:['المجموع بدل المتوسط','انتظر ركّاب ثلاث رحلات ٦ و٩ و١٢ دقيقة. ما متوسط الانتظار؟',['٩ دقائق','٢٧ دقيقة','٣ دقائق'],0],
  fair_test:['تغيير أكثر من عامل','لاختبار غلاف جديد لكوب، أيّ شرط يسمح بمقارنة عادلة؟',['نغيّر الغلاف ودرجة البداية','نغيّر الغلاف وحده ونثبّت بقية الشروط'],1],
  news_fact:['الخلط بين الخبر والرأي','أيّ عبارة يمكن التحقّق منها بسجلّ الرحلات؟',['الحافلة أجمل وسيلة نقل','انطلقت الحافلة الساعة الثامنة'],1],
  road_markers:['تحديد وقتَي البلاغ','ورد بلاغ إغلاق عند ٩:٤٥ وبلاغ فتح عند ١٠:١٠. أيّ زوج يمثّل بداية الإغلاق ونهايته؟',['٩:٤٥ ثم ١٠:١٠','١٠:١٠ ثم ٩:٤٥','٩:٠٠ ثم ١٠:٠٠'],0],
  road_clock:['خلط ساعة الفتح بمدّة الإغلاق',...drills.crisis_value.slice(2)],
  power_only:['اختيار الجهاز الأعلى قدرةً رغم استهلاكه طاقة أقلّ',...drills.energy_choice.slice(2)]
};
function classExercise(key,snapshot){
  const [label,prompt,choices,answer]=roomExercises[key]||drills[key].slice(1);
  return {key,label,prompt,choices,answer,...(snapshot?drillFromReadings(key,snapshot):{}),energy:['power_only','energy_choice'].includes(key)};
}
function roomMistake(lesson,s){
  if(s.assessment==='understood')return null;
  if(lesson==='energy'&&s.lab.energy){
    const e=s.lab.energy;
    if(e.correct)return null;
    const devices=e.report.devices,high=devices[0].kw>devices[1].kw?0:1;
    return devices[0].kw!==devices[1].kw&&high===e.choice?'power_only':'energy_choice';
  }
  if(lesson==='crisis'&&s.lab.first){
    const stage=s.lab.delayed||s.lab.independent||s.lab.corrected||s.lab.first;
    if(stage.correct)return null;
    return {markers:'road_markers','closing-clock':'road_clock',duration:'crisis_value'}[stage.issue]||'crisis_value';
  }
  if(!s.initial||s.initial.correct)return null;
  return lesson==='energy'?'power_only':roomExerciseKeys[lesson];
}
function practicePrompt(key,snapshot){
  const {answer,results,...item}=classExercise(key,snapshot);return item;
}
function scoreRoomPractice(key,data,snapshot){
  const item=classExercise(key,snapshot);
  if(!Number.isInteger(data.choice)||data.choice<0||data.choice>=item.choices.length)return null;
  let correct=data.choice===item.answer;
  const result={choice:data.choice};
  if(item.energy){
    if(![data.library,data.theatre].every(x=>Number.isFinite(x)&&x>=0&&x<=100000))return null;
    Object.assign(result,{library:data.library,theatre:data.theatre});
    const expected=item.results||readingRound('energy',[[5,2],[2,6]]).results;
    correct=correct&&data.library===expected[0]&&data.theatre===expected[1];
  }
  return {...result,correct,time:Date.now()};
}
