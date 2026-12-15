function labSection(host,title){
  const box=make(host,'section');box.className='lesson-lab';make(box,'h3',title);return box;
}
function labSelect(host,label,items){
  const select=pickField(host,label,[['','اختر إجابة'],...items]);select.required=true;return select;
}
function labRange(host,label,min,max,step,value,format){
  const wrap=make(host,'label',label),readout=make(wrap,'output'),input=make(wrap,'input');
  input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.dir='ltr';
  const paint=()=>{const s=format(input.valueAsNumber);readout.value=s;input.setAttribute('aria-valuetext',s)};
  input.addEventListener('input',paint);paint();return input;
}
const roadHints={
  'closing-clock':'هاي الساعة اللي فتح فيها الطريق. كم دقيقة مرّت من وقت الإغلاق؟',
  markers:'راجع البلاغين وحدّد وقت الإغلاق ووقت الفتح على الخطّ.',
  duration:'احسب الدقائق حتى رأس الساعة، ثم أضف الدقائق بعدها.'
};
function roadLab(host,code,lab){
  const box=labSection(host,'مختبر الطريق · الوقت والمدّة');
  function render(){
    box.replaceChildren();make(box,'h3','مختبر الطريق · الوقت والمدّة');
    const stage=!lab.first?'first':!lab.first.correct&&!lab.corrected?'corrected':!lab.independent?'independent':'delayed';
    if(lab.first&&stage==='corrected'){const receipt=make(box,'details');make(receipt,'summary','محاولتي الأولى');make(receipt,'p',lab.first.answer+' · '+(lab.first.correct?'صحيحة':roadHints[lab.first.issue]));}
    if(stage==='delayed'){
      make(box,'p',lab.independent.correct?'حللت المسألة الجديدة باستقلالية.':'تحتاج إجابتك المستقلّة إلى مراجعة.');
      if(!code)return;
      if(lab.delayed){make(box,'strong',lab.delayed.correct?'حللت متابعة اليومين باستقلالية.':'وصلت متابعة اليومين وتحتاج إلى مراجعة.');return}
      const due=lab.independent.time+roadDelay;
      if(Date.now()<due){make(box,'p','تفتح مسألة جديدة دون تلميح في '+new Date(due).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Hebron'})+' · توقيت الخليل');return}
    }
    const assisted=stage==='corrected',solo=stage==='independent'||stage==='delayed';
    make(box,'h4',solo?(stage==='delayed'?'متابعة اليومين · بدون تلميح':'طريق آخر · حلّ مستقل'):'بلاغا المواصلات · مثال تدريبي');
    if(assisted)make(box,'blockquote',roadHints[lab.first.issue]);
    const [a,b]=roadRounds[stage],lo=Math.floor(a/30)*30-5,hi=Math.ceil(b/30)*30+5;
    const notices=make(box,'div');notices.className='lab-reports';
    make(notices,'p','إغلاق الطريق · '+clockLabel(a));make(notices,'p','إعادة فتح الطريق · '+clockLabel(b));
    const form=roomForm(box,solo?'سلّم محاولتي المستقلّة':'تحقّق من إجابتي',async()=>{
      const entry={stage,start:start.valueAsNumber,end:end.valueAsNumber,answer:minutes.value.trim()};
      const result=roadResult(stage,entry);if(!result)throw Error('أدخل عدد الدقائق أو الوقت الذي توصّلت إليه.');
      if(assisted&&!result.correct){note.textContent=roadHints[result.issue];return}
      lab[stage]=code?await roomApi('road',code,entry):{...result,time:Date.now()};render();
    });
    const fields=roomInputs(form);make(fields,'p','حرّك مؤشّري الإغلاق والفتح على نفس المقياس، ثم اكتب كم دقيقة بقي الطريق مغلقًا.');
    const axis=make(fields,'div');axis.className='lab-axis';axis.dir='ltr';
    for(let t=lo;t<=hi;t+=5){const tick=make(axis,'span',t%15===0?clockLabel(t):'');tick.dir='ltr';tick.style.left=(100*(t-lo)/(hi-lo))+'%'}
    const interval=make(axis,'i');interval.setAttribute('aria-hidden','true');
    const start=labRange(fields,'الإغلاق',lo,hi,5,lo,clockLabel),end=labRange(fields,'الفتح',lo,hi,5,hi,clockLabel);
    const showInterval=()=>{const x=start.valueAsNumber,y=end.valueAsNumber;interval.style.left=100*(Math.min(x,y)-lo)/(hi-lo)+'%';interval.style.width=100*Math.abs(y-x)/(hi-lo)+'%'};
    for(const marker of [start,end])marker.addEventListener('input',showInterval);showInterval();
    const minutes=roomField(fields,'المدّة بالدقائق');minutes.maxLength=20;minutes.autocomplete='off';const note=make(fields,'p');note.setAttribute('role','status');
  }
  render();
}
async function energyReading(action,id=''){
  const res=await fetch('/api/power-project?'+new URLSearchParams({action,id}),{cache:'no-store'});
  if(!res.ok)throw Error(res.status===409?'تغيّر بلاغ الفريق. افتح التجربة مجددًا.':'تعذّر وصول ردّ فريق الطاقة. أعد المحاولة.');
  return res.json();
}
function energyLab(host,code,saved){
  const box=labSection(host,'مختبر الطاقة · اختبر توقّعك');
  if(saved){make(box,'p','وصل تفسيرك للمعلّم.');make(box,'p',saved.report.devices.map(v=>v.name+' · '+v.kw*v.hours+' كيلوواط ساعة').join(' / '));make(box,'blockquote',saved.reason).translate=false;return}
  let begun=false;
  const launch=roomButton(box,'افتح بلاغ الطاقة',async()=>{
    if(begun)return;
    const brief=await energyReading('brief');begun=true;launch.hidden=true;
    make(box,'p',(brief.mode==='demo'?'بلاغ تدريبي':'بلاغ الفريق')+' · '+brief.source);
    for(const v of brief.devices)make(box,'p',v.name+' · '+v.kw+' كيلوواط');
    make(box,'h4','أيّ المبنيين استهلك طاقة أكثر خلال فترة التقرير؟');
    const options=make(box,'div');options.className='lab-choices';const note=make(box,'p');note.setAttribute('role','status');
    brief.devices.forEach(v=>roomButton(options,v.name,()=>{note.textContent='القدرة وحدها لا تحدّد الاستهلاك. ما القياس الناقص؟'}));
    roomButton(options,'البيانات ما بتكفي',()=>{note.textContent='نحتاج ساعات تشغيل كل مبنى.';request.hidden=false});
    const request=roomButton(box,'اطلب ساعات التشغيل من فريق الطاقة',async()=>{
      const report=await energyReading('hours',brief.id);options.remove();request.hidden=true;note.textContent='وصل ردّ فريق الطاقة · '+report.source;
      for(const v of report.devices)make(box,'p',v.name+' · '+v.hours+' ساعات تشغيل');
      const choice=labSelect(box,'اختياري بعد وصول الردّ',[...report.devices.map((v,i)=>[String(i),v.name]),['2','الاستهلاك متساوٍ']]);
      make(box,'h4','ماذا لو شغّلنا مكتبة المدرسة ساعة إضافية؟');
      make(box,'p','تجربة افتراضية · قدرة المكتبة ثابتة عند ٣ كيلوواط، وتشغيلها الحالي ساعتان.');
      const pred=labSelect(box,'توقّعي لاستهلاك الطاقة',[['rise','يزداد'],['same','يبقى ثابتًا'],['fall','ينخفض']]);
      const lock=roomButton(box,'ثبّت توقّعي وجرّب',()=>{
        if(!choice.reportValidity()||!pred.reportValidity())return;
        lock.hidden=true;pred.disabled=true;choice.disabled=true;
        const form=roomForm(box,'احفظ تفسيري',async()=>{
          if(slider.valueAsNumber!==3)throw Error('اضبط المؤشّر على ثلاث ساعات لتختبر ساعة إضافية.');
          if(!reason.value.trim())throw Error('اكتب تفسيرك قبل التسليم.');
          const row={prediction:pred.value,choice:Number(choice.value),report:report.id,reason:reason.value.trim()};
          if(code){await roomApi('energy-lab',code,row);await studentRoom(code);return}
          form.replaceChildren();make(form,'strong',code?'وصل تفسيرك للمعلّم.':'اكتملت التجربة.');make(form,'blockquote',row.reason).translate=false;
          const totals=report.devices.map(x=>x.kw*x.hours);make(form,'p',report.devices.map((d,i)=>d.name+' · '+totals[i]+' كيلوواط ساعة').join(' / '));
        });
        const f=roomInputs(form),slider=labRange(f,'ساعات تشغيل المكتبة',1,5,1,2,n=>String(n));
        const output=make(f,'output');output.className='lab-energy';output.setAttribute('aria-live','polite');
        const paint=()=>{const n=slider.valueAsNumber;output.textContent='القدرة ٣ كيلوواط × '+n+' ساعات = '+3*n+' كيلوواط ساعة'};
        slider.addEventListener('input',paint);paint();make(f,'p','أضف ساعة إلى الساعتين. ما الذي تغيّر؟');
        const reason=roomField(f,'فسّر أثر الساعة الإضافية وعلّل اختيار المبنى بعد وصول البيانات.','',true);
      });
    });request.hidden=true;
  });
}
function lessonLab(host,id,code='',lab={}){
  if(id==='crisis')roadLab(host,code,lab);
  if(id==='energy')energyLab(host,code,lab.energy);
}
