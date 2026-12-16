# الفرز | كيف نتحقّق من وحدة القياس؟

افتح [مختبر البيانات](https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/education-v8.html) واختر مسار الفرز R24. نزّل الملفين التاليين وجرّب كلّ ملف على حدة.

| العيّنة | ما الذي يفحصه الوكيل؟ |
| --- | --- |
| [قراءة بوحدة مختلفة](../integration/review/r24-rejected.json) | تحتوي القراءة الثانية على `weight_g` بدل `weight_kg`. يجب تصحيح الوحدة قبل المقارنة. |
| [قراءتان بالكيلوغرام](../integration/review/r24-accepted.json) | زادت الكميّة من ٤٠ إلى ٦٧ كغ، أي ٢٧ كغ. استخدم القراءة الأولى لحساب نسبة الزيادة. |

يفحص [اختبار القطاعات](../integration/check-ui.mjs) حالة أخرى تختلف فيها المادّة بين القياسين. راجع [النتائج](demo-v105/results/public-agents.json) و[ملفات القطاعات](education-json-demo/RESULTS.md) للاطّلاع على بقية الحالات.

## Contribution register

The table connects the proposed team roles to the current implementation. A file link identifies the work area. It does not establish individual authorship.

| Member | Role shown on the site | Artifact and attribution |
| --- | --- | --- |
| مؤمن · Momen | Cross-sector integration | Git records Momen.N.Arman as author of the [four-scenario integration change](https://github.com/momenarman-max/EduVerse-AI/commit/6b6f889debba4bd1bfe2c79b01b8064bff4097df). |
| وديع | Curriculum | [Subject lesson definitions](../frontend/scripts/subject-lessons.js). Individual authorship pending evidence. |
| محمود | Activity design | [Interactive lesson activities](../frontend/scripts/lesson-labs.js). Individual authorship pending evidence. |
| محمد | Guidance | [Guidance and hints](../frontend/scripts/water-hints.js). Individual authorship pending evidence. |
| محيي | Assessment and teacher view | [Teacher report implementation](../frontend/scripts/report.js). Individual authorship pending evidence. |
