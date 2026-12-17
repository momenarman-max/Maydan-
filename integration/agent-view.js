import {enterStep} from '../district/step.js';
export {mapEvidence,showMapEvidence} from './map-view.js';
import {teamSession,translator} from './agent-team.js';
export {groups,verifyReading,verifyComparison,resolveFile,importClock,waterPair} from './readings.js';
export {eduHandoffs as handoffs} from './contract-rules.js';
export {addHubCheck,hubText} from './hub-check.js';

const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
export function showTeam(host,session,onStep=()=>{},lang='ar'){
 const L=translator(lang);
 const modes={probe:L('محاولة أولى','First attempt','Перша спроба'),coach:L('تدريب بمساعدة','Guided practice','Практика з підказкою'),transfer:L('اختبار بأرقام جديدة','New numbers','Нові числа'),complete:L('اكتملت الجولة','Round complete','Раунд завершено')};
 function paint(focus=false){
  const {data,next,history,task,advice}=session.current(lang);
  const last=history.at(-1),complete=!task;
  const title=make('h2',modes[next.mode]+' · '+next.goal);
  const detail=make('dl','');detail.className='agentSteps';
  function row(id,name,text){
   const dt=make('dt',id+' · '+name),dd=make('dd',text);
   dt.dir=document.documentElement.dir;dd.dataset.role=id;detail.append(dt,dd);
  }
  row('ED1',L('بيانات المدينة','City data','Дані міста'),(data.kind==='forecast'?L('توقّع','Forecast','Прогноз'):L('بيانات تدريبية','Practice data','Навчальні дані'))+' · '+data.values.join(lang==='ar'?' ثم ':' → ')+' '+data.unit);
  row('ED2',L('المنهاج','Curriculum','Навчальна програма'),next.goal+(next.skill==='delta'?L('، تجنّب النسبة لأن المقام صفر.','. The denominator is zero. Avoid percentages.','. Знаменник дорівнює нулю. Відсоток не визначено.'):''));
  const design={
   complete:L('أنهى توليد المسائل.','The exercise is complete.','Вправу завершено.'),
   transfer:L('ولّد مثالًا افتراضيًا جديدًا لاختبار انتقال الفهم.','Created a new example to check independent understanding.','Створено новий приклад для самостійної перевірки.'),
   coach:L('أعاد المهارة إلى تدريب موجّه.','Selected guided practice.','Вибрано практику з підказкою.'),
   probe:L('صاغ سؤالًا من بيانات القطاع.','Built a question from the sector data.','Підготовлено запитання за даними сектору.')
  };
  row('ED3',L('التصميم','Activity design','Розробка вправи'),design[next.mode]);
  row('ED4',L('الإرشاد','Guidance','Підказки'),advice||(complete?L('أنهى الإرشاد.','Guidance complete.','Підказки завершено.'):L('حجب المساعدة أثناء الحل المستقل.','Hints are hidden during independent work.','Підказки приховано під час самостійної роботи.')));
  const outcome=complete?L('نجاح مستقل متتالٍ.','Consecutive independent successes.','Послідовні успішні самостійні відповіді.'):
   last?.correct?L('طلب مسألة مستقلة جديدة.','Requested a new independent problem.','Запитано нову самостійну вправу.'):L('أعاد المهمة إلى المنهاج.','Requested more practice.','Запитано додаткову практику.');
  row('ED5',L('التقييم','Assessment','Оцінювання'),!last?L('ينتظر المحاولة الأولى.','Waiting for the first attempt.','Очікуємо першу спробу.'):(last.correct?L('حلّ صحيح','Correct','Правильно'):L('حاول مرة أخرى','Try again','Спробуйте ще раз'))+' · '+L('عدد المحاولات ','Attempts ','Спроби ')+history.length+' · '+outcome);
  const work=make('div','');work.className='teamWork';
  const message=make('p',complete?L('نجحت في آخر مسألتين دون مساعدة.','You solved the last two problems without help.','Ви розв’язали останні дві задачі без допомоги.'):task.text);
  message.setAttribute('aria-live','polite');work.append(title,message);
  if(advice){const hint=make('p',L('تلميح','Hint','Підказка')+' · '+advice);hint.className='callout';work.append(hint)}
  let input;
  if(task){
   const form=make('form',''),label=make('label',task.choices?L('اختر قرارك','Choose a decision','Виберіть рішення'):L('الإجابة · قرّب لأقرب منزلتين عند الحاجة','Answer · round to two decimal places if needed','Відповідь · за потреби округліть до сотих'));
   input=make(task.choices?'select':'input','');input.required=true;
   if(task.choices){input.add(new Option(L('اختر…','Choose…','Виберіть…'),''));for(const [k,v] of task.choices)input.add(new Option(v,k))}
   else{input.type='text';input.maxLength=24;input.dir='ltr';input.autocomplete='off'}
   label.append(input);
   const check=make('button',L('تحقّق','Check','Перевірити'));check.className='main';
   const error=make('span','');error.setAttribute('role','alert');
   form.append(label,check,error);work.append(form);
   form.onsubmit=e=>{
    e.preventDefault();let result;
     try{result=session.answer(input.value,lang)}catch{error.textContent=L('أدخل رقمًا صالحًا أو اختر إجابة.','Enter a valid number or select an answer.','Введіть число або виберіть відповідь.');return}
    paint(true);onStep(result.task?'guide':'assess');
   };
  }
  const info=make('details','');
  info.append(make('summary',L('كيف اختيرت المهمة التالية؟','How was the next task chosen?','Як вибрано наступне завдання?')),make('p',L(
   'يقدّر نموذج احتمالي محلي إتقان المهارة بعد كل إجابة. أثر النجاح بمساعدة أقل. يلزم نجاحان مستقلان متتاليان وتقدير ٩٠٪ على الأقل. القيم افتراضية للتجربة ولا تمثّل علامة الطالب.',
   'A local model estimates mastery after each answer. Guided answers carry less weight. Finish with two correct independent answers in a row and an estimate of at least 90%. These estimates are for practice only.',
   'Локальна модель оцінює опанування навички після кожної відповіді. Відповіді з підказкою мають меншу вагу. Потрібні дві правильні самостійні відповіді поспіль і оцінка щонайменше 90%. Це навчальна оцінка, яка не впливає на бал.')));
  history.forEach((h,i)=>info.append(make('p',(i+1)+' · '+modes[h.mode]+' · '+(h.correct?L('صحيح','Correct','Правильно'):L('غير صحيح','Incorrect','Неправильно'))+' · '+Math.round(h.mastery*100)+L('٪','%','%'))));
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
export function followUp(host,messages,sessions,key,lang='ar'){
 const L=translator(lang);
 const details=make('details',''),box=make('div','');
 details.className='adaptive-round';
 details.append(make('summary',L('تحدٍّ إضافي مع الوكلاء الخمسة · حسب إجابتك','Extra challenge with the five agents','Додаткове завдання з п’ятьма агентами')),box);
 if(!sessions.has(key))sessions.set(key,teamSession(messages));
 showTeam(box,sessions.get(key),undefined,lang);
 host.append(details);
}
