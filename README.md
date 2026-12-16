# مَيْدان | MAYDAN

**المدينة صفّك، والمستقبل قرارك.**
Your city. Your classroom. Your future.

[افتح الموقع](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/) · [شاهد الحصّة في دقيقة](https://github.com/momenarman-max/Maydan-/raw/refs/heads/main/docs/demo-v105/classroom.mp4) · [نزّل ملفات المشروع](https://github.com/momenarman-max/Maydan-/archive/refs/heads/main.zip) · [صور التجربة ونتائجها](docs/demo-v105/README.md) · [مساهمات الفريق](docs/R24-REVIEW.md#contribution-register)

[![مَيْدان، المدينة صفّك والمستقبل قرارك](social-preview.jpg)](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/)

**هل تكفي طاقة المدرسة لتشغيل مختبرين؟** اختر الطاقة على خريطة الخليل، ووزّع تشغيل المختبرين على ساعتين. قارن السحب بحدّ المدرسة، ثم اختبر قرارك عندما تحجب الغيوم ضوء الشمس.

## جرّب حصّة

من [رموز دروس المواد](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/index.html?view=class&tab=rooms) يختار المعلّم درسًا، ثم يشارك رمز الحصّة مع صفّه. تظهر الحصص المحفوظة تحت الرياضيات والعلوم واللغة العربية. لكل حصّة سجلّ إجابات مستقل.

من «انضمّ لحصّة» أدخل **٧ خانات لدرس مادّة** أو **٨ خانات لمهمّة مباشرة**. في الدرس المحفوظ يظهر عنوان الدرس قبل اختيار اسم العرض عند أوّل دخول كضيف. عند تسليم الإجابة يراها المعلّم. في المهمّة المباشرة يختار الطالب مشاركة ملخّص النتيجة بعد الحلّ. احتفظ برموز صفّك خارج المستودع العام.

| الدور | من أين تبدأ؟ | ماذا يحدث؟ |
| --- | --- | --- |
| الطالب | [المهمّات](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/) | اختر موقعًا أو انضمّ برمز. راجع قرارك، ثم احفظ بطاقة النتيجة أو شاركها مع المعلّم. |
| المعلّم | [مساحة المعلّم](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/district.html#teacher) | اختر المهمّة. افتح حصّة مباشرة بحساب معلّم، أو استورد بطاقات JSON على جهازك. |
| فريق المدينة | [مختبر البيانات](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/education-v8.html) | استورد ملف قطاع، وافحص الوحدة والفترة، وتابع عمل الوكلاء الخمسة. |
| لجنة التقييم | [مجلس الخليل](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/council.html) | جرّب أكثر من خطّة، وغيّر الظروف، ثم دافع عن قرارك بقراءة من الملف. |

تبدأ الواجهة بالعربية، وتليها الإنجليزية. تتوفّر الأوكرانية أيضًا في دروس المواد والقطاعات ومختبر البيانات.

## ماذا رأى المعلّم؟

في حصّة الطاقة على الموقع المنشور، دخل طالب تجريبي بالرمز، والآخر بالرابط. أجاب أحدهما بشكل صحيح من البداية، واحتاج الآخر محاولة إضافية. أصاب الاثنان في الحالة الجديدة. أُغلقت الحصّة بعد التصوير.

<img src="docs/demo-v105/screens/teacher.jpg" width="470" alt="لوحة المعلّم بعد وصول بطاقتين تجريبيتين">

**جرّب النتيجة دون فتح حصّة.** فكّ ضغط [ملفات البطاقات](docs/demo-v105/class-cards.zip)، ثم استورد مجلّد `valid` في مساحة المعلّم. جرّب مجلّد `checks` بعدها. يحتوي على نسخة مكرّرة وثلاثة ملفات مصمّمة لاختبار الرفض. [تفاصيل التجربة بالصور](docs/demo-v105/README.md)

## أدلّة التحقّق

| التجربة | النتيجة الموثّقة |
| --- | --- |
| [الموقع المنشور](docs/demo-v105/results/public.json) | إتمام المهمّات الثماني، وتجربة اللغات والرجوع وحاسبة المياه |
| [الوكلاء الخمسة](docs/demo-v105/results/public-agents.json) | ثماني حالات في سبعة قطاعات وست مؤسسات، مع تطبيق مستقل دون تلميح |
| [تبادل البيانات](docs/education-json-demo/RESULTS.md) | ٦٤ عمليّة إرسال لها سجلّات معالجة مطابقة في مركز محلي مع شركاء محاكين |
| [العمل دون شبكة](docs/demo-v105/results/district.json) | إكمال المهمّات الثماني وتنزيل بطاقات النتائج واستيرادها محليًا |
| [اختبارات الكود](https://github.com/momenarman-max/Maydan-/actions/workflows/ci.yml) | فحص قواعد الحساب والصلاحيات والحفظ والتكامل، ثم بناء المشروع |

البيانات تدريبية. يتطلّب اعتماد التكامل الخارجي تجربة مشتركة مع أصحاب الأنظمة وتوثيق الإقرارات من الطرفين.

[ملخّص التحقّق PDF](integration/RESULTS-ar.pdf) · [دليل الربط](integration/README.md) · [ورقة عمل الطاقة](docs/demo-v105/worksheet.pdf) · [دليل المياه](docs/water-study/field-guide-ar.pdf) · [تقرير الأنشطة بالعربية](experiment-report/experiments.pdf) · [English](experiment-report/en/experiments.pdf) · [Українська](experiment-report/uk/experiments.pdf)

## التشغيل

نزّل [ملفات المشروع](https://github.com/momenarman-max/Maydan-/archive/refs/heads/main.zip) وفكّ الضغط، أو استنسخ المستودع. من المجلّد الذي يحتوي على `package.json`، استخدم Node.js 22 أو أحدث وشغّل الأوامر التالية.

```sh
npm ci
npm test
npm run build
```

**للعمل دون إنترنت** افتح `dist/offline/start.html` بعد البناء. يمكنك نسخ مجلّد `dist/offline` كاملًا إلى جهاز آخر. تحتاج الحصّة المباشرة إلى خادم.

**لتجربة دورَي المعلّم والطالب** شغّل `npm run rehearse`، ثم افتح [حساب المعلّم التجريبي](http://127.0.0.1:4173/dev/district) و[صفحة الطالب](http://127.0.0.1:4173/) في نافذتين منفصلتين. تنتهي صلاحية رمز المهمّة المباشرة بعد ٤٥ دقيقة، وتستوعب الحصّة حتى ١٥٠ بطاقة.

[المهمّات والحصص](district/) · [الواجهات](frontend/) · [الخادم](server/) · [بيانات القطاعات](integration/fixtures/) · [الاختبارات](test/) · [إعادة تجربة المتصفّح](docs/demo-v105/README.md#إعادة-الاختبار)
