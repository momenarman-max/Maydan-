// Anonymous, teacher-supervised turns on one shared classroom device.
const energyClassKey='education.energy-class.v1';
const energyTurnKey=energyClassKey+'.turn';
const energyProof=new Map();
function energyClass(){
 try{return JSON.parse(localStorage.getItem(energyClassKey))}catch{return null}
}
function energyTurn(){
 const group=energyClass();
 try{
  const turn=JSON.parse(sessionStorage.getItem(energyTurnKey));
  return group?.open&&turn?.group===group.id?turn:null;
 }catch{return null}
}
function classPeople(group){
 const prefix=energyClassKey+'/'+group.id+'/';
 return Object.keys(localStorage).filter(key=>key.startsWith(prefix)).map(key=>JSON.parse(localStorage.getItem(key)));
}
function classFirstCheck(correct){
 const turn=energyTurn();if(!turn)return;
 const key=energyClassKey+'/'+turn.group+'/'+turn.id;
 const record=JSON.parse(localStorage.getItem(key));
 if(record&&record.correct===null)localStorage.setItem(key,JSON.stringify({correct}));
}
function renderEnergyClass(visible){
 const panel=get('energyClass');panel.hidden=!visible;if(!visible)return;
 const L=local,group=energyClass(),turn=energyTurn(),body=get('energyClassBody');
 get('energyClassTitle').textContent=L('حصة بإشراف المعلّم على هذا الجهاز','Supervised class on this device','Заняття з учителем на цьому пристрої');
 body.replaceChildren(el('p',L('يسجّل المعلّم دورًا لكل طالب مشارك على هذا الجهاز. تُحسب أول إجابة مستقلة لكل دور. تبقى الأعداد هنا وتُستثنى تجارب التصفّح العادية.','Start one turn per participating learner on this shared device. Only the first independent answer counts. Counts stay here and exclude ordinary practice.','На спільному пристрої вчитель відкриває окрему спробу для кожного учня. Враховується перша самостійна відповідь. Дані залишаються тут, звичайні вправи не враховуються.')));
 if(group){
  const people=classPeople(group),checked=people.filter(p=>typeof p.correct==='boolean');
  const summary=el('p',L('ميّزوا المقدار والنسبة من أول محاولة','Distinguished amount and percentage on the first try','Розрізнили величину й відсоток із першої спроби')+' · ');
  function ratio(n){const value=el('bdi',n+' / '+people.length);value.dir='ltr';return value}
  summary.append(ratio(checked.filter(p=>p.correct).length),' · '+L('أجابوا عن الاختبار','Submitted the check','Пройшли перевірку')+' ',ratio(checked.length));
  summary.setAttribute('role','status');body.append(summary);
 }
 const act=(title,fn)=>{const b=el('button',title);b.type='button';b.onclick=()=>{
  try{fn();render()}catch{body.append(el('p',L('تعذّر حفظ الحصة على هذا الجهاز.','Could not save the class on this device.','Не вдалося зберегти заняття на цьому пристрої.')))}
 };body.append(b)};
 if(!group?.open){
  act(group?L('بدء حصة جديدة بعد حفظ النتائج','Start a new class after saving results','Почати нове заняття після збереження результатів'):L('بدء حصة صفّية','Start a class','Почати заняття'),()=>{
   localStorage.setItem(energyClassKey,JSON.stringify({id:crypto.randomUUID(),open:true}));
  });
 }else{
  act(turn?L('بدء دور الطالب التالي','Start next learner’s turn','Почати спробу наступного учня'):L('بدء دور طالب','Start a learner’s turn','Почати спробу учня'),()=>{
   const id=crypto.randomUUID();
   localStorage.setItem(energyClassKey+'/'+group.id+'/'+id,JSON.stringify({correct:null}));
   sessionStorage.setItem(energyTurnKey,JSON.stringify({group:group.id,id}));get('energyClass').open=false;
  });
  act(L('إنهاء الحصة','End class','Завершити заняття'),()=>{
   localStorage.setItem(energyClassKey,JSON.stringify({...group,open:false}));sessionStorage.removeItem(energyTurnKey);
  });
 }
 if(group){const download=el('button',L('تنزيل أعداد الحصة','Download class counts','Завантажити підсумок заняття'));
  download.onclick=()=>{const people=classPeople(group);downloadFile(JSON.stringify({scope:'supervised_shared_device',group:group.id,participants:people.length,submitted:people.filter(p=>p.correct!==null).length,first_try_both_correct:people.filter(p=>p.correct===true).length},null,2),'application/json','energy-class.json')};body.append(download)}
}
function energyNumber(value){
 const normalized=value.trim().replace('−','-').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٫,]/,'.');
 return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)?Number(normalized):NaN;
}
function explainAgent(container,agent){
 const button=el('button',agent+' · '+local('كيف اتُخذ القرار؟','How was this decided?','Як ухвалено рішення?'));
 button.type='button';button.onclick=()=>{
  const panel=get('agentJourney'),detail=panel.querySelector('[data-agent="'+agent+'"]');
  panel.open=true;detail.open=true;detail.querySelector('summary').focus();detail.scrollIntoView({block:'center'});
 };container.append(button);
}
function matchEnergyRecord(entry,schedule){
 const uuid=/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
 if(entry?.schema_version!=='3.0'||entry.message_type!=='agent_activity'||entry.source_module!=='energy'||
    entry.source_agent_id!=='energy.energy-analysis'||entry.target_module!=='platform'||entry.simulated!==true||
    !uuid.test(entry.message_id)||entry.message_id===schedule.message_id||entry.payload?.related_message_id!==schedule.message_id||
    entry.correlation_id!==schedule.correlation_id||entry.scenario_id!==schedule.scenario_id||entry.incident_id!==schedule.incident_id||
    !['active','processing','completed','error'].includes(entry.status)||!entry.payload.action?.trim?.()||!entry.payload.summary?.trim?.()||
    !(Date.parse(entry.timestamp)>=Date.parse(schedule.timestamp))||Date.parse(entry.timestamp)>Date.now()+300000)return null;
 return {related_message_id:schedule.message_id,correlation_id:entry.correlation_id,message_id:entry.message_id,status:entry.status,timestamp:entry.timestamp};
}
const energyLogFiles=new Map();
function renderEnergyProof(body,events,reply,viaHub){
 const L=local,ids=events.map(e=>e.message_id),key=ids.join('_'),proof=viaHub?energyProof.get(key):null;
 body.append(el('h3',L('سجلّ الاستلام بالاتجاهين','Receipt in each direction','Отримання в обох напрямках')));
 for(const [i,event] of events.entries()){
  const ack=proof?.incoming?.[i];
  body.append(el('p',['E2 → ED1',event.payload?.energy_kwh+' kWh',event.timestamp,
   ack?L('استلم التعليم وتحقّق','Received and validated by Education','Освіта отримала й перевірила')+' · '+ack.timestamp+' · '+ack.message_id:
   viaHub?L('قراءة وصلت عبر المركز','Reading delivered via Hub','Показання отримано через центр'):L('قراءة للتجربة على الجهاز','On-device exercise reading','Навчальне показання на пристрої')].join(' · ')));
 }
 const receipts=proof?.receipts||[];
 body.append(el('p',['ED1 → E2',reply?[reply.payload.facility_group,reply.payload.schedule_label,reply.payload.window_start,reply.payload.window_end,reply.timestamp].join(' · '):L('بانتظار إرسال الجدول','Awaiting schedule','Очікуємо на розклад'),
  receipts.length?'':L('بانتظار سجلّ من الطاقة','Awaiting Energy’s record','Очікуємо запис енергетичного сектору')].filter(Boolean).join(' · ')));
 for(const receipt of receipts)body.append(el('p',[L('سجلّ موثّق من الطاقة','Authenticated Energy record','Автентифікований запис енергетичного сектору'),receipt.status==='error'?L('خطأ في المعالجة','Processing error','Помилка обробки'):L('استلم قطاع الطاقة الجدول','Energy received the schedule','Енергетичний сектор отримав розклад'),receipt.status,receipt.timestamp,receipt.message_id,receipt.related_message_id].join(' · ')));
 if(reply){
  const label=el('label',L('مطابقة ملف سجلّ الطاقة مع هذا الجدول','Match an Energy log file to this schedule','Зіставити файл журналу енергетики з цим розкладом'));
  const upload=el('input','');upload.type='file';upload.accept='.json,application/json';
  const note=el('p','');note.setAttribute('role','status');
  const showFile=record=>[L('تطابقت معرّفات الملف المرفوع. هوية رافعه غير موثّقة.','Uploaded file identifiers match. Its author is unverified.','Ідентифікатори у файлі збігаються. Автора не підтверджено.'),record.status,record.timestamp,record.message_id].join(' · ');
  if(energyLogFiles.has(reply.message_id))note.textContent=showFile(energyLogFiles.get(reply.message_id));
  upload.onchange=async()=>{
   energyLogFiles.delete(reply.message_id);note.textContent='';
   const file=upload.files[0];if(!file)return;
   try{
    if(file.size>8192)throw Error();
    const record=matchEnergyRecord(JSON.parse(await file.text()),reply);
    if(upload.files[0]!==file)return;
    if(!record)throw Error();
    energyLogFiles.set(reply.message_id,record);note.textContent=showFile(record);
   }catch{note.textContent=L('تعذّرت مطابقة الملف. تحقّق من سجلّ E2 ومعرّفي الرسالة والتتبّع.','File mismatch. Check the E2 record, related message and correlation IDs.','Файл не збігається. Перевірте запис E2 й ідентифікатори повідомлення та обміну.')}
  };label.append(upload);body.append(label,note);
 }
 if(viaHub&&ids.length===2){
  const refresh=el('button',L('تحديث إقرارات الطرفين','Refresh both receipt logs','Оновити підтвердження обох сторін'));
  refresh.onclick=async()=>{refresh.disabled=true;try{
   const result=await hubPost('context',{ids});energyProof.set(key,result);
   if(result.event)confirmedSchedules.set(key,result.event);render();
  }catch(err){body.append(el('p',t(err.message==='hubOwner'?'hubOwner':'hubMissing')))}finally{refresh.disabled=false}};
  body.append(refresh);
 }
 return proof;
}
