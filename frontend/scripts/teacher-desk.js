// A class has its own roster. Global activity submissions stay in the existing reports.
function roomLearnerState(s,hasTicket){
  const after=s.practice?.follow?.check;
  if(canSendEnergyDecision(after?.result)){
    const decision=after.decision;
    return [decision?(decision.result?(decision.result.correct?'done':'review'):'waiting'):'review',roomPracticeStatus(s.practice),decision?.result?.correct?'':decisionLessonFor(after.result)];
  }
  if(s.practice?.follow?.check){const c=s.practice.follow.check;return [c.result?(c.result.correct?'done':'review'):c.ready?'waiting':'done',roomPracticeStatus(s.practice),c.result&&!c.result.correct?'راجع حلّ التمرين مع الطالب':'']}
  if(s.practice?.follow){const result=s.practice.follow.result;return [result?(result.correct?'done':'review'):'waiting',roomPracticeStatus(s.practice),result&&!result.correct?'راجع حلّ التمرين مع الطالب':'']}
  if(s.practice){const r=s.practice.result;return [r?(r.correct?'done':'review'):'waiting',roomPracticeStatus(s.practice),r&&!r.correct?'راجع حلّ التمرين مع الطالب':'']}
  const road=s.lab||{};
  if(s.exit&&!s.assessment)return ['review','تفسير بانتظار التقييم','راجع تفسير سؤال الخروج'];
  if(s.assessment==='again')return ['review','يحتاج مثالًا آخر','راجع تفسير سؤال الخروج'];
  if(road.delayed)return road.delayed.correct?['done','حلّ متابعة اليومين باستقلالية','']:['review','تعثّر في متابعة اليومين','أعد شرح الفرق بين الوقت والمدّة'];
  if(s.assessment==='understood')return ['done','فهم الفكرة بعد النقاش',''];
  if(road.independent&&!road.independent.correct)return ['review','تعثّر في المسألة المستقلّة','أعد شرح الفرق بين الوقت والمدّة'];
  if(road.first&&!road.first.correct&&!road.corrected)return ['review',road.first.issue==='closing-clock'?'خلط ساعة الفتح بالمدّة':'تعثّر في خطّ الزمن','راجع خطّ الزمن مع المجموعة'];
  if(road.energy&&!road.energy.correct)return ['review','اختيار المبنى يحتاج مراجعة','قارن القدرة وزمن التشغيل'];
  if(s.initial&&!s.initial.correct)return ['review','الإجابة الأولى تحتاج مراجعة','ناقش سبب الاختيار'];
  if(hasTicket&&!s.exit&&(s.initial||road.energy))return ['waiting','بانتظار سؤال الخروج من الطالب',''];
  if(road.independent)return ['done','حلّ المسألة الجديدة باستقلالية',''];
  if(road.energy||s.initial)return ['done','وصلت الإجابة الأولى',''];
  if(road.first)return ['waiting','بانتظار المسألة المستقلّة',''];
  return ['waiting','انضمّ ولم يسلّم بعد',''];
}
function mountTeacherDesk(host,begin){
  const strip=make(host,'section');strip.className='teacher-pulse';
  const top=make(strip,'div');top.className='pulse-heading';const heading=make(top,'h3','نبض الحصّة');
  const roomLabel=make(top,'label','اختر الحصّة');const select=make(roomLabel,'select');roomLabel.hidden=true;
  const source=make(strip,'p','جارٍ تحميل سجلّ الحصّة…');source.className='pulse-source';
  const figures=make(strip,'div');figures.className='pulse-stats';
  const stats=['طلاب الحصّة','بحاجة لمتابعة','بانتظار ردّ الطالب'].map(label=>{
    const cell=make(figures,'div');make(cell,'span',label);return make(cell,'strong','—');
  });
  const priority=make(strip,'section');priority.className='pulse-priority';
  make(priority,'h4','الخطوة المقترحة');const advice=make(priority,'p');const go=make(priority,'button','فتح سجلّ الحصّة');
  const targeted=make(strip,'section');targeted.className='pulse-practice';targeted.hidden=true;
  const toolbar=make(strip,'div');toolbar.className='pulse-toolbar';make(toolbar,'h4','متابعة الطلاب');
  const filter=pickField(toolbar,'عرض',[['all','جميع الطلاب'],['review','بحاجة لمتابعة'],['waiting','بانتظار ردّ الطالب'],['done','بقية التسليمات']]);
  const list=make(strip,'div');list.className='pulse-roster';
  let rows=[],selected='',version='',request=0,optionsKey='',lastList=0,guest=false,pendingCode=null;
  function renderList(){
    list.replaceChildren();const shown=rows.filter(r=>filter.value==='all'||r.state===filter.value);
    if(!shown.length){make(list,'p',rows.length?'لا توجد حالات ضمن هذا الاختيار.':'سيظهر هنا الطالب بعد انضمامه إلى الحصّة.');return}
    for(const r of shown){
      const row=make(list,'div');row.className='pulse-row';row.dataset.state=r.state;
      const group=make(row,'div');const name=make(group,'strong',r.name);name.translate=guest;
      if(guest)make(group,'small',subjectLessons[r.lesson].title);
      if(r.canHint)roomButton(row,r.label,()=>{
        const info=targeted.querySelector('[data-learner="'+r.id+'"] .hint-preview');
        if(info){info.parentElement.closest('details').open=true;info.open=true;info.scrollIntoView({block:'center'});info.querySelector('button').focus({preventScroll:true})}
      });else make(row,'span',r.label);
      roomButton(row,'التفاصيل',r.open);
    }
  }
  function render(next,message,act,button){
    rows=next;const counts=[rows.length,rows.filter(r=>r.state==='review').length,rows.filter(r=>r.state==='waiting').length];
    stats.forEach((n,i)=>n.textContent=new Intl.NumberFormat(document.documentElement.lang==='ar'?'ar-EG':document.documentElement.lang).format(counts[i]));
    advice.textContent=message;go.textContent=button;go.onclick=act;go.hidden=!act;priority.hidden=false;
    toolbar.hidden=false;filter.disabled=!rows.length;renderList();
  }
  filter.onchange=renderList;
  function example(){
    if(!guest){targeted.hidden=false;sampleEnergyPractice(targeted)}
    ++request;guest=true;roomLabel.hidden=true;source.textContent='صفّ تجريبي · خمس حالات تعليمية';heading.textContent='نبض صفّ العرض';
    const states=['done','review','done','review','waiting'];
    const exampleRows=presentationCases.map(([name,lesson,label],i)=>({name,lesson,label,state:states[i],open:()=>demoClass('cases',lesson)}));
    render(exampleRows,presentationCases[1][7],()=>demoClass('cases','waste'),'راجع حالة لينا');
  }
  async function refresh(force=false){
    if(guest||host.closest('[hidden]')||!host.isConnected||!modal.open||document.hidden)return;
    if(!force&&pendingCode===selected)return;
    pendingCode=selected;
    const run=++request;const stale=()=>run!==request||!host.isConnected||!modal.open;
    try{
      if(force||!lastList||Date.now()-lastList>30000){
        const rooms=await roomApi('list');if(stale())return;
        const key=JSON.stringify(rooms.map(r=>r.code));if(key!==optionsKey){
          optionsKey=key;select.replaceChildren();
          for(const r of rooms){const opt=make(select,'option',subjectLessons[r.lesson].title+' · '+new Intl.DateTimeFormat(document.documentElement.lang==='ar'?'ar-EG':document.documentElement.lang,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(r.time)));opt.value=r.code}
          if(!rooms.some(r=>r.code===selected))selected=rooms[0]?.code||'';select.value=selected;pendingCode=selected;
        }
        lastList=Date.now();roomLabel.hidden=!rooms.length;
      }
      if(!selected){source.textContent='ما عندك حصص محفوظة بعد.';if(version!=='empty'){version='empty';render([],'اختر درسًا وشارك رابط الحصّة مع طلابك.',begin,'ابدأ حصّة')}return}
      const data=await roomApi('review',selected);if(stale())return;
      source.textContent=subjectLessons[data.room.lesson].title;
      const next=data.students.map(s=>{const [state,label,step]=roomLearnerState(s,!!data.ticket);
        return {id:s.id,name:s.name,state,label,step,canHint:s.practice?.energy&&s.practice.result&&!s.practice.result.correct&&!s.practice.follow,open:()=>reviewRoom(data.room.code,s.id)}});
      next.sort((a,b)=>({review:0,waiting:1,done:2}[a.state]-{review:0,waiting:1,done:2}[b.state])||a.name.localeCompare(b.name));
      const key=selected+JSON.stringify([next,data.students.map(s=>[s.id,s.mistake,s.practice,s.lab?.energy?.reason||s.initial?.reason]),data.issues])+Boolean(data.ticket);if(key===version)return;version=key;
      const code=data.room.code;
      drawRoomPractice(targeted,data.issues,data.students,async key=>{await roomApi('send-practice',code,{key});if(selected===code)await refresh(true)},async student=>{await roomApi('send-energy-hint',code,{id:student.id});if(selected===code)await refresh(true)},async student=>{await roomApi('schedule-energy-check',code,{id:student.id});if(selected===code)await refresh(true)},async student=>{await roomApi('send-energy-decision',code,{id:student.id});if(selected===code)await refresh(true)});
      const tally=new Map();for(const r of next)if(r.step)tally.set(r.step,(tally.get(r.step)||0)+1);
      const topStep=[...tally].sort((a,b)=>b[1]-a[1])[0]?.[0];
      const first=topStep?next.find(r=>r.step===topStep):null;
      render(next,topStep||(next.length?(data.ticket?'راجع إجابات سؤال الخروج.':'افتح سجلّ الحصّة لتحضير النقاش وسؤال الخروج.'):'شارك رابط الحصّة مع طلابك لبدء النشاط.'),()=>reviewRoom(selected,first?.id),topStep?'راجع المحاولة':'فتح سجلّ الحصّة');
      const repeated=data.issues.find(i=>data.students.some(s=>s.mistake===i.key&&!s.practice));
      if(repeated){advice.textContent=repeated.label;go.textContent='افتح الغلطة المتكرّرة';go.onclick=()=>{const detail=targeted.querySelector('details[data-key="'+repeated.key+'"]');if(detail){detail.open=true;detail.querySelector('summary').focus();detail.scrollIntoView({block:'center'})}}}
    }catch{if(!stale()){version='';targeted.hidden=true;source.textContent='تعذّر جلب تحديث الحصّة.';stats.forEach(n=>n.textContent='—');rows=[];list.replaceChildren();toolbar.hidden=true;advice.textContent='أعد المحاولة لقراءة آخر التسليمات.';go.hidden=false;go.textContent='إعادة المحاولة';go.onclick=()=>refresh(true);priority.hidden=false}}finally{if(run===request)pendingCode=null}
  }
  select.onchange=()=>{
    targeted.replaceChildren();targeted.hidden=true;selected=select.value;filter.value='all';version='';rows=[];list.replaceChildren();
    stats.forEach(n=>n.textContent='—');toolbar.hidden=true;priority.hidden=true;
    source.textContent='جارٍ تحميل سجلّ الحصّة…';refresh();
  };
  toolbar.hidden=true;priority.hidden=true;
  return {refresh,example};
}
