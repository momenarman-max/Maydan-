(() => {
  const host=document.querySelector('#hebron');
  const el=(parent,tag,value)=>{const n=document.createElement(tag);if(value)n.textContent=value;parent.append(n);return n};
  const sectors={
    transport:['المواصلات','إغلاق طريق الوصول وتأخّر الطلبة'],
    energy:['الطاقة','انقطاع الكهرباء عن المبنى'],
    water:['المياه','انقطاع المياه عن المؤسسة'],
    emergency:['الطوارئ','تحذير يؤثّر على الدوام الحضوري'],
    health:['الصحة','تنبيه صحي يقيّد التجمّعات'],
    waste:['النفايات','تنبيه بيئي في محيط المؤسسة']
  };
  const places={university:'جامعة افتراضية في مدينة الخليل',school:'مدرسة افتراضية في مدينة الخليل'};
  const modes={
    offline:'مهمّة تعويضية قابلة للطباعة أو الحلّ دون اتصال',
    remote:'لقاء إلكتروني بدل الحضور إلى المبنى',
    delay:'تأخير بداية اللقاء لإتاحة الوصول',
    onsite:'استمرار اللقاء حضوريًا'
  };
  const levels={normal:'الدوام مستقر',moderate:'الدوام متأثّر',high:'أولوية مرتفعة لاستمرار التعليم'};
  const agents=[
    'وكيل مخاطر التعليم',
    'وكيل التخطيط الأكاديمي',
    'وكيل أداء الطالب',
    'وكيل التعلّم المخصّص',
    'وكيل تنسيق التعليم'
  ];
  const txt={
    reports:'بلاغات القطاعات',place:'المؤسسة التعليمية',time:'الساعة المقترحة للمحاضرة أو الحصة',busy:'الجدول التجريبي يحجز الساعة 10:00 للمختبر و12:00 للامتحان.',
    simulate:'جرّب أزمة الطرق والكهرباء',
    summary:'نتيجة تحليل الوكلاء', conflict:'تعارض مع موعد محجوز',free:'الموعد متاح',
    timeFinal:'موعد الخطة', example:'تجربة توضيحية لطالب يحتاج إلى مراجعة النسبة واللترات.',
    examplePlan:'احسب ٢٠٪ من ٦٠٠ لتر، ثم قارنها بـ١٥٪ من ٩٠٠ لتر. راجع معنى النسبة إذا قارنت النسب وحدها.',
    student:'خطة الطالب على هذا الجهاز', skill:'المهارة', review:'تحتاج المهارة إلى متابعة', ok:'حلّ مستقل ناجح',pending:'نحتاج محاولة مستقلة قبل الحكم',extend:'اشرح طريقتك لزميل ثم اختبرها في مثال جديد.',
    approval:'بانتظار اعتماد الإدارة. يمكن تجربة الإشعار على هذا الجهاز.',preview:'محاكاة الاعتماد وعرض إشعار الطالب',
    publish:'اعتماد ونشر إشعار التدريب للمؤسسة',notice:'إشعار استمرارية التعليم',local:'معاينة محلية بعد الاعتماد التجريبي',shared:'إشعار تدريب معتمد داخل المنصّة',fail:'تعذّر نشر الإشعار. تحقّق من حساب المالك والاتصال.', reset:'لا توجد بلاغات نشطة'
  };
  modes.hold='تعليق اللقاء لحين تحديث الإدارة';
  modes.reschedule='إعادة جدولة الجزء العملي';
  const reasons={
    regular:'مكان الحصّة متاح ضمن الافتراضات الحالية.',
    warning:'تحذير الطوارئ ما زال نشطًا. تراجع الإدارة البلاغ قبل اعتماد أيّ استئناف.',
    equipment:'تحتاج التجربة إلى حضور وتجهيزات. تحدّد الإدارة موعدًا بعد تأكيد إتاحة المختبر.',
    road:'موعد وصول الطلبة غير مؤكّد في بلاغ الطريق.',
    gathering:sectors.health[1],facility:'لم تؤكّد المؤسسة وجود قاعة بديلة مناسبة.',
    arrival:'بُني التأخير على أول ساعة وصول أكّدها فريق المواصلات.',
    alternative:'أكّدت المؤسسة توفر قاعة مناسبة ومجهّزة للحصّة.'
  };
  const directions={
    hold:'تابع إشعار المؤسسة التالي. تبقى المهمّة معلّقة حتى مراجعة البلاغ.',
    reschedule:'تابع موعد المختبر الجديد في إشعار الإدارة.',
    remote:'افتح قناة الصف المعتادة في الموعد الظاهر. المعلّم يضع رابط اللقاء هناك.',
    offline:'اشتغل على ورقة الدرس المُجهّزة حين تتاح لك. اتفق مع المعلّم على التسليم ورقيًا أو عند عودة الاتصال.',
    onsite:'راجع القاعة في قناة المؤسسة قبل بدء الحصّة.',
    delay:'اعتمد الموعد المعدّل بعد تحديث فريق المواصلات.'
  };
  const prompts={
    format:'طبيعة الحصّة', theory:'درس نظري',lab:'مختبر يتطلّب تجهيزات',
    room:'قاعة بديلة مجهّزة ومؤكّدة',
    connected:'تأكّد المعلّم من اتصال الطلبة وقدرتهم على حضور لقاء مباشر',
    arrival:'أقرب ساعة وصول مؤكّدة بعد بلاغ الطريق',unknown:'غير مؤكّد',
    review:'مراجعة الخطة بعد الاعتماد',next:'موعد مراجعة الإدارة',
    stale:'هذه الخطة تحتاج تحديثًا من الإدارة. راجع قناة المؤسسة لمعرفة القرار الحالي.',
    legacy:'إشعار سابق دون وقت مراجعة موثّق',
    minute:'دقيقة',when:'موعد الحصّة الأصلية',
    paper:'للتحضير الورقي، يختار المعلّم نفس الدرس من «خطة بديلة لنفس الدرس».'
  };
  const importName='استيراد بلاغ فريق من ملف JSON';
  const badReport='تحقّق من رمز القطاع وقيمة active واسم المؤسسة في الملف.';
  const loaded='أُدرج البلاغ في المسوّدة. راجع الخطة قبل اعتمادها.';

  const field=(parent,title,options)=>{const l=el(parent,'label',title),s=el(l,'select');for(const [v,label] of options)el(s,'option',label).value=v;return s};
  const controls=el(host,'div');controls.className='hebron-controls';
  const place=field(controls,txt.place,Object.entries(places));
  const slot=field(controls,txt.time,[9,10,11,12].map(i=>[i,i+':00']));
  const subject=field(controls,'درس اليوم',['energy','water','shelter'].map(id=>[id,subjectLessons[id].title]));
  const format=field(controls,prompts.format,[['theory',prompts.theory],['lab',prompts.lab]]);
  const review=field(controls,prompts.review,[15,30,60].map(n=>[n,n+' '+prompts.minute]));review.value='30';
  el(host,'p',txt.busy);
  const box=el(host,'fieldset');el(box,'legend',txt.reports);
  const checks={};
  for(const [id,[team,report]] of Object.entries(sectors)){
    const label=el(box,'label'),input=el(label,'input');input.type='checkbox';checks[id]=input;
    const line=el(label,'span');el(line,'strong',team);el(line,'small',report);
  }
  const conditions=el(host,'div');conditions.className='plan-conditions';
  const arrival=field(conditions,prompts.arrival,[[0,prompts.unknown],...[9,10,11,12,13,14].map(n=>[n,n+':00'])]);
  function flag(text){const label=el(conditions,'label'),control=el(label,'input');control.type='checkbox';el(label,'span',text);return control}
  const connected=flag(prompts.connected),room=flag(prompts.room);
  const scenario=el(host,'button',txt.simulate),out=el(host,'div');out.className='hebron-output';
  const exchange=document.createElement('details');host.insertBefore(exchange,scenario);
  el(exchange,'summary',importName);
  el(exchange,'code','{"sector":"transport","place":"university","active":true}');
  el(exchange,'p',hebronSectors.join(' · '));el(exchange,'p','university / school');
  const upload=el(exchange,'input');upload.type='file';upload.accept='.json,application/json';upload.setAttribute('aria-label',importName);
  const receipt=el(exchange,'p');receipt.setAttribute('role','status');
  upload.onchange=async()=>{
    const f=upload.files[0];if(!f)return;
    try{
      if(f.size>16384)throw Error();
      const report=JSON.parse(await f.text());
      if(!hebronSectors.includes(report.sector)||report.place!==place.value||typeof report.active!=='boolean')throw Error();
      checks[report.sector].checked=report.active;draw();receipt.textContent=loaded;
    }catch{receipt.textContent=badReport}
    upload.value='';
  };
  const teamTools=document.createElement('section');teamTools.className='city-services';controls.before(teamTools);
  el(teamTools,'h3','أدوات فرق المدينة');teamTools.append(exchange);
  teamInbox(teamTools,sectors,places,r=>{
    if(place.value!==r.place){place.value=r.place;room.checked=false;connected.checked=false;arrival.value='0';for(const k of hebronSectors)checks[k].checked=false}
    checks[r.sector].checked=r.active;draw();out.scrollIntoView({block:'start'});
  });
  worksheet(teamTools);
  const planTitle=document.createElement('h3');planTitle.textContent='إعداد خطة المؤسسة';controls.before(planTitle);
  const resultTitle=document.createElement('h3');resultTitle.textContent=txt.summary;out.before(resultTitle);
  const values=()=>({place:place.value,slot:Number(slot.value),alerts:hebronSectors.filter(k=>checks[k].checked),format:format.value,subject:subject.value,review:Number(review.value),access:checks.transport.checked?Number(arrival.value):0,connected:connected.checked,room:room.checked});
  function notice(node,input,label){
    node.replaceChildren();el(node,'strong',label);el(node,'p',places[input.place]);const d=hebronDecision(input);
    el(node,'p',subjectLessons[input.subject||'energy'].title);el(node,'p',prompts.when+' · '+input.slot+':00');
    if(input.approvedAt){const due=input.approvedAt+(input.review||30)*60000;el(node,'p',prompts.next+' · '+new Date(due).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Hebron'}));
      if(Date.now()>=due){el(node,'strong',prompts.stale);return false}
    }else if(label===txt.shared){el(node,'p',prompts.legacy);el(node,'p',prompts.stale);return false}
    el(node,'strong',modes[d.mode]);el(node,'p',reasons[d.reason]);if(d.hour!==null)el(node,'p',txt.timeFinal+' · '+d.hour+':00');
    el(node,'p',directions[d.mode]);return true;
  }
  function stage(i){const a=el(out,'article');el(a,'h3',agents[i]);return a}
  let owner=false;
  function draw(){
    const input=values(),d=hebronDecision(input);
    out.dataset.entrance='fade';const decisionCue=[d.mode,d.level,d.reason,d.hour].join('/');if(out.dataset.motionCue!==decisionCue)out.dataset.motionCue=decisionCue;
    out.replaceChildren();
    arrival.parentElement.hidden=!input.alerts.includes('transport');room.parentElement.hidden=!input.alerts.some(k=>['water','energy','waste'].includes(k));
    connected.parentElement.hidden=!input.alerts.length;
    const risk=stage(0);el(risk,'strong',levels[d.level]);if(!input.alerts.length)el(risk,'p',txt.reset);
    input.alerts.forEach(k=>el(risk,'p',sectors[k][1]));
    const plan=stage(1);el(plan,'strong',modes[d.mode]);el(plan,'p',reasons[d.reason]);el(plan,'p',directions[d.mode]);
    if(d.conflict)el(plan,'p',txt.conflict+' · '+d.conflict+':00');if(d.hour!==null)el(plan,'p',txt.timeFinal+' · '+d.hour+':00');
    if(d.mode==='offline')el(plan,'p',prompts.paper);
    const perf=stage(2),personal=stage(3);
    const entries=Object.entries(state.lessons||{}).filter(([key,l])=>cases[key]&&l.first);
    if(d.mode==='hold'){el(perf,'p',txt.pending);el(personal,'p',directions.hold)}else {
    if(state.flow?.shelterTransfer){el(perf,'p','مظلّة واحدة');el(perf,'p',txt.pending);el(personal,'p','راجع ارتباط الرقم بالموقع وسبب الأولوية.')}
    if(!entries.length&&!state.flow?.shelterTransfer){el(perf,'p',txt.pending);el(personal,'strong',subjectLessons[input.subject].title);el(personal,'p',subjectLessons[input.subject].idea)}
    for(const [key,log] of entries){
      el(perf,'strong',cases[key].skill);el(perf,'p',!log.transfer?txt.pending:log.transfer.passed?txt.ok:txt.review);
      el(personal,'strong',cases[key].skill);el(personal,'p',log.transfer?.passed?txt.extend:cases[key].hint);
    }
    }
    const coord=stage(4);el(coord,'p',txt.approval);
    const demo=el(coord,'button',txt.preview),feedback=el(coord,'div');feedback.setAttribute('role','status');
    demo.onclick=()=>notice(feedback,input,txt.local);
    if(owner){const send=el(coord,'button',txt.publish);send.onclick=async()=>{
      send.disabled=true;
      try{const res=await fetch('/api/hebron-notice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
        if(!res.ok)throw Error();feedback.textContent='تم حفظ خطة المؤسسة.';
      }catch{el(feedback,'p',txt.fail);send.disabled=false}
    }}
  }
  scenario.onclick=()=>{for(const k of hebronSectors)checks[k].checked=['transport','energy'].includes(k);place.value='university';slot.value='10';format.value='theory';subject.value='energy';arrival.value='0';connected.checked=false;room.checked=false;draw()};
  place.onchange=()=>{room.checked=false;connected.checked=false;arrival.value='0';for(const k of hebronSectors)checks[k].checked=false;receipt.textContent=''};
  host.addEventListener('change',draw);draw();
  fetch('/api/hebron-notice').then(res=>res.ok?res.json():null).then(data=>{
    if(data?.owner){owner=true;draw()}
  }).catch(()=>{});
  document.querySelector('dialog')?.addEventListener('close',draw);
})();
