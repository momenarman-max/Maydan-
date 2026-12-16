import log from './integration/evidence/mock-results.json' with {type:'json'};
import browser from './docs/demo-v105/results/agents.json' with {type:'json'};
import {cases,records} from './council-model.js';
import {enterStep} from './district/step.js';
import {liveTeam} from './integration/live-team.js';

const $=id=>document.getElementById(id),file=location.protocol==='file:';
const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function download(data,name){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
if(file)$('lookup').hidden=true;
if(!file&&location.hostname==='127.0.0.1')$('devTeacher').hidden=false;
const names=['البيانات','المنهاج','التصميم','الإرشاد','التقييم'];
const reasons={badSpan:'اختلاف المدّة',badUnit:'غياب القيمة بالوحدة المطلوبة',badTime:'فترة غير صالحة',badMaterial:'تغيّر المادة',badApproval:'نقص الموافقة',badSource:'غياب المصدر'};
let archiveKey;
function proof(agent=0){
 const key=archiveKey,events=records[key],e=events[0],ids=events.map(x=>x.message_id);
 const relation=e.relationship_id,link=log.links.find(l=>l.relationship_id===relation);
 const run=browser.cases.find(x=>x.route===relation&&x.scenario===e.scenario_id);
 const trace=log.trace.filter(t=>t.scenario_id===e.scenario_id&&t.correlation_id===e.correlation_id&&ids.includes(t.payload.related_message_id));
 const pairs=trace.filter(t=>t.status==='sending').map(send=>{
  const a=send.source_agent_id,b=send.payload.counterpart_agent_id;
  const receive=trace.find(t=>t.status==='processing'&&t.source_agent_id===b&&t.payload.counterpart_agent_id===a&&t.payload.action===send.payload.action&&t.payload.related_message_id===send.payload.related_message_id);
  return {a,b,send,receive};
 }).filter(x=>x.receive);
 const roster=log.agents,who=id=>roster.find(x=>x.agent_id===id)?.display_name.split(' ')[0]||'?';
 const focus=roster[agent].agent_id,active=pairs.filter(x=>x.a===focus||x.b===focus);
 const end=trace.some(t=>t.status==='completed'&&t.source_agent_id==='education.assessment');
 const valid=ids.every(id=>link.accepted.includes(id)&&trace.some(t=>t.payload.action==='validated_dataset'&&t.payload.related_message_id===id));
 const schedule=log.trace.find(t=>t.event_type==='education.facility.context'&&t.correlation_id===e.correlation_id&&t.scenario_id===e.scenario_id);
 const metrics=[[roster.length,'وكلاء مسجّلون'],[valid?ids.length:'—','قراءات مقبولة'],[pairs.length,'تسليمات داخلية متطابقة'],[run?.recovered?'تمّ':'معلّق','تصحيح حالة الرفض']];
 $('facts').innerHTML=metrics.map(([v,k])=>'<div><strong>'+v+'</strong>'+k+'</div>').join('');
 const target=(file?'education-offline.html':'education-v8.html')+'?sector='+e.source_module+'&scenario='+e.scenario_id+'&lang=ar&run=';
 $('council').href='council.html?case='+key;
 $('proofBody').innerHTML=`<div class="grid"><article>
 <small>المرحلة ${['R15','R24'].includes(relation)?'الأولى':'الثانية'}　 /　 <bdi>${e.scenario_id}</bdi></small>
 <h2>${cases[key].title}</h2><p>${cases[key].fact}</p>
 <p>اختر وكيلًا لتتبع من سلّمه العمل وما أنتجه.</p>
 <div class="nodes">${names.map((name,i)=>`<button data-agent="${i}" aria-pressed="${i===agent}"><b>ED${i+1}</b>${name}</button>`).join('')}</div>
 <div class="callout"><bdi>${focus}</bdi><div class="flow" dir="ltr">${active.map(x=>'<bdi>'+who(x.a)+' → '+who(x.b)+'</bdi>').join('')}</div>
 <small>من اختبار واجهة النشاط</small><p class="output">${escape(run?.agent_outputs['ED'+(agent+1)]||'لا سجلّ')}</p></div>
 <details><summary>طابق رسائل الإرسال والاستلام داخليًا</summary>
 ${active.map(x=>'<code>'+who(x.a)+' → '+who(x.b)+' · '+x.send.payload.action+'<br>'+x.send.message_id+'<br>'+x.receive.message_id+'</code>').join('<hr>')}
 <p>نطابق مرجع القراءة والمسار والمرحلة وهويتي الطرفين، ونحسب فقط الأزواج المتطابقة.</p></details></article>
 <article><small>نتيجة اختبار المتصفّح</small><h2>هل توقّف الدرس عند الخطأ؟</h2>
 <p class="bad">${reasons[run?.rejection]||'لم يُفحص'}</p><p>${run?.status==='passed'&&run.recovered?'توقّف، ثم اكتمل النشاط بعد التصحيح.':'يحتاج إلى اختبار.'}</p>
 <p>سجّلنا محاولة مستقلة خاطئة قبل التصحيح. التلميح متاح في التدريب ويُحجب في الاختبار المستقل.</p>
 <div class="tools"><a class="go" href="${target}reject">جرّب الرفض</a><a class="go" href="${target}valid">حلّ النشاط</a></div>
 <h3>من سجلّ المركز التجريبي</h3>
 <p>${end?'سجّل ED5 اكتمال التقييم.':'لا يوجد دليل على الإكمال.'} ${schedule?'استقبل المركز جدول التعليم الموجّه للطاقة في المرحلة الثانية. نحتاج سجلّ فريق الطاقة لتأكيد الاستلام المشترك.':''}</p>
 <details><summary>مرجع القراءة والاختبار السلبي</summary>
 <code>${e.source_agent_id} → ED1<br>${ids.join('<br>')}<br>correlation_id · ${e.correlation_id}</code>
 <p>أمثلة رفض منفصلة على مستوى العلاقة ${relation} في اختبار الخادم</p>${link.rejected.map(r=>'<code>'+r.code+' · '+r.message_id+'</code>').join('')}</details>
 <button id="export">نزّل أدلة الحالة</button></article></div>
 <p>ينفّذ الوكلاء قواعد للتحقّق والتصميم والإرشاد والتقييم. لمراجعة قرار دعم تعليمي على عيّنة منفصلة افتح <a href="#student">تقرير متابعة المعلّم</a>.</p>`;
 $('export').onclick=()=>download({environment:log.environment,partner:link.partner_status,events,trace,schedule,negativeTestsForRelationship:link.rejected,independentBrowserRun:run},relation+'-'+e.scenario_id);
}
const incomingCase=new URLSearchParams(location.search).get('case');
function showCase(key){
 $('proof').hidden=!key;
 if(!key)return;
 archiveKey=key;
 $('archiveName').textContent=cases[key].name+' · '+records[key][0].relationship_id;
 proof();
}
$('proofBody').onclick=e=>{const b=e.target.closest('[data-agent]');if(b){proof(+b.dataset.agent);document.querySelector('[data-agent][aria-pressed=true]').focus({preventScroll:true})}};
const {analyse,valid,shift}=practiceProgress;
const labels={science:'العلوم',math:'الرياضيات',arabic:'اللغة العربية',lab:'قارن طاقة جهازين مع تغيير زمن التشغيل',compare:'قارن نسبتين تختلف فيهما قيمة الأساس',write:'اكتب حجّة ودافع عنها بدليل عددي',individual:'تمرين فردي قصير مع تفسير الاختيار',unknown:'لا يوجد سجلّ نقل',none:'لا تزامن مسجّل',overlap:'تأخّر في يوم غياب واحد',pending:'لم يُتحقّق بعد',unrelated:'لم يثبت ارتباط',confirmed:'تحقّق المعلّم من التزامن فقط',sharp:'تراجع حادّ',down:'تراجع',steady:'ثبات',up:'تحسّن',missing:'بانتظار القياس التالي'};
const options=(keys,sel)=>keys.map(k=>'<option value="'+k+'" '+(k===sel?'selected':'')+'>'+labels[k]+'</option>').join('');
const row=(subject,day,grade,present,bus='unknown')=>({subject,date:'2026-11-'+day,grade,present,bus,check:'pending',action:null,due:null});
const seed={
 adam:[row('science','01',80,5),row('math','01',82,5),row('science','08',55,3,'overlap'),row('math','08',83,5)],
 lina:[row('science','01',30,4),row('science','08',30,4),row('math','01',73,5)]
};
let pupil='adam',subject='science',rows=structuredClone(seed.adam),remote=false,version=null,busy=false;
const delta=n=>n===null?'—':('<bdi dir="ltr">'+(n>0?'+':'')+n+'</bdi>');
function show(){
 const data=practiceProgress.subjects.map(k=>analyse(rows,k)).filter(Boolean);
 const a=analyse(rows,subject);
 $('access').textContent=remote?'حساب معلّم · سجل تدريبي محفوظ على الخادم. لا تستخدم بيانات حقيقية.':'عرض تدريبي محلي. تبديل الطالب أو إعادة التحميل يعيد المثال إلى بدايته. لا تُنقل إجابات الطلاب إلى هذا التقرير.';
 const title=remote?pupil:pupil==='adam'?'آدم':'لينا';
 document.querySelectorAll('[data-pupil]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pupil===pupil));
 const decision=a?.plan;
 const start=decision?.date;
 const name=labels[subject];
 const later=a?.prior;
 const measure=decision?shift(decision.due,7):a?shift(a.last.date,7):'2026-11-01';
 const at=a?.last;
 const verification=r=>r.bus==='overlap'?'يوميّة النقل التجريبية · أسبوع '+r.date+' · '+labels[r.bus]+' · '+labels[r.check]+'، وهذا لا يثبت سبب الغياب.':labels[r.bus];
 const skills={science:'القدرة والزمن والطاقة',math:'النسبة وأساس المقارنة',arabic:'الكتابة الإقناعية'};
 const activities=['حدّد موضع الخطأ قبل الشرح','نفّذ تمرينًا موجّهًا','غيّر الأرقام وأعد الحلّ','اشرح الاستدلال لزميل','قارن حلّين مختلفين','انقل المهارة إلى قطاع آخر','جرّب دون مساعدة','قارن القياس بوقت التدخّل'];
 $('record').innerHTML=`<h2>تقرير التقدّم · ${title}</h2>
 ${data.length?`<div class="wide"><table><thead><tr><th>المادة</th><th>البداية</th><th>الأحدث</th><th>الفرق</th><th>الحضور من ٥</th><th>مؤشر التراجع</th></tr></thead><tbody>
 ${data.map(d=>`<tr><th>${labels[d.last.subject]}</th><td>${d.first.grade}<br><small>${d.first.date}</small></td><td>${d.last.grade}<br><small>${d.last.date}</small></td><td>${delta(d.diff)}</td><td>من ${d.first.present} إلى ${d.last.present}</td><td>${labels[d.risk]}${d.low?' · مستوى منخفض':''}</td></tr>`).join('')}</tbody></table></div>`:'<p>سجل فارغ. اختر المادة ثم أضف أول قياس.</p>'}
 <nav class="noprint">${practiceProgress.subjects.map(k=>'<button data-sub="'+k+'" aria-pressed="'+(subject===k)+'">'+labels[k]+'</button>').join('')}</nav>
 <div class="grid"><article><h2>${name} · ${skills[subject]}</h2>
 ${a?`<p>العلامة الحالية ${at.grade} من ١٠٠. ${a.low?'المستوى منخفض حتى لو لم تتراجع العلامة.':''} ${labels[a.risk]}.</p>
 <p>${verification(at)}</p>
 ${decision?`<div class="callout"><b>قرار ${start}</b> · ${labels[decision.action]}<br>موعد المتابعة ${decision.due} · العلامة عند الاعتماد ${decision.grade}<p>${decision!==at?verification(decision):''}</p></div>`:'<p>لم يعتمد المعلّم إجراءً بعد.</p>'}
 ${later?`<p><b>من تدخّل ${later.date} إلى ${at.date}</b> تغيّرت العلامة بمقدار ${delta(a.since)} نقطة. الفرق عن البداية ${delta(a.diff)} نقطة. ${at.date<later.due?'هذا قياس مبكر.':''} لا تثبت المقارنة أن التدخّل سبّب التغيّر.</p>`:decision?'<p>بانتظار أول متابعة.</p>':''}
 <div class="noprint"><h3>مراجعة المعلّم</h3><small>اقتراح بقواعد بسيطة. تراجع ١٥ نقطة أو مستوى دون ٥٠ يستدعي تدريبًا فرديًا في المثال.</small>
 <form id="approve"><label>اختر الإجراء<select name="action">${options(practiceProgress.actions,at.action||a.recommended)}</select></label>
 <label>المتابعة<input required type="date" name="due" min="${shift(at.date,1)}" value="${at.due||shift(at.date,7)}"></label>
 ${at.bus==='overlap'?'<label>هل تطابق اليوم في السجلّين؟<select name="check">'+options(['pending','unrelated','confirmed'],at.check)+'</select></label>':''}
 <button class="main">اعتمد القرار</button></form></div>`:'<p>لا يوجد قياس لهذه المادة.</p>'}
 </article>
 <article class="noprint"><h2>قياس جديد · ${name}</h2><form id="add">
 <label>بداية الأسبوع<input type="date" required name="date" value="${at?(at.due||shift(at.date,7)):measure}" min="${at?shift(at.date,1):'2000-01-01'}"></label>
 <label>العلامة من ١٠٠<input type="number" name="grade" min="0" max="100" required></label>
 <label>أيام الحضور من ٥<input type="number" name="present" min="0" max="5" required></label>
 <label>سجلّ النقل الاصطناعي<select name="bus">${options(['unknown','none','overlap'],'unknown')}</select></label>
 <button class="main">احفظ القياس</button></form><small>لا يُستبدل الغياب أو القياس المفقود بصفر. لا يُستخدم متوسّط تأخير القطاع لتحديد حافلة طالب بعينه.</small>
 </article></div>
 ${decision?`<article><h3>خطة ثمانية أسابيع · ${name}</h3>الهدف التدريبي بلوغ ${Math.min(100,decision.grade+10)} من ١٠٠ مع تفسير مستقل. يقارن المعلّم النتيجة بوقت اعتماد القرار ويعدّل الخطة عند غياب التحسّن.
 <ol class="plan">${activities.map((s,i)=>'<li>'+shift(decision.due,i*7)+' · '+(i===1?labels[decision.action]:s)+'</li>').join('')}</ol></article>`:''}
 ${rows.some(r=>r.action)?'<h3>سجلّ قرارات المواد</h3>'+rows.filter(r=>r.action).map(r=>'<p>'+labels[r.subject]+' · '+r.date+' · '+labels[r.action]+' · متابعة '+r.due+'</p>').join(''):''}
 <div class="noprint tools"><button id="backup">نزّل نسخة تدريبية</button>${remote&&!rows.length?'<label>استرجاع في السجلّ الفارغ<input id="upload" type="file" accept=".json"></label>':''}</div>`;
 // Keep ISO dates legible in mixed-direction prose and on narrow screens.
 const walk=document.createTreeWalker($('record'),NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walk.nextNode())if(/\d{4}-\d{2}-\d{2}/.test(walk.currentNode.data))nodes.push(walk.currentNode);
 for(const node of nodes)node.replaceWith(...node.data.split(/(\d{4}-\d{2}-\d{2})/).map((s,i)=>{
  if(i%2===0)return s;
  const t=document.createElement('time');t.dateTime=s;t.dir='ltr';t.textContent=s;return t;
 }));
 if(a){
  const history=document.createElement('details');history.className='noprint';
  history.innerHTML='<summary>القياسات المؤرّخة · '+name+'</summary>'+a.list.map(r=>'<p><bdi>'+r.date+'</bdi> · '+r.grade+' من ١٠٠ · حضور '+r.present+' من ٥ · '+verification(r)+'</p>').join('');
  $('record').querySelector('article').append(history);
 }
 $('backup').disabled=rows.length===0;
 $('backup').onclick=()=>download({simulated:true,rows},'practice-'+pupil);
 if($('upload'))$('upload').onchange=async e=>{
  try{const f=e.target.files[0];if(!f||f.size>56000)throw Error();const data=JSON.parse(await f.text());if(!data.simulated||!valid(data.rows))throw Error();await update(data.rows,'restore')}
  catch{$('status').textContent='اختر نسخة تدريبية صالحة.'}
 };
 if($('approve'))$('approve').onsubmit=e=>{
  e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  update(rows.map(r=>r===at?{...r,...f}:r),'decide');
 };
 $('add').onsubmit=e=>{
  e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  update([...rows,{...f,subject,grade:+f.grade,present:+f.present,action:null,due:null,check:'pending'}],'append');
 };
}
async function update(next,mode,code=pupil){
 if(busy)return;
 if(next&&!valid(next)){$('status').textContent='تحقّق من التاريخ والعلامة والحضور. لا يجتمع غياب يوم مع حضور خمسة أيام.';return}
 busy=true;$('status').textContent='جارٍ التحقّق…';$('record').inert=true;$('profiles').inert=true;
 try{
  if(mode==='read'||remote){
   const res=await fetch('/api/training?code='+code,mode==='read'?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,rows:next,version})});
   if(!res.ok){
    $('status').textContent=res.status===403?'تحتاج إلى صلاحية معلّم لفتح السجلّ المشترك.':res.status===409?'تغيّر السجلّ على جهاز آخر. افتح الرمز مجددًا وراجع التعديل قبل الحفظ.':'تعذّر الحفظ. راجع القيم أو أعد المحاولة.';return;
   }
   const data=await res.json();rows=data.rows;version=data.version;remote=true;pupil=code;
   if(mode==='read'||mode==='restore')subject=rows[0]?.subject||'science';
  }else rows=next;
  show();$('status').textContent=mode==='read'?'تم فتح السجل.':remote?'حُفظ على الخادم.':'تحدّث المثال في هذه الصفحة فقط.';
 }catch{$('status').textContent='تعذّر الاتصال. احتفظنا بالقيم في النموذج. أعد المحاولة.'}
 finally{busy=false;$('record').inert=false;$('profiles').inert=false}
}
$('student').onclick=e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 if(b.dataset.pupil){pupil=b.dataset.pupil;rows=structuredClone(seed[pupil]);subject='science';remote=false;version=null}
 else if(b.dataset.sub)subject=b.dataset.sub;else return;
 const field=b.dataset.pupil?'pupil':'sub',value=b.dataset[field];
 $('status').textContent='';show();
 const selected=[...$('student').querySelectorAll('button')].find(btn=>btn.dataset[field]===value);
 selected?.focus({preventScroll:true});enterStep($('record'));
};
$('lookup').onsubmit=e=>{e.preventDefault();update(null,'read',$('code').value)};
$('print').onclick=()=>window.print();
function route(event){
 const report=location.hash==='#student';
 $('student').hidden=!report;$('live').hidden=report;
 if(event){
  const section=$(report?'student':'live');
  const heading=section.querySelector('h1');
  heading.tabIndex=-1;heading.focus({preventScroll:true});enterStep(section,report?1:-1);
 }
 document.title='مَيْدان | '+(report?'تقرير المعلّم':'الوكلاء وسجلّ التعاون');
 if(location.hash==='#proof'||!location.hash&&incomingCase)$('proof').open=true;
 if(location.hash==='#proof')$('proof').scrollIntoView({block:'start'});
 else window.scrollTo(0,0);
}
liveTeam({cases,records,download,initial:incomingCase,onCase:showCase});
show();route();window.addEventListener('hashchange',route);
