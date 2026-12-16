# مَيْدان | ماذا وصل إلى المعلّم؟

[شاهد التجربة في دقيقة](https://github.com/momenarman-max/EduVerse-AI/raw/refs/heads/main/docs/demo-v105/classroom.mp4) · [تصفّح الصور والشرح بصيغة PDF](classroom.pdf) · [نزّل ملفات التجربة](https://github.com/momenarman-max/EduVerse-AI/raw/refs/heads/main/docs/demo-v105/class-cards.zip) · [افتح الموقع](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/)

تُظهر [لقطة المعلّم الأصلية](screens/teacher.jpg) نتيجة الحصّة المنشورة. أعدنا الخطوات بالهوية الجديدة في [بروفة محلية منفصلة](results/brand-demo.json) لتصوير الفيديو وخطوات الدخول والتسليم والاستيراد. يظهر في البروفة رمز مختلف، وأغلقنا الحصّتين بعد الاختبار. [شاشة البروفة](screens/rehearsal.jpg) · [نتائج التحقّق من إصدار مَيْدان المنشور](results/public.json)

في ١٢ كانون الأول ٢٠٢٦، فتحنا حصّة طاقة على الموقع المنشور. دخل طالب تجريبي بالرمز، ودخل الثاني من رابط الدعوة. اختار الثاني طقسًا مشمسًا ثم أعاد التجربة تحت الغيوم. بعد مشاركة النتيجتين ظهر على شاشة المعلّم أن طالبًا واحدًا أصاب من البداية، وأن الاثنين أصابا في الحالة الجديدة.

<img src="screens/teacher.jpg" alt="لوحة المعلّم المنشورة بعد استلام البطاقتين" width="540">

**انتهت الحصّة.** الرموز الظاهرة في الصور مغلقة. أعاد الرابط حالة `404` عند فتحه من جلسة جديدة. جميع الإجابات تدريبية. يختبر هذا المثال سلوك المنصّة ولا يقيس أثرًا تعليميًا على طلّاب حقيقيين.

[الدخول](screens/join.jpg) · [تعديل القرار](screens/retry.jpg) · [تأكيد المشاركة](screens/sent.jpg) · [محاولة الدخول بعد الإغلاق](screens/closed.jpg) · [سجلّ الإرسال](results/students.json) · [نتيجة الإغلاق](results/closed.json)

## جرّب الاستيراد بنفسك

1. فكّ ضغط [حزمة البطاقات](https://github.com/momenarman-max/EduVerse-AI/raw/refs/heads/main/docs/demo-v105/class-cards.zip). استخدم نافذة خاصة جديدة حتى تبدأ من سجلّ فارغ.
2. افتح [مساحة المعلّم](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/district.html#teacher)، واختر الطاقة ثم «استيراد البطاقات». حدّد ملفات `valid` التسعة. تضمّ المجموعة [بطاقة بمحاولة واحدة](cards/energy-first.json) و[بطاقة بمحاولتين](cards/energy.json) للطاقة وبطاقة لكلّ من المهمّات السبع الأخرى.
3. استورد الملفات الأربعة في `checks`. توقّع نسخة مكرّرة ورفض الملفات الثلاثة المتبقية. أحدها مبتور، والثاني يشير إلى مهمّة مجهولة، والثالث يبلغ حجمه ٤٠٩٦ بايت وهو عند حدّ الرفض.
4. استورد ملفات `valid` مرّة أخرى وتحقّق من ثبات النتيجة. بدّل المهمّة في قائمة المعلّم لترى كلّ مجموعة على حدة.

في اختبارنا جمعنا الملفات الثلاثة عشر في دفعة واحدة، ثم أعدنا استيراد الملفات التسعة السليمة. أعدنا الاختبار أيضًا من النسخة المضغوطة بعد فكّها.

| العملية | أُضيفت | مكرّرة | غير صالحة |
|---|---:|---:|---:|
| [الدفعة الأولى](screens/import.jpg) | ٩ | ١ | ٣ |
| [إعادة الاستيراد](screens/duplicate.jpg) | ٠ | ٩ | ٠ |

بقيت الأعداد محفوظة بعد تحديث الصفحة. عند اختيار ٢٠١ ملفًا طلب الموقع الاكتفاء بـ٢٠٠ في الدفعة الواحدة. [تفاصيل فحص الملفات](results/imports.json) · [نتيجة فحص حزمة التنزيل وبصمتها](results/archive.json)

## ما الذي جرّبناه على الموقع المنشور؟

| المسار | ما تحقّقنا منه | الدليل |
|---|---|---|
| الحصّة | رفض الرمز الناقص، وقبول الأحرف الصغيرة والرابط، وتأكيد وصول المشاركتين وتعطيل زرّ الإرسال بعد النجاح | [الطالبان](results/students.json) · [شاشة المعلّم](screens/teacher.jpg) |
| المهمّات | إنهاء المهمّات الثماني على شاشة بعرض ٣٩٠ بكسل وفتح ١١ وجهة فرعية وتجربة الرجوع والروابط القديمة | [النتيجة](public-result.png) · [التقرير](results/public.json) |
| اللغات والحاسبة | الاحتفاظ بالمدخل بين العربية والإنجليزية وتبديل الأوكرانية في الدروس وحساب ٢٥٪ في مثال المياه | [حاسبة المياه](water.png) · [الرئيسية](home.png) |
| الوكلاء الخمسة | ثماني حالات في سبعة قطاعات وست مؤسسات. جرّبنا الخطأ والتلميح والتقييم المستقل دون تلميح، ثم استيراد ملفات القطاعات وحل النسخ المنزّلة دون شبكة | [نتائج كل وكيل وملف](results/public-agents.json) · [ملفات القطاعات](../../integration/fixtures) |

ملف القطاع يدخل إلى نشاط البيانات، أمّا بطاقة الطالب فتدخل إلى مساحة المعلّم. يمكن مقارنة [بيانات استهلاك الطاقة](../../integration/fixtures/energy.consumption.summary.json) مع [بطاقة قرار الطالب](cards/energy.json) لرؤية الفرق.

## التجارب المحلية على النسخة نفسها

| التجربة | النتيجة | الدليل |
|---|---|---|
| ثماني حصص مستقلة | بقي العدّاد صفرًا قبل المشاركة. استعدنا حصّة الطاقة بعد التحديث، وأغلقنا كل حصّة وجرّبنا رابطها مجددًا | [سجلّ الحصص](results/rehearsal.json) |
| دروس المواد | دعوة طالب بجلسة منفصلة، تسليم تعليل، سؤال خروج، تسجيل تقييم المعلّم وبقاء الإجابة بعد التحديث | [صورة التقييم](screens/assessment.jpg) · [سجلّ الحصّة](results/invite.json) |
| الطاقة والمياه | تسليم الطاقة بعد عودة الاتصال. احتساب درجتين من درجتين في تجربة فاقد المياه | [الطاقة](screens/energy-field.jpg) · [المياه](screens/water-field.jpg) |
| مجلس الخليل | ثماني حالات متصلة بالخادم المحلي وثمانٍ دون شبكة، مع تغيير القرارات وحفظ الحجّة وتنزيلها | [السجلّ](results/council.json) · [مثال للطباعة](council.pdf) |
| فرق المدينة | ٦٤ عملية إرسال لها سجلات معالجة مطابقة، و١٠ رسائل بيانات مقبولة. اختبرنا رفض رسالة غير صالحة وكشف نسخة متعارضة لكل حالة | [سجلّ التبادل](results/exchanges.json) · [إيصال الطاقة](screens/receipt.png) · [التلميح](screens/coaching.png) |
| متابعة المعلّم | مقارنة سجلّين تدريبيين، استعادة أربعة سجلّات من ملف، والتحقّق من تعارض التحديثات | [فحص المتابعة](results/review.json) · [تقرير المعلّم](teacher-report.pdf) · [الوكلاء](screens/agents.jpg) |
| أحجام الشاشة والعمل دون اتصال | أنشطة الوكلاء بعرض ٣٩٠ و١٣٦٦ بكسل، وإتمام المهمّات الثماني دون شبكة واستيراد بطاقاتها | [الهاتف](results/agents.json) · [الحاسوب](results/desktop.json) · [دون شبكة](results/district.json) · [ورقة عمل](worksheet.pdf) |

شغّلنا مركز تبادل محليًا مع شركاء محاكين. بقي حقل الاعتماد الخارجي `external_approval` فارغًا. لا تثبت هذه التجربة اتصالًا فعليًا بخوادم فرق أخرى. [سجلّ اختبارات الكود، ٣٢ ناجحة من ٣٢](results/automated.txt)

## إعادة الاختبار

[كود المشروع](../../) · [جميع السجلّات](results) · [صور الخطوات](screens)

شغّل الأوامر التالية من جذر المستودع باستخدام Node.js 24. احفظ النتائج الجديدة في مجلّد منفصل. اترك الخادم يعمل أثناء تنفيذ المجموعة الثانية.

```sh
npm ci
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm test
npm run build
node dev.mjs --prebuilt --rehearsal
```

في نافذة ثانية، استخدم المنفذ الذي أعلنه الخادم. المنفذ الافتراضي هو 4173.

```sh
node integration/check-showcase.mjs http://127.0.0.1:4173 run rehearsal
node integration/check-class-invite.cjs run
node integration/check-council.mjs http://127.0.0.1:4173 run/results/council.json run/council.pdf
node integration/check-district.mjs http://127.0.0.1:4173 run/district
node integration/check-live.mjs http://127.0.0.1:4173 run/team
node integration/check-review.mjs http://127.0.0.1:4173 run/review
node integration/check-ui.mjs http://127.0.0.1:4173 run/results/desktop.json 1366
```

لفحص الموقع المنشور استخدم [اختبار التصفّح](../../integration/check-public.py) مع Python وPlaywright وChromium. يمكن تشغيل [اختبار الوكلاء](../../integration/check-ui.mjs) بعنوان الموقع المنشور أيضًا. قد تتغيّر النتائج مع تغيّر الإصدار المنشور.

```sh
python -m pip install playwright
python -m playwright install chromium
python integration/check-public.py run
node integration/check-ui.mjs https://madinati-city-learning-lab.wael2yasser3.chatgpt.site run/results/public-agents.json 390
```

لإعادة تجربة الطالبين، افتح حصّة طاقة جديدة مخصّصة للاختبار بحساب معلّم. عيّن متغيّر البيئة `DEMO_ROOM` برمزها في جلسة الطرفية فقط. شغّل `students` مرة واحدة، وراجع العدّادات ثم أنهِ الحصّة من لوحة المعلّم قبل تشغيل `closed`. يستخدم `imports` بطاقتَي الطاقة الناتجتين ويجمع بقيّة البطاقات تلقائيًا. احتفظ بصور الرمز محليًا حتى تتأكّد من إغلاق الحصّة.

```sh
node integration/check-showcase.mjs https://madinati-city-learning-lab.wael2yasser3.chatgpt.site run students
# Close the dedicated test class in the teacher panel before continuing.
node integration/check-showcase.mjs https://madinati-city-learning-lab.wael2yasser3.chatgpt.site run closed
node integration/check-showcase.mjs https://madinati-city-learning-lab.wael2yasser3.chatgpt.site run imports
```
