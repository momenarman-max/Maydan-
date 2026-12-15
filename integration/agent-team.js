import contracts from './contracts.json' with {type:'json'};
import {eduEnvelope,eduComparison} from './contract-rules.js';

const fields={R15:['energy_kwh','ك.و.س'],R24:['weight_kg','كغ'],R19:['volume_m3','م³'],R04:['mean_delay_s','ثانية'],R10:['available_beds','سرير'],R25:['harvest_kg','كغ'],R23:['approval_ref','موافقة']};
const goals={percent:'نسبة التغيّر إلى البداية',delta:'الفرق الموقّع عند بداية صفرية',R19:'تحويل المتر المكعب إلى لتر',R04:'تحويل الثواني إلى دقائق',R10:'السعة المتبقية بعد الحجز',R25:'تحويل التوقّع إلى غرامات',R23:'التمييز بين المصدر وإذن الاستخدام'};
const round=n=>Number(n.toFixed(2));
export function intake(messages){
 if(!Array.isArray(messages)||!messages.length||messages.length>2)throw Error('INVALID_GROUP');
 for(const e of messages)eduEnvelope(e,contracts.$defs);
 const events=[...messages].sort((a,b)=>Date.parse(a.payload.window_start)-Date.parse(b.payload.window_start));
 if(new Set(events.map(e=>e.message_id)).size!==events.length)throw Error('CONFLICT');
 eduComparison(events);
 const e=events[0],route=e.relationship_id,[field,unit]=fields[route];
 const values=events.map(e=>e.payload[field]);
 if(route==='R23'&&e.payload.approval_ref===e.payload.source_ref)throw Error('AMBIGUOUS_APPROVAL');
 if(values.some(x=>typeof x==='number'&&x>Number.MAX_SAFE_INTEGER/10000))throw Error('OUT_OF_RANGE');
 const skill=values.length===2?(values[0]===0?'delta':'percent'):route;
 return {events,values,skill,unit,route,kind:e.payload.data_kind,scenario:e.scenario_id,ids:events.map(x=>x.message_id)};
}

// ED2 sets the next objective from ED5's evidence. A coached success alone cannot finish a lesson.
export function plan(data,history){
 const last=history.at(-1),support=last&&!last.correct;
 const complete=last?.mastery>=.9&&history.slice(-2).filter(r=>r.correct&&!r.coached).length===2;
 const mode=complete?'complete':support?'coach':history.length?'transfer':'probe';
 const variant=support?last.variant:history.length;
 return {mode,skill:data.skill,goal:goals[data.skill],variant,turn:history.length,prior:last?.mastery??.4};
}

// ED3 builds a new instance. Transfer cases use synthetic numbers, never new readings.
export function design(data,plan){
 const {skill,mode}=plan;
 if(mode==='complete')return null;
 const [a,b]=data.values,n=plan.variant;
 const question=(text,answer,hint,errors=[],choices)=>({text,answer:typeof answer==='number'?round(answer):answer,hint,errors,choices});
 if(skill==='percent'||skill==='delta'){
  const from=n&&skill==='percent'?40+20*n+(n>=3?20:0):a;
  const to=n?(skill==='percent'?round(from*[1.15,.75,1.4,.9][n%4]):10+7*n):b;
  if(!Number.isFinite((to-from)*100/(from||1)))throw Error('OUT_OF_RANGE');
  const diff=to-from;
  if(skill==='delta')return question('بدأت القراءة من صفر ووصلت إلى '+to+' '+data.unit+'. ما الفرق بوحدة القراءة؟',diff,'اطرح البداية من النهاية. القسمة على بداية صفرية غير معرّفة.');
  return question('من '+from+' إلى '+to+' '+data.unit+'، ما نسبة التغيّر بالمئة مع مراعاة الإشارة؟',100*diff/from,
   'اطرح البداية من النهاية، واقسم الفرق على البداية ثم اضرب في مئة.',
   [[round(diff),'حسبت مقدار التغيّر بوحدة القراءة. حوّله إلى نسبة من قيمة البداية.'],
    [to?round(100*diff/to):null,'استخدمت النهاية مقامًا. حدّد القراءة التي بدأنا منها.'],
    [round(-100*diff/from),'راجع إشارة الفرق. الانخفاض يأخذ إشارة سالبة.'],
    [round(100*to/from),'هذه نسبة النهاية إلى البداية. نريد نسبة الفرق فقط.']]);
 }
 if(skill==='R23'){
  const allowed=n%2===0;
  const source=n?'SRC-'+n:data.events[0].payload.source_ref;
  const approval=n?'APR-'+n:a;
  return question('المصدر '+source+'، '+(allowed?'إذن العرض '+approval:'الإذن غير مرفق')+'. ماذا تسجّل قبل العرض؟',allowed?'permit':'hold',
   'مرجع المصدر يصف أصل المعلومة. الإذن وحده يسمح بعرضها.',[['source','حدّدت أصل الرسالة، افحص خانة الموافقة.']],
   [['source',source],...(allowed?[['permit',approval]]:[]),['hold','أوقف العرض']]);
 }
 const v=n?Math.max(1,Math.ceil(a))+n*(skill==='R04'?30:skill==='R10'?3:1):a;
 if(skill==='R10'){
  const used=Math.min(v,n+1);
  return question('في محاكاة الصف '+v+' أسرّة متاحة. حُجز منها '+used+'. كم بقي؟',v-used,'ابدأ بالسعة المتاحة واطرح المحجوز فقط.',[[v+used,'الحجز يقلّل المتاح. راجع اتجاه العملية.']]);
 }
 const [factor,unit,hint]=skill==='R04'?[1/60,'دقيقة','كل دقيقة ستّون ثانية. اقسم عدد الثواني على ستّين.']:
  skill==='R19'?[1000,'لتر','كل متر مكعّب يساوي ألف لتر.']:[1000,'غرام','كل كيلوغرام يساوي ألف غرام. يبقى الحصاد متوقّعًا.'];
 return question((data.kind==='forecast'?'توقّع ':'قراءة ')+v+' '+data.unit+'. كم '+unit+' تساوي؟',v*factor,hint,
  [[v,'نقلت العدد نفسه. انتبه إلى اختلاف الوحدة.'],[round(v/factor),'حوّلت بالاتجاه العكسي. '+hint]]);
}

export function parseResponse(task,raw){
 if(task.choices){if(!task.choices.some(([id])=>id===raw))throw Error('INVALID_ANSWER');return raw}
 const s=String(raw).trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[٫,]/,'.').replace('−','-');
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)||!Number.isFinite(Number(s)))throw Error('INVALID_ANSWER');
 return Number(s);
}
// ED4 identifies likely misconceptions. Only the next coached round displays its hint.
export function guide(task,value,attempts){
 const reason=task.errors.find(([n])=>n===value)?.[1];
 return {specific:!!reason,advice:reason&&attempts===0?reason:task.hint};
}
// ED5 uses a binary Bayesian knowledge tracing model. Coached answers carry less evidence.
// These are demonstration priors and likelihoods, not population measurements.
export function assess(task,plan,value){
 const correct=value===task.answer,coached=plan.mode==='coach';
 const guess=coached?.65:task.choices?1/task.choices.length:.2;
 const likelihood=correct?.9:.1,alternative=correct?guess:1-guess;
 const posterior=plan.prior*likelihood/(plan.prior*likelihood+(1-plan.prior)*alternative);
 return {correct,coached,mastery:posterior+.12*(1-posterior)};
}
export function teamSession(messages){
 const data=intake(messages),history=[];
 function current(){
  const next=plan(data,history);
  return {data,next,task:design(data,next),advice:next.mode==='coach'?history.at(-1).feedback.advice:'',history:history.slice()};
 }
 function answer(raw){
  const {task,next}=current();
  if(!task)throw Error('COMPLETE');
  const value=parseResponse(task,raw);
  const feedback=guide(task,value,history.at(-1)?.correct===false?1:0);
  const result=assess(task,next,value);
  history.push({...result,mode:next.mode,variant:next.variant,feedback:result.correct?null:feedback,question:task.text});
  return current();
 }
 return {current,answer};
}
