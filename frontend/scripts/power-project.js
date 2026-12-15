const powerTitle='تحدّي الطاقة في صفّنا';
function powerEntry(parent,role){
  const btn=make(parent,'button',role==='team'?'قراءات فريق الطاقة وردوده':powerTitle);
  btn.className='power-entry';btn.onclick=()=>openPowerProject(role);return btn;
}
async function openPowerProject(role){
  show(powerTitle);const host=el('section','');host.className='power-panel';
  const status=make(host,'p','جارٍ التحميل…');status.setAttribute('role','status');
  try{
    const response=await fetch('/api/power-project'+(role==='teacher'?'?action=review':''),{cache:'no-store'});
    if(!response.ok)throw Error();const {board,answers,reflections=[]}=await response.json();if(!host.isConnected)return;
    status.remove();
    const top=make(host,'div');top.className='power-intro';
    make(top,'h3','أيّ جهاز نوفّر أكثر إذا خفّضنا تشغيله ساعة؟');
    make(top,'p','احسب استهلاك اليوم، ثم قارن أثر تقليل ساعة تشغيل لكل جهاز.');
    const modes={demo:'بيانات تجريبية',estimated:'ساعات تقديرية',measured:'ساعات مقاسة'};
    const source=make(host,'p');source.className='power-source';make(source,'strong',modes[board.mode]);
    make(source,'span',board.source).translate=board.id==='demo';if(board.time)make(source,'time',new Date(board.time).toLocaleDateString(document.documentElement.lang));
    const devices=make(host,'div');devices.className='power-devices';
    for(const d of board.devices){const card=make(devices,'article');make(card,'h4',d.name).translate=board.id==='demo';make(card,'b',String(d.kw));make(card,'span',' كيلوواط');make(card,'p',d.hours+' ساعة تشغيل يوميًا')}
    if(board.note){make(host,'h4','توصية الصف');make(host,'blockquote',board.note).translate=false;make(host,'h4','ردّ فريق الطاقة');make(host,'p',board.reply||'بانتظار ردّ الفريق').translate=!board.reply}
    const names=board.devices.map(d=>d.name), choices=[...names,'متساويان'];
    const field=(form,title,type='text',max=500)=>{
      const label=make(form,'label',title),n=make(label,type==='textarea'?'textarea':'input');
      if(type!=='textarea')n.type=type;n.required=true;n.maxLength=max;return n;
    };
    function submit(form,caption,action,payload,onOK){
      const button=make(form,'button',caption),note=make(form,'p');note.setAttribute('role','status');
      form.onsubmit=async e=>{e.preventDefault();button.disabled=true;
        try{const {body,headers}=payload();
          const res=await fetch('/api/power-project?action='+action,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({...body,id:board.id})});
          if(!res.ok){note.textContent=res.status===409?'تغيّر التحدّي. أعد فتحه لعرض آخر تحديث.':res.status===403?'تحقّق من صلاحية الحساب أو مفتاح فريق الطاقة.':'تعذّر حفظ البيانات. راجع الحقول وحاول مجددًا.';return}
          onOK(await res.json(),note);
        }catch{note.textContent='تعذّر الاتصال. حاول مجددًا.'}finally{button.disabled=false}
      };
    }
    if(board.prediction!=null)make(host,'p','توقّع الصف · '+board.prediction+' كيلوواط ساعة');
    if(board.outcome){
      const o=board.outcome,actual=Number((o.before-o.after).toFixed(4));make(host,'h4','نتيجة التنفيذ');make(host,'p',o.work+' · '+o.period).translate=false;
      make(host,'p','قبل التنفيذ · '+o.before+' / بعد التنفيذ · '+o.after+' كيلوواط ساعة');make(host,'strong','التوفير المقاس · '+actual+' كيلوواط ساعة');
      if(role==='student'&&learner){const f=make(host,'form'),reason=field(f,'قارن التوفير بالتوقّع. ما الذي قد يفسّر الفرق؟','textarea');submit(f,'تسليم تفسيري','reflect',()=>({headers:{'X-Learner-Key':learner.token},body:{reason:reason.value,name:learner.name}}),(d,n)=>n.textContent='وصل تفسيرك للمعلّم.')}
      if(role==='teacher')for(const r of reflections)make(host,'blockquote',r.name+' · '+r.reason).translate=false;
    }else if(role==='team'&&board.reply){
      const f=make(host,'form');make(f,'h4','توثيق ما نُفّذ');const key=field(f,'مفتاح الفريق','password'),work=field(f,'ما الذي نُفّذ فعليًا؟','textarea'),period=field(f,'فترتا القياس وتساوي مدّتهما'),before=field(f,'استهلاك الفترة قبل التنفيذ (كيلوواط ساعة)','number'),after=field(f,'استهلاك الفترة بعد التنفيذ (كيلوواط ساعة)','number');
      for(const n of [before,after]){n.min=0;n.step='any'}submit(f,'نشر نتيجة التنفيذ','outcome',()=>({headers:{'X-Team-Key':key.value.trim()},body:{work:work.value,period:period.value,before:before.valueAsNumber,after:after.valueAsNumber}}),()=>openPowerProject(role));
    }
    if(role==='student'){
      if(!learner){make(host,'button','دخول الطالب').onclick=()=>{tabStore.setItem('power-login','1');askName()};return}
      const form=make(host,'form');make(form,'h4','حسابي وتوصيتي');
      const values=names.map(n=>{const input=field(form,n+' · كيلوواط ساعة','number');input.min='0';input.step='any';return input});
      function pick(title){const s=pickField(form,title,[['','اختر من القائمة'],...choices.map((v,i)=>[String(i),v])]);s.required=true;return s}
      const daily=pick('أيّهما يستهلك أكثر باليوم؟'),saving=pick('أيّهما يوفّر أكثر عند تقليل ساعة واحدة؟');
      const reason=field(form,'فسّر توصيتك باستخدام الأرقام.','textarea');
      submit(form,'تسليم توصية للمعلّم','answer',()=>({headers:{'X-Learner-Key':learner.token},body:{name:learner.name,values:values.map(i=>i.valueAsNumber),daily:+daily.value,saving:+saving.value,reason:reason.value}}),(data,n)=>n.textContent=data.correct?'وصلت توصيتك. الحساب والاختياران صحيحان؛ يراجع المعلّم تفسيرك.':'وصلت توصيتك. راجع الفرق بين استهلاك اليوم وتوفير ساعة واحدة.');
    }else if(role==='teacher'){
      make(host,'h4','توصيات الطلاب');if(!answers.length){make(host,'p','بانتظار أول توصية من الطلاب.');demoLink(host,'city')}
      for(const a of answers){const row=make(host,'details');make(row,'summary',a.name+' · '+cityLanguage.translated(a.correct?'الحساب صحيح':'راجع الحساب والاختيار')).translate=false;
        for(const [label,value] of [[names[0],a.values[0]],[names[1],a.values[1]],['الأكثر استهلاكًا',choices[a.daily]],['الأكثر توفيرًا',choices[a.saving]]])make(row,'p',label+' · '+value);
        make(row,'blockquote',a.reason).translate=false}
      if(answers.length&&!board.note){const form=make(host,'form'),note=field(form,'توصية الصف التي سيقرأها فريق الطاقة','textarea');const prediction=field(form,'التوفير المتوقّع للفترة (كيلوواط ساعة)','number');prediction.min=0;prediction.step='any';submit(form,'نشر توصية الصف','class',()=>({body:{text:note.value,prediction:prediction.valueAsNumber}}),()=>openPowerProject(role))}
    }else{
      if(board.note&&!board.reply){const form=make(host,'form');make(form,'h4','ردّ فريق الطاقة');const token=field(form,'مفتاح الفريق','password'),reply=field(form,'ما الإجراء المقترح ولماذا؟','textarea');submit(form,'نشر ردّ الفريق','reply',()=>({headers:{'X-Team-Key':token.value.trim()},body:{text:reply.value}}),()=>openPowerProject(role))}
      const box=make(host,'details');make(box,'summary','ابدأ تحدّيًا بقراءات جديدة');const form=make(box,'form');
      make(form,'p','تبدأ القراءات الجديدة جولة جديدة للصف.');const key=field(form,'مفتاح الفريق','password');key.required=false;
      const sourceInput=field(form,'مصدر القراءة ومكانها','text',140);
      const mode=pickField(form,'نوع البيانات',Object.entries(modes));
      const inputs=[0,1].map(i=>{const group=make(form,'fieldset');make(group,'legend',i?'الجهاز الثاني':'الجهاز الأول');const name=field(group,'اسم الجهاز','text',50),kw=field(group,'القدرة (كيلوواط)','number'),hours=field(group,'ساعات التشغيل في يوم','number');kw.min='0.001';kw.max='1000';kw.step='any';hours.min='1';hours.max='24';hours.step='any';return {name,kw,hours}});
      submit(form,'نشر قراءات التحدّي','readings',()=>({headers:{'X-Team-Key':key.value.trim()},body:{mode:mode.value,source:sourceInput.value,devices:inputs.map(x=>({name:x.name.value,kw:x.kw.valueAsNumber,hours:x.hours.valueAsNumber}))}}),()=>openPowerProject(role));
    }
    make(host,'button','تحديث التحدّي').onclick=()=>openPowerProject(role);
    if(role==='teacher')make(host,'button','شاشة المعلّم').onclick=classroom;
  }catch{status.textContent='تعذّر تحميل التحدّي. تحقّق من الاتصال وصلاحية الحساب.'}
}
document.addEventListener('DOMContentLoaded',()=>{
  powerEntry(document.querySelector('[data-lesson="energy"] .lesson-actions'),'student');
  powerEntry(document.querySelector('#hebron .city-services')||document.querySelector('#hebron'),'team');
  if(learner&&tabStore.getItem('power-login')){tabStore.removeItem('power-login');openPowerProject('student')}
});
