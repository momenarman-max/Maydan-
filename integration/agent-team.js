import contracts from './contracts.json' with {type:'json'};
import {eduEnvelope,eduComparison} from './contract-rules.js';

const fields={R15:['energy_kwh','ك.و.س'],R24:['weight_kg','كغ'],R19:['volume_m3','م³'],R04:['mean_delay_s','ثانية'],R10:['available_beds','سرير'],R25:['harvest_kg','كغ'],R23:['approval_ref','موافقة']};
// The lesson, evidence and answer keys are shared. Only presentation changes with language.
export const translator=lang=>(ar,en,uk)=>lang==='uk'?uk:lang==='en'?en:ar;
function translateData(data,lang){
 const units={R15:['kWh','кВт·год'],R24:['kg','кг'],R19:['m³','м³'],R04:['s','с'],R10:['beds','ліжок'],R25:['kg','кг'],R23:['approval','дозвіл']};
 return {...data,unit:translator(lang)(data.unit,...units[data.route])};
}
function goal(skill,L){
 return {
  percent:L('نسبة التغيّر إلى البداية','Percentage change from the initial value','Відсоткова зміна від початкового значення'),
  delta:L('الفرق الموقّع عند بداية صفرية','Change from a zero baseline','Зміна від нульового значення'),
  R19:L('تحويل المتر المكعب إلى لتر','Cubic metres to litres','З кубічних метрів у літри'),
  R04:L('تحويل الثواني إلى دقائق','Seconds to minutes','Із секунд у хвилини'),
  R10:L('السعة المتبقية بعد الحجز','Capacity after a reservation','Вільні місця після бронювання'),
  R25:L('تحويل التوقّع إلى غرامات','Forecast in grams','Прогноз у грамах'),
  R23:L('التمييز بين المصدر وإذن الاستخدام','Source and permission to use it','Джерело та дозвіл на використання')
 }[skill];
}
const round=n=>Number(n.toFixed(2));
export function intake(messages){
 if(!Array.isArray(messages)||!messages.length||messages.length>2)throw Error('INVALID_GROUP');
 for(const e of messages)eduEnvelope(e,contracts.$defs);
 const events=[...messages].sort((a,b)=>Date.parse(a.payload.window_start)-Date.parse(b.payload.window_start));
 if(new Set(events.map(e=>e.message_id)).size!==events.length)throw Error('CONFLICT');
 eduComparison(events);
 const e=events[0],route=e.relationship_id,[field,unit]=fields[route];
 const values=events.map(e=>e.payload[field]);
 const skill=values.length===2?(values[0]===0?'delta':'percent'):route;
 return {events,values,skill,unit,route,kind:e.payload.data_kind,scenario:e.scenario_id,ids:events.map(x=>x.message_id)};
}

// ED2 sets the next objective from ED5's evidence. A coached success alone cannot finish a lesson.
export function plan(data,history,lang='ar'){
 const last=history.at(-1),support=last&&!last.correct;
 const complete=last?.mastery>=.9&&history.slice(-2).filter(r=>r.correct&&!r.coached).length===2;
 const mode=complete?'complete':support?'coach':history.length?'transfer':'probe';
 const variant=support?last.variant:history.length;
 return {mode,skill:data.skill,goal:goal(data.skill,translator(lang)),variant,turn:history.length,prior:last?.mastery??.4};
}

// ED3 builds a new instance. Transfer cases use synthetic numbers, never new readings.
export function design(data,plan,lang='ar'){
 const L=translator(lang);
 const {skill,mode}=plan;
 if(mode==='complete')return null;
 const [a,b]=data.values,n=plan.variant;
 const question=(text,answer,hint,errors=[],choices)=>({text,answer:typeof answer==='number'?round(answer):answer,hint,errors,choices});
 if(skill==='percent'||skill==='delta'){
  const from=n&&skill==='percent'?40+20*n+(n>=3?20:0):a;
  const to=n?(skill==='percent'?round(from*[1.15,.75,1.4,.9][n%4]):10+7*n):b;
  if(!Number.isFinite((to-from)*100/(from||1)))throw Error('OUT_OF_RANGE');
  const diff=to-from;
  const span=(lang==='ar'?'من '+from+' إلى '+to:from+' → '+to)+' '+data.unit;
  if(skill==='delta')return question(span+L(' · ما الفرق بوحدة القراءة؟',' · What is the change in the original unit?',' · Яка зміна в початкових одиницях?'),diff,
   L('اطرح البداية من النهاية. القسمة على بداية صفرية غير معرّفة.','Subtract the start from the end. You cannot divide by zero.','Відніміть початкове значення від кінцевого. Ділити на нуль не можна.'));
  return question(span+L(' · ما نسبة التغيّر بالمئة مع مراعاة الإشارة؟',' · What is the signed percentage change?',' · Яка відсоткова зміна з урахуванням знака?'),100*diff/from,
   L('اطرح البداية من النهاية، واقسم الفرق على البداية ثم اضرب في مئة.','Subtract the start from the end. Divide by the start and multiply by 100.','Відніміть початкове значення від кінцевого. Поділіть різницю на початкове значення та помножте на 100.'),
   [[round(diff),L('حسبت مقدار التغيّر بوحدة القراءة. حوّله إلى نسبة من قيمة البداية.','You found the difference. Express it as a percentage of the starting value.','Ви знайшли різницю. Виразіть її у відсотках від початкового значення.')],
    [to?round(100*diff/to):null,L('استخدمت النهاية مقامًا. حدّد القراءة التي بدأنا منها.','You used the end as the denominator. Which reading came first?','Ви використали кінцеве значення як знаменник. Яке показання було першим?')],
    [round(-100*diff/from),L('راجع إشارة الفرق. الانخفاض يأخذ إشارة سالبة.','Check the sign. A decrease is negative.','Перевірте знак. Зменшення має від’ємний знак.')],
    [round(100*to/from),L('هذه نسبة النهاية إلى البداية. نريد نسبة الفرق فقط.','That is the final value as a percentage of the start. Use the difference instead.','Це відношення кінцевого значення до початкового. Знайдіть відсоток зміни.')]]);
 }
 if(skill==='R23'){
  const allowed=n%2===0;
  const source=n?'SRC-'+n:data.events[0].payload.source_ref;
  const approval=n?'APR-'+n:a;
  const permission=allowed?L('إذن العرض ','Approval ','Дозвіл ')+approval:L('الإذن غير مرفق','Approval missing','Дозвіл відсутній');
  return question(L('المصدر ','Source ','Джерело ')+source+' · '+permission+L('. ماذا تسجّل قبل العرض؟','. What do you record before sharing?','. Що слід зафіксувати перед показом?'),allowed?'permit':'hold',
   L('مرجع المصدر يصف أصل المعلومة. الإذن وحده يسمح بعرضها.','The source identifies where the data came from. Sharing requires approval.','Джерело вказує на походження даних. Для показу потрібен дозвіл.'),
   [['source',L('حدّدت أصل الرسالة، افحص خانة الموافقة.','You picked the source. Check the approval field.','Ви вибрали джерело. Перевірте поле дозволу.')]],
   [['source',source],...(allowed?[['permit',approval]]:[]),['hold',L('أوقف العرض','Do not share','Зупинити показ')]]);
 }
 const v=n?Math.max(1,Math.ceil(a))+n*(skill==='R04'?30:skill==='R10'?3:1):a;
 if(skill==='R10'){
  const used=Math.min(v,n+1);
  return question(L('في محاكاة الصف '+v+' أسرّة متاحة. حُجز منها '+used+'. كم بقي؟','In this simulation, '+v+' beds are available. You reserve '+used+'. How many remain?','У симуляції вільно ліжок — '+v+'. Заброньовано — '+used+'. Скільки залишилось?'),v-used,
   L('ابدأ بالسعة المتاحة واطرح المحجوز فقط.','Subtract the reservations from the available beds.','Від кількості вільних ліжок відніміть заброньовані.'),
   [[v+used,L('الحجز يقلّل المتاح. راجع اتجاه العملية.','A reservation reduces availability. Check the operation.','Бронювання зменшує кількість вільних місць. Перевірте дію.')]]);
 }
 const [factor,unit,hint]=skill==='R04'?[1/60,L('دقيقة','minutes','хвилин'),L('كل دقيقة ستّون ثانية. اقسم عدد الثواني على ستّين.','One minute is 60 seconds. Divide by 60.','У хвилині 60 секунд. Поділіть на 60.')]:
  skill==='R19'?[1000,L('لتر','litres','літрів'),L('كل متر مكعّب يساوي ألف لتر.','One cubic metre is 1,000 litres.','Один кубічний метр дорівнює 1000 літрів.')]:
  [1000,L('غرام','grams','грамів'),L('كل كيلوغرام يساوي ألف غرام. يبقى الحصاد متوقّعًا.','One kilogram is 1,000 grams. The harvest is still a forecast.','Один кілограм дорівнює 1000 грамів. Урожай залишається прогнозом.')];
 const reading=(data.kind==='forecast'?L('توقّع ','Forecast ','Прогноз '):L('قراءة ','Reading ','Показання '))+v+' '+data.unit;
 return question(reading+L('. كم '+unit+' تساوي؟','. How many '+unit+' is that?','. Скільки це '+unit+'?'),v*factor,hint,
  [[v,L('نقلت العدد نفسه. انتبه إلى اختلاف الوحدة.','You copied the number. Check the units.','Ви повторили число. Перевірте одиниці.')],[round(v/factor),L('حوّلت بالاتجاه العكسي. ','You converted in the opposite direction. ','Перетворення виконано у зворотному напрямку. ')+hint]]);
}

export function parseResponse(task,raw){
 if(task.choices){if(!task.choices.some(([id])=>id===raw))throw Error('INVALID_ANSWER');return raw}
 const s=String(raw).trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[٫,]/,'.').replace('−','-');
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)||!Number.isFinite(Number(s)))throw Error('INVALID_ANSWER');
 return Number(s);
}
// ED4 identifies likely misconceptions. Only the next coached round displays its hint.
export function guide(task,value,attempts){
 const index=task.errors.findIndex(([n])=>n===value);
 return {specific:index>=0,reason:attempts===0?index:-1,advice:index>=0&&attempts===0?task.errors[index][1]:task.hint};
}
// ED5 uses a binary Bayesian knowledge tracing model. Coached answers carry less evidence.
// These are demonstration priors and likelihoods, not population measurements.
export function assess(task,plan,value,guidance){
 const correct=value===task.answer,coached=guidance?.hintShown??(plan.mode==='coach');
 const guess=coached?.65:task.choices?1/task.choices.length:.2;
 const likelihood=correct?.9:.1,alternative=correct?guess:1-guess;
 const posterior=plan.prior*likelihood/(plan.prior*likelihood+(1-plan.prior)*alternative);
 return {correct,coached,mastery:posterior+.12*(1-posterior)};
}
export function teamSession(messages){
 const source=intake(structuredClone(messages)),history=[];
 function current(lang='ar'){
  const data=translateData(source,lang),next=plan(data,history,lang),task=design(data,next,lang);
  const advice=next.mode==='coach'?(task.errors[history.at(-1).feedback.reason]?.[1]||task.hint):'';
  return {data,next,task,advice,history:history.slice()};
 }
 function answer(raw,lang='ar'){
  const {task,next,advice}=current(lang);
  if(!task)throw Error('COMPLETE');
  const value=parseResponse(task,raw);
  const feedback={...guide(task,value,history.at(-1)?.correct===false?1:0),hintShown:!!advice};
  const result=assess(task,next,value,feedback);
  history.push({...result,mode:next.mode,variant:next.variant,feedback:result.correct?null:feedback,question:task.text});
  return current(lang);
 }
 return {current,answer};
}
