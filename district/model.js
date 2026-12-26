import {cases,records,after,before} from '../council-model.js';
import {labLoad} from './lab-load.js';

export const order=['energy','water','transportation','agriculture','waste','healthcare','emergency','market'];
const info={
 energy:['الطاقة','هل تكفي طاقة المدرسة؟','صفّان ينتظران حصّة الحاسوب، والغيوم تقترب. هل تفتح المختبرين معًا أم توزّع الحصص على ساعتين؟','السبب والتوقيت','#ffbe32','قارن فترة العدّاد بموعد الحصّة قبل أن تنسب إليها الزيادة.'],
 water:['المياه','هل نوقف ريّ الحديقة؟','ارتفعت قراءة العدّاد، لكن البستاني غيّر مدّة الري. اكتشف ما حدث قبل إغلاق الصنبور.','المعدل والزمن','#64b9ef','قارن استهلاك ساعة واحدة لنفس المساحة.'],
 transportation:['المواصلات','هل نؤخّر جرس المدرسة؟','اشتكى طلاب من فوات بداية الحصّة. افحص الرحلات واحدة واحدة قبل تعديل موعد الجميع.','المتوسط والتوزيع','#f68b54','تتبّع الرحلة الأكثر تأخّرًا بدل الاعتماد على المتوسط وحده.'],
 agriculture:['الزراعة','كم سنقطف هذا الموسم؟','يحتاج المقصف إلى تقدير لمحصول الحديقة. اختبر ما يحدث لخطتك عندما تصل قراءة الميزان.','التقدير والقياس','#8ac873','احفظ التقدير ثم سجّل الوزن الفعلي واحسب الفرق.'],
 waste:['الفرز','هل نجحت حملة الفرز؟','زادت حمولة الشاحنة بعد مشاركة بيوت جديدة. احسب نصيب البيت الواحد قبل الحكم على الحملة.','المجموع ونصيب الفرد','#5bc5ae','وحّد عدد البيوت أو قارن المعدّل لكل بيت.'],
 healthcare:['الصحّة','كم سريرًا بقي؟','لديك لوحة للسعة ودفتر لتمرين الصفّ. تعلّم كيف تفصل بيانات القطاع عن حساباتك الافتراضية.','المصدر والافتراض','#fa908b','احتفظ بالقراءة الأصلية وأجرِ المحاكاة في خانة منفصلة.'],
 emergency:['الطوارئ','هل نعرض الملخّص؟','أرسل الفريق نسخة جديدة قبل الحصّة. تحقّق من الوثائق التي ترافقها قبل عرضها على الصفّ.','المصدر والموافقة','#ba9add','طابق الموافقة مع النسخة التي ستعرضها.'],
 market:['السوق','هل وصلت الشحنة كاملة؟','خرج المحصول من المزرعة ووصل إلى السوق بوزن مختلف. أين وقع الفرق وما الذي نحتاج لإثباته؟','التتبّع والاستلام','#eeac6c','قارن كل مرحلتين متتاليتين باستخدام السجلّ الموافق للشحنة.']
};
const energyChange={
 twist:'في صباح آخر سُجّل سحب ١٣٠ ثم ١٦٠ ثم ١٦٠ كيلوواط ساعة في ثلاث فترات منفصلة. الحدّ لكل فترة ١٥٠.',
 choices:['أُبقي الجدول لأن المتوسط يساوي الحدّ.','أراجع الفترتين اللتين تجاوزتا الحدّ وأختبر جدولًا آخر.'],best:1,
 check:'المتوسط ١٥٠، لكن فترتين تجاوزتا الحدّ بعشر وحدات لكل منهما. افحص كل فترة قبل اعتماد الجدول.'
};
export const lessons=Object.fromEntries(order.map(key=>{
 const [name,title,story,skill,color,tip]=info[key],c=cases[key];
 return [key,{...c,...(key==='energy'?energyChange:{}),key,name,title,story,skill,color,tip,relation:records[key][0].relationship_id}];
}));
const numbers=new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2});
export const num=x=>numbers.format(x);
const value=(key,i,field)=>records[key][i].payload[field];
const oldWaste=value('waste',0,'weight_kg'),newWaste=value('waste',1,'weight_kg');
const water=value('water',0,'volume_m3'),startBeds=value('healthcare',0,'available_beds');
const estimate=value('agriculture',0,'harvest_kg'),market=value('market',0,'harvest_kg');
const delay=value('transportation',0,'mean_delay_s')/60;
export const inputs={
 energy:['عدد المختبرات في الساعة الأولى',0,2,1,2,'مختبر'],
 water:['مدّة الريّ بعد التعديل',1,4,.5,1,'ساعة'],
 transportation:['تأخير الجرس للجميع',0,10,1,2,'دقيقة'],
 agriculture:['وزن المحصول على الميزان',15,40,1,26,'كغ'],
 waste:['عدد البيوت المشاركة الآن',10,25,1,10,'بيت'],
 healthcare:['عدد الحجوزات الافتراضية',0,startBeds,1,1,'سرير'],
 emergency:['نسخة الملخّص المعروضة',1,3,1,1,'نسخة'],
 market:['الوزن عند الاستلام',20,28,1,26,'كغ']
};
export function simulate(key,x,cloud=true){
 if(!Object.hasOwn(inputs,key))throw Error('lesson');
 const [,lo,hi,step]=inputs[key];
 if(!Number.isFinite(x)||x<lo||x>hi||!Number.isInteger((x-lo)/step))throw Error('range');
 const bars=(labels,values,unit,limit=0)=>labels.map((label,i)=>({label,value:values[i],unit,limit}));
 switch(key){
 case 'energy':{
  const {sun,first,second,over}=labLoad(before,after,x,cloud);
  return {heading:'أبقِ السحب في كل ساعة عند ١٥٠ أو أقلّ.',context:'يحتاج كل مختبر ٣٠ ك.و.س لحصّة واحدة. الاستهلاك الأساسي ١٢٠ ثم ١٠٠. تنتج الألواح في الساعة الأولى '+num(sun)+' فقط.',
   bars:bars(['الساعة الأولى','الساعة الثانية'],[first,second],'ك.و.س',150),
   impact:over>0?'تجاوزت الحدّ بمقدار '+num(over)+' في الساعة '+(first>second?'الأولى.':'الثانية.'):'تعلّم الصفّان ضمن الحدّ في الساعتين.',
   trace:[num(after)+' + '+num(30*x)+' − '+num(sun)+' = '+num(first),num(before)+' + '+num(30*(2-x))+' = '+num(second)],
   success:over<=0,objective:'مع الغيوم، جرّب توزيع المختبرين بحيث لا تتجاوز الحدّ في أي ساعة.',
   note:'السحب في الساعتين '+num(first)+' و'+num(second)+' ك.و.س. نقل الحمل يغيّر التوقيت ولا يوفّر بالضرورة طاقة.'};
 }
 case 'water':{
  const rate=12/x;
  return {heading:'أيّهما أعلى في الساعة الواحدة؟',context:'في الحديقة نفسها استُهلكت ٨ م³ في ساعة. تغيّر المجموع إلى ١٢ م³. حرّك المدّة وقارن المعدّل.',
   bars:bars(['قبل التغيير','بعد التغيير'],[water,rate],'م³/ساعة'),impact:rate===water?'المعدّلان متساويان.':rate<water?'زاد المجموع، وانخفض المعدّل.':'المعدّل أعلى من السابق.',
   objective:'ابحث عن مدّة تجعل المعدّلين متساويين تمامًا.',success:rate===water,note:'١٢ م³ خلال ساعة ونصف تعادل ٨ م³ في الساعة.'};
 }
 case 'transportation':{
  const worst=Math.max(0,delay*5-x);
  return {heading:'كم دقيقة يخسر ركّاب الحافلة الخامسة؟',context:'أربع رحلات وصلت في الموعد، والخامسة تأخّرت عشر دقائق. متوسط التأخّر دقيقتان.',
   bars:bars(['الدرس الفائت للخامسة','انتظار الباقين'],[worst,x],'دقيقة'),impact:'بعد تغيير الجرس، يخسر ركّاب الخامسة '+num(worst)+' دقيقة من الدرس.',
   objective:'جرّب أقلّ تأخير للجرس يضمن حضور الجميع من البداية. لاحظ كلفة الانتظار.',success:x===10,note:'تأخير الجرس عشر دقائق يغطّي التأخّر، لكنه يُلزم ركاب أربع حافلات بالانتظار.'};
 }
 case 'waste':{
  const rate=newWaste/x,prior=oldWaste/10;
  return {heading:'ماذا جمعنا من كل بيت؟',context:'في الجولة الأولى جمعنا ٤٠ كغ من عشرة بيوت. أصبحت الحمولة ٥٥ كغ. غيّر عدد المشاركين.',
   bars:bars(['الجولة الأولى','الجولة الثانية'],[prior,rate],'كغ/بيت'),impact:rate<prior?'انخفض نصيب البيت رغم زيادة الحمولة.':'نصيب البيت أعلى من السابق.',
   objective:'ابحث عن أقلّ عدد صحيح من البيوت يجعل نصيب البيت أقل من ٤ كغ.',success:x===Math.floor(newWaste/prior)+1,note:'عند ١٤ بيتًا يصبح المعدّل نحو ٣٫٩٣ كغ للبيت.'};
 }
 case 'agriculture':return {heading:'ما مقدار الخطأ في التقدير؟',context:'توقّع الفريق ٣٠ كغ. افترض أنّ الميزان أعطى قراءة مختلفة واحسب مقدار الفرق.',
  bars:bars(['التقدير','الميزان'],[estimate,x],'كغ'),impact:'الفرق '+num(Math.abs(estimate-x))+' كغ، أي '+num(100*Math.abs(estimate-x)/estimate)+'٪ من التقدير.',
  objective:'اضبط الميزان على وزن يقلّ عن التقدير بنسبة ١٠٪.',success:x===.9*estimate,note:'٢٧ كغ أقل من التقدير بثلاثة كيلوغرامات، أي ١٠٪.'};
 case 'healthcare':return {heading:'ما الذي تغيّر في دفتر الصفّ؟',context:'القطاع أرسل قراءة واحدة. طبّق الحجوزات في مثال حسابي فقط، وأبقِ المصدر كما وصل.',
  bars:bars(['قراءة القطاع','دفتر التمرين'],[startBeds,startBeds-x],'سرير'),impact:'القطاع ما زال يعرض '+num(startBeds)+'، والمتاح في التمرين '+num(startBeds-x)+'.',
  objective:'اجعل المتبقي في تمرينك نصف السعة الواردة.',success:x===startBeds/2,note:'بعد حجز سريرين افتراضيًا بقي اثنان في التمرين. القراءة الأصلية أربعة.'};
 case 'emergency':return {heading:'هل توافق الوثيقة النصّ؟',context:'معك إذن يخصّ النسخة الثانية وحدها. النصوص الثلاثة من المصدر نفسه.',
  bars:bars(['رقم النسخة المأذونة','رقم نسخة العرض'],[2,x],''),impact:x===2?'تطابقت النسخة مع إذنها.':'توقّف. الإذن يخصّ نسخة أخرى.',
  objective:'اختر النصّ الذي يمكن عرضه بهذا الإذن.',success:x===2,note:'تطابق رقم النسخة مع وثيقة الإذن شرط في هذا التمرين.'};
 case 'market':return {heading:'أين تغيّر الوزن؟',context:'المتوقّع ٣٠ كغ. وثّقت المزرعة إرسال ٢٨ كغ. جرّب أوزان استلام مختلفة للشحنة نفسها.',
  bars:bars(['قبل الإرسال','بين الإرسال والاستلام'],[market-28,28-x],'كغ'),impact:'الفرق الكلّي '+num(market-x)+' كغ. فرق النقل المسجّل '+num(28-x)+' كغ.',
  objective:'اضبط وزن الاستلام ليكون الفرق بين الإرسال والاستلام كيلوغرامًا واحدًا فقط.',success:x===27,note:'عند استلام ٢٧ كغ يكون فرق النقل كغ واحدًا، لا ثلاثة.'};
 }
}
export function solved(key,x,cloud){
 return simulate(key,x,cloud).success&&(key!=='energy'||cloud);
}
export function validTicket(t){
 return t?.v===1&&order.includes(t.key)&&/^[a-f0-9]{12}$/.test(t.id)&&[t.first,t.last].every(x=>x===0||x===1)&&Number.isInteger(t.tries)&&t.tries>0&&t.tries<=999&&Number.isFinite(t.x)&&Number.isSafeInteger(t.time)&&t.time>0&&solved(t.key,t.x,true);
}
export function summary(tickets,key){
 const list=tickets.filter(t=>t.key===key),c=lessons[key];
 const first=list.filter(t=>t.first===c.correct).length,last=list.filter(t=>t.last===c.best).length,repeat=list.filter(t=>t.tries>1).length;
 return {total:list.length,first,last,repeat,next:!list.length?'اجمع بطاقات الخروج لتحديد ما يحتاجه الصفّ.':last<list.length*.8?c.tip:repeat>list.length*.5?'أعِد التجربة مع الصفّ واطلب تفسير أثر كلّ تغيير قبل تحريك المؤشّر.':'اطلب مثالًا من المدرسة تُطبّق عليه الفكرة وتحدّد فيه ما يلزم قياسه.'};
}
