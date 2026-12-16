# الفرز | كيف نتحقّق من وحدة القياس؟

افتح [مختبر البيانات](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/education-v8.html) واختر مسار الفرز R24. نزّل الملفين التاليين وجرّب كلّ ملف على حدة.

| العيّنة | ما الذي يفحصه الوكيل؟ |
| --- | --- |
| [قراءة بوحدة مختلفة](../integration/review/r24-rejected.json) | تحتوي القراءة الثانية على `weight_g` بدل `weight_kg`. يجب تصحيح الوحدة قبل المقارنة. |
| [قراءتان بالكيلوغرام](../integration/review/r24-accepted.json) | زادت الكميّة من ٤٠ إلى ٦٧ كغ، أي ٢٧ كغ. استخدم القراءة الأولى لحساب نسبة الزيادة. |

يفحص [اختبار القطاعات](../integration/check-ui.mjs) حالة أخرى تختلف فيها المادّة بين القياسين. راجع [النتائج](demo-v105/results/public-agents.json) و[ملفات القطاعات](education-json-demo/RESULTS.md) للاطّلاع على بقية الحالات.

## Contribution register

يوثّق الجدول مسؤوليات الفريق ومثالًا من الملفات التي رفعها كل عضو إلى مستودع مَيْدان. يوضّح سجلّ Git مَن رفع الملف، وقد يشارك أكثر من عضو في تطويره.

| العضو | المسؤولية | مثال من المشروع | سجلّ الرفع |
| --- | --- | --- | --- |
| مؤمن | قيادة الفريق وربط القطاعات | [ربط البيانات](../integration/education-hub.js) | [dab80b6](https://github.com/momenarman-max/Maydan-/commit/dab80b64f67624e85eb3eab9d9483ee90e1b62a3) |
| محمود | تصميم الأنشطة | [الأنشطة التفاعلية](../frontend/scripts/lesson-labs.js) | [a0eaac0](https://github.com/momenarman-max/Maydan-/commit/a0eaac06fe44c7f7d10b7f5b2d3d057c2d400ea0) |
| محي الدين | التقييم وشاشة المعلّم | [تقارير المعلّم](../frontend/scripts/report.js) | [e1cd0b8](https://github.com/momenarman-max/Maydan-/commit/e1cd0b8af45f9e6ed650d1feb3cb3b9eef7577f9) |
| وديع | المناهج ودروس المواد | [دروس المواد](../frontend/scripts/subject-lessons.js) | [2e2cba8](https://github.com/momenarman-max/Maydan-/commit/2e2cba8d48fad01bd70e38fb233d1b30adbc2abc) |
| محمد | تلميحات الطالب ومتابعته | [تلميحات المياه](../frontend/scripts/water-hints.js) | [e7b326b](https://github.com/momenarman-max/Maydan-/commit/e7b326be969437439e05e87508b2e57cc388cd91) |
