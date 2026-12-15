function shareActivity(id,lesson=null){
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('activity',id);
  if(lesson)url.hash=new URLSearchParams(lesson).toString();
  show('رابط النشاط');
  const input=make(el('label','رابط للطلاب'),'input');input.readOnly=true;input.dir='ltr';input.value=url.href;
  action('نسخ الرابط',async()=>{try{await navigator.clipboard.writeText(url.href);input.select()}catch{input.focus();input.select()}});
  const link=el('a','فتح النشاط');link.href=url.href;
}
function lessonStudio(){
  show('استوديو الحصة');
  const source=field('فقرة من الدرس','');source.maxLength=1000;
  const file=make(el('label','ملف الدرس بصيغة TXT'),'input');file.type='file';file.accept='.txt,text/plain';file.onchange=async()=>{if(file.files[0])source.value=(await file.files[0].slice(0,12000).text()).slice(0,1000)};
  const template=make(el('label','قالب النشاط'),'select');
  for(const id of ['shelter','water'])make(template,'option',cases[id]?.title||catalogue[0].title).value=id;
  const goal=field('الهدف التعليمي',''),prompt=field('سؤال الطالب',''),team=el('p','');
  goal.maxLength=500;prompt.maxLength=800;
  function suggest(){
    const water=template.value==='water';
    goal.value=water?cases.water.skill:defaults.goal;
    prompt.value=water?cases.water.prompt:'أوصِ المجلس بموقع للمظلّة واشرح اختيارك بدليل من الجدول.';
    team.textContent=water?cases.water.domain:catalogue[0].domain;
  }
  suggest();template.onchange=suggest;
  action('اقتراح من الفقرة',()=>{template.value=/ميا[هة]|نسبة|توفير|water|percent|вод|відсот/i.test(source.value)?'water':'shelter';suggest()});
  action('إنشاء رابط الدرس',()=>{if(!goal.value.trim()||!prompt.value.trim())return;
    shareActivity(template.value,{lesson:crypto.randomUUID(),goal:goal.value.slice(0,500),prompt:prompt.value.slice(0,800),excerpt:source.value.slice(0,1000)})});
  action('عرض دقيقتين',()=>quickShow());
  action('بيانات فريق المواصلات',transportDesk);
  const events=el('a','أحداث وحدة التعليم للإدارة');events.href='/api/education/events';events.target='_blank';
  action('إصدار مفتاح لفريق المواصلات',async()=>{
    if(!confirm(cityLanguage.translated('إصدار مفتاح جديد يلغي المفتاح السابق. متابعة؟')))return;
    try{const r=await fetch('/api/transport/key',{method:'POST'});if(!r.ok)throw Error();
      const input=make(el('label','مفتاح فريق المواصلات'),'input');input.readOnly=true;input.value=(await r.json()).token;input.select();
    }catch{el('p','يلزم حساب مالك الموقع أو مفتاح الفريق.')}
  });
}
function showProvenance(c){
  const line=el('small',c.transport_origin||'بيانات تجريبية');
  if(c.period)line.append(document.createTextNode(' · '+c.period.from+' — '+c.period.to));
  if(c.fetched_at)line.append(document.createTextNode(' · '+new Date(c.fetched_at).toLocaleString(document.documentElement.lang)));
}
function quickShow(){
  let step=0,people=95;
  const flow=()=>buildShelterFlow({'STOP-01':{avg_daily_waiting_people:people,avg_wait_minutes:6},'STOP-02':{avg_daily_waiting_people:70,avg_wait_minutes:18}});
  function draw(){
    show('عرض دقيقتين');el('small',(step+1)+' / 4 · '+cityLanguage.translated('مثال العرض'));
    const f=flow(),events=exampleEvents(f),review=events.at(-1).payload;
    if(step===0){const n=make(el('label','المنتظرون يوميًا'),'input');n.type='number';n.min=0;n.max=10000;n.value=people;n.oninput=()=>{if(n.value&&n.validity.valid)people=n.valueAsNumber};}
    if(step===1)evidence(f.activity.context);
    if(step===2){el('blockquote',review.draft);el('p',events.at(-2).payload.question);el('blockquote',review.revision)}
    if(step===3){el('h3','للحصة القادمة');el('p',shelterAdvice(tripSnapshot(f)));el('blockquote',review.revision)}
    if(step<3)action('التالي',()=>{step++;draw()});if(step)action('السابق',()=>{step--;draw()});
  }draw();
}
function transportDesk(){
  show('بيانات فريق المواصلات');
  const form=el('form',''),inputs=[];
  for(const site of ['موقف المدرسة','موقف المركز الصحي']){
    const group=make(form,'fieldset');make(group,'legend',site);
    for(const title of ['المنتظرون يوميًا','متوسط الانتظار بالدقائق']){
      const input=make(make(group,'label',title),'input');input.type='number';input.required=true;input.min=0;input.max=100000;inputs.push(input);
    }
  }
  const dates=['من','إلى'].map(t=>{const i=make(make(form,'label',t),'input');i.type='date';i.required=true;return i});
  const current=el('p','');
  fetch('/api/transport',{cache:'no-store'}).then(async response=>{
    if(!response.ok)return;
    const data=await response.json();
    if(!form.isConnected)return;
    if(!inputs.some(input=>input.value)&&!dates.some(input=>input.value)){
      data.stops.forEach((s,i)=>{inputs[2*i].value=s.avg_daily_waiting_people;inputs[2*i+1].value=s.avg_wait_minutes});
      dates[0].value=data.period.from;dates[1].value=data.period.to;
    }
    current.textContent=new Date(data.updated_at).toLocaleString(document.documentElement.lang);
  }).catch(()=>{});
  const pass=make(make(form,'label','مفتاح فريق المواصلات'),'input');pass.type='password';pass.autocomplete='off';
  const send=make(form,'button','نشر القراءات'),status=el('p','');
  form.onsubmit=async e=>{e.preventDefault();send.disabled=true;
    const stops=['STOP-01','STOP-02'].map((stop_id,i)=>({stop_id,avg_daily_waiting_people:inputs[i*2].valueAsNumber,avg_wait_minutes:inputs[i*2+1].valueAsNumber}));
    try{const r=await fetch('/api/transport',{method:'PUT',headers:{'Content-Type':'application/json',...(pass.value?{Authorization:'Bearer '+pass.value}:{})},body:JSON.stringify({stops,period:{from:dates[0].value,to:dates[1].value}})});
      status.textContent=r.ok?'تم نشر القراءات':r.status===403?'يلزم حساب مالك الموقع أو مفتاح الفريق.':'تحقّق من القياسات والفترة.';if(r.ok)pass.value='';
    }catch{status.textContent='تعذّر الاتصال'}finally{send.disabled=false}
  };
  const link=el('a','رابط بيانات الفريق');link.href='/api/transport';link.target='_blank';
}
function cityEvent(type,agent,count){
  if(parent===window||!document.referrer)return;
  parent.postMessage({type:'city.education.event',version:1,module:'education',event:type,agent,count,time:new Date().toISOString()},new URL(document.referrer).origin);
}
document.addEventListener('DOMContentLoaded',()=>{
  if(new URLSearchParams(location.search).get('view')==='transport'){transportDesk();return}
  const id=new URLSearchParams(location.search).get('activity');
  if(catalogue.some(e=>e.id===id)&&!modal.open)(id==='shelter'?run:()=>startCase(id))();
});
