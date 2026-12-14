// Anonymous one-week pilot. Student access codes stay in memory for the open dialog.
const waterStudy=(()=>{
  const groups=['platform','usual'], stages=['pre','practice','retry','post'];
  const titles={pre:'قبل الحصّة',practice:'نشاط الحصّة',retry:'بعد التلميح',post:'بعد أسبوع'};
  const groupNames={platform:'تعلّم بالمنصّة',usual:'الحصّة المعتادة'};
  const issueNames={correct:'الحساب والاختيار صحيحان',percent:'خلط النسبة باللترات',calculation:'خطأ في حساب اللترات',comparison:'خطأ في مقارنة الكميّتين'};
  const nextSteps={correct:'اطلب من الطالب تفسير ما تغيّر حين تغيّر حجم الاستهلاك.',percent:'اطلب كتابة اللترات بجانب كل حديقة قبل المقارنة.',calculation:'مثّل النسبة من كمية بشريط، ثم حوّلها إلى لترات.',comparison:'قارن الناتجين في عمود اللترات وسمِّ الحديقة المقابلة للقيمة الأكبر.'};
  const studyTitle='تجربة المياه · متابعة أسبوعية', demoTitle='تجربة المياه · مثال للعرض';
  const number=n=>n==null?'—':new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:1}).format(n);
  const date=n=>new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Hebron'}).format(new Date(n));
  function screen(title){
    show(title);const host=make(panel,'div');host.className='water-study';return host;
  }
  function message(host,key,kind='status'){
    const note=make(host,'p',key);note.setAttribute('role',kind);return note;
  }
  function button(host,title,fn){
    const b=make(host,'button',title);b.type='button';
    b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(e){if(host.isConnected)message(host,e.message,'alert')}finally{b.disabled=false}};
    return b;
  }
  function muted(host,text){const p=make(host,'p',text);p.className='study-note';return p}
  function table(host,caption,headers){
    const wrap=make(host,'div');wrap.className='study-scroll';
    const t=make(wrap,'table');make(t,'caption',caption);
    const head=t.createTHead().insertRow();headers.forEach(h=>make(head,'th',h).scope='col');
    return t.createTBody();
  }
  function row(body,values){
    const tr=body.insertRow();values.forEach((v,i)=>{const n=make(tr,i?'td':'th',v);if(!i)n.scope='row'});return tr;
  }
  function facts(host,rows){
    const t=table(host,'بيانات ريّ تجريبية في الخليل',['الحديقة','الاستهلاك قبل التوفير (لتر)','نسبة التوفير']);
    rows.forEach(([volume,rate],i)=>row(t,[i?'الورد':'الزيتون',number(volume),number(rate)+'%']));
  }
  async function api(action,{id,code,payload,method}={}){
    const url=new URL('/api/water-study',location.origin);url.searchParams.set('action',action);
    if(id)url.searchParams.set('id',id);
    const headers={};if(code)headers['X-Study-Code']=code;if(payload)headers['Content-Type']='application/json';
    let r;try{r=await fetch(url,{method:method||(payload?'POST':'GET'),headers,cache:'no-store',body:payload?JSON.stringify(payload):undefined})}
    catch{throw Error('تعذّر الاتصال. احتفظ بالإجابة وأعد المحاولة.')}
    if(!r.ok){const e=Error([401,403,404,410].includes(r.status)?'راجع رمز الدخول أو صلاحيّة الوصول للتجربة.':r.status===409?'تغيّرت المرحلة. افتح تجربتك من جديد.':'تعذّر إكمال الطلب. راجع الحقول وأعد المحاولة.');e.status=r.status;throw e}
    return r.status===204?{}:r.json();
  }
  function privacy(host){
    const box=make(host,'details');make(box,'summary','الخصوصية والمشاركة');
    make(box,'p','المشاركة اختيارية بموافقة المدرسة وإجراء ولي الأمر المعتمد لديها. استخدم رمزك فقط ولا تكتب أسماء أو معلومات شخصية في التفسير.');
    make(box,'p','يرى المعلّم رمزًا مختصرًا والمجموعة والأرقام وإجاباتك وتفسيرك والتلميح وزمن المحاولة. تنتهي صلاحية السجلات بعد ٣٠ يومًا من إنشاء التجربة، وتُنظّف السجلات المنتهية على دفعات عند استخدام خدمة التجربة. يستطيع المعلّم حذفها قبل ذلك.');
  }
  function stageQuestion(host,state,submit){
    make(host,'h3',titles[state.stage]);facts(host,state.rows);
    if(state.hint){const h=make(host,'aside');h.className='study-hint';make(h,'strong','تلميح للخطوة التالية');make(h,'p',state.hint)}
    make(host,'p','كم لترًا توفّر كل حديقة؟ اختر الحديقة التي توفّر كمية أكبر واشرح كيف عرفت.');
    const form=make(host,'form');form.className='study-form';const pair=make(form,'div');pair.className='study-pair';
    const values=['توفير الزيتون باللتر','توفير الورد باللتر'].map(label=>{
      const input=make(make(pair,'label',label),'input');input.inputMode='numeric';input.required=true;input.pattern='[0-9٠-٩۰-۹]+';input.maxLength=5;return input;
    });
    const choice=make(make(form,'label','أيّ حديقة توفّر لترات أكثر؟'),'select');choice.required=true;
    ['اختر الحديقة','الزيتون','الورد'].forEach((v,i)=>make(choice,'option',v).value=i?String(i-1):'');
    const reason=make(make(form,'label','فسّر اختيارك بكلماتك دون ذكر أسماء.'),'textarea');reason.required=true;reason.maxLength=400;
    const send=make(form,'button','تسليم الإجابة');send.type='submit';
    form.onsubmit=async event=>{
      event.preventDefault();if(send.disabled)return;
      if(!reason.value.trim()){reason.focus();return}
      send.disabled=true;try{await submit({stage:state.stage,values:values.map(n=>Number(labDigits(n.value))),choice:Number(choice.value),reason:reason.value.trim()})}
      catch(e){if(form.isConnected)message(form,e.message,'alert')}finally{send.disabled=false}
    };
  }
  function learnerView(host,state,submit,refresh,simulation=false){
    host.replaceChildren();if(simulation)muted(host,'محاكاة تعليمية. لا تُحفظ إجاباتك في سجلّ المدرسة.');
    if(state.stage==='waiting'){
      make(host,'h3','موعد المسألة المستقلّة');make(host,'p',state.group==='usual'?'أُرسلت إجابتك القبلية. أكمل حصّتك المعتادة مع المعلّم.':'حُفظت محاولتك. احتفظ برمزك لتعود إلى هذا الرابط بعد أسبوع.');
      make(host,'time',date(state.due));button(host,simulation?'تقدّم أسبوعًا في المحاكاة':'تحقّق من الموعد',refresh);
    }else if(state.stage==='done'){
      make(host,'h3','اكتملت المتابعة');make(host,'p',simulation?'افتح تقرير المثال لترى محاولتك بجانب الحالات التوضيحية.':'وصلت المحاولة المستقلّة إلى المعلّم مع تفسيرك.');
      if(simulation)button(host,'افتح تقرير المثال',refresh);
    }else stageQuestion(host,state,submit);
  }
  function student(privateCode=''){
    const host=screen('دخول تجربة المياه');make(host,'p','الصق الرمز الخاص الذي أعطاك إيّاه المعلّم. احتفظ به لمتابعة الأسبوع القادم، ولا تشاركه مع طالب آخر.');privacy(host);fieldLink(host);
    const form=make(host,'form');form.className='study-form';
    const input=make(make(form,'label','رمز تجربتي الخاص'),'input');input.dir='ltr';input.type='password';input.required=true;input.maxLength=100;input.autocomplete='off';input.spellcheck=false;input.value=privateCode;
    const submit=make(form,'button','افتح تجربتي');submit.type='submit';
    button(host,'جرّب مثالًا دون رمز',()=>demo(true));
    input.focus({preventScroll:true});
    form.onsubmit=async e=>{
      e.preventDefault();if(submit.disabled)return;submit.disabled=true;const code=input.value.trim();
      const display=async fn=>{const state=await fn;if(host.isConnected&&modal.open)learnerView(host,state,answer,refresh)};
      const refresh=()=>display(api('mine',{code}));
      const answer=payload=>display(api('answer',{code,payload}));
      try{await refresh()}catch(e){if(host.isConnected)message(host,e.message,'alert')}finally{submit.disabled=false}
    };
  }
  function recommendation(s){
    if(!s.post)return s.due?'انتظر تسليم المتابعة قبل الحكم على ثبات الفهم.':'انتظر المحاولة القبلية.';
    return nextSteps[s.post.issue]||nextSteps.comparison;
  }
  function evidence(host,student){
    host.replaceChildren();
    for(const stage of stages){
      const a=student[stage];if(!a)continue;
      const section=make(host,'section');section.className='study-attempt';make(section,'h4',titles[stage]);facts(section,a.rows);
      const t=table(section,'إجابة الطالب',['توفير الزيتون باللتر','توفير الورد باللتر','الاختيار','النقاط من ٣']);
      row(t,[number(a.values[0]),number(a.values[1]),a.choice?'الورد':'الزيتون',number(a.score)]);
      make(section,'p',issueNames[a.issue]||'بحاجة للمراجعة');make(section,'blockquote',a.reason).translate=Boolean(student.example);
      if(a.hint){make(section,'strong','التلميح الذي وصل');make(section,'p',a.hint)}
    }
    if(!student.pre)muted(host,'لم يسلّم الطالب الاختبار القبلي بعد.');
    const rec=make(host,'aside');rec.className='study-hint';make(rec,'strong','اقتراح للحصّة القادمة');make(rec,'p',recommendation(student));
  }
  function skillChart(host,students){
    const section=make(host,'section');make(section,'h3','لوحة مهارات الصف');
    muted(section,'كل شريط يعدّ الطلاب الذين أخطأوا من بين الذين سلّموا في المرحلة المختارة.');
    const phase=make(make(section,'label','مرحلة القياس'),'select');
    for(const [value,label] of [['pre','قبل الحصّة'],['post','بعد أسبوع'],['field','نشاط المياه المنشورة']])make(phase,'option',label).value=value;
    const chart=make(section,'div');chart.setAttribute('aria-live','polite');
    function draw(){
      chart.replaceChildren();
      const field=phase.value==='field',attempts=students.map(s=>s[phase.value]).filter(Boolean);
      if(!attempts.length){muted(chart,'لم تصل إجابات لهذه المرحلة بعد.');return}
      const errors=field?[
        ['حساب فاقد المياه',a=>!a.lossCorrect],
        ['حساب نسبة الفاقد من التزويد',a=>!a.shareCorrect]
      ]:[
        ['تحويل النسبة إلى لترات',a=>a.values.some((v,i)=>v!==a.rows[i][0]*a.rows[i][1]/100)],
        ['مقارنة الكميّتين',a=>{const [x,y]=a.rows.map(([litres,rate])=>litres*rate/100);return a.choice!==(x>y?0:1)}]
      ];
      for(const [label,missed] of errors){
        const count=attempts.filter(missed).length,box=make(chart,'p');
        make(box,'strong',label);box.append(document.createElement('br'));
        const bar=make(box,'progress');bar.max=attempts.length;bar.value=count;bar.setAttribute('aria-label',cityLanguage.translated(label));
        make(box,'span',' '+number(count)+' / '+number(attempts.length));
        if(count>attempts.length/2)make(box,'small',' · '+cityLanguage.translated('أغلبية المُسلّمين'));
      }
    }
    phase.onchange=draw;draw();
  }
  function report(host,r){
    skillChart(host,r.students);
    const body=table(host,'نتائج المجموعتين',['المؤشّر',groupNames.platform,groupNames.usual]);
    const fields=[['الرموز الموزّعة','count'],['سلّموا الاختبار القبلي','started'],['سلّموا المتابعة','completed'],['لديهم المحاولتان','paired'],['متوسط القبلي من ٣','preMean'],['متوسط البعدي من ٣','postMean'],['متوسط التغيّر للطلاب أنفسهم','pairedGain'],['حلّوا المتابعة باستقلالية','independent'],['متوسط زمن المتابعة بالثواني','postSeconds']];
    for(const [label,key] of fields)row(body,[label,...groups.map(g=>number(r.groups[g]?.[key]))]);
    row(body,['نسبة الحلّ الصحيح ممّن أكملوا المتابعة',...groups.map(g=>{
      const item=r.groups[g];
      return item?.completed?new Intl.NumberFormat(document.documentElement.lang,{style:'percent',maximumFractionDigits:1}).format(item.independent/item.completed):'—';
    })]);
    row(body,['أكملوا نشاط المنصّة',number(r.students.filter(s=>s.group==='platform'&&s.practice).length),'—']);
    muted(host,'نقطة لكل حساب صحيح ونقطة للاختيار. يراجع المعلّم التفسير بنفسه. الزمن بين فتح المسألة وتسليمها وقد يشمل انقطاعًا.');
    muted(host,'قارن التغيّر عند من سلّموا الاختبارين. صِغر العيّنة وغياب التوزيع العشوائي قد يفسّران فروقًا بين المجموعتين.');
    if(!r.students.length)return;
    const picker=make(make(host,'label','محاولات طالب برمزه'),'select');
    for(const s of r.students)make(picker,'option',s.label+' · '+groupNames[s.group]).value=s.label;
    const attempts=make(host,'div');attempts.className='study-evidence';const draw=()=>evidence(attempts,r.students.find(s=>s.label===picker.value));
    picker.onchange=draw;draw();
  }
  function downloads(host,created){
    make(host,'h3','رموز المشاركة الخاصة');muted(host,'هذه المرة الوحيدة التي تظهر فيها الرموز كاملة. نزّلها ووزّع كل رمز لصاحبه فقط.');
    const link=make(host,'a','رابط دخول الطلاب');link.href='/?study=student';
    const codes=table(host,'رمز مستقل لكل طالب',['الطالب','المجموعة','رمز تجربتي الخاص']);
    for(const s of created.codes){
      const last=row(codes,[s.label,groupNames[s.group],'']).lastElementChild;
      const code=make(last,'code',s.code);code.dir='ltr';
      button(last,'نسخ رابط الطالب الخاص',async()=>{
        const url=new URL('/?study=student',location.origin);url.hash='code='+encodeURIComponent(s.code);
        try{await navigator.clipboard.writeText(url.href);message(last,'نُسخ الرابط الخاص.')}
        catch{const field=make(last,'input');field.readOnly=true;field.dir='ltr';field.value=url.href;field.setAttribute('aria-label',cityLanguage.translated('رابط الطالب الخاص'));field.select()}
      });
    }
    button(host,'تنزيل الرموز',()=>{
      const file=[new URL('/?study=student',location.origin).href,...created.codes.map(s=>[s.label,cityLanguage.translated(groupNames[s.group]),s.code].join('\t'))].join('\n');
      const a=document.createElement('a');const url=URL.createObjectURL(new Blob(['\uFEFF'+file],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='water-study-codes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    button(host,'فتح نتائج هذه التجربة',()=>review(created.id));
  }
  async function review(id){
    const host=screen(studyTitle);const refresh=async()=>{
      const r=await api('review',{id});if(!host.isConnected||!modal.open)return;
      host.replaceChildren();make(host,'h3','سجلّ تجربة المياه');muted(host,'تنتهي صلاحية التجربة في');make(host,'time',date(r.expires));
      const bar=make(host,'div');bar.className='study-actions';button(bar,'تحديث النتائج',refresh);button(bar,'كل تجاربي',teacher);
      report(host,r);guide(host);waterHintTeacherPanel(host,r,refresh);
      const remove=make(host,'details');make(remove,'summary','حذف التجربة');make(remove,'p','سيُحذف هذا السجلّ ومحاولات طلابه نهائيًا.');
      button(remove,'تأكيد حذف هذه التجربة',async()=>{await api('delete',{id,method:'DELETE'});if(host.isConnected)await teacher()});
    };try{await refresh()}catch(e){if(host.isConnected)message(host,e.message,'alert')}
  }
  async function teacher(){
    const host=screen(studyTitle);make(host,'p','قارن إجابة الطالب في بداية الحصّة بحلّه المستقل بعد سبعة أيام. يمكنك إضافة مجموعة تتابع حصّتها المعتادة بنفس الاختبارين.');
    button(host,'افتح المثال التوضيحي',()=>demo(false));guide(host);privacy(host);
    let result;try{result=await api('list')}catch(e){
      if(!host.isConnected)return;
      if(e.status===401||e.status===403){
        make(host,'p','إنشاء تجربة وقراءة تسليمات الصف يحتاجان حساب معلّم مخوّل.');
        const a=make(host,'a','تسجيل دخول المعلّم');a.href='/signin-with-chatgpt?return_to=%2F%3Fstudy%3Dteacher';
      }else message(host,e.message,'alert');
      return;
    }
    if(!host.isConnected||!modal.open)return;
    if(result.studies.length){
      make(host,'h3','تجاربي المحفوظة');const list=make(host,'div');list.className='study-actions';
      result.studies.forEach(s=>button(list,date(s.created)+' · '+number(s.count),()=>review(s.id)));
    }
    make(host,'h3','ابدأ تجربة صفية');const form=make(host,'form');form.className='study-form';
    const sizes=groups.map((g,i)=>{const n=make(make(form,'label',i?'عدد طلاب الحصّة المعتادة':'عدد طلاب المنصّة'),'input');n.type='number';n.required=true;n.min=i?'0':'1';n.max='30';n.value=i?'0':'1';return n});
    const hintPilot=waterHintToggle(form);
    const consent=make(form,'label');consent.className='study-check';const ok=make(consent,'input');ok.type='checkbox';ok.required=true;
    make(consent,'span','أؤكّد موافقة المدرسة واتباع إجراء ولي الأمر المعتمد، وإبلاغ المشاركين بالغرض ومدة الحفظ.');
    const submit=make(form,'button','أنشئ رموز الطلاب');submit.type='submit';
    form.onsubmit=async e=>{
      e.preventDefault();if(submit.disabled)return;submit.disabled=true;
      try{const created=await api('create',{payload:{consent:ok.checked,platform:Number(sizes[0].value),usual:Number(sizes[1].value),hintPilot:hintPilot.checked}});
        if(host.isConnected&&modal.open){host.replaceChildren();downloads(host,created)}
      }catch(e){if(form.isConnected)message(form,e.message,'alert')}finally{submit.disabled=false}
    };
  }
  function demo(openStudent=false){
    const now=Date.now(),week=7*86400000,roses='اخترت الورد لأن نسبة التوفير فيه أعلى.',byLitres='حسبت اللترات لكل حديقة وقارنت الكميّتين.';
    const questions={pre:[[600,15],[300,25]],practice:[[200,30],[500,20]],post:[[800,15],[400,25]]};
    function mark(stage,answer,seconds){
      const rows=questions[stage==='retry'?'practice':stage];
      return studyGrade(rows,answer,now-seconds*1000,now);
    }
    function exampleAnswer(stage,score){
      const rows=questions[stage],values=rows.map(([litres,rate])=>litres*rate/100);
      const winner=values[0]>values[1]?0:1;
      return mark(stage,{values:score===0?rows.map(r=>r[1]):values,choice:score===3?winner:1-winner,reason:score===3?byLitres:roses},stage==='pre'?40:55);
    }
    const people=waterPilotExample.map(([label,group,before,after],i)=>{
      const person={label,group,pre:exampleAnswer('pre',before),post:after===null?null:exampleAnswer('post',after),due:now,example:true};
      if(group==='platform'){
        person.practice={...mark('practice',{values:[30,20],choice:0,reason:roses},50),hint:waterRuleHints.percent};
        person.retry=mark('retry',{values:[60,100],choice:1,reason:byLitres},35);
      }
      person.field={lossCorrect:i%3!==0,shareCorrect:i%3===0};
      return person;
    });
    const own={label:'P07',group:'platform'},state={label:own.label,group:own.group,stage:'pre',rows:questions.pre};let start=0;
    const host=screen(demoTitle);
    function overview(){
      host.replaceChildren();muted(host,'محاكاة صفّ من عشرة رموز. أكمل ثمانية القياس بعد أسبوع محاكى وغاب اثنان. الأرقام تعليمية.');
      make(host,'p','صحّح P01 وP02 الخطأ في الحصّة. بعد أسبوع قارن الأول باللترات، وعاد الثاني إلى اختيار النسبة الأعلى. افتح محاولات كل رمز لرؤية الفرق.');
      button(host,own.post?'إعادة تجربة الطالب':'جرّب دور الطالب',()=>{if(own.post){for(const k of stages)delete own[k];Object.assign(state,{stage:'pre',rows:questions.pre,hint:null})}start=Date.now();draw()});
      const students=own.pre?[...people,own]:people;
      const stats={};
      for(const g of groups){
        stats[g]=studyStats(students.filter(s=>s.group===g));
      }
      report(host,{groups:stats,students});guide(host);
      make(host,'h3','مثال توضيحي لرأي معلّم');
      make(host,'p','نصّ افتراضي للعرض. أخطأ سبعة من عشرة في تحويل النسبة إلى لترات قبل الحصّة. في الحصّة القادمة سأطلب من كل طالب حساب اللترات قبل أن يختار الحديقة.');
    }
    function draw(){
      learnerView(host,state,async a=>{
        const attempt=mark(state.stage,a,Math.round((Date.now()-start)/1000));own[state.stage]=attempt;state.hint=null;
        if(state.stage==='pre'){state.stage='practice';state.rows=questions.practice}
        else if(state.stage==='practice'&&!attempt.correct){state.stage='retry';state.hint=waterRuleHints[attempt.issue];attempt.hint=state.hint}
        else if(state.stage==='post')state.stage='done';
        else {state.stage='waiting';state.due=now+week;own.due=state.due}
        start=Date.now();draw();
      },()=>{if(state.stage==='done')overview();else{state.stage='post';state.rows=questions.post;state.hint=null;start=Date.now();draw()}},true);
    }
    if(openStudent){start=now;draw()}else overview();
  }
  function fieldLink(host){
    make(host,'a','نشاط بيانات المياه الحقيقية · متاح دون إنترنت').href='/water-field.html';
  }
  function guide(host){
    fieldLink(host);make(host,'br');
    const a=make(host,'a','دليل الحصّة للطباعة (PDF، بالعربية)');a.href='https://github.com/momenarman-max/EduVerse-AI/blob/main/docs/water-study/field-guide-ar.pdf';
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const link=make(document.querySelector('#studentResources'),'a','معي رمز تجربة المياه');link.href='/?study=student';link.className='study-entry';
    const route=new URLSearchParams(location.search).get('study');if(route==='demo')demo();if(route==='student'){
      const code=new URLSearchParams(location.hash.slice(1)).get('code')||'';
      if(code)history.replaceState(null,'',location.pathname+location.search);
      student(code);
    }if(route==='teacher')teacher();
  },{once:true});
  return {teacher,student,demo};
})();
