'use strict';

const sectors = [
  {module:'energy', route:'R15', sender:'E2', scene:'energy', scenarios:['SCN-energy-learning']},
  {module:'waste', route:'R24', sender:'B5', scene:'waste', scenarios:['SCN-waste-learning']},
  {module:'transportation', route:'R04', sender:'T3', scene:'shelter', scenarios:['SCN-city-learning']},
  {module:'healthcare', route:'R10', sender:'H2', scene:'health', scenarios:['SCN-city-learning']},
  {module:'water', route:'R19', sender:'W3', scene:'water', scenarios:['SCN-city-learning']},
  {module:'emergency', route:'R23', sender:'C5', scene:'crisis', scenarios:['SCN-city-learning']},
  {module:'agriculture', route:'R25', sender:'A3', scene:'water', scenarios:['SCN-city-learning',marketScenario]}
];
const codes=['ar','en','uk'];
const labels={
  title:['التعاون مع القطاعات','Sector collaboration','Співпраця із секторами'],
  caseBack:['العودة إلى شرح الحالة','Back to the case','До опису прикладу'],
  fullLab:['مختبر بيانات التعليم','Education data lab','Лабораторія освітніх даних'],
  home:['مَيْدان','MAYDAN','MAYDAN'],
  intro:['اختر قطاعًا وشاهد كيف يستخدم الطالب بياناته في درس.','Choose a sector to see how students use its data in a lesson.','Оберіть сектор і подивіться, як учні використовують його дані на уроці.'],
  directoryTitle:['قطاعات المدينة','City sectors','Сектори міста'],
  run:['جرّب النشاط','Try the activity','Спробувати вправу'],
  reject:['جرّب حالة الرفض','Test rejection','Перевірити відхилення'],
  indexTitle:['فهرس السيناريوهات الأربعة','Four-scenario index','Покажчик чотирьох сценаріїв'],
  journey:['تتبّع الوكلاء الخمسة','Trace the five agents','Простежити п’ятьох агентів'],
  files:['ملفات القطاع وسجلّ التبادل','Sector files and exchange log','Файли сектору та журнал обміну'],
  consoleTitle:['نشاط التعليم ورسائل القطاع','Learning activity and sector messages','Навчальна вправа й повідомлення сектору'],
  exchangeTitle:['مصدر البيانات وسجلّ التبادل','Data source and exchange record','Джерело даних та історія обміну'],
  receipt:['يتأكّد الاستلام عند الشريك بمطابقة معرّف الرسالة مع سجلّه. لا يتوفّر إقرار من الشريك لهذه الحالة في المنصّة.','Partner receipt requires a matching message ID in the partner log. This platform has no partner receipt for this case.','Отримання підтверджують за ідентифікатором повідомлення в журналі партнера. На платформі немає такого підтвердження для цього прикладу.'],
  language:['لغة الواجهة','Interface language','Мова інтерфейсу'],
  caseChoices:['حالات القطاع','Sector cases','Приклади сектору'],
  sample:['مصدر المثال المعروض: بيانات محاكاة تعليمية.','Example source: simulated classroom data.','Джерело прикладу: навчальні модельовані дані.'],
  recentFile:['آخر بيانات محفوظة لهذه الحالة على جهازك استُوردت من ملف.','The last dataset saved for this case on your device was imported from a file.','Останні дані для цього прикладу на вашому пристрої імпортовано з файлу.'],
  recentHub:['آخر بيانات محفوظة لهذه الحالة على جهازك وصلت من المركز.','The last dataset saved for this case on your device came from the Hub.','Останні дані для цього прикладу на вашому пристрої отримано з центру.']
};
const get=id=>document.getElementById(id);
function saved(key){
  try{return localStorage.getItem(key)}catch{return null}
}
const params=new URLSearchParams(location.search);
const preferred=params.get('lang')||saved('citylab-language');
const lang=codes.includes(preferred)?preferred:'ar';
const local=values=>values[codes.indexOf(lang)];
// Institution names provide presentation contexts for the existing V3 cases.
const cityLearning='SCN-city-learning';
const institutionCases={
 '26111016':[['water',cityLearning]], '26111066':[['transportation',cityLearning]],
 hu:[['agriculture',marketScenario],['agriculture',cityLearning]],
 ppu:[['energy','SCN-energy-learning']], smart:[['waste','SCN-waste-learning']],
 qou:[['healthcare',cityLearning],['emergency',cityLearning]]
};
const institution=params.get('institution');
const assigned=Object.hasOwn(institutionCases,institution)?institutionCases[institution]:null;
const selected=assigned?.find(([m,s])=>m===params.get('sector')&&s===params.get('scenario'))||assigned?.[0];
const sector=sectors.find(entry=>entry.module===(selected?.[0]||params.get('sector')))||sectors[0];
const scenario=selected?.[1]||(sector.scenarios.includes(params.get('scenario'))?params.get('scenario'):sector.scenarios[0]);
function topicFor(entry){return topics.find(([key])=>key.split('.')[0]===entry.module)}
function caseURL(page,entry,id,mode){
  const query=new URLSearchParams({sector:entry.module,scenario:id,lang});
  if(mode)query.set('run',mode);
  return page+'?'+query+(mode==='valid'?'#source':mode==='reject'?'#notice':'');
}
function link(text,url,current){
  const node=document.createElement('a');node.textContent=text;node.href=url;
  if(current)node.setAttribute('aria-current','page');
  return node;
}
const theme=saved('citylab-theme')||'light';
const applySectorTheme=()=>{
 document.documentElement.dataset.theme=theme==='auto'?(sectorScheme.matches?'dark':'light'):theme;
};
const sectorScheme=matchMedia('(prefers-color-scheme:dark)');
applySectorTheme();
sectorScheme.addEventListener('change',applySectorTheme);
document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
document.title=local(labels.title)+' | '+local(labels.home);
for(const id of ['home','caseBack','fullLab','title','intro','directoryTitle','run','reject','journey','files','consoleTitle','indexTitle','exchangeTitle','receipt'])get(id).textContent=local(labels[id]);

get('language').value=lang;get('language').setAttribute('aria-label',local(labels.language));
get('language').onchange=event=>{
  const next=new URL(location.href);next.searchParams.set('lang',event.target.value);
  try{localStorage.setItem('citylab-language',event.target.value)}catch{}
  location.assign(next);
};
for(const entry of sectors){
  const name=local(topicFor(entry).slice(1,4));
  const node=link(name,caseURL('sectors.html',entry,entry.scenarios[0]),entry===sector);
  get('directory').append(node);
}
const row=topicFor(sector),key=row[0],item=caseFor(key,scenario);
get('fullLab').href=caseURL('education-v8.html',sector,scenario);
get('fullLab').textContent=local(['افتح مختبر البيانات','Open the data lab','Відкрити лабораторію даних']);

get('caseContext').textContent=local(row.slice(1,4))+' · '+local(scenarioCatalogue[scenario]);
get('caseTitle').textContent=local(item.heading);
const councilLink=link(local(['اختبر قرارك في مجلس الخليل','Test your decision in council','Перевірити рішення в раді Хеврона']),'council.html?case='+(scenario===marketScenario?'market':sector.module));
councilLink.className='council-link';
get('run').after(councilLink);
const reviewLink=link(local(['شاهد تسليمات الوكلاء','Agent handoffs','Взаємодія агентів']),'review.html?case='+(scenario===marketScenario?'market':sector.module));
reviewLink.className='council-link';councilLink.after(reviewLink);
get('scene').src='activity-images/'+sector.scene+'.jpg';
get('route').textContent=sector.route+'   ·   '+sector.sender+' → ED1'+(sector.module==='energy'?' → E2':'');
get('caseChoices').setAttribute('aria-label',local(labels.caseChoices));
if(sector.scenarios.length>1){
  get('caseChoices').hidden=false;
  for(const id of sector.scenarios)get('caseChoices').append(link(local(scenarioCatalogue[id]),caseURL('sectors.html',sector,id),id===scenario));
}
for(const [id,title] of Object.entries(scenarioCatalogue)){
  const group=document.createElement('section'),heading=document.createElement('h3');
  heading.textContent=local(title);group.append(heading);
  for(const entry of sectors.filter(s=>s.scenarios.includes(id))){
    group.append(link(local(topicFor(entry).slice(1,4)),caseURL('sectors.html',entry,id),entry===sector&&scenario===id));
  }
  get('scenarioIndex').append(group);
}
const frame=get('labFrame'),panel=get('console');
frame.title=local(labels.consoleTitle)+' · '+local(item.heading);
let observer,jumpToAgents=false,jumpToProof=false;
const activityState=get('activityState'),retryActivity=get('activityRetry');
let activityTimer,requestedMode;
retryActivity.textContent=local(['أعد المحاولة','Try again','Спробувати ще раз']);
retryActivity.onclick=()=>openConsole(requestedMode,false);
function frameStatus(status){
 clearTimeout(activityTimer);
 const loading=status==='loading',failed=status==='error';
 activityState.hidden=!loading&&!failed;
 retryActivity.hidden=!failed;
 frame.hidden=loading||failed;
 frame.setAttribute('aria-busy',String(loading));
 get('activityMessage').textContent=loading
  ?local(['جارٍ فتح النشاط…','Opening the activity…','Відкриваємо вправу…'])
  :failed?local(['تعذّر فتح النشاط. تحقّق من الاتصال ثم أعد المحاولة.','Could not open the activity. Check your connection and try again.','Не вдалося відкрити вправу. Перевірте з’єднання й повторіть спробу.']):'';
 if(loading)activityTimer=setTimeout(()=>frameStatus('error'),12000);
}
frame.addEventListener('error',()=>{if(!panel.hidden)frameStatus('error')});
function showProof(doc){
 const panel=doc?.getElementById('partner-trace');if(!panel)return false;
 panel.open=true;const title=doc.getElementById('partnerTraceTitle');title.focus({preventScroll:true});title.scrollIntoView({block:'start'});return true;
}
function showAgents(doc){
  const view=doc?.getElementById('agentJourney');
  if(!view)return false;
  view.open=true;
  const summary=doc.getElementById('trace');summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'});
  return true;
}
frame.addEventListener('load',()=>{
  observer?.disconnect();
  const doc=frame.contentDocument;
  if(!requestedMode||doc?.URL==='about:blank')return;
  if(!doc?.getElementById('activity')){
   if(!panel.hidden)frameStatus('error');
   return;
  }
  frameStatus('ready');
  const resize=()=>{frame.style.height=Math.ceil(doc.body.getBoundingClientRect().height)+2+'px'};
  observer=new ResizeObserver(resize);observer.observe(doc.body);resize();
  if(!panel.hidden&&doc.getElementById('lessonReadingsSummary'))panel.scrollIntoView({block:'start',behavior:'instant'});
  if(panel.hidden)return;
  if(jumpToAgents){showAgents(doc);jumpToAgents=false}
  if(jumpToProof){showProof(doc);jumpToProof=false}
});
const activityModes=['valid','reject','agents','files','proof'];
const triggers={valid:'run',reject:'reject',agents:'journey',files:'files',proof:'run'};
let lastTrigger='run';
function openConsole(mode,record=true){
  lastTrigger=mode==='valid'&&document.activeElement===get('institutionRun')?'institutionRun':triggers[mode];
  if(record){
    const url=new URL(location.href);
    const alreadyOpen=url.searchParams.has('activity');
    url.searchParams.set('activity',mode);
    history[alreadyOpen?'replaceState':'pushState']({sectorActivity:true},'',url);
  }
  panel.hidden=false;
  requestedMode=mode;
  jumpToAgents=mode==='agents';jumpToProof=mode==='proof';
  if(jumpToProof&&showProof(frame.contentDocument)){jumpToProof=false;return}
  if(jumpToAgents&&showAgents(frame.contentDocument)){jumpToAgents=false;return}
  const target=new URL('education-v8.html',location.href);
  target.search=new URLSearchParams({sector:sector.module,scenario,lang,view:'sector',run:mode==='proof'?'files':mode});
  if(assigned&&mode==='valid')target.searchParams.set('institutionLesson','1');
  if(mode==='files'&&frame.contentDocument?.getElementById('incoming')){
    frame.contentDocument.getElementById('partner-trace').open=true;
    const field=frame.contentDocument.getElementById('incoming');
    field.focus();field.scrollIntoView({block:'center'});return;
  }
  frameStatus('loading');
  frame.contentWindow.location.replace(target.href);
  get('consoleTitle').focus();
}
function closeConsole(){
 clearTimeout(activityTimer);
 frame.removeAttribute('aria-busy');
 panel.hidden=true;
 const trigger=get(lastTrigger);
 setTimeout(()=>{if(panel.hidden){trigger.focus({preventScroll:true});trigger.scrollIntoView({block:'center'})}},0);
}
function restoreActivity(){
 const mode=new URL(location.href).searchParams.get('activity');
 if(activityModes.includes(mode))openConsole(mode,false);
 else if(!panel.hidden)closeConsole();
}
get('caseBack').onclick=()=>{
 if(history.state?.sectorActivity){history.back();return}
 const url=new URL(location.href);url.searchParams.delete('activity');
 history.replaceState(null,'',url);closeConsole();
};
window.addEventListener('popstate',restoreActivity);
restoreActivity();
get('run').onclick=()=>openConsole('valid');
get('reject').onclick=()=>openConsole('reject');
get('files').onclick=()=>openConsole('files');
get('journey').onclick=()=>openConsole('agents');
for(const [i,field] of ['reading','lesson','outcome','recovery'].entries()){
  const section=document.createElement('section'),title=document.createElement('h3'),body=document.createElement('p');
  section.className='step';title.textContent=local(caseLabels[i]);body.textContent=local(item[field]);
  section.append(title,body);get(field==='recovery'?'recovery':'steps').append(section);
}
if(sector.module==='energy'){
 get('receipt').textContent=local(['افتح سجلّ التبادل لعرض وقت إرسال القراءات والجدول وإقرارات الطرفين.','Open the exchange log to inspect the readings, schedule, timestamps and both receipts.','Відкрийте журнал обміну, щоб побачити показання, розклад, час і підтвердження сторін.']);
 const open=link(local(['عرض إقرارات الطرفين','View both receipt logs','Переглянути підтвердження сторін']),'#console');open.onclick=e=>{e.preventDefault();openConsole('proof')};get('receipt').append(' ',open);
}
get('eventType').textContent=sector.module==='energy'?key+' / education.facility.context':key;
function updateOrigin(){
get('origin').textContent=local(labels.sample);
try{
  const dataset=JSON.parse(saved('education-v8.dataset/'+key));
  if(dataset?.events?.length&&dataset.origins?.length===dataset.events.length&&dataset.events.every(e=>e.scenario_id===scenario&&e.event_type===key)){
    const origin=dataset.origins.every(v=>v==='hub')?'recentHub':dataset.origins.every(v=>v==='file')?'recentFile':null;
    if(origin)get('origin').append(' '+local(labels[origin]));
  }
}catch{}

}
updateOrigin();
window.addEventListener('storage',e=>{if(!e.key||e.key==='education-v8.dataset/'+key)updateOrigin()});

const evidencePanel=get('caseEvidence'), evidenceBody=get('evidenceBody');
get('evidenceToggle').textContent=local(['دليل اختبار هذه الحالة','Evidence from this case','Результати перевірки цього прикладу']);
const evidenceLinks=get('evidenceDownloads');
evidenceLinks.setAttribute('aria-label',local(['ملفات التحقّق','Verification files','Файли перевірки']));
const downloads=[
 [local(['تقرير النتائج بالعربية · PDF','Results report in Arabic · PDF','Звіт арабською · PDF']),'integration/RESULTS-ar.pdf'],
 [local(['سجلّ الحالات الثماني · JSON','Eight-case test log · JSON','Журнал восьми перевірок · JSON']),'integration/evidence/ui-published.json']
];
if(sector.module==='energy')downloads.push([local(['سجلّ تبادل الطاقة التجريبي · JSON','Test energy exchange · JSON','Тестовий обмін енергетики · JSON']),'integration/evidence/energy-roundtrip.json']);
for(const [name,url] of downloads){const a=link(name,url);a.download=url.split('/').pop();evidenceLinks.append(a)}
function caseFact(parent,title,detail){
 const block=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');
 term.textContent=title;value.textContent=detail;block.append(term,value);parent.append(block);
}
async function recorded(name){
 const response=await fetch('integration/evidence/'+name+'.json');
 if(!response.ok)throw Error('record unavailable');
 return response.json();
}
async function loadCaseEvidence(){
 if(!evidencePanel.open||evidenceBody.dataset.state==='loaded'||evidenceBody.dataset.state==='loading')return;
 evidenceBody.dataset.state='loading';
 evidenceBody.textContent=local(['جارٍ فتح السجلّ…','Opening record…','Відкриваємо журнал…']);
 try{
  const energy=sector.module==='energy';
  const [run,exchange,group]=await Promise.all([recorded('ui-published'),energy&&recorded('energy-roundtrip'),energy&&recorded('classroom-check')]);
  const test=run.cases.find(r=>r.sector===sector.module&&r.scenario===scenario&&r.route===sector.route);
  if(!test)throw Error('missing case');
  const result=document.createDocumentFragment(),date=document.createElement('p');
  date.textContent=local(['اختبار متصفح على الموقع المنشور','Browser test on the published site','Перевірка браузером на опублікованому сайті'])+' · '+new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'Asia/Hebron'}).format(new Date(run.finished_at));
  const facts=document.createElement('dl');facts.className='evidence-facts';
  caseFact(facts,local(['ملف القطاع المختبَر','Sector file tested','Перевірений файл сектору']),test.imported);
  const pass=test.status==='passed';
  caseFact(facts,local(['نتيجة النشاط','Activity result','Результат вправи']),pass&&test.recovered?
   local(['رُفض المثال الخاطئ، ثم اكتمل التدريب والاختبار المستقل بعد التصحيح.','The invalid example was blocked. Practice and the independent check completed after correction.','Хибний приклад відхилено. Після виправлення завершено вправу й самостійну перевірку.']):test.status);
  result.append(date,facts);
  if(energy){
   const trace=exchange.trace,schedule=trace.return_message;
   const receipt=trace.partner_acknowledgement?.find(r=>r.related_message_id===schedule?.message_id&&r.correlation_id===schedule?.correlation_id&&r.scenario_id===scenario&&r.source_agent_id==='energy.energy-analysis');
   const title=document.createElement('h3');title.textContent=local(['رحلة جدول الحصص في المحاكاة','The school schedule in the simulation','Шлях шкільного розкладу в симуляції']);
   const timeline=document.createElement('ol');timeline.className='receipt-path';
   function step(direction,detail){const li=document.createElement('li'),agent=document.createElement('bdi'),p=document.createElement('span');agent.dir='ltr';agent.textContent=direction;p.textContent=detail;li.append(agent,p);timeline.append(li)}
   const received=trace.readings.filter(r=>trace.education_receipts?.some(a=>a?.payload?.related_message_id===r.message_id&&a.correlation_id===r.correlation_id));
   step('E2 → ED1',local(['قراءات استلمها التعليم وتحقّق منها','Readings received and validated by Education','Показання, отримані й перевірені освітою'])+' · '+received.length+' / '+trace.readings.length);
   if(schedule&&trace.return_status==='hub_ack')step('ED1 → Hub',local(['أقرّ المركز التجريبي جدول الحصص بعد إنجاز النشاط.','The test Hub acknowledged the schedule after the activity.','Тестовий центр підтвердив розклад після виконання вправи.']));
   if(receipt)step('Hub → E2',local(['طابق سجلّ الطاقة التجريبي معرّفي الجدول والتتبّع.','The test Energy record matched the schedule and correlation IDs.','У тестовому журналі збіглися ідентифікатори розкладу й обміну.']));
   const counts=group.observed,caption=document.createElement('p');
   caption.textContent=local(['حصّة الطاقة على الموقع · مشاركون تجريبيون أصابوا في السؤال الأول','Published energy class · simulated learners correct on the first question','Урок енергетики на сайті · правильні відповіді на перше запитання'])+' · '+counts.first_correct+local([' من أصل ',' of ',' із '])+counts.participants;
   result.append(title,timeline);
   if(receipt){
    const match=document.createElement('details'),summary=document.createElement('summary'),ids=document.createElement('dl');ids.className='evidence-ids';
    summary.textContent=local(['قارن معرّفي الإرسال والاستلام','Compare sender and receiver identifiers','Звірити ідентифікатори сторін']);
    caseFact(ids,'ED1 · message_id',schedule.message_id);
    caseFact(ids,'E2 · related_message_id',receipt.related_message_id);
    caseFact(ids,'correlation_id',receipt.correlation_id);
    match.append(summary,ids);result.append(match);
   }
   result.append(caption);
  }
  evidenceBody.replaceChildren(result);evidenceBody.dataset.state='loaded';
 }catch{
  evidenceBody.dataset.state='error';const retry=document.createElement('button');retry.type='button';
  retry.textContent=local(['تعذّر فتح السجلّ. أعد المحاولة','Could not open record. Retry','Не вдалося відкрити журнал. Повторити']);retry.onclick=loadCaseEvidence;evidenceBody.replaceChildren(retry);
 }
}
evidencePanel.addEventListener('toggle',loadCaseEvidence);
if(location.hash==='#caseEvidence')evidencePanel.open=true;

{
 const picker=get('institutionChoice'),casePicker=get('institutionCase');
 function visit(id,pair){
  const url=new URL(location.href);
  for(const key of ['institution','sector','scenario','activity'])url.searchParams.delete(key);
  if(id){
   const [module,scenarioId]=pair||institutionCases[id][0];
   url.searchParams.set('institution',id);url.searchParams.set('sector',module);url.searchParams.set('scenario',scenarioId);
  }
  url.hash='institutions';location.assign(url);
 }
 picker.onchange=()=>visit(picker.value);
 if(assigned){
  picker.value=institution;
  for(const [i,[module,id]] of assigned.entries()){
   const entry=sectors.find(s=>s.module===module);
   casePicker.add(new Option(local(caseFor(topicFor(entry)[0],id).heading),String(i)));
  }
  casePicker.value=String(assigned.indexOf(selected));
  casePicker.onchange=()=>visit(institution,assigned[Number(casePicker.value)]);
  get('institutions').open=true;get('institutionActivity').hidden=false;
  get('institutionSource').textContent='09_Education.pdf · '+sector.route+' · '+scenario+' · '+key;
  get('institutionCaseChoices').hidden=assigned.length===1;
  get('institutionCaseHeading').hidden=assigned.length>1;
  get('institutionCaseHeading').textContent=local(item.heading);
  get('institutionPartner').textContent=local(item.reading);
  const steps=[
   ['ED1 · بيانات المدينة',local(item.reading)+' '+local(item.recovery)+(sector.module==='energy'?' بعد التقييم يجهّز ED1 رسالة جدول الحصص للطاقة، ويعرض السجل حالة الإرسال والإقرار عند توفره.':'')],
   ['ED2 · المنهاج',local(item.lesson)],
   ['ED3 · تصميم النشاط','يبني سؤال «'+local(item.heading)+'» ثم يقدّم تدريبًا ومحاولة مستقلة بأرقام أو حالة جديدة.'],
   ['ED4 · الإرشاد','يربط تلميح التدريب بالسؤال ومحاولة الطالب. يمكن مراجعة سبب التلميح داخل النشاط.'],
   ['ED5 · التقييم','يفحص الإجابة المستقلة ويسجّل دليل الفهم للمعلّم. '+(sector.module==='energy'?'يتحقق من مقدار التغيّر ونسبته معًا.':local(item.outcome))]
  ];
  for(const [name,description] of steps){
   const li=document.createElement('li'),label=document.createElement('strong'),detail=document.createElement('p');
   label.textContent=name;detail.textContent=description;li.append(label,detail);get('institutionTrace').append(li);
  }
  get('institutionRun').onclick=()=>{openConsole('valid');get('console').scrollIntoView({block:'start'})};
 }
 if(location.hash==='#institutions')get('institutions').open=true;
}
