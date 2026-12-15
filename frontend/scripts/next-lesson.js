
// Count learners, not attempts, within each activity and misconception.
function nextLessonGroups(records,energy,recalls){
  const buckets=new Map();
  function add(activity,error,student,sample){
    const key=activity+'/'+error;
    if(!buckets.has(key))buckets.set(key,{key,activity,error,students:new Map()});
    const group=buckets.get(key);if(!group.students.has(student))group.students.set(student,sample);
  }
  const later=new Map(recalls.map(r=>[r.student+'/'+r.activity,r]));
  for(const r of records){
    const student=r.key.split('/')[1], s=learningSignals(r), rows=Object.fromEntries(r.rows), delayed=later.get(student+'/'+r.activity);
    const reviewed=rows['بعد التلميح']||'';
    const writing=r.activity==='shelter';
    for(const error of s.errors)add(r.activity,error,student,{
      name:r.name,answer:rows[writing?'المسوّدة الأولى':'المحاولة الأولى'],
      repair:writing?(reviewed&&!reviewed.includes('بانتظار')?'تعديل مسوّدة':'بانتظار التصحيح'):reviewed.includes('القيم والاختيار صحيحان')?'صحّح الغلطة':(!reviewed||reviewed.includes('بانتظار'))?'بانتظار التصحيح':'راجع محاولة التصحيح',
      solo:!s.submitted?'بانتظار التسليم':s.ungraded?'بانتظار تقييم المعلّم':s.passed?'حلّ مستقل ناجح':'تحتاج المهارة إلى متابعة',
      delay:!delayed?'لم تُجدول بعد':delayed.status==='pending'?'بانتظار إجابة الطالب المستقلة':recallLabels[delayed.status]||'بانتظار تقييم المعلّم'
    });
  }
  for(const a of [...energy].sort((a,b)=>b.received-a.received)){
    if(a.correct)continue;
    const f=a.follow, d=f?.delay;
    const errors=[];
    if(a.choice==='arts')errors.push('اختيار القاعة الأعلى قدرة');
    if(a.unit==='kw')errors.push('وحدة القدرة بدل وحدة الطاقة');
    if(a.science!==12||a.arts!==10)errors.push(errorLabels.energy);
    for(const error of errors)add('energy-task',error,a.student,{
      name:a.name,answer:a.reason,
      repair:f?.repair?(f.repair.correct?'صحّح الغلطة':'تحتاج المهارة إلى متابعة'):'بانتظار التصحيح',
      solo:f?.solo?(f.solo.correct?'حلّ مستقل ناجح':'تحتاج المهارة إلى متابعة'):'بانتظار التسليم',
      delay:!d?'لم تُجدول بعد':!d.answer?'بانتظار إجابة الطالب المستقلة':d.answer.correct?'طبّق المهارة باستقلالية بعد يومين':'يحتاج شرحًا إضافيًا'
    });
  }
  return [...buckets.values()].sort((a,b)=>b.students.size-a.students.size);
}

function nextLessonCard(host,onExercise){
  let signature='',chosen='',who='';
  function clear(){signature='';host.replaceChildren();host.hidden=true}
  function update(records,energy,recalls){
    const groups=nextLessonGroups(records,energy,recalls);
    const sig=JSON.stringify([records.length,energy.length,groups.map(g=>[g.key,[...g.students]])]);
    if(sig===signature)return;signature=sig;host.hidden=false;
    function draw(){
      host.replaceChildren();make(host,'h3','حصّتي القادمة');
      if(!groups.length){make(host,'p',records.length||energy.length?'لم يظهر خطأ في المحاولات المسجّلة.':'بانتظار أول محاولة لتحديد ما يحتاج شرحًا.');return}
      const g=groups.find(v=>v.key===chosen)||groups[0];chosen=g.key;
      const activityName=id=>id==='energy-task'?'مهمّة الطاقة التعويضية':cases[id]?.title||'مظلّة واحدة';
      const picker=make(make(host,'label','شو لاحظنا؟'),'select');
      for(const v of groups)make(picker,'option',activityName(v.activity)+' · '+v.error+' ('+num(v.students.size)+')').value=v.key;
      picker.value=g.key;picker.onchange=()=>{chosen=picker.value;who='';draw()};
      make(host,'p','عدد الطلاب الذين ظهر عندهم هذا الخطأ في المحاولة الأولى: '+num(g.students.size));
      const label=make(host,'label','شو الدليل؟'),student=make(label,'select');student.translate=false;
      for(const [id,s] of g.students)make(student,'option',s.name+' · '+id.slice(0,4)).value=id;
      if(!g.students.has(who))who=student.options[0].value;
      student.value=who;student.onchange=()=>{who=student.value;draw()};
      const sample=g.students.get(who);make(host,'blockquote',sample.answer||'لم يُسجّل نصّ للإجابة.').translate=false;
      const evidence=make(host,'dl');evidence.className='next-progress';
      for(const [title,status] of [['بعد التلميح',sample.repair],['المسألة المستقلة',sample.solo],['متابعة بعد يومين',sample.delay]]){
        const box=make(evidence,'div');make(box,'dt',title);make(box,'dd',status);
      }
      make(host,'h4','شو نعمل بالحصة؟');
      const c=g.activity==='energy-task'?cases.energy:cases[g.activity];
      const shelterPlan={'غياب الموقع المقترح':'اطلب من الطلاب تسمية موقف واحد في أول جملة.','غياب دليل رقمي':'اقرأ رقمًا من جدول المواقف واربطه بالموقع المختار.','غياب تعليل الأولوية':'اطلب جملة توضّح لماذا تدعم الأرقام أولوية الموقع.'};
      make(host,'p',c?.teach||shelterPlan[g.error]);
      const reveal=make(host,'details');make(reveal,'summary','افتح نشاط شرح قصير');
      if(c){
        const r=c.rounds[0];make(reveal,'p',c.prompt);const table=make(reveal,'table');
        const head=table.createTHead().insertRow();for(const t of c.columns)make(head,'th',t);
        const tbody=table.createTBody();
        r.data.forEach((row,i)=>{const tr=tbody.insertRow();for(const v of [c.names[i],...row])make(tr,'td',String(v))});
        const key=make(reveal,'details');make(key,'summary','عرض طريقة الحلّ');make(key,'p',c.hint);
        make(key,'p',c.names.map((n,i)=>n+' '+num(r.results[i])+' '+c.unit).join(' · '));
      }else{
        make(reveal,'p','ينتظر ٤٥ شخصًا عند البريد و٢٠ عند الحديقة. اكتب توصية للمجلس تحدّد المكان وتستخدم رقمًا وتشرح الأولوية.');
        const key=make(reveal,'details');make(key,'summary','عرض طريقة الحلّ');make(key,'p','أقترح موقف البريد لأنّ المظلّة هناك تخدم ٤٥ منتظرًا، أي أكثر من ضعف عدد المنتظرين عند الحديقة.');
      }
      make(reveal,'button',g.activity==='energy-task'?'افتح إجابات مهمّة الطاقة':'افتح تمرين المجموعة').onclick=()=>g.activity==='energy-task'?openEnergySubmissions():onExercise(g.activity,g.error,records);
    }
    draw();
  }
  return {update,clear};
}
