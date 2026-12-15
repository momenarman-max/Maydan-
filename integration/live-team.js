import {teamSession} from './agent-team.js';
import {showTeam} from './agent-view.js';
import {eduFingerprint} from './contract-rules.js';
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
async function post(path,body){
 const res=await fetch('/api/education/hub/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!res.ok)throw Error(res.status===403?'سجّل دخول المعلّم أولًا.':'تعذّر إتمام الربط. راجع إعداد المركز وأعد المحاولة.');
 return res.json();
}
export function groups(items){
 const byKey=new Map(),result=[];
 for(const e of items){
  const p=e.payload,key=JSON.stringify([e.relationship_id,e.scenario_id,e.correlation_id,e.incident_id,p.zone_id,p.facility_group,p.material,p.source_ref,p.data_kind]);
  if(!byKey.has(key))byKey.set(key,[]);
  byKey.get(key).push(e);
 }
 for(const data of byKey.values()){
  data.sort((a,b)=>Date.parse(a.payload.window_start)-Date.parse(b.payload.window_start));
  if(['R15','R24','R19'].includes(data[0].relationship_id)&&data.length>1){
   for(let i=1;i<data.length;i++)result.push(data.slice(i-1,i+1));
  }else for(const e of data)result.push([e]);
 }
 return result;
}
export function liveTeam({cases,records,download,initial,onCase}){
 const local=location.protocol==='file:',selector=$('channel');
 const runs=Object.entries(records).map(([key,messages])=>({messages,title:cases[key].name+' · '+messages[0].relationship_id}));
 let connected=false,active;
 function choices(index){
  selector.replaceChildren(...runs.map((r,i)=>new Option(r.title,i)));selector.selectedIndex=index;
 }
 function describe(run){
  if(run!==active)return;
  const {report:r}=run,checks=$('checks');checks.replaceChildren();
  const where=r.environment==='local-rehearsal'?'مركز محلي وشركاء محاكون':r.environment==='configured-hub'?'المركز المهيّأ على الخادم':local?'سجلّ محاكاة محفوظ دون اتصال':'فحص محلي دون إرسال';
  $('origin').textContent=where+' · '+r.source;
  $('hubNote').textContent=run.error||run.note||'';
  $('repeatSync').hidden=!run.failed;
  $('checkReturn').hidden=!r.schedule;
  $('saveAudit').disabled=!!run.busy;
  if(r.audit?.length){
   for(const a of r.audit){
    const d=document.createElement('details');checks.append(d);
    line(d,statusText[a.status]+' · '+a.message_id.slice(0,8),'summary');
    line(d,a.message_id+'\nSHA-256 · '+a.hash,'code');
    if(a.activity)line(d,'ED1 · '+a.activity.message_id,'code');
    for(const e of a.errors)line(d,e.code+' · '+e.time,'code');
   }
  }else line(checks,local?'افتح النسخة المتصلة لمطابقة الاستلام مع المركز. يمكنك الآن اختبار قرارات الوكلاء محليًا.':'اختر المزامنة لمقارنة الرسائل ببيانات المركز. لا تُرسَل ملفات الاختبار إليه.');
  if(r.trace.length)line(checks,'التسليمات بين الوكلاء التي أقرّها المركز · '+r.trace.filter(e=>e.status==='sending').length+' من 8');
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
    run.note='توقّف الترحيل. يلزم تطابق كلّ قراءة وقبولها أولًا.';return;
   }
   while(run.queue.length){
    const step=run.queue[0],result=await post('step',{ids:run.ids,step});
    r.trace.push(...result.trace);
    run.queue.shift();
    const schedule=result.trace.find(e=>e.event_type==='education.facility.context');
    if(schedule){r.schedule=schedule;await context(run)}
   }
   run.note='تطابقت القراءات. أرسلنا أحداث المراحل المنجزة فقط.';
  }catch(err){run.error=err.message;run.failed=true}
  finally{run.busy=false;describe(run)}
 }
 function start(messages,source){
  const first=messages[0];
  onCase?.(Object.keys(records).find(k=>records[k][0].relationship_id===first?.relationship_id&&records[k][0].scenario_id===first?.scenario_id));
  const run=active={messages,queue:[],report:{source,environment:'offline',trace:[],receipts:[],external_approval:null}};
  const host=$('teamRun');
  try{
   const team=teamSession(messages),data=team.current().data;
   run.ids=data.ids;run.report.scenario=data.scenario;run.report.route=data.route;
   const step=name=>{
    if(name==='assess')run.report.complete=true;
    if(run.last===name)return;
    run.last=name;run.queue.push(name);send(run);
   };
   showTeam(host,team,step);step('design');
  }catch(e){
   run.report.blocked=errors[e.message]?e.message:'INVALID_MESSAGE';
   host.replaceChildren();line(host,'أوقف ED1 النشاط. '+errors[run.report.blocked]+' لم يتسلّم بقية الوكلاء أي بيانات.').className='bad';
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
 $('syncTeam').onclick=async()=>{
  const button=$('syncTeam');button.disabled=true;
  try{
   const result=await post('sync',{});
   const synced=groups(result.items).map(messages=>{
    const e=messages[0],key=Object.keys(records).find(k=>records[k][0].relationship_id===e.relationship_id&&records[k][0].scenario_id===e.scenario_id);
    return {messages,synced:true,title:(cases[key]?.name||e.relationship_id)+' · '+messages.map(m=>m.payload.dataset_id).join(' / ')};
   });
   if(!synced.length)throw Error('لا توجد قراءات سارية. راجع تاريخ رسائل القطاع.');
   const was=selected().messages[0];
   const index=synced.findIndex(r=>r.messages[0].relationship_id===was.relationship_id&&r.messages[0].scenario_id===was.scenario_id);
   connected=true;runs.splice(0,runs.length,...synced);choices(Math.max(0,index));launch();
  }catch(err){active.error=err.message;describe(active)}
  finally{button.disabled=false}
 };
 $('senderCopy').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  try{
   if(files.length>2||files.some(f=>f.size>65536))throw Error();
   const messages=(await Promise.all(files.map(async f=>JSON.parse(await f.text())))).flat();
   start(messages,'ملف مستورد للمطابقة');
  }catch{start([],'ملف تعذّرت قراءته')}
 };
 $('repeatSync').onclick=()=>send(active);
 $('checkReturn').onclick=async()=>{
  const run=active;
  try{await context(run);run.error=''}catch(e){run.error=e.message}
  describe(run);
 };
 $('saveAudit').onclick=()=>download(active.report,'education-'+(active.report.route||'blocked')+'-audit');
}
