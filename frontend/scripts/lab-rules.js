// Minute offsets from midnight keep duration calculations independent of timezone.
const roadRounds={
  first:[525,550], corrected:[525,550], independent:[590,625], delayed:[705,735]
};
const roadDelay=48*60*60*1000;
function clockLabel(minutes){return Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')}
function labDigits(value){
  return String(value).trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/：/g,':');
}
function roadResult(stage,d){
  if(!Object.hasOwn(roadRounds,stage)||!Number.isInteger(d.start)||!Number.isInteger(d.end)||typeof d.answer!=='string'||d.answer.length>20)return null;
  const [start,end]=roadRounds[stage],answer=labDigits(d.answer);
  if(!/^(?:\d{1,3}|\d{1,2}:\d{2})$/.test(answer)||d.start<0||d.start>1439||d.end<0||d.end>1439)return null;
  const clock=answer.match(/^(\d{1,2}):(\d{2})$/);
  if(clock&&(Number(clock[1])>23||Number(clock[2])>=60))return null;
  const issue=clock&&Number(clock[1])*60+Number(clock[2])===end?'closing-clock':d.start!==start||d.end!==end?'markers':clock||Number(answer)!==end-start?'duration':'';
  return {stage,start:d.start,end:d.end,answer,issue,correct:!issue};
}
function roadStageAllowed(stage,lab,now){
  if(stage==='first')return true;
  if(stage==='corrected')return !!lab.first&&!lab.first.correct;
  if(stage==='independent')return !!(lab.first?.correct||lab.corrected?.correct);
  return stage==='delayed'&&!!lab.independent&&now>=lab.independent.time+roadDelay;
}


// The check uses different readings and reverses the higher-energy building.
const roomEnergyHint='القدرة بالكيلوواط بتخبرك بسرعة استهلاك الجهاز للطاقة. الطاقة بالكيلوواط ساعة بتخبرك كم استهلك خلال التشغيل. اضرب قدرة كل جهاز بعدد ساعات تشغيله، ثم قارن الناتجين. مثلًا، مصباح قدرته ١ كيلوواط يعمل ٣ ساعات يستهلك ٣ كيلوواط ساعة.';
const roomSoloEnergy={key:'energy-solo-v1',energy:true,prompt:'في يوم جديد، اشتغل جهاز المكتبة بقدرة ٣ كيلوواط لمدة ٦ ساعات، وجهاز المسرح بقدرة ٧ كيلوواط لمدة ساعتين. كم استهلك كل مبنى، وأيّهما استهلك طاقة أكثر؟',choices:['المكتبة','المسرح','الاستهلاك متساوٍ']};
const roomDelayedEnergy={key:'energy-day-two-v1',energy:true,prompt:'اشتغل جهاز المكتبة بقدرة ٨ كيلوواط لمدة ساعتين، واشتغل جهاز المسرح بقدرة ٣ كيلوواط لمدة ٩ ساعات. كم استهلك كل مبنى، وأيّهما استهلك طاقة أكثر؟',choices:roomSoloEnergy.choices};
function roomSoloPrompt(readings){
  if(!readings)return roomSoloEnergy.prompt;
  const {libraryKW:a,libraryHours:b,theatreKW:c,theatreHours:d}=readings;
  const lang=document.documentElement.lang;
  if(lang==='en')return 'The library device ran at '+a+' kW for '+b+' h and the theatre device at '+c+' kW for '+d+' h. Calculate both energy totals and choose the building that used more.';
  if(lang==='uk')return 'Прилад бібліотеки працював з потужністю '+a+' кВт протягом '+b+' год, а прилад театру — '+c+' кВт протягом '+d+' год. Обчисли споживання кожного та обери будівлю з більшим споживанням.';
  return 'قدرة جهاز المكتبة '+a+' كيلوواط وزمن تشغيله '+b+' ساعات. قدرة جهاز المسرح '+c+' كيلوواط وزمن تشغيله '+d+' ساعات. ما استهلاك كل جهاز وأيّهما استهلك أكثر؟';
}
function scoreRoomSoloEnergy(data,delayed=false,readings){
  const key=delayed?roomDelayedEnergy.key:roomSoloEnergy.key;
  if(data.key!==key||![0,1,2].includes(data.choice)||![data.library,data.theatre].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=99999))return null;
  const {choice,library,theatre}=data;
  const expectedLibrary=delayed?16:readings?readings.libraryKW*readings.libraryHours:18;
  const expectedTheatre=delayed?27:readings?readings.theatreKW*readings.theatreHours:14;
  const correct=choice===(expectedLibrary===expectedTheatre?2:expectedLibrary>expectedTheatre?0:1)&&library===expectedLibrary&&theatre===expectedTheatre;
  return {choice,library,theatre,correct,time:Date.now()};
}

const energyDecisionTask={key:'energy-decision-v1',energy:true,prompt:'في مكتبة المدرسة جهاز قدرته ٤ كيلوواط اشتغل ٦ ساعات. في المسرح جهاز قدرته ٩ كيلوواط اشتغل ساعتين. احسب استهلاك كل جهاز، واختر المبنى الأعلى استهلاكًا والدليل على قرارك.',choices:roomSoloEnergy.choices};
const energyDecisionEvidence=['قدرة الجهاز بالكيلوواط','الطاقة المستهلكة بالكيلوواط ساعة','عدد ساعات التشغيل وحده'];
const decisionLesson='اعرض عمودًا للقدرة وعمودًا للطاقة. بعد الحساب، اطلب من الطلاب تحديد العدد الأكبر في عمود الطاقة وتبرير اختيار المبنى بوحدة كيلوواط ساعة.';
function delayedEnergyIssue(r){
  if(!r||r.correct)return '';
  if(r.choice===0)return r.library===16&&r.theatre===27?'correct-values-high-power':'high-power-with-calculation-error';
  return 'other';
}
function decisionDiagnosis(r){
  return delayedEnergyIssue(r)==='correct-values-high-power'?'حساب الاستهلاكين صحيح. وقع الخطأ عند اختيار المكتبة ذات القدرة الأعلى رغم أنّ المسرح استهلك طاقة أكثر.':'وقع الاختيار على المكتبة ذات القدرة الأعلى، وتحتاج حسابات الطاقة إلى مراجعة أيضًا.';
}
function decisionLessonFor(r){
  return delayedEnergyIssue(r)==='high-power-with-calculation-error'?'ابدأ بضرب قدرة كل جهاز في زمن تشغيله. اكتب الناتجين بالكيلوواط ساعة، ثم قارن بينهما لاختيار المبنى.':decisionLesson;
}
function canSendEnergyDecision(r){return !!r&&!r.correct&&r.choice===0}
function scoreEnergyDecision(d){
  if(d.key!==energyDecisionTask.key||![0,1,2].includes(d.choice)||![0,1,2].includes(d.evidence)||![d.library,d.theatre].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=99999))return null;
  const {choice,library,theatre,evidence}=d;
  return {choice,library,theatre,evidence,correct:choice===0&&library===24&&theatre===18&&evidence===1,time:Date.now()};
}
