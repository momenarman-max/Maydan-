// The public walkthrough replays the demonstration without opening class records.
(() => {
  const waste = cases.waste;
  const steps = [
    {
      speaker:'مؤمن', role:'وكيل الربط', seconds:30, title:'من فريق النفايات إلى الدرس',
      cue:'أشر إلى وحدة الكيلوغرام، ثم إلى القراءتين لكل مادة.',
      script:'فريق النفايات بيسجّل وزن كل مادة بأول الأسبوع وآخره. وكيل الربط بيوصل هالقراءتين للدرس بنفس الوحدة. وديع، شو ممكن نتعلّم من هالأرقام؟',
      evidence(){roundTable(waste,waste.rounds[0])}
    },
    {
      speaker:'وديع', role:'وكيل المنهاج', seconds:20, title:'شو بدنا لينا تتعلّم؟',
      cue:'اقرأ السؤالين. خلّي الجمهور يفكّر إذا إلهم نفس الجواب.',
      script:'هدفنا إن لينا تعرف أيّ رقم تستخدم. للوزن النهائي بتقرأ آخر قياس، وللزيادة بتحتاج قياسين. محمود، كيف بتحوّل هالهدف لسؤال؟',
      evidence(){el('h3',waste.skill);el('blockquote','أيّ مادة كانت أثقل بآخر الأسبوع؟');el('blockquote','أيّ مادة زاد وزنها أكثر خلال الأسبوع؟')}
    },
    {
      speaker:'محمود', role:'وكيل تصميم النشاط', seconds:35, title:waste.title,
      cue:'اعرض الجدول واسأل عن الزيادة. بعد جواب الجمهور، اكبس «أظهر المقارنة».',
      script:'الورق وصل إلى ٩٠ كغ والبلاستيك إلى ٥٥ كغ. مين زاد أكثر؟ خلّينا نحسب كم كيلو أُضيف لكل مادة.',
      evidence(){
        roundTable(waste,waste.rounds[0]);
        const reveal=el('details','');make(reveal,'summary','أظهر المقارنة');
        make(reveal,'p','زاد الورق ١٠ كغ، وزاد البلاستيك ٢٠ كغ. الورق أثقل بالنهاية، والبلاستيك حقّق الزيادة الأكبر.');
      }
    },
    {
      speaker:'محمد', role:'وكيل الإرشاد', seconds:40, title:'ليش كتبت لينا ٧٣ كغ؟',
      cue:'أشر إلى إجابة لينا، واقرأ التلميح، ثم بيّن شو تغيّر بمحاولتها التالية.',
      script:'لينا نقلت وزن آخر الأسبوع. أعطيناها تلميح يرجّعها لوزن البداية. نجحت بسؤال جديد مع التلميح. محيي، كيف نعرف إذا بتقدر تقارن لحالها؟',
      evidence(){
        el('h3','تمرين المتابعة · الورق من ٤٨ إلى ٧٣ كغ');
        el('p','جواب لينا: ٧٣ كغ. مقدار الزيادة الصحيح: ٢٥ كغ.');
        el('blockquote','يا لينا، ٧٣ كغ هو الوزن في آخر الأسبوع. لنعرف كم أُضيف، نطرح وزن البداية من وزن النهاية.');
        el('p','بعد التلميح ارتفع الزجاج من ٣٦ إلى ٥٨ كغ. أجابت لينا: ٢٢ كغ.');
      }
    },
    {
      speaker:'محيي', role:'وكيل التقييم', seconds:55, title:'شو شاف المعلّم؟',
      cue:'أشر إلى المادتين في جواب لينا. اختم بقرار واحد للحصّة الجاية.',
      script:'بالمقارنة الجديدة انقلب ترتيب المادتين. لينا حسبت الزيادتين وفسّرت جوابها من دون تلميح. بالحصة الجاية بطلب منها تشرح طريقتها لزميل، وبراجع القراءتين مع اللي بعدها بتختار الوزن النهائي.',
      evidence(){
        el('h3','نتيجة لينا · مقارنة مستقلة بعد تعديل التفسير');
        el('p','الورق من ٧٠ إلى ٨٢ كغ، والزجاج من ٢٤ إلى ٥٦ كغ.');
        el('blockquote','آخر الأسبوع كان الورق أثقل: صار وزنه ٨٢ كيلو والزجاج ٥٦. بس لما شفت شو انضاف خلال الأسبوع، لقيت إن الورق زاد ١٢ كيلو بس، والزجاج زاد ٣٢ كيلو. عشان هيك اخترت الزجاج للزيادة الأكبر.');
        el('strong','ميّزت بين الوزن النهائي والزيادة دون تلميح، ودعمت المقارنة بالأرقام.');
      }
    }
  ];
  let rehearsal=false, interval;
  function stopClock(){clearInterval(interval)}
  modal.addEventListener('close',stopClock);
  function present(index){
    stopClock();
    const step=steps[index];
    show('قصة لينا');modal.classList.add('replay');
    const view=el('div','');view.className='lina-progress';
    make(view,'span','عرض توضيحي · '+num(index+1)+' من '+num(steps.length));
    const toggle=make(view,'button','');
    const speaker=el('h3',step.speaker+' · '+step.role);
    const clock=el('div','');clock.className='lina-clock';
    const readout=make(clock,'strong','');readout.setAttribute('role','timer');
    const pause=make(clock,'button',''),reset=make(clock,'button','إعادة المؤقّت');
    const heading=el('h3',step.title);heading.tabIndex=-1;heading.focus({preventScroll:true});
    step.evidence();
    const notes=el('aside','');notes.className='lina-notes';
    make(notes,'strong','شو تفرجي؟');make(notes,'p',step.cue);
    make(notes,'strong','شو تحكي؟');make(notes,'p',step.script);
    const controls=el('div','');controls.className='entry-actions';
    const back=index>0?make(controls,'button',''):null;
    if(back)back.onclick=()=>present(index-1);
    const next=index<steps.length-1?make(controls,'button',''):null;
    if(next)next.onclick=()=>present(index+1);
    else{
      make(controls,'button','إعادة القصة').onclick=()=>present(0);
      make(controls,'button','إنهاء العرض').onclick=()=>modal.close();
    }
    let remaining=step.seconds*1000,deadline=0,paused=false;
    function drawClock(){
      if(!readout.isConnected||!modal.open){stopClock();return}
      if(deadline)remaining=Math.max(0,deadline-performance.now());
      const seconds=Math.ceil(remaining/1000);
      readout.textContent=seconds?'الوقت المتبقي · '+num(seconds)+' ثانية':'انتهى وقت '+step.speaker;
      pause.disabled=!seconds;
      pause.textContent=paused?'استئناف المؤقّت':'إيقاف مؤقت';
      if(!seconds){stopClock();deadline=0}
    }
    function freeze(){
      if(deadline)remaining=Math.max(0,deadline-performance.now());
      deadline=0;stopClock();
    }
    function startClock(){
      stopClock();
      if(remaining>0&&!paused){deadline=performance.now()+remaining;interval=setInterval(drawClock,200)}
      drawClock();
    }
    function setMode(){
      for(const element of [notes,speaker,clock])element.hidden=!rehearsal;
      toggle.textContent=rehearsal?'عرض للجمهور':'وضع البروفة';
      if(next)next.textContent=rehearsal?'التالي · دور '+steps[index+1].speaker:'التالي';
      if(back)back.textContent=rehearsal?'السابق · '+steps[index-1].speaker:'السابق';
      if(rehearsal)startClock();else freeze();
    }
    toggle.onclick=()=>{rehearsal=!rehearsal;setMode()};
    pause.onclick=()=>{freeze();paused=!paused;startClock()};
    reset.onclick=()=>{remaining=step.seconds*1000;paused=false;startClock()};
    setMode();
    modal.scrollTop=0;
  }
  document.querySelector('#lina-story').onclick=()=>{rehearsal=false;present(0)};
})();
