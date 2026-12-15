const errorLabels={
  water:'حساب كمية المياه الموفَّرة',waste:'حساب الزيادة بين الوزنين',health:'قراءة ساعة بدء اللقاء',
  crisis:'حساب مدة إغلاق الطريق',energy:'حساب الطاقة المستهلكة'
};
function learningSignals(record){
  const e=Object.fromEntries(record.rows),writing=record.activity==='shelter';
  const outcome=e['نتيجة المتابعة'], submitted=!!outcome&&outcome!=='بانتظار المحاولة المستقلة';
  const errors=[];
  if(writing){
    const missing=(e['مؤشرات تحتاج مراجعة']||'').split('، ');
    for(const [indicator,label] of [['الموقع','غياب الموقع المقترح'],['رقم من البيانات','غياب دليل رقمي'],['سبب الأولوية','غياب تعليل الأولوية']]){
      if(missing.includes(indicator))errors.push(label);
    }
  }else{
    const issues=e['مراجعة المحاولة الأولى']||'';
    if(issues.includes('والصحيح'))errors.push(errorLabels[record.activity]);
    if(issues.includes('الاختيار الموافق'))errors.push('اختيار '+({water:'الحديقة',waste:'المادة',health:'المركز',crisis:'الطريق',energy:'المبنى'}[record.activity])+' غير المناسب');
  }
  return {errors,submitted,passed:submitted&&(writing?record.grade==='pass':outcome==='حلّ المسألة الجديدة باستقلالية.'),ungraded:writing&&submitted&&!record.grade};
}
