function openEnergySubmissions(){
  show('إجابات مهمّة الطاقة التعويضية');const list=el('section','');
  let last='';
  async function refresh(){
    if(!modal.open||!list.isConnected)return;
    try{
      const res=await fetch('/api/hebron-energy');if(!res.ok)throw Error();
      const rows=await res.json();if(!modal.open||!list.isConnected)return;
      const sig=JSON.stringify(rows);
      if(sig!==last){
        last=sig;list.replaceChildren();
        if(!rows.length){make(list,'p','بانتظار أول إجابة');addExample(list,'energy')}
        for(const a of rows){
          const card=make(list,'article');make(card,'h3',a.name).translate=false;
          make(card,'strong',a.correct?'ميّز بين القدرة والطاقة في المسألة المستقلة':'تحتاج المهارة إلى متابعة');
          make(card,'p','قاعة العلوم: '+num(a.science)+' · قاعة الفنون: '+num(a.arts));
          make(card,'p',(a.unit==='kwh'?'كيلوواط ساعة':'كيلوواط')+' · '+(a.choice==='science'?'قاعة العلوم':'قاعة الفنون'));
          make(card,'blockquote',a.reason).translate=false;
          if(!a.correct){
            if(!a.follow){
              const send=make(card,'button','إرسال تمرين على الغلطة');
              send.onclick=async()=>{
                send.disabled=true;
                try{
                  const res=await fetch('/api/hebron-energy?follow=assign&student='+a.student+'&id='+a.id,{method:'POST'});
                  if(!res.ok)throw Error();last='';await refresh();
                }catch{send.disabled=false;make(card,'p','تعذّر إرسال التمرين. أعد المحاولة.')}
              };
            }else{
              make(card,'h4','تمرين التصحيح');const f=a.follow;
              make(card,'p',!f.repair?'أُرسل التمرين إلى الطالب':f.repair.correct?'صحّح الغلطة في التمرين الموجّه':'يحتاج إلى إعادة تمرين التصحيح');
              function evidence(v,names){
                make(card,'p',names[0]+' '+num(v.left)+' · '+names[1]+' '+num(v.right)+' · '+(v.unit==='kw'?'كيلوواط':'كيلوواط ساعة')+' · '+names[v.choice==='left'?0:1]);
                make(card,'blockquote',v.reason).translate=false;
              }
              if(f.repair)evidence(f.repair,['الحاسوب','القراءة']);
              if(f.solo)retentionComparison(card,a,refresh);
              if(f.repair?.correct){make(card,'h4','مسألة جديدة دون تلميح');make(card,'strong',!f.solo?'بانتظار المحاولة المستقلة':f.solo.correct?'ميّز بين القدرة والطاقة في مثال جديد دون تلميح':'يحتاج شرحًا إضافيًا بعد التصحيح');if(f.solo)evidence(f.solo,['الرسم','الموسيقى'])}
            }
          }
          make(card,'small','الحكم الآلي يفحص القيم والوحدة والاختيار. راجع تفسير الطالب.');
        }
      }
    }catch{if(list.isConnected){last='';list.textContent='تعذّر تحميل الإجابات. سنعيد المحاولة.'}}
    if(modal.open&&list.isConnected)setTimeout(refresh,5000);
  }
  refresh();
}
function retentionComparison(card,a,refresh){
  const f=a.follow,d=f.delay;
  make(card,'h4','هل بقيت المهارة بعد يومين؟');
  const scroller=make(card,'div');scroller.style.overflowX='auto';
  const table=make(scroller,'table');table.setAttribute('aria-label','مقارنة محاولات الطاقة');
  const head=table.createTHead().insertRow();
  for(const label of ['المهارة','الأولى','التصحيح','المستقلة','بعد يومين'])make(head,'th',label);
  const attempts=[
    [{left:a.science,right:a.arts,unit:a.unit,choice:a.choice==='science'?'left':'right',correct:a.correct},['العلوم','الفنون']],
    [f.repair,['الحاسوب','القراءة']],[f.solo,['الرسم','الموسيقى']],[d?.answer,['اللغات','التصميم']]
  ];
  const body=table.createTBody();
  for(const [title,format] of [
    ['الاستهلاك',(v,n)=>n[0]+' '+num(v.left)+' / '+n[1]+' '+num(v.right)],
    ['الوحدة',v=>v.unit==='kw'?'كيلوواط':'كيلوواط ساعة'],
    ['اختارت',(v,n)=>n[v.choice==='left'?0:1]],
    ['النتيجة',v=>v.correct?'صحيحة':'تحتاج مراجعة']
  ]){
    const tr=body.insertRow();make(tr,'th',title);
    for(const [v,n] of attempts)make(tr,'td',v?format(v,n):'—');
  }
  if(!d){
    const btn=make(card,'button','إرسال مسألة طاقة بعد يومين');
    btn.onclick=async()=>{btn.disabled=true;try{
      const res=await fetch('/api/hebron-energy?follow=schedule&student='+a.student+'&id='+a.id,{method:'POST'});
      if(!res.ok)throw Error();await refresh();
    }catch{btn.disabled=false;make(card,'p','تعذّر تأكيد الجدولة. أعد المحاولة.')}};
  }else{
    make(card,'p','موعد الإتاحة بتوقيت الخليل: '+new Date(d.due).toLocaleString('ar-PS',{timeZone:'Asia/Hebron'}));
    if(d.answer){
      make(card,'strong',d.answer.correct?'احتفظت بالمهارة في هذه المسألة بعد يومين':'تحتاج مراجعة بعد متابعة اليومين');
      make(card,'blockquote',d.answer.reason).translate=false;
    }else{
      make(card,'p','بانتظار إجابة الطالب المستقلة');
      const copy=make(card,'button','نسخ رابط المتابعة الخاص بالطالب');
      copy.onclick=async()=>{
        const link=new URL('/energy-task.html',location.origin);
        link.hash=new URLSearchParams({follow:d.invite,student:a.student,id:a.id}).toString();
        try{await navigator.clipboard.writeText(link.href);copy.textContent='نُسخ رابط الطالب'}
        catch{const field=make(card,'input');field.readOnly=true;field.value=link.href;field.select()}
      };
    }
  }
}
