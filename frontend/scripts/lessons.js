// Each second case changes the evidence while testing the same curricular skill.
const cases = {
  water: {
    title:'أيّ حديقة توفّر مياهًا أكثر؟', domain:'المياه والخدمات البلدية', skill:'النسبة المئوية من كمية',
    source:'يوفّر فريق المياه استهلاك الريّ. تسمح ميزانية البلدية بتحديث حديقة واحدة. نسب التوفير مفترضة.',
    ...readingSkills.water,
    unit:'لتر', hint:'حوّل النسبة إلى كسر من مئة واضربها في استهلاك الحديقة نفسها. قارن الناتجين باللتر.',
    teach:'مثّل ربع ٨٠٠ لتر على شريط، ثم قارن الناتج بثلاثة أعشار ٥٠٠ لتر.',
    rounds:[readingRound('water',[[800,25],[500,30]]), readingRound('water',[[600,20],[900,15]])]
  },
  waste: {
    title:'أين زاد الفرز أكثر؟',domain:'النفايات',skill:'قراءة التغيّر بين قياسين',
    source:'يسجّل فريق النفايات وزن المواد المفروزة في بداية الأسبوع ونهايته.',
    ...readingSkills.waste,unit:'كغ',
    hint:'ابدأ بكل صفّ وحده. اطرح الوزن الأول من الأخير، ثم قارن الزيادتين.',
    teach:'قارن ترتيب المواد حسب الوزن النهائي بترتيبها حسب مقدار الزيادة.',
    rounds:[readingRound('waste',[[80,90],[35,55]]),readingRound('waste',[[30,65],[90,100]])]
  },
  health: {
    title:'إعلان واضح لأهالي الحيّ',domain:'الصحة',skill:'استخراج المعلومات من إعلان عام',
    source:'يرسل فريق الصحة إعلانًا تجريبيًا عن لقاء توعوي في مركزين.',
    ...readingSkills.health,unit:'ساعة البدء',
    hint:'اقرأ عمود البدء لكل مركز. وقت انتهاء اللقاء يجيب عن سؤال مختلف.',
    teach:'لوّن في إعلان قصير وقت البدء ووقت الانتهاء، ثم اكتب جملة تجيب عن «متى أحضر؟».',
    rounds:[readingRound('health',[[10,12],[9,13]]),readingRound('health',[[8,11],[11,14]])]
  },
  crisis: {
    title:'متى عاد الطريق للخدمة؟',domain:'الطوارئ والأزمات',skill:'قراءة التسلسل الزمني',
    source:'يرسل فريق الطوارئ سجلّ تمرين بإغلاقات افتراضية صباح اليوم نفسه.',
    ...readingSkills.crisis,unit:'دقيقة',
    hint:'احسب الدقائق إلى الساعة التالية ثم أضف ما بقي حتى وقت الفتح.',
    teach:'ارسم خطًا زمنيًا يمتدّ عبر ساعة كاملة وقسّم الفترة عند رأس الساعة.',
    rounds:[readingRound('crisis',[['08:50','09:10'],['09:15','09:50']]),readingRound('crisis',[['10:40','11:25'],['11:00','11:30']])]
  },
  energy: {
    title:'أيّ مبنى استهلك طاقة أكثر؟',domain:'الطاقة',skill:'التمييز بين القدرة والطاقة',
    source:'يعطي فريق الطاقة قدرة الأجهزة ومدّة تشغيلها في مبنيين.',
    ...readingSkills.energy,unit:'كيلوواط ساعة',
    hint:'اضرب القدرة في عدد ساعات التشغيل لكل مبنى. القدرة الأعلى وحدها لا تحسم الاستهلاك.',
    teach:'استخدم مستطيلًا تمثّل أبعاده الزمن والقدرة، وقارن المساحة بين مبنيين.',
    rounds:[readingRound('energy',[[3,2],[2,5]]),readingRound('energy',[[2,6],[4,2]])]
  }
};
function make(parent,tag,text=''){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
const catalogue = [
  {id:'shelter', group:'لغة وتواصل', title:'مظلّة واحدة. أين نضعها؟', domain:'المواصلات والخدمات البلدية', skill:'بناء حجّة بالدليل'},
  {id:'water', group:'حساب ومقارنة'},
  {id:'waste', group:'حساب ومقارنة'},
  {id:'health', group:'لغة وتواصل'},
  {id:'crisis', group:'حساب ومقارنة'},
  {id:'energy', group:'حساب ومقارنة'}
];

function photoVisit(log,stage,name){
  log.photoVisits ||= {};
  const trail=log.photoVisits[stage] ||= [];
  trail.push(name);
  if(trail.length>100)trail.splice(0,trail.length-100);
  save();
}
function photoRows(log){
  const labels={first:'الصورة قبل الإجابة الأولى',guided:'الصورة بعد التلميح',transfer:'الصورة في المسألة المستقلة'};
  return Object.entries(labels).filter(([stage])=>log?.photoVisits?.[stage]).map(([stage,label])=>{
    const clicks=log.photoVisits[stage];
    return [label,clicks.length?clicks.map((name,i)=>num(i+1)+' · '+name).join(' / '):'لم يفتح عنصرًا في الصورة'];
  });
}
function explorePhoto(id,names,columns,rows,log,stage){
  log.photoVisits ||= {};log.photoVisits[stage] ||= [];
  const figure=el('figure','');figure.className='scene-reader';
  const caption=make(figure,'figcaption','اضغط على الصورة لاستكشاف البيانات');
  const scene=make(figure,'div');scene.className='scene-reader-image';

  const controls=make(scene,'div');controls.className='scene-reader-controls';
  const details=make(figure,'div');details.className='scene-readings';details.dataset.entrance='rise';details.setAttribute('aria-live','polite');
  const buttons=names.map((name,index)=>{
    const button=make(controls,'button');button.type='button';button.setAttribute('aria-pressed','false');
    button.insertAdjacentHTML('afterbegin',sceneArt(id,index));make(button,'span',name);
    button.onclick=()=>{
      photoVisit(log,stage,name);
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      if(details.dataset.motionCue!==String(index))details.dataset.motionCue=String(index);
      const table=figure.nextElementSibling;
      if(table?.tagName==='TABLE')Array.from(table.tBodies[0].rows).forEach((row,i)=>row.toggleAttribute('data-reading-focus',i===index));
      details.replaceChildren();make(details,'strong',name);
      const list=make(details,'dl');
      columns.forEach((column,i)=>{
        const pair=make(list,'div');make(pair,'dt',column);
        const value=rows[index][i];make(pair,'dd',typeof value==='number'?num(value):value);
      });
    };
    return button;
  });
  return figure;
}
function lessonCard(entry){
  const {id,group}=entry;
  const {title,domain,skill}=cases[id] || entry;
  const card=make(document.querySelector('#lesson-list'),'article');
  card.dataset.entrance='fade';card.dataset.group=group;
  card.dataset.lesson=id;

  make(card,'small',subjectNames[subjectLessons[id].sub]+' · '+domain);make(card,'h3',title);make(card,'p',skill);
  const actions=make(card,'div');actions.className='lesson-actions';
  const button=make(actions,'button');
  button.textContent='ابدأ الدرس';
  button.onclick=()=>openSubjectLesson(id);
  make(actions,'button','رابط النشاط').onclick=()=>shareActivity(id);
}
catalogue.forEach(lessonCard);

const lessonList=document.querySelector('#lesson-list');
const filters=document.createElement('div');
filters.className='lesson-filters';
filters.setAttribute('role','group');filters.setAttribute('aria-label','تصفية الأنشطة حسب المادة');
lessonList.before(filters);
for(const group of ['كل الأنشطة',...Object.values(subjectNames)]){
  const button=make(filters,'button',group);
  button.setAttribute('aria-pressed',String(group==='كل الأنشطة'));
  button.setAttribute('aria-controls','lesson-list');
  button.onclick=()=>{
    for(const other of filters.children)other.setAttribute('aria-pressed',String(other===button));
    for(const card of lessonList.children)card.hidden=group!=='كل الأنشطة'&&subjectNames[subjectLessons[card.dataset.lesson].sub]!==group;
  };
}

function learningStage(index){
  const stages=el('ol','');
  stages.className='learning-stages';stages.setAttribute('aria-label','مراحل النشاط');
  ['محاولتي الأولى','مراجعة الإجابة','مسألة مستقلة'].forEach((label,i)=>{
    const step=make(stages,'li',label);
    if(i===index)step.setAttribute('aria-current','step');
  });
}
function roundTable(c,r){
  const table=el('table','');const head=table.createTHead().insertRow();
  c.columns.forEach(t=>make(head,'th',t));
  const body=table.createTBody();
  r.data.forEach((row,i)=>{const tr=body.insertRow();[c.names[i],...row].forEach(v=>make(tr,'td',typeof v==='number'?num(v):v))});
}
function assess(c,r,values,choice){
  const target=r.lower?Math.min(...r.results):Math.max(...r.results);
  const issues=[];
  values.forEach((v,i)=>{if(v!==r.results[i])issues.push(c.names[i]+' — أدخل '+num(v)+' والصحيح '+num(r.results[i])+' ('+c.unit+').')});
  if(r.results[choice]!==target)issues.push('اختار '+c.names[choice]+'؛ الاختيار الموافق للمطلوب هو '+c.names[r.results.indexOf(target)]+'.');
  return {values,choice,issues,passed:issues.length===0};
}
function predictionStep(c,log,id){
  el('h3','قبل الحلّ، ماذا تتوقّع؟');
  el('p','اقرأ الجدول واختر توقّعك. لن يدخل في التقييم.');
  const reason=field('ما الذي لفت نظرك؟ (اختياري)','');reason.maxLength=240;
  const options=el('div','');options.className='replay-tabs';
  for(const name of [...c.names,'أحتاج أن أتحقّق']){
    make(options,'button',name).onclick=()=>{
      log.prediction={name,reason:reason.value.trim()};save();startCase(id);
    };
  }
}
function targetedHint(id,c,r,answer){
  if(id==='energy'){
    const [chosen,other]=[r.data[answer.choice],r.data[1-answer.choice]];
    const powerOnly=answer.values.every((value,i)=>value===r.data[i][0]);
    const reason=answer.explanation||'';
    const mentionsPower=/قدر|كيلوواط|power|watt|потужн|кіловат/iu.test(reason);
    if(chosen[0]>other[0]&&r.results[answer.choice]<r.results[1-answer.choice]&&(powerOnly||mentionsPower)){
      return 'ارجع إلى الصورة وافتح المبنيين. قارن ساعات التشغيل لكلٍّ منهما. هل تكفي القدرة الأعلى وحدها؟';
    }
  }
  const i=answer.values.findIndex((v,j)=>v!==r.results[j]);
  if(i<0)return 'حساباتك صحيحة. راجع أيّ القيمتين يطلب السؤال أن تختار.';
  const [a,b]=r.data[i];
  const work={water:a+' × ('+b+' ÷ 100)',waste:b+' − '+a,energy:a+' × '+b,health:c.columns[1],crisis:a+' → '+b};
  return c.hint+' · '+c.names[i]+' · '+work[id];
}
function reviewEvidence(c,log){
  const wrote=log.transfer?.explanation;
  if(log.prediction){
    el('h3','توقّعي قبل الحلّ');el('p',log.prediction.name);
    if(log.prediction.reason)el('blockquote',log.prediction.reason).translate=false;
  }
  if(wrote){el('h3','تفسيري للمسألة الجديدة');el('blockquote',wrote).translate=false}
}
function studentResult(id,c,log){
  show('ماذا تعلّمت؟');
  el('h3',c.skill);
  el('p',log.transfer.passed?'طبّقت المهارة على بيانات جديدة دون تلميح.':'هذه الخطوة تحتاج مراجعة في المسألة الجديدة.');
  if(log.transfer.reasonIssue)el('p',log.transfer.reasonIssue);
  if(!log.transfer.passed)el('p',log.transfer.issues.join(' '));
  if(log.prediction){
    el('p','اختيارك بعد فحص الجدول الأول');el('strong',c.names[(log.guided||log.first).choice]);
  }
  reviewEvidence(c,log);
  action('مراجعة خطواتي',()=>teacherView(id));
}
function startCase(id){
  if(!learner){pendingActivity=id;return askName(()=>startCase(id))}
  const log=state.lessons[id] ||= {};
  if(!log.rounds){
    log.rounds=structuredClone(log.first?cases[id].rounds:activeCase(id).rounds);
    if(!log.first&&!state.scenarios?.[id]?.rounds)log.rounds[1]=learnerRound(id,learner.token);
    save();
  }
  const c={...cases[id],rounds:log.rounds};
  if(log.transfer){teacherView(id);return}
  const following=Boolean(log.guided||(log.first?.passed&&!log.first.reasonIssue));
  const retry=Boolean(log.first&&!following);
  if(following && log.guided && !log.guided.passed && !log.workedSeen){
    show('راجع مثالًا من المحاولة الأولى');el('p',c.hint);roundTable(c,c.rounds[0]);
    for(const [i,row] of c.rounds[0].data.entries()){
      const [a,b]=row;
      const calculation={water:a+' × ('+b+' ÷ 100)',waste:b+' − '+a,energy:a+' × '+b,crisis:a+' → '+b,health:c.columns[1]};
      el('p',c.names[i]);const work=el('strong',calculation[id]+' = '+c.rounds[0].results[i]+' '+c.unit);work.dir='auto';
    }
    action('جرّب بأرقام جديدة',()=>{log.workedSeen=true;save();startCase(id)});return;
  }
  const r=c.rounds[following?1:0];
  show(c.title);learningStage(following?2:retry?1:0);
  if(!log.first&&(id==='crisis'||id==='energy')){
    const extra=el('details','');make(extra,'summary',id==='crisis'?'جرّب خطّ الزمن':'جرّب مختبر الطاقة');
    extra.addEventListener('toggle',()=>{if(extra.open&&!extra.querySelector('.lesson-lab'))lessonLab(extra,id)});
  }
  if(classLesson?.id===id){el('p',classLesson.goal).translate=false;if(classLesson.excerpt)el('blockquote',classLesson.excerpt).translate=false}
  el('p',c.source+' بيانات تجريبية.');explorePhoto(id,c.names,c.columns.slice(1),r.data,log,following?'transfer':retry?'guided':'first');roundTable(c,r);el('p',classLesson?.id===id&&!following?classLesson.prompt:c.prompt);
  if(!log.first&&!log.prediction){predictionStep(c,log,id);return}
  if(retry){el('h3','تلميح المرشد');el('blockquote',log.hint).dataset.act='highlight'}
  const form=el('form','');
  const inputs=c.names.map((name,i)=>{
    const label=make(form,'label',name+' · '+c.unit);
    const input=make(label,'input');input.required=true;input.inputMode='numeric';
    input.pattern='[0-9٠-٩]+([.٫][0-9٠-٩]+)?';if(retry)input.value=log.first.values[i];
    return input;
  });
  const label=make(form,'label','اختياري');const select=make(label,'select');select.required=true;
  make(select,'option','اختر من القائمة').value='';
  c.names.forEach((n,i)=>make(select,'option',n).value=i);
  if(retry)select.value=String(log.first.choice);
  const basis=reasoningField(form,id);
  const explanation=(following||id==='energy')?make(make(form,'label','كيف توصّلت إلى اختيارك؟'),'textarea'):null;
  if(explanation){explanation.required=true;explanation.maxLength=500;explanation.oninput=()=>explanation.setCustomValidity('')}
  make(form,'button',following?'تسليم المحاولة المستقلة':'تسليم الإجابة');
  form.onsubmit=e=>{
    e.preventDefault();
    const values=inputs.map(n=>Number(n.value.replace('٫','.').replace(/[٠-٩]/g,ch=>'٠١٢٣٤٥٦٧٨٩'.indexOf(ch))));
    const answer=assess(c,r,values,Number(select.value));
    if(explanation){if(!explanation.value.trim()){explanation.setCustomValidity(cityLanguage.translated('كيف توصّلت إلى اختيارك؟'));explanation.reportValidity();return}answer.explanation=explanation.value.trim()}
    answer.basis=basis.value;
    answer.reasonIssue=rationaleIssue(id,answer);
    if(following)log.transfer=answer;
    else if(retry)log.guided=answer;
    else{log.first=answer;if(answer.reasonIssue&&answer.passed)log.hint=answer.reasonIssue+" "+c.hint;else if(!answer.passed)log.hint=targetedHint(id,c,r,answer)}
    save();queueEvidence(id);if(following)studentResult(id,c,log);else startCase(id);
  };
}
function answerText(c,answer){
  return c.names.map((n,i)=>n+' '+num(answer.values[i])+' '+c.unit).join('، ')+'؛ الاختيار: '+c.names[answer.choice]+(answer.explanation?' — '+answer.explanation:'');
}
function independentShelter(){return state.flow?.shelterTransfer}
function shelterFollowup(){
  if(independentShelter()){teacherView('shelter');return}
  show('مظلّة جديدة في حيّ آخر');learningStage(2);
  el('p','ينتظر عند المكتبة ٩٠ شخصًا يوميًا لمدة ٥ دقائق، وعند السوق ٤٠ شخصًا لمدة ١٥ دقيقة. اكتب توصية للمجلس واختر الدليل الذي يدعم أولويتك.');
  const a=field('توصيتي وسببها','');
  action('تسليم المحاولة المستقلة',()=>{
    if(!a.value.trim()){a.focus();return}
    state.flow.shelterTransfer={text:a.value.trim(),verdict:''};save();queueEvidence('shelter');teacherView('shelter');
  });
}
function teacherView(selected='shelter',demo=null){
  show('شاشة المعلّم');modal.classList.add('replay');
  addExperimentReportButton(()=>openExperimentReport(selected));
  el('p',demo?'محاولة توضيحية · '+cases[selected].title:'أدلة تعلّم الطالب على هذا الجهاز');
  if(!demo){
  const label=el('label','النشاط');const select=make(label,'select');
  for(const [id,title] of [['shelter','مظلّة واحدة'],...Object.entries(cases).map(([id,c])=>[id,c.title])])make(select,'option',title).value=id;
  select.value=selected;select.onchange=()=>teacherView(select.value);
  }else{action('اختيار نشاط آخر',exploreActivities);action('عرض محاولتي المحفوظة',()=>teacherView(selected))}
  if(selected==='shelter'){shelterEvidence();return}
  const log=demo||state.lessons[selected]||{}; const c={...cases[selected],rounds:log.rounds||cases[selected].rounds};
  if(!log.first){el('p','لم يسلّم الطالب إجابة لهذا النشاط بعد.');action('بدء النشاط',()=>startCase(selected));return}
  reviewEvidence(c,log);
  for(const [label,trail] of photoRows(log)){el('h4',label);el('p',trail)}
  el('h3','المحاولة الأولى');el('blockquote',answerText(c,log.first));
  el('p',log.first.passed?'القيم والاختيار صحيحان.':log.first.issues.join(' '));
  el('h3','التلميح الذي ظهر');el('p',log.hint||'حلّ الطالب الحالة الأولى من المحاولة الأولى.');
  if(log.workedSeen)el('p','راجع مثالًا محلولًا قبل المسألة الجديدة.');
  if(log.guided){el('h3','بعد التلميح');el('p',answerText(c,log.guided));el('p',log.guided.passed?'صحّح الإجابة.':log.guided.issues.join(' '))}
  el('h3','المسألة الجديدة دون مساعدة');
  if(log.transfer){
    roundTable(c,c.rounds[1]);el('blockquote',answerText(c,log.transfer));
    el('p',log.transfer.passed?'حلّ الحالة الجديدة باستقلالية.':log.transfer.issues.join(' '));
  }else el('p','بانتظار تسليم المسألة الجديدة.');
  el('h3','اقتراح للحصة القادمة');
  el('p',log.recommendation||(log.transfer?.passed?'جرّب بيانات من موقع ثالث واطلب من الطالب أن يشرح طريقته لزميل.':log.transfer||!log.first.passed?c.teach:'تحقّق من تطبيق المهارة في الحالة الجديدة قبل اختيار تمرين المتابعة.'));
  if(!log.transfer)action('متابعة النشاط',()=>startCase(selected));
}
function shelterEvidence(){
  const coaching=state.flow?.events.findLast(e=>e.agent===3)?.payload;
  if(!coaching){el('p','بانتظار مسوّدة الطالب الأولى.');action('فتح نشاط المظلّة',run);return}
  el('h3','المسوّدة الأولى');el('blockquote',coaching.draft).translate=false;
  const signals=coaching.signals;
  const missing=[];
  if(!signals.mentions_site)missing.push('اسم الموقع');
  if(!signals.uses_city_number)missing.push('رقم من بيانات المدينة');
  if(!signals.explains_priority)missing.push('عبارة تفسّر الأولوية');
  el('p',missing.length?'مؤشرات تحتاج فحص المعلّم: '+missing.join('، '):'تظهر مؤشرات الموقع والدليل والتعليل. راجع ارتباط الرقم بالموقف في النصّ.');
  if(coaching.question.includes('راجع صفّ المدرسة'))el('p','نسب الطالب مدة انتظار المركز الصحي إلى المدرسة. متوسط المدرسة '+num(state.flow.activity.context.options[0].avg_wait_minutes)+' دقائق.');
  el('h3','التلميح الذي ظهر');el('blockquote',coaching.question);
  if(state.stage==='done'){el('h3','بعد التلميح');el('blockquote',state.revision).translate=false}
  const follow=independentShelter();
  el('h3','المسألة الجديدة دون مساعدة');
  if(!follow){
    el('p','بانتظار توصية مستقلة في حالة المكتبة والسوق.');
    action(state.stage==='done'?'فتح المسألة الجديدة':'متابعة النشاط',state.stage==='done'?shelterFollowup:run);return;
  }
  el('p','المكتبة: ٩٠ منتظرًا و٥ دقائق. السوق: ٤٠ منتظرًا و١٥ دقيقة.');
  el('blockquote',follow.text).translate=false;el('p','يراجع المعلّم صحّة الرقم وارتباطه بالموقع، وتفسير سبب الأولوية.');
  const label=el('label','تقدير المعلّم للحجّة المستقلة');const grade=make(label,'select');
  for(const [v,t] of [['','بانتظار التقييم'],['pass','حجّة مدعومة ومفسّرة'],['practice','تحتاج تدريبًا إضافيًا']])make(grade,'option',t).value=v;
  grade.value=follow.verdict;grade.onchange=()=>{follow.verdict=grade.value;save();teacherView('shelter')};
  el('h3','اقتراح للحصة القادمة');el('p',follow.verdict==='pass'?'اطلب من الطالب الدفاع عن الموقع الآخر باستخدام معيار مختلف.':follow.verdict==='practice'?'درّب الطالب على كتابة ثلاث جمل: الاختيار، الرقم ومصدره، ولماذا يدعم الرقم الاختيار.':'اقرأ التوصية الجديدة وحدّد إن كان الدليل يدعم الموقع المختار.');
}
document.querySelector('#teacher').onclick=()=>teacherView();



