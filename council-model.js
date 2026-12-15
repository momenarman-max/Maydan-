import energy from './integration/fixtures/energy.consumption.summary.json' with {type:'json'};
import schedule from './integration/fixtures/education.facility.context.json' with {type:'json'};
import waste from './integration/fixtures/waste.collection.summary.json' with {type:'json'};
import transport from './integration/fixtures/transportation.delay.summary.json' with {type:'json'};
import water from './integration/fixtures/water.consumption.summary.json' with {type:'json'};
import health from './integration/fixtures/healthcare.capacity.summary.json' with {type:'json'};
import emergency from './integration/fixtures/emergency.teaching.summary.json' with {type:'json'};
import farm from './integration/fixtures/agriculture.harvest.summary.json' with {type:'json'};
import market from './integration/fixtures/agriculture.harvest-market.json' with {type:'json'};

export const records={energy,waste,transportation:[transport],water:[water],healthcare:[health],emergency:[emergency],agriculture:[farm],market:[market]};
export const [before,after]=energy.map(e=>e.payload.energy_kwh);
export const lesson=schedule.payload;
export const meter=energy[1].payload;
export const plans=[
 {name:'نفتح معًا',share:1,cost:'تلتقي كل الشُّعب مباشرة في الساعة نفسها.'},
 {name:'نقسم الموعد',share:0.5,cost:'نؤجّل نصف الحمل الإضافي لساعة أخرى. نحتاج موافقة المعلّم وفحص تلك الساعة.'},
 {name:'نبدأ على الورق',share:0,cost:'يبقى موعد الجميع، لكننا نؤجّل التطبيق الرقمي ونحدّد له موعد تعويض.'}
];
export const worlds=[
 {name:'بثّ مشترك',extra:60,sun:50,story:'تتصل كل المختبرات بحصة واحدة. يتيح إنتاج السطح لقاء الصفوف، لكن توقيت البث يعتمد على الشمس.'},
 {name:'ازدحام رقمي',extra:60,sun:10,story:'تفتح المدارس مختبراتها في اللحظة نفسها. تطلب لينا دورًا لاحقًا، فهل يتوافق مع موعد حافلتها؟'},
 {name:'مختبرات بالتناوب',extra:20,sun:50,story:'تعمل أجهزة قليلة في كل مدرسة. تسأل لينا إن كان متّسع الطاقة يتيح دعوة صف آخر قبل انتهاء الشمس.'},
 {name:'شاشة لكل صفّ',extra:20,sun:10,story:'يعرض المعلّم المسألة على شاشة مشتركة. يحافظ الطلاب على موعدهم لكن وقت التطبيق الفردي أقل.'}
];
// One-hour accounting for the whole school group. Shifting load is not a daily saving.
export function balance({extra,sun},limit,plan){
 if(!plans[plan]||![extra,sun,limit].every(n=>Number.isFinite(n)&&n>=0))throw RangeError('Invalid case');
 const added=extra*plans[plan].share;
 const demand=after+added,grid=Math.max(0,demand-sun);
 return {added,demand,grid,margin:limit-grid,required:Math.max(0,demand-limit),fits:grid<=limit};
}
export function scenarios(limit,plan){
 return worlds.map(w=>balance(w,limit,plan));
}
export function readNumber(raw){
 const value=String(raw).trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٫,]/g,'.');
 return /^\d+(?:\.\d+)?$/.test(value)&&Number.isFinite(+value)?+value:null;
}
export function review(raw,computed,limit){
 const values=raw.map(readNumber);
 if(values.length!==3||values.some(v=>v==null||v>99999))return null;
 const mean=values.reduce((sum,v)=>sum+v,0)/values.length;
 return {mean,gap:mean-computed,over:values.filter(v=>v>limit).length};
}
export const cases={
 energy:{name:'الطاقة',title:'هل نغيّر موعد الحصّة؟',
  fact:'ارتفع استهلاك مجموعة المدارس من '+before+' إلى '+after+' كيلوواط ساعة خلال ساعتين متماثلتين في يومين مختلفين.',
  question:'هل تثبت الزيادة أن الحصّة استهلكت كهرباء أكثر؟',
  options:['نعم، فالعداد ارتفع مع وجود حصّة.','لا، أقارن وقت الحصّة بفترة القياس أولًا.'],correct:1,
  hint:'ابحث عن الدقائق المشتركة بين الشريطين. هل شملت القراءة وقت تشغيل المختبر؟',
  why:'الدقائق المشتركة صفر. قد يتغيّر التكييف أو الحضور أيضًا. نحتاج قياسات متكرّرة أثناء حصص مماثلة وأخرى من دونها، مع تسجيل الطقس وعدد الحاضرين.'},
 waste:{name:'النفايات',title:'هل نجحت حملة الفرز؟',
  fact:'جمع الفريق '+waste[0].payload.weight_kg+' ثم '+waste[1].payload.weight_kg+' كغ من المواد العضوية في المنطقة نفسها خلال فترتين متساويتين.',
  question:'هل ازداد ما ينتجه كل بيت من النفايات؟',options:['نحتاج عدد البيوت المشاركة ووزن ما لم يُجمع.','نعم، زاد إنتاج البيت بنسبة زيادة الجمع.'],correct:0,
  hint:'إذا انضمت بيوت جديدة إلى المسار، فماذا يحدث للوزن الكلّي؟',
  why:'قد تتحسّن التغطية ويرتفع الوزن المجموع حتى لو قلّت نفايات كل بيت.',
  twist:'بعد شهر، تبيّن أن عدد البيوت المشاركة ارتفع من ١٠ إلى ٢٠. هل نوقف الحملة بسبب زيادة الوزن؟',
  choices:['نوقفها لأن الشاحنة حملت وزنًا أكبر.','نواصل التجربة ونقيس ما بقي خارج الفرز.'],best:1,
  check:'انخفض متوسط الجمع للبيت من ٤ إلى ٢٫٧٥ كغ. افحص إجمالي النفايات لعيّنة البيوت نفسها قبل الحكم على الهدر.'},
 transportation:{name:'المواصلات',title:'هل نؤخّر الجرس؟',
  fact:'متوسّط تأخّر النقل في الفترة المسجّلة '+transport.payload.mean_delay_s+' ثانية، أي دقيقتان.',
  question:'ما الذي يحتاجه المدير قبل تعديل موعد الصفّ؟',options:['اعتماد دقيقتين لكل رحلة.','معرفة توزيع التأخّر على الخطوط والأيام.'],correct:1,
  hint:'هل تتساوى رحلتان تأخّرت كل منهما دقيقتين مع رحلتين تأخّرت إحداهما أربع دقائق؟',
  why:'المتوسّط يخفي من يتحمّل التأخير. قد تتركّز المشكلة في خط واحد.',
  twist:'في الأسبوع التالي وصلت أربع حافلات في موعدها وتأخّرت الخامسة عشر دقائق. بقي المتوسّط دقيقتين.',
  choices:['نعيد شرح البداية لركّاب الخط الخامس ونتابع تكرار التأخّر.','نؤخّر الجرس دقيقتين ليحضر الجميع.'],best:0,
  check:'بعد تأخير الجرس دقيقتين، ما زال طلاب الخامسة يفقدون ثماني دقائق. سجّل الدقائق الضائعة لكل خطّ أسبوعًا قبل تغيير الجدول.'},
 water:{name:'المياه',title:'هل نغلق ريّ الحديقة؟',
  fact:'قراءة العداد في الفترة الأولى '+water.payload.volume_m3+' م³، أي ثمانية آلاف لتر.',
  question:'هل تكفي هذه القراءة لإثبات زيادة الاستهلاك؟',options:['لا، نحتاج فترة مماثلة للمنطقة نفسها.','نعم، فالعدد باللتر أكبر.'],correct:0,
  hint:'غيّر وحدة القياس فقط. هل تغيّرت كمية الماء؟',why:'عدد ساعات الريّ والمساحة قد يغيّران الحجم حتى عند ثبات كفاءة الاستخدام.',
  twist:'في الأسبوع التالي بلغ الاستهلاك ١٢ م³ خلال ساعتين بدل ٨ م³ في ساعة، للمساحة نفسها.',
  choices:['زاد الاستهلاك في الساعة بنسبة ٥٠٪.','زاد المجموع وانخفض المعدّل في الساعة.'],best:1,
  check:'انخفض المعدّل من ٨ إلى ٦ م³ في الساعة. افحص رطوبة التربة ومدة الريّ في أيام متشابهة قبل تقليصه.'},
 healthcare:{name:'الصحة',title:'ما الذي نكتبه على لوحة الصفّ؟',
  fact:'في تمرين حسابي أرسل القطاع عدد الأسرّة المتاحة وهو '+health.payload.available_beds+'. حجز المعلّم واحدًا افتراضيًا.',
  question:'هل نغيّر الرقم المنقول عن القطاع إلى ثلاثة؟',options:['نعم، نكتب ثلاثة على أنها آخر قراءة.','نُبقي الأربعة ونفصل عنها حساب التمرين.'],correct:1,
  hint:'من أرسل الحجز، القطاع أم المعلّم؟',why:'تتغيّر خلاصة السعة مع الوقت، والحجز هنا افتراض داخل الصفّ فقط.',
  twist:'بعد ساعة وصلت خلاصة جديدة تفيد بتوافر ستة أسرّة. يطلب المعلّم تكرار تمرين الحجز الواحد.',
  choices:['نكتب ٦ في الخلاصة و٥ في التمرين.','نطرح حجزين وننشر ٤ كقراءة للقطاع.'],best:0,
  check:'لكل خلاصة وقت مستقل. لا تنقل افتراضات التمرين القديم إلى البيانات الجديدة. هذه مسألة حسابية فقط.'},
 emergency:{name:'الطوارئ',title:'هل نعرض الملخّص في الحصّة؟',
  fact:'يحمل ملخّص التدريب مرجع المصدر '+emergency.payload.source_ref+' ومرجع الموافقة '+emergency.payload.approval_ref+'.',
  question:'أيّهما يدلّ على الموافقة على الاستخدام الصفّي؟',options:[emergency.payload.approval_ref,emergency.payload.source_ref],correct:0,
  hint:'إثبات أصل النصّ يختلف عن توثيق من أجاز عرضه.',why:'مع ازدياد تداول النسخ، قد ينفصل النص المعدّل عن موافقة المراجع.',
  twist:'في الحصّة القادمة وصل نصّ محدّث من المصدر نفسه، بلا مرجع موافقة لهذه النسخة.',
  choices:['نستعير مرجع النسخة السابقة.','نوقف عرض النسخة الجديدة ونطلب موافقتها.'],best:1,
  check:'اربط كل نسخة بمراجعتها. استخدم مثالًا تدريبيًا معتمدًا حتى يصل المرجع المطابق.'},
 agriculture:{name:'الزراعة',title:'ماذا نكتب في دفتر الحقل؟',
  fact:'قبل القطاف قدّر فريق الزراعة محصول المنطقة بنحو '+farm.payload.harvest_kg+' كغ.',
  question:'هل التحويل إلى الغرام يجعل المقدار وزنًا مقاسًا؟',options:['نعم، فالعدد أدقّ بالغرام.','يبقى تقديرًا حتى يزن الفريق المحصول.'],correct:1,
  hint:'هل استعمل أحد ميزانًا عندما غيّرنا الوحدة؟',why:'قد يتغيّر الوزن بين التقدير والقطاف بسبب الريّ أو توقيت الجمع.',
  twist:'يوم القطاف سجّل الميزان ٢٤ كغ لنفس المساحة والفترة. ماذا نفعل بالتقدير القديم؟',
  choices:['نحتفظ بالقيمتين ونقيس الفجوة.','نستبدله بالوزن حتى تتطابق الأرقام.'],best:0,
  check:'جاء الوزن أقلّ بستة كيلوغرامات، أي ٢٠٪ من التقدير. كرّر المقارنة في مواسم أخرى قبل تعديل طريقة التقدير.'},
 market:{name:'الحصاد والسوق',title:'هل وصلت الشحنة؟',
  fact:'يشير ملف السوق إلى محصول مقدّر بنحو '+market.payload.harvest_kg+' كغ للمنطقة المحدّدة.',
  question:'أيّ دليل ينقصنا لإثبات الوصول؟',options:['سجلّ استلام مرتبط بالشحنة.','تحويل الكمية إلى ٣٠ ألف غرام.'],correct:0,
  hint:'ابحث عن الطرف الذي يستطيع تأكيد تسلّم البضاعة.',why:'تعتمد الكمية التي يستلمها السوق على الفرز والنقل أيضًا. فرق الوزن وحده لا يحدّد أين تغيّرت الكمية.',
  twist:'في نهاية اليوم وثّق المزارع إرسال ٢٨ كغ وأكّد السوق استلام ٢٦ كغ للشحنة نفسها.',
  choices:['نسجّل أربعة كيلوغرامات مفقودة في الطريق.','نفصل فرق ما قبل الإرسال عن فرق الاستلام.'],best:1,
  check:'الفرق بين التقدير والإرسال ٢ كغ، وبين الإرسال والاستلام ٢ كغ أخرى. تحقّق من وقت الوزن والعبوات قبل نسبة الفرق إلى النقل.'}
};
