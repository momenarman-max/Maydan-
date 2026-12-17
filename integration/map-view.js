import {eduMapKey,eduMapReference,eduMapRegistry} from './contract-rules.js';
import {importClock,sharedExerciseTime} from './readings.js';

// Evidence for the teacher and the saved activity only. No calls to a GIS or a partner.
export function mapEvidence(events,mode='local',references=[]){
 const hold=state=>({state,mode,references:[]});
 if(!events?.length)return hold('blocked');
 if(['blocked','waiting','unconfirmed'].includes(mode))return hold(mode);
 if(!eduMapKey(events[0]))return hold('not_spatial');
 let rows;
 if(mode==='local'){
  const now=Date.now(),registry=eduMapRegistry();
  let clock;
  try{clock=importClock(events,now)}catch{clock='device'}
  if(clock!=='device')mode='exercise';
  rows=events.map(e=>eduMapReference(e,registry,clock==='reference'?sharedExerciseTime:clock==='water'?Date.parse(e.timestamp):now));
 }else{
  rows=events.map(e=>references.find(r=>r?.message_id===e.message_id&&r.relationship_id===e.relationship_id&&
   r.scenario_id===e.scenario_id&&r.correlation_id===e.correlation_id&&r.source_agent_id===e.source_agent_id&&r.timestamp===e.timestamp));
  if(rows.some(r=>!r))return hold('unconfirmed');
 }
 const field=eduMapKey(events[0]);
 if(rows.some(r=>r.state==='unregistered'))return hold('unregistered');
 if(rows.some((r,i)=>r[field]!==events[i].payload[field]||r[field]!==rows[0][field]||r.source_ref!==events[i].payload.source_ref))return hold('unconfirmed');
 if(rows.some(r=>r.state==='stale'))return hold('stale');
 if(rows.some(r=>r.state!=='matched'))return hold('unconfirmed');
 return {state:'matched',mode,references:rows};
}

export function showMapEvidence(anchor,report,lang='ar'){
 const L=(ar,en,uk)=>lang==='uk'?uk:lang==='en'?en:ar;
 const add=(host,tag,text)=>{
  const el=document.createElement(tag);el.textContent=text;
  if(tag==='bdi'||tag==='code')el.dir='ltr';
  host.append(el);return el;
 };
 let panel=document.getElementById('educationMap');
 if(!panel){
  panel=document.createElement('details');panel.id='educationMap';panel.className='connection';
  anchor.after(panel);
  if(location.hash==='#educationMap'){
   panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
  }
 }
 panel.dataset.state=report.state;panel.dataset.mode=report.mode;
 const content=document.createDocumentFragment();
 const title=add(content,'summary',L('خريطة المدينة','City map','Карта міста')+' · ');
 const messages={
  blocked:L('رسالة مرفوضة، لا ربط مكاني','Rejected message, no map link','Повідомлення відхилено, прив’язки немає'),
  waiting:L('بانتظار القراءة الثانية','Waiting for the second reading','Очікуємо друге показання'),
  unregistered:L('المعرّف غير موجود في السجلّ المتاح','ID missing from the available registry','Ідентифікатора немає в доступному реєстрі'),
  stale:L('انتهت صلاحية القراءة','Reading expired','Термін дії показання минув'),
  unconfirmed:L('بانتظار مطابقة السجلّ','Awaiting a registry check','Очікуємо перевірки реєстру'),
  not_spatial:L('ملخّص بلا موقع','Summary without a location','Підсумок без місця')
 };
 const first=report.references[0];
 if(!first){
  title.append(messages[report.state]);
  add(content,'p',report.state==='not_spatial'?
   L('لا يحتوي عقد R23 على منطقة أو مجموعة منشآت. يبقى الملخّص في سجلّ النشاط فقط.','R23 has no zone or facility group. The summary stays in the activity log.','R23 не містить зони чи групи об’єктів. Підсумок залишається в журналі дій.'):
   L('لا يُربط النشاط بموقع قبل اكتمال التحقّق.','The activity has no verified map reference yet.','Прив’язку до карти ще не підтверджено.'));
 }else{
  const field=first.zone_id?'zone_id':'facility_group';
  const zone=L('المنطقة','Zone','Зона'),group=L('مجموعة المنشآت','Facility group','Група об’єктів');
  title.append((first.zone_id?zone:group)+' ');add(title,'bdi',first[field]);
  const snapshot={
   exercise:L('تمرين محفوظ وفق ساعة المحاكاة','Saved exercise using the simulation clock','Збережена вправа за часом симуляції'),
   local:L('ملف محلي','Local file','Локальний файл'),
   'local-rehearsal':L('محاكاة المركز محليًا','Local Hub rehearsal','Локальна симуляція центру'),
   'configured-hub':L('قراءة من المركز عند آخر مطابقة','Hub reading at last check','Показання центру на час перевірки')
  }[report.mode];
  const registry=first.registry==='configured'?L('سجلّ الخادم','Server registry','Реєстр сервера'):L('سجلّ V3 التجريبي','V3 demo registry','Демонстраційний реєстр V3');
  add(content,'p',snapshot+' · '+L('مطابق عند الفحص','Matched when checked','Збіг на час перевірки')+' · '+registry);
  const list=add(content,'dl','');
  const row=(label,value)=>{add(list,'dt',label);return add(add(list,'dd',''),'bdi',value)};
  const time=(label,value)=>{
   const stamp=new Date(value).toISOString().slice(0,19).replace('T',' ')+' UTC';
   row(label,stamp).title=value;
  };
  row(L('مفتاح المطابقة','Lookup field','Поле пошуку'),field);
  row(L('المصدر','Source','Джерело'),first.source_agent_id+' · '+first.source_ref);
  time(L('وقت الفحص','Checked at','Час перевірки'),first.checked_at);
  for(const [i,r] of report.references.entries()){
   const number=report.references.length>1?' '+(i+1):'';
   time(L('وقت الرسالة','Message time','Час повідомлення')+number,r.timestamp);
   row('message_id'+number,r.message_id);
   if(r.education_activity_id)row(L('استلام ED1','ED1 receipt','Отримання ED1')+number,r.education_activity_id);
  }
  add(content,'small',L('يحدّد فريق GIS موقع المعرّف على الخريطة المركزية. تأكيد الظهور يتم في اختبار الربط.','GIS resolves this ID on the central map. Visibility needs a joint test.','GIS визначає місце за ідентифікатором. Показ на центральній карті потребує спільного тесту.'));
 }
 panel.replaceChildren(content);
 return panel;
}
