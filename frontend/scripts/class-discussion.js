function discussionPanel(host,data){
  const {students,room,ticket}=data,entries=[];
  for(const s of students){
    for(const [kind,text] of [['إجابة الحصّة',s.initial?.reason],['تجربة الطاقة',s.lab?.energy?.reason],['سؤال الخروج',s.exit?.reason]]){
      if(text)entries.push({id:s.id,label:s.name+' · '+kind,text});
    }
  }
  const open=roomButton(host,'اعرض إجابتين للنقاش',choose);
  if(new Set(entries.map(x=>x.id)).size<2){open.disabled=true;make(host,'small','يتاح النقاش عند وصول تفسيرين من طالبين في هذه الحصّة.');return}
  function choose(){
    show('اختيار تفسيرين');const h=el('section','');h.className='room-panel';
    make(h,'p','اختر طالبين مختلفين، وراجع النصّين واحذف أي معلومة تعرّف بصاحبها قبل العرض.');
    const names=students.map(s=>s.name).filter(Boolean).sort((a,b)=>b.length-a.length);
    function picker(label,defaultIndex){
      const select=pickField(h,label,entries.map((x,i)=>[String(i),x.label]));select.value=String(defaultIndex);
      const excerpt=roomField(h,'النصّ الذي سيظهر للصف','',true);
      const load=()=>{let text=entries[+select.value].text;for(const name of names)text=text.replaceAll(name,'…');excerpt.value=text};select.onchange=load;load();return {select,excerpt};
    }
    const a=picker('التفسير الأول',0),b=picker('التفسير الثاني',entries.findIndex(x=>x.id!==entries[0].id));
    roomButton(h,'ابدأ العرض المجهول',()=>{
      if(entries[+a.select.value].id===entries[+b.select.value].id)throw Error('اختر تفسيرين من طالبين مختلفين.');
      const quotes=[a.excerpt.value.trim(),b.excerpt.value.trim()];if(quotes.some(x=>!x))throw Error('راجع النصّين قبل العرض.');
      show('أيّ تفسير تدعمه البيانات؟');const screen=el('section','');screen.className='room-panel discussion-screen';
      make(screen,'p',subjectLessons[room.lesson].title);const grid=make(screen,'div');grid.className='room-comparison';
      quotes.forEach((q,i)=>{const card=make(grid,'section');make(card,'h3',i?'التفسير ب':'التفسير أ');make(card,'blockquote',q).translate=false});
      roomButton(screen,ticket?'العودة إلى سؤال الخروج':'إنهاء النقاش وتجهيز سؤال الخروج',async()=>{
        await reviewRoom(room.code);const target=panel.querySelector('[data-exit-ticket]');target?.scrollIntoView({block:'center'});target?.querySelector('textarea')?.focus({preventScroll:true});
      });
    });
  }
}
function fieldReport(host,data){
  const {room,students,fieldNote}=data;if(!room.field)return;
  const box=labSection(host,'سجلّ تجربة طريق ميدانية · الخليل');
  const first=students.filter(s=>s.lab?.first),immediate=students.filter(s=>s.lab?.independent),later=students.filter(s=>s.lab?.delayed);
  make(box,'p','يعرض السجل تسليمات هذه الحصّة برموز الطلاب. افتح معهم رابط الحصّة نفسه للمتابعة من الجهاز نفسه بعد يومين.');
  const table=make(box,'table'),head=table.createTHead().insertRow();['الرمز','الإجابة الأولى','مسألة الحصّة','بعد يومين'].forEach(v=>make(head,'th',v));
  const body=table.createTBody();
  for(const s of students){const row=body.insertRow(),l=s.lab||{};for(const value of [s.name,l.first?(l.first.issue==='closing-clock'?'خلط وقت الفتح بالمدّة':l.first.correct?'صحيحة':'تحتاج مراجعة'):'بانتظار المحاولة',
    l.independent?(l.independent.correct?'حلّ مستقل صحيح':'تحتاج مراجعة'):'بانتظار التسليم',
    l.delayed?(l.delayed.correct?'حلّ مستقل صحيح':'تحتاج مراجعة'):l.independent?(Date.now()>=l.independent.time+roadDelay?'متاحة · بانتظار التسليم':'موعدها '+new Date(l.independent.time+roadDelay).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Hebron'})):'بانتظار مسألة الحصّة'])make(row,'td',value)}
  make(box,'p','خلطوا ساعة الفتح بالمدّة: '+first.filter(s=>s.lab.first.issue==='closing-clock').length+' من '+first.length+' أجابوا.');
  make(box,'p','حلّوا باستقلالية في الحصّة: '+immediate.filter(s=>s.lab.independent.correct).length+' من '+immediate.length+' سلّموا.');
  make(box,'p','حلّوا باستقلالية بعد يومين: '+later.filter(s=>s.lab.delayed.correct).length+' من '+later.length+' سلّموا.');
  if(!first.length)make(box,'strong','بانتظار أول محاولة ميدانية.');
  const form=roomForm(box,'حفظ ملاحظة المعلّم',async()=>{await roomApi('field-note',room.code,{note:note.value});await reviewRoom(room.code)});
  const note=roomField(roomInputs(form),'ما الذي احتاج الصفّ إلى شرحه؟',fieldNote?.note||'',true);
}

