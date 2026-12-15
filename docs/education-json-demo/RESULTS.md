# ملفات القطاعات في مختبر البيانات

[افتح المختبر](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/education-v8.html) · [نتائج الوكلاء](../demo-v105/results/public-agents.json) · [الشرح بالصور](../demo-v105/README.md)

اختر القطاع والسيناريو، ثم نزّل ملف العيّنة من الجدول واستورده. اختبرنا مثالًا خاطئًا في كلّ حالة، ثم صحّحنا المدخل وأكملنا النشاط والاختبار المستقل. الملفات المرتبطة أدناه سليمة. يصف العمود الأخير سبب رفض المثال الخاطئ المنفصل.

| النشاط | العلاقة | ملف العيّنة | مثال الرفض |
| --- | --- | --- | --- |
| الطاقة | R15 | [energy.consumption.summary.json](../../integration/fixtures/energy.consumption.summary.json) | فترتان مختلفتان |
| الفرز | R24 | [waste.collection.summary.json](../../integration/fixtures/waste.collection.summary.json) | مادّتان مختلفتان |
| المواصلات | R04 | [transportation.delay.summary.json](../../integration/fixtures/transportation.delay.summary.json) | توقيت غير صالح |
| الصحّة | R10 | [healthcare.capacity.summary.json](../../integration/fixtures/healthcare.capacity.summary.json) | وحدة غير متوافقة |
| المياه | R19 | [water.consumption.summary.json](../../integration/fixtures/water.consumption.summary.json) | وحدة غير متوافقة |
| الطوارئ | R23 | [emergency.teaching.summary.json](../../integration/fixtures/emergency.teaching.summary.json) | موافقة غير صالحة |
| الزراعة | R25 | [agriculture.harvest.summary.json](../../integration/fixtures/agriculture.harvest.summary.json) | وحدة غير متوافقة |
| السوق | R25 | [agriculture.harvest-market.json](../../integration/fixtures/agriculture.harvest-market.json) | مصدر غير مطابق |

## من القراءة إلى القرار

يتحقّق ED1 من المصدر والوحدة والفترة. يحدّد ED2 المهارة، ويبني ED3 النشاط من القراءات. يوجّه ED4 المتعلّم أثناء التدريب. يراجع ED5 التطبيق المستقل ويعرض النتيجة.

في تجربة الطاقة، قارن الطالب الزيادة بالقراءة الأولى. عقب إكمال النشاط ظهر إيصال المحاكاة لجدول الحصص. [تلميح التدريب](../demo-v105/screens/coaching.png) · [إيصال الطاقة](../demo-v105/screens/receipt.png)

[سجلّ التبادل](../demo-v105/results/exchanges.json) يوثّق قبول عشر رسائل ورفض ثماني عينات غير صالحة واكتشاف ثمانية تعارضات و٦٤ عملية إرسال مطابقة للمعالجة. جرت هذه التجربة على مركز محلي مع شركاء محاكين. [دليل الربط](../../integration/README.md)

للتحقّق من وحدة القياس جرّب [ملفّي الفرز](../R24-REVIEW.md). ولتجربة استيراد نتائج الطلبة من مساحة المعلّم استخدم [بطاقات الحصّة](../demo-v105/class-cards.zip).
