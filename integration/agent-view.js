import {enterStep} from '../district/step.js';
import {teamSession} from './agent-team.js';
export {groups,verifyReading} from './readings.js';
export {addHubCheck,hubText} from './hub-check.js';
const modes={probe:'محاولة أولى',coach:'تدريب بمساعدة',transfer:'اختبار بأرقام جديدة',complete:'اكتملت الجولة'};
const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
export function showTeam(host,session,onStep=()=>{}){
 function paint(focus=false){
  const {data,next,history,task,advice}=session.current();
  const last=history.at(-1),complete=!task;
  const title=make('h2',modes[next.mode]+' · '+next.goal);
  const detail=make('dl','');detail.className='agentSteps';
  function row(id,name,text){
   const dt=make('dt',id+' · '+name),dd=make('dd',text);
   dt.dir=document.documentElement.dir;dd.dataset.role=id;detail.append(dt,dd);
  }
  row('ED1','بيانات المدينة',(data.kind==='forecast'?'توقّع':'بيانات تدريبية')+' · '+data.values.join(' ثم ')+' '+data.unit);
  row('ED2','المنهاج',next.goal+(next.skill==='delta'?'، تجنّب النسبة لأن المقام صفر.':''));
  row('ED3','التصميم',complete?'أنهى توليد المسائل.':next.mode==='transfer'?'ولّد مثالًا افتراضيًا جديدًا لاختبار انتقال الفهم.':next.mode==='coach'?'أعاد المهارة إلى تدريب موجّه.':'صاغ سؤالًا من بيانات القطاع.');
  row('ED4','الإرشاد',advice||(complete?'أنهى الإرشاد.':'حجب المساعدة أثناء الحل المستقل.'));
  row('ED5','التقييم',!last?'ينتظر المحاولة الأولى.':(last.correct?'حلّ صحيح':'حاول مرة أخرى')+' · عدد المحاولات '+history.length+' · '+(complete?'نجاح مستقل متتالٍ.':last.correct?'طلب مسألة مستقلة جديدة.':'أعاد المهمة إلى المنهاج.'));
  const work=make('div','');work.className='teamWork';
  const message=make('p',complete?'نجحت في آخر مسألتين دون مساعدة.':task.text);
  message.setAttribute('aria-live','polite');work.append(title,message);
  if(advice){const hint=make('p','تلميح · '+advice);hint.className='callout';work.append(hint)}
  let input;
  if(task){
   const form=make('form',''),label=make('label',task.choices?'اختر قرارك':'الإجابة · قرّب لأقرب منزلتين عند الحاجة');
   input=make(task.choices?'select':'input','');input.required=true;
   if(task.choices){input.add(new Option('اختر…',''));for(const [k,v] of task.choices)input.add(new Option(v,k))}
   else{input.type='text';input.maxLength=24;input.dir='ltr';input.autocomplete='off'}
   label.append(input);
   const check=make('button','تحقّق');check.className='main';
   const error=make('span','');error.setAttribute('role','alert');
   form.append(label,check,error);work.append(form);
   form.onsubmit=e=>{
    e.preventDefault();let result;
    try{result=session.answer(input.value)}catch{error.textContent='أدخل رقمًا صالحًا أو اختر إجابة.';return}
    paint(true);onStep(result.task?'guide':'assess');
   };
  }
  const info=make('details','');
  info.append(make('summary','كيف اختيرت المهمة التالية؟'),make('p','يقدّر نموذج احتمالي محلي إتقان المهارة بعد كل إجابة. أثر النجاح بمساعدة أقل. يلزم نجاحان مستقلان متتاليان وتقدير ٩٠٪ على الأقل. القيم افتراضية للتجربة ولا تمثّل علامة الطالب.'));
  history.forEach((h,i)=>info.append(make('p',(i+1)+' · '+modes[h.mode]+' · '+(h.correct?'صحيح':'غير صحيح')+' · '+Math.round(h.mastery*100)+'٪')));
  work.append(info);host.replaceChildren(work,detail);
  if(focus){
   title.tabIndex=-1;
   const target=input||title;
   target.setAttribute('aria-describedby','teamQuestion');
   message.id='teamQuestion';
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'nearest'});
   enterStep(work);
  }
 }
 paint();
}
export function followUp(host,messages,sessions,key){
 const details=make('details',''),box=make('div','');
 details.append(make('summary','تحدٍّ إضافي مع الوكلاء الخمسة · حسب إجابتك'),box);
 host.append(details);
 try{
  if(!sessions.has(key))sessions.set(key,teamSession(messages));
  showTeam(box,sessions.get(key));
 }catch{details.remove()}
}
