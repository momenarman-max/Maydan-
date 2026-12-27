import {teamSession} from './agent-team.js';
import {groups,importClock} from './readings.js';
import {showTeam} from './agent-view.js';
import {addHubCheck,hubText} from './hub-check.js';
import {eduFingerprint} from './contract-rules.js';
import {mapEvidence,showMapEvidence} from './map-view.js';
import {rejectionCopy} from './partner-rehearsal.js';
import rehearsal from '../docs/demo-v105/results/exchanges.json' with {type:'json'};

// Historical matches are never used to authorize a live step.
export function archivedMatch(messages){
 const rows=rehearsal.cases.flatMap(c=>[...c.positive.audit,...c.negative.audit]);
 return messages.map(({message_id,hash})=>{
  const saved=rows.find(r=>r.message_id===message_id);
  if(saved?.hash===hash)return saved;
  return {message_id,hash,status:saved?'conflict':'missing',errors:[]};
 });
}

const $=id=>document.getElementById(id);
const statusText={missing:'لا سجلّ مطابق',accepted:'قبل التعليم القراءة وأقرّ المركز نشاط الاستلام',rejected:'رفض التعليم الرسالة',pending:'ينتظر إقرار المركز',conflict:'المعرّف نفسه بمحتوى مختلف',mixed:'نتائج متعارضة تستلزم المراجعة'};
const errors={INVALID_MESSAGE:'الرسالة لا تطابق حقول العقد أو وقت القراءة.',INVALID_GROUP:'اختر رسالة واحدة أو زوجًا للمقارنة.',UNAUTHORIZED_DIRECTION:'تحقّق من هوية المرسِل واتجاه العلاقة.',MISSING_READING:'نحتاج قراءتين لإجراء المقارنة.',INVALID_COMPARISON:'تحقّق من وحدة القياس والفترة والمصدر ومعرّف التتبّع.',CONFLICT:'تكرّر معرّف الرسالة.',AMBIGUOUS_APPROVAL:'مرجع الموافقة يطابق المصدر. اطلب توضيحًا.',OUT_OF_RANGE:'قيمة خارج نطاق تمرين الحساب.'};
function line(parent,s,tag='p'){
 const node=document.createElement(tag);node.textContent=s;parent.append(node);return node;
}
const reasons={...errors,UNKNOWN_GIS_ID:'معرّف المنطقة أو مجموعة المنشآت غير موجود في سجلّ GIS.',STALE_DATA:'تاريخ القراءة خارج الفترة المسموحة. اطلب قراءة حديثة.',CONFLICT:'استُخدم المعرّف سابقًا لرسالة مختلفة.'};
function prepareSyncReport(){
 if($('syncStatus'))return;
 const report=document.createElement('div');
 report.id='syncReport';report.hidden=true;
 const status=line(report,'');
 status.id='syncStatus';status.setAttribute('role','status');
 const details=document.createElement('details');
 details.id='rejections';details.hidden=true;report.append(details);
 line(details,'راجع أسباب الرفض','summary');
 const list=document.createElement('ul');list.id='rejectedMessages';details.append(list);
 $('liveActions').after(report);
}
function showBatch(result){
 const list=$('rejectedMessages');
 list.replaceChildren();
 $('rejections').hidden=!result.rejected.length;
 for(const row of result.rejected){
  const li=document.createElement('li');
  list.append(li);
  const missing={source_ref:'ينقص مرجع المصدر',approval_ref:'ينقص مرجع الموافقة',window_start:'تنقص بداية الفترة',window_end:'تنقص نهاية الفترة'};
  const reason=row.field?(missing[row.field]||'ينقص حقل إلزامي')+' · '+row.field:reasons[row.code];
  line(li,(row.relationship_id?row.relationship_id+' · ':'')+(reason||'راجع عقد الرسالة.'),'span');
  line(li,row.message_id||'لا يوجد معرّف صالح','code');
 }
 const time=new Date(result.time).toLocaleTimeString('ar-PS',{hour:'2-digit',minute:'2-digit'});
 const summary='مزامنة '+time+' · قُبلت '+result.received+' جديدة · تكرّرت '+result.duplicates+' · رُفضت '+result.rejected.length;
 const expired=result.excluded?.filter(row=>row.code==='STALE_DATA').length||0;
 const unmapped=result.excluded?.filter(row=>row.code==='UNKNOWN_GIS_ID').length||0;
 const archived=(expired?' · قراءات منتهية '+expired:'')+(unmapped?' · خارج سجلّ GIS '+unmapped:'');
 $('syncStatus').textContent=summary+archived+(result.items.length?'':' · لا توجد قراءات سارية. اطلب بيانات حديثة ثم أعد المزامنة.');
}
function describeMap(run,connected){
 const r=run.report;
 const audited=r.audit&&['configured-hub','local-rehearsal'].includes(r.environment);
 const rejected=r.blocked||r.audit?.some(a=>a.status!=='accepted');
 const mode=rejected?'blocked':run.mapHold?'unconfirmed':audited?r.environment:connected?'unconfirmed':'local';
 r.map=mapEvidence(run.messages,mode,audited?r.audit.map(a=>a.map_reference):[]);
 showMapEvidence($('liveActions'),r.map,document.documentElement.lang);
}
function showHandoffs(parent,trace){
 const sends=trace.filter(e=>e.status==='sending');
 if(!sends.length)return;
 const details=document.createElement('details');
 details.id='handoffs';parent.append(details);
 line(details,'تتبّع التسليمات بين الوكلاء · '+sends.length+' من 8','summary');
 line(details,'معرّف التتبّع المشترك','small');
 line(details,sends[0].correlation_id,'code');
 const list=document.createElement('ol');
 details.append(list);
 const stages={design:'تصميم النشاط',guide:'التوجيه',assess:'التقييم'};
 for(const s of sends){
  const receiver=s.payload.counterpart_agent_id;
  const received=trace.find(e=>e.status==='processing'&&e.source_agent_id===receiver&&e.payload.counterpart_agent_id===s.source_agent_id&&e.payload.action===s.payload.action&&e.correlation_id===s.correlation_id);
  const li=document.createElement('li');list.append(li);
  li.dataset.received=String(!!received);
  line(li,stages[s.payload.action]+' · '+(received?'بدأ المستلم المعالجة':'بانتظار المعالجة'),'strong');
  line(li,s.source_agent_id+' → '+receiver,'code');
  line(li,'إرسال','small');line(li,s.message_id,'code');
  if(received){line(li,'استلام','small');line(li,received.message_id,'code')}
 }
}
async function post(path,body){
 const res=await fetch('/api/education/hub/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!res.ok){
  const code=(await res.json().catch(()=>null))?.error?.code;
  const recovery={SERVICE_UNAVAILABLE:'مركز الربط غير متاح. تحقّق من إعدادات الخادم والاتصال ثم أعد المزامنة.',STEP_OUT_OF_ORDER:'أكمل الخطوة السابقة ثم أعد المحاولة.',FORBIDDEN:'سجّل دخول المعلّم أولًا.',HUB_401:'راجع مفتاح المركز على الخادم.',HUB_403:'راجع صلاحيات قطاع التعليم في المركز.',SYNC_CONFLICT:'سبقتك مزامنة أخرى. أعد المزامنة لتحديث السجلّ.',RECEIVE_PENDING:'لم يصل إقرار الاستلام. أعد المزامنة أولًا.'};
  throw Error(recovery[code]||hubText(code)||reasons[code]||'تعذّر إتمام الربط. راجع اتصال المركز ثم أعد المحاولة.');
 }
 return res.json();
}
export {groups};
export function liveTeam({cases,records,download,initial,onCase}){
 const local=location.protocol==='file:',selector=$('channel');
 const runs=Object.entries(records).map(([key,messages])=>({messages,title:cases[key].name+' · '+messages[0].relationship_id}));
 let connected=false,active;
 window.addEventListener('city-language-change',()=>{
  if(active?.report.map)showMapEvidence($('liveActions'),active.report.map,document.documentElement.lang);
 });
 function choices(index){
  selector.replaceChildren(...runs.map((r,i)=>new Option(r.title,i)));selector.selectedIndex=index;
 }
 function describe(run){
  if(run!==active)return;
  const {report:r}=run,checks=$('checks');checks.replaceChildren();
  const where=r.environment==='local-rehearsal'?'مركز محلي وشركاء محاكون':r.environment==='configured-hub'?'المركز المهيّأ على الخادم':local?'سجلّ محاكاة محفوظ دون اتصال':'فحص محلي دون إرسال';
  $('origin').textContent=where+' · '+r.source;
  describeMap(run,connected);
  $('hubNote').classList.toggle('bad',!!run.error||!!r.blocked||!!r.audit?.some(a=>a.status!=='accepted'));
  $('checks').setAttribute('aria-busy',String(!!run.busy));
  $('hubNote').textContent=run.error||run.note||'';
  $('repeatSync').hidden=!run.failed;
  $('checkReturn').hidden=!r.schedule;
  $('saveAudit').disabled=!!run.busy;
  if(r.audit?.length){
   for(const a of r.audit){
    const d=document.createElement('details');checks.append(d);
    d.dataset.outcome=a.status;
    line(d,statusText[a.status]+' · '+a.message_id.slice(0,8),'summary');
    line(d,a.message_id+'\nSHA-256 · '+a.hash,'code');
    if(a.activity){
     const source=run.messages.find(m=>m?.message_id===a.message_id);
     if(source)line(d,source.source_agent_id+' → '+a.activity.source_agent_id,'code');
     line(d,'ED1 · '+a.activity.message_id,'code');
    }
    for(const e of a.errors)line(d,e.code+' · '+e.time,'code');
   }
  }else line(checks,local?'افتح النسخة المتصلة لمطابقة الاستلام مع المركز. يمكنك الآن اختبار قرارات الوكلاء محليًا.':'اختر المزامنة لمقارنة الرسائل ببيانات المركز. لا تُرسَل ملفات الاختبار إليه.');
  showHandoffs(checks,r.trace);
  if(r.schedule){
   const latest=r.receipts.at(-1);
   line(checks,'أقرّ المركز جدول الحصص. '+(!latest?'بانتظار ردّ الطاقة.':latest.status==='error'?'أفاد مستقبِل الطاقة بخطأ.':latest.status==='completed'?'أكد مستقبِل الطاقة إتمام المعالجة.':'بدأ مستقبِل الطاقة المعالجة.')+(r.environment==='local-rehearsal'?' هذا ردّ محاكاة فقط.':''));
   line(checks,'R15 · '+r.schedule.message_id+(latest?' → '+latest.message_id:''),'code');
  }
 }
 async function context(run){
  const proof=await post('context',{ids:run.ids});
  if(proof.event?.message_id!==run.report.schedule.message_id)throw Error('تعذّرت مطابقة مرجع الجدول.');
  run.report.receipts=proof.receipts;
 }
 async function send(run){
  if(run.busy||(!connected&&!local)||(local&&run.report.audit))return;
  run.busy=true;run.failed=false;run.error='';run.note='جارٍ التحقق من السجلّ…';describe(run);
  const r=run.report;
  try{
   if(!r.audit){
    const messages=await Promise.all(run.messages.map(async e=>({message_id:e?.message_id,hash:await eduFingerprint(e)})));
    if(local){
     r.environment='archived-local-rehearsal';r.audit=archivedMatch(messages);
     run.note='مقارنة مع إيصالات بروفة محليّة محفوظة. لم نرسل شيئًا إلى المركز.';
     return;
    }
    const result=await post('audit',{messages});
    r.environment=result.environment;r.audit=result.results;
   }
   if(!run.ids||r.audit.some(e=>e.status!=='accepted')){
    if(run===active&&run.ids){
     const host=$('teamRun');
     host.replaceChildren();
     line(host,'أوقف ED1 النشاط. لم تطابق كل القراءات سجلّ الاستلام.').className='bad';
    }
    run.note='توقّف الترحيل. يلزم تطابق كلّ قراءة وقبولها أولًا.';return;
   }
   if(run===active&&run.begin){run.begin();run.begin=null}
   while(run.queue.length){
    const step=run.queue[0],result=await post('step',{ids:run.ids,step});
    r.trace.push(...result.trace);
    run.queue.shift();
    const schedule=result.trace.find(e=>e.event_type==='education.facility.context');
    if(schedule){r.schedule=schedule;await context(run)}
   }
   run.note='تطابقت القراءات. أرسلنا أحداث المراحل المنجزة فقط.';
   run.mapHold=false;
  }catch(err){run.error=err.message;run.failed=true;run.mapHold=true}
  finally{run.busy=false;describe(run)}
 }
 function start(messages,source,imported=false){
  const first=messages[0];
  onCase?.(Object.keys(records).find(k=>records[k][0].relationship_id===first?.relationship_id&&records[k][0].scenario_id===first?.scenario_id));
  const run=active={messages,queue:[],report:{source,environment:'offline',trace:[],receipts:[],external_approval:null}};
  const host=$('teamRun');
  try{
   const team=teamSession(messages),data=team.current().data;
   if(imported&&!connected)importClock(messages);
   run.ids=data.ids;run.report.scenario=data.scenario;run.report.route=data.route;
   const step=name=>{
    if(name==='assess')run.report.complete=true;
    if(run.last===name)return;
    run.last=name;run.queue.push(name);send(run);
   };
   // Compare the sender copy with the acknowledged input before exposing a task.
   if(connected&&imported){
    host.replaceChildren();line(host,'يتحقّق ED1 من سجلّ استلام القراءات…');
    run.begin=()=>showTeam(host,team,step);
   }else showTeam(host,team,step);
   step('design');
  }catch(e){
   run.report.blocked=e.message==='staleFile'?'STALE_DATA':errors[e.message]?e.message:'INVALID_MESSAGE';
   host.replaceChildren();line(host,'أوقف ED1 النشاط. '+reasons[run.report.blocked]+' لم يتسلّم بقية الوكلاء أي بيانات.').className='bad';
   if(messages.length&&messages.length<=2&&messages.every(m=>typeof m?.message_id==='string'&&/^[0-9a-f-]{36}$/i.test(m.message_id)))send(run);
  }
  describe(run);
 }
 function selected(){return runs[selector.selectedIndex]}
 function launch(){const r=selected();start(r.messages,r.synced?'قراءات المركز':'رسائل تدريبية')}
 choices(Math.max(0,Object.keys(records).indexOf(initial)));launch();
 selector.onchange=launch;$('newTeam').onclick=launch;
 $('badTeam').onclick=()=>start([rejectionCopy(selected().messages[0])],'اختبار الرفض');
 $('syncTeam').hidden=local;
 if(!local){prepareSyncReport();addHubCheck($('syncTeam'),$('liveActions'))}
 $('syncTeam').onclick=async()=>{
  const button=$('syncTeam');button.disabled=true;connected=false;
  button.setAttribute('aria-busy','true');
  $('syncReport').hidden=false;
  $('rejections').hidden=true;$('rejections').open=false;
  $('syncStatus').classList.remove('bad');
  $('syncStatus').textContent='جارٍ مطابقة الرسائل مع سجلّ المركز…';
  try{
   const result=await post('sync',{});
   const synced=groups(result.items).map(messages=>{
    const e=messages[0],key=Object.keys(records).find(k=>records[k][0].relationship_id===e.relationship_id&&records[k][0].scenario_id===e.scenario_id);
    return {messages,synced:true,title:(cases[key]?.name||e.relationship_id)+' · '+messages.map(m=>m.payload.dataset_id).join(' / ')};
   });
   showBatch(result);
   if(!synced.length){
    active.mapHold=true;
    active.error='توقّف التسليم لحين وصول قراءة سارية.';describe(active);
    return;
   }
   const was=selected().messages[0];
   const index=synced.findIndex(r=>r.messages[0].relationship_id===was.relationship_id&&r.messages[0].scenario_id===was.scenario_id);
   connected=true;runs.splice(0,runs.length,...synced);choices(Math.max(0,index));launch();
  }catch(err){
   $('syncStatus').classList.add('bad');
   $('syncStatus').textContent=err instanceof TypeError?'انقطع الاتصال. تحقّق من الشبكة ثم أعد المزامنة.':err.message;
   active.mapHold=true;
   active.error='توقّف التسليم. السجلّ المعروض من الجولة السابقة.';describe(active);
  }finally{button.disabled=false;button.removeAttribute('aria-busy')}
 };
 $('senderCopy').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  try{
   if(files.length>2||files.some(f=>f.size>65536))throw Error();
   const messages=(await Promise.all(files.map(async f=>JSON.parse(await f.text())))).flat();
   start(messages,'ملف مستورد للمطابقة',true);
  }catch{start([],'ملف تعذّرت قراءته')}
 };
 $('repeatSync').onclick=()=>send(active);
 $('checkReturn').onclick=async({currentTarget:button})=>{
  button.disabled=true;button.setAttribute('aria-busy','true');
  const run=active;
  try{await context(run);run.error=''}catch(e){run.error=e.message}
  finally{button.disabled=false;button.removeAttribute('aria-busy')}
  describe(run);
 };
 $('saveAudit').onclick=()=>download(active.report,'education-'+(active.report.route||'blocked')+'-audit');
}
