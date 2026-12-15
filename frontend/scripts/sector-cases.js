const topics=[
 ['waste.collection.summary','النفايات','Waste','Відходи','weight_kg','kg'],
 ['energy.consumption.summary','الطاقة','Energy','Енергія','energy_kwh','kWh'],
 ['transportation.delay.summary','المواصلات','Transport','Транспорт','mean_delay_s','s'],
 ['healthcare.capacity.summary','الصحة','Health','Охорона здоров’я','available_beds',''],
 ['water.consumption.summary','المياه','Water','Вода','volume_m3','m³'],
 ['emergency.teaching.summary','الطوارئ','Emergency','Надзвичайні ситуації','approval_ref',''],
 ['agriculture.harvest.summary','الزراعة','Agriculture','Сільське господарство','harvest_kg','kg']
];
const marketScenario='SCN-harvest-market';
const scenarioCatalogue={
 'SCN-energy-learning':['استهلاك الكهرباء والتعليم','Electricity and education','Електроенергія й освіта'],
 'SCN-waste-learning':['وزن النفايات والتعليم','Waste weight and education','Маса відходів й освіта'],
 'SCN-city-learning':['مختبر بيانات المدينة','City data lab','Лабораторія міських даних'],
 [marketScenario]:['الحصاد والتوصيل للسوق','Harvest and market delivery','Урожай і доставка на ринок']
};
const sectorCases={
 "energy.consumption.summary": {
  rejection: "badSpan",
  heading: ["لماذا تغيّر استهلاك المدرسة؟","Why did school electricity use change?","Чому змінилося споживання електроенергії в школі?"],
  reading: ["يرسل فريق الطاقة استهلاك مجموعة المدارس في ساعتين متماثلتي المدّة من يومين مختلفين، ١٠٠ ثم ١٢٠ كيلوواط ساعة.","Energy sends school-group totals for two one-hour windows on different days, 100 and 120 kWh.","Енергетики передають дані тієї самої групи шкіл за дві годинні сесії в різні дні, 100 і 120 кВт·год."],
  lesson: ["يحسب الصفّ الفرق ثم يقسمه على الاستهلاك الأول. الزيادة ٢٠ كيلوواط ساعة، أي ٢٠٪. يسأل المعلّم ما البيانات الإضافية التي قد تفسّرها.","The class subtracts the readings, then divides by the first. Use rose by 20 kWh, or 20%. The teacher asks what else could explain it.","Учні обчислюють різницю й ділять її на перше значення. Приріст становить 20 кВт·год, або 20%. Учитель запитує, які ще дані допоможуть його пояснити."],
  outcome: ["بعد الاختبار المستقل يُنشئ التعليم رسالة بجدول حصص اصطناعي لمجموعة المدارس. يستطيع فريق الطاقة مطابقة توقيت الحصص مع قراءاته للتحقّق من احتمال زيادة الاستخدام أثناء الدوام.","After the independent check, Education prepares a simulated school schedule. Energy can compare class times with its readings to investigate use during school hours.","Після самостійної перевірки освітній сектор формує навчальний розклад. Енергетики можуть зіставити час занять зі своїми даними та дослідити споживання під час уроків."],
  recovery: ["إذا غطّت القراءة الثانية وقتًا أطول، يطلب التعليم من الطاقة قراءتين متساويتي المدّة قبل حساب النسبة.","If the second window is longer, Education requests two equal-duration readings before comparing them.","Якщо другий період довший, освітній сектор запитує дані за рівні проміжки часу."]
 },
 "waste.collection.summary": {
  rejection: "badMaterial",
  heading: ["هل زاد وزن المادة التي جمعها الحيّ؟","Did the district collect more of the same material?","Чи зібрав район більше того самого матеріалу?"],
  reading: ["يرسل فريق النفايات وزنين للمادة نفسها في المنطقة نفسها خلال فترتي جمع متساويتين، ٤٠ ثم ٥٥ كغ.","Waste sends two weights for the same material and zone over equal collection periods, 40 and 55 kg.","Сектор відходів передає масу одного матеріалу в тому самому районі за рівні періоди, 40 і 55 кг."],
  lesson: ["يكتب الطالب جملة لتقرير الصفّ تذكر الزيادة ووحدتها وأساس النسبة. جُمِع ١٥ كغ إضافيًا، أي ٣٧٫٥٪ من وزن الفترة الأولى.","The learner writes a class report sentence with the change, unit and baseline. Collection increased by 15 kg, or 37.5% of the first period’s weight.","Учень зазначає у звіті зміну, одиницю та базу порівняння. Зібрали на 15 кг більше, або на 37,5% від маси за перший період."],
  outcome: ["يستند المعلّم إلى وصف الطالب ليتحقق من فهمه الفرق بين زيادة وزن الجمع وزيادة إنتاج النفايات. السجلّ يقيس ما جمعه الفريق فقط.","The teacher checks whether the learner distinguishes collection from waste generation. The partner measured what its team collected.","Учитель перевіряє, чи учень розрізняє зібрані й утворені відходи. Партнер виміряв зібрану масу."],
  recovery: ["إذا تغيّر نوع المادة، يوقف التعليم المقارنة ويطلب من فريق النفايات وزن المادة الأولى في الفترة الثانية.","If the material changes, Education pauses the comparison and requests the original material’s weight for the second period.","Якщо матеріали різні, освітній сектор запитує масу першого матеріалу за другий період."]
 },
 "transportation.delay.summary": {
  rejection: "badTime",
  heading: ["كم دقيقة تأخّر النقل في المتوسط؟","How many minutes was the average transport delay?","Скільки хвилин становила середня затримка транспорту?"],
  reading: ["يرسل فريق المواصلات متوسط التأخير خلال فترة محدّدة. قراءة المثال ١٢٠ ثانية.","Transport reports the average delay over a specified period. The example reading is 120 seconds.","Транспортний сектор повідомляє середню затримку за визначений період. У прикладі це 120 секунд."],
  lesson: ["يحوّل الطالب ١٢٠ ثانية إلى دقيقتين ويكتبها في نشرة المدرسة بصفتها متوسطًا للفترة.","The learner converts 120 seconds to two minutes and writes it in the school bulletin as the period average.","Учень переводить 120 секунд у дві хвилини й записує це у шкільному бюлетені як середнє за період."],
  outcome: ["يسأل المعلّم إن كان متوسّط التأخير يكفي لتحديد موعد وصول حافلة بعينها. يشرح الطالب أن ذلك يحتاج قراءة خاصة بالرحلة.","The teacher asks whether an average delay predicts one bus’s arrival. The learner identifies the missing trip-specific reading.","Учитель запитує, чи можна за середньою затримкою визначити час прибуття конкретного автобуса. Учень пояснює, що потрібні дані саме про цей рейс."],
  recovery: ["إذا تطابقت بداية الفترة ونهايتها، يعيد فريق المواصلات إرسال المتوسط مع فترة قياس صالحة.","If the window starts and ends at the same time, Transport must supply a valid measurement window.","Якщо початок і кінець збігаються, транспортний сектор має надати коректний період вимірювання."]
 },
 "healthcare.capacity.summary": {
  rejection: "badUnit",
  heading: ["كم سريرًا يبقى في تمرين السعة؟","How many beds remain in the capacity exercise?","Скільки ліжок залишиться у вправі на місткість?"],
  reading: ["يرسل فريق الصحة عدد الأسرّة المتاحة في ملخّص مجمّع. في المثال أربعة أسرّة متاحة.","Health reports an aggregate count of available beds. The example lists four beds.","Медичний сектор передає зведену кількість доступних ліжок. У прикладі їх чотири."],
  lesson: ["يفترض المعلّم حجز سرير واحد للتدريب. يطرح الطالب واحدًا من أربعة ويسجّل أن المتبقّي ثلاثة أسرّة في التمرين.","The teacher proposes reserving one bed in the exercise. The learner subtracts one from four and records three remaining beds.","Учитель пропонує умовно зарезервувати одне ліжко. Учень віднімає один від чотирьох і записує залишок у три ліжка."],
  outcome: ["يميّز الطالب بين العدد الذي أبلغ عنه قطاع الصحة والعدد المتبقّي بعد الحجز الافتراضي. يبقى الحجز عملية حسابية داخل الصفّ.","The learner distinguishes the reported capacity from the number remaining after a hypothetical reservation. The reservation exists only within the exercise.","Учень розрізняє кількість у зведенні й залишок після умовного резервування. Резервування існує лише у вправі."],
  recovery: ["إذا غاب عدد الأسرّة، يطلب التعليم من الصحة عددًا صحيحًا مجمّعًا قبل طرح المحجوز.","If the count is missing, Education requests an aggregate whole number before subtracting reservations.","Якщо кількості немає, для віднімання потрібно запросити в медичного сектору ціле зведене значення."]
 },
 "water.consumption.summary": {
  rejection: "badUnit",
  heading: ["كيف نفسّر قراءة عدّاد الحيّ باللترات؟","How do we report the district meter reading in litres?","Як подати показання районного лічильника в літрах?"],
  reading: ["يرسل فريق المياه حجم الاستهلاك مع المنطقة وفترة القياس. سجّل المثال ٨ أمتار مكعّبة.","Water sends consumption volume with the zone and measurement period. The example records 8 cubic metres.","Водний сектор передає об’єм споживання, район і період вимірювання. У прикладі зареєстровано 8 кубометрів."],
  lesson: ["يحوّل الطالب القراءة إلى ٨٠٠٠ لتر ويكتب الوحدة بجانب الناتج. إذا وصلت قراءة ثانية، يفحص المنطقة ومدّة القياس قبل مقارنة الاستهلاك.","The learner converts the reading to 8,000 litres and labels the result. A second reading requires matching the zone and period length before comparison.","Учень переводить показання у 8000 літрів і підписує одиницю. Для порівняння другого показання потрібно звірити район і тривалість періоду."],
  outcome: ["يستطيع الصفّ شرح الحجم بطريقتين متكافئتين. وللإجابة عن زيادة الاستهلاك يحتاج إلى فترة ثانية قابلة للمقارنة.","The class can explain the same volume in two units. To determine whether consumption rose, it needs a second comparable period.","Клас може пояснити той самий об’єм у двох одиницях. Щоб визначити зростання, потрібне друге порівнюване показання."],
  recovery: ["إذا غاب الحجم بالمتر المكعّب، يطلب التعليم القراءة بوحدة عدّاد القطاع قبل التحويل.","If volume in cubic metres is missing, Education requests the meter reading in its contracted unit.","Якщо бракує об’єму в кубометрах, освітній сектор запитує показання лічильника в узгодженій одиниці."]
 },
 "emergency.teaching.summary": {
  rejection: "badApproval",
  heading: ["أيّ ملخّص يصلح للنقاش الصفّي؟","Which summary can the class discuss?","Яке зведення можна обговорити в класі?"],
  reading: ["يرسل فريق الطوارئ بعد الحادث ملخّصًا تدريبيًا مجمّعًا. تتضمّن الرسالة مرجع المصدر ومرجع الموافقة البشرية APR-DEMO-01.","After the incident, Emergency sends an aggregate training summary with a source reference and the human approval reference APR-DEMO-01.","Після події служба надзвичайних ситуацій надсилає навчальне зведення з посиланням на джерело та підтвердженням погодження APR-DEMO-01."],
  lesson: ["يختار الطالب المرجع الذي يجيز استخدام الملخّص في الحصّة، ثم يقرّر بصورة مستقلة ما يفعله بنسخة تفتقد الموافقة.","The learner identifies the reference authorising classroom use, then decides independently how to handle a copy missing approval.","Учень визначає посилання, яке дозволяє використання на уроці, а потім самостійно вирішує, що робити з копією без погодження."],
  outcome: ["يستطيع المعلّم فتح النقاش على النسخة المعتمدة. يشرح الطالب لماذا لا تكفي معرفة مصدر النص لمنح إذن استعماله.","The teacher can discuss the approved copy. The learner explains why knowing a text’s origin is insufficient to authorise its use.","Учитель може обговорити погоджену копію. Учень пояснює, чому відомого походження тексту недостатньо для дозволу."],
  recovery: ["عند غياب مرجع الموافقة يتوقّف النشاط. يستأنفه المعلّم بعد وصول نسخة تحمل مرجع الموافقة من فريق الطوارئ.","A missing approval reference blocks the activity. The teacher resumes it with an approved copy from Emergency.","Без посилання на погодження вправу зупинено. Учитель відновлює її після отримання погодженої копії."]
 },
 "agriculture.harvest.summary": {
  rejection: "badUnit",
  heading: ["كيف يصف الصفّ وزن محصول لم يُحصَد بعد؟","How should the class describe a crop before harvest?","Як описати масу врожаю до його збирання?"],
  reading: ["يرسل وكيل الزراعة توقّعًا قدره ٣٠ كغ لمنطقة وفترة محدّدتين. تحمل القراءة وسم التوقّع.","Agriculture sends a 30 kg forecast for a given zone and period. The reading is tagged as a forecast.","Аграрний сектор передає прогноз 30 кг для певного району й періоду. Показання має позначку прогнозу."],
  lesson: ["يكتب الطالب في دفتر المختبر «المحصول المتوقّع ٣٠٬٠٠٠ غرام»، ويحافظ على وصف التوقّع عند تغيير الوحدة.","The learner writes “forecast harvest, 30,000 grams” in the lab book, retaining the forecast label after conversion.","Учень записує «прогнозований урожай — 30 000 грамів» і зберігає позначку прогнозу після зміни одиниць."],
  outcome: ["يسأل المعلّم كيف نعرف الوزن الفعلي. يقترح الطالب مقارنة توقّع الزراعة بقياس ميداني بعد الحصاد.","The teacher asks how to find the actual weight. The learner proposes comparing the forecast with a measurement after harvest.","Учитель запитує, як дізнатися фактичну масу. Учень пропонує зіставити прогноз із вимірюванням після збирання."],
  recovery: ["إذا غاب وزن التوقّع بالكيلوغرام، يطلب التعليم القيمة من الزراعة قبل إجراء التحويل.","If forecast weight in kilograms is missing, Education requests it from Agriculture before conversion.","За відсутності прогнозованої маси в кілограмах освітній сектор запитує її до перерахунку."]
 },
 "SCN-harvest-market": {
  rejection: "badSource",
  heading: ["هل يكفي توقّع وزن الحصاد لإثبات وصول الشحنة؟","Does a harvest forecast prove that a shipment arrived?","Чи доводить прогноз урожаю, що вантаж доставлено?"],
  reading: ["يرسل وكيل الزراعة توقّع ٣٠ كغ ضمن سيناريو السوق. يربط معرّف السيناريو الرسالة بمسار السوق حتى عندما يتساوى الوزن مع مثال مختبر المدينة.","Agriculture sends a 30 kg forecast in the market scenario. Its scenario ID identifies the market workflow even when the weight matches the city lab example.","Аграрний сектор передає прогноз 30 кг у ринковому сценарії. Ідентифікатор відрізняє його від міської лабораторії навіть за однакової маси."],
  lesson: ["يحوّل الطالب الكمية إلى ٣٠٬٠٠٠ غرام متوقّع تجهيزها، ويحدّد ما يلزم للقول إن الشحنة وصلت.","The learner converts the expected quantity to 30,000 grams and identifies the evidence needed to confirm delivery.","Учень переводить очікувану кількість у 30 000 грамів і визначає, які докази підтвердили б доставку."],
  outcome: ["يستلم التعليم توقّع الحصاد عبر R25. وفي مسار الشركاء R07 يطلب فريق الزراعة من وكيل المواصلات T5 طريقًا للسوق ووقت وصول تقديريًا، ثم يوافق المزارع على خطة التوصيل. يشرح الطالب لماذا يحتاج إثبات التسليم إلى سجلّ وصول منفصل.","Education receives the harvest forecast through R25. In the partners’ R07 workflow, Agriculture requests a market route and ETA from transport agent T5, then the farmer approves the delivery plan. The learner explains why proof of delivery needs a separate arrival record.","Освітній сектор отримує прогноз урожаю через R25. У процесі R07 аграрний сектор запитує в транспортного агента T5 маршрут до ринку й орієнтовний час прибуття, а фермер погоджує план доставки. Учень пояснює, чому для підтвердження доставки потрібен окремий запис про прибуття."],
  recovery: ["إذا غاب مرجع مصدر التوقّع، يتوقّف الدرس إلى أن ترسل الزراعة توقّعًا موثّقًا لمسار السوق.","If the forecast lacks a source reference, the lesson waits for a documented forecast for the market workflow.","Якщо не вказано джерело прогнозу, урок очікує на підтверджений прогноз для ринкового сценарію."]
 }
};
const caseFor=(key,scenario)=>sectorCases[scenario===marketScenario&&key==='agriculture.harvest.summary'?marketScenario:key];
const caseLabels=[
 ['ما الذي يرسله الشريك؟','What does the partner send?','Що надсилає партнер?'],
 ['كيف يستخدمه الطالب؟','How does the learner use it?','Як учень використовує дані?'],
 ['من يستفيد من النتيجة؟','Who uses the result?','Хто використовує результат?'],
 ['متى نطلب تصحيح الرسالة؟','When is a correction needed?','Коли потрібне виправлення?']
];
