// Readiness only. This check never polls the inbox or sends a lesson.
const messages={
 check:['فحص الربط','Check connection','Перевірити зв’язок'],
 checking:['جارٍ فحص المركز وتسجيل الوكلاء…','Checking the Hub and agent registration…','Перевіряємо центр і реєстрацію агентів…'],
 HUB_NOT_CONFIGURED:[
  'الربط بانتظار تزويد الخادم بعنوان المركز ومفتاح قطاع التعليم. يمكنك متابعة التدريب بالملفات المحلية.',
  'Waiting for the Hub address and Education key on the server. Local practice files are available.',
  'Очікуємо адресу центру й ключ освіти на сервері. Можна працювати з локальними файлами.'],
 INVALID_HUB_CONFIG:['راجع عنوان مركز الإدارة ومفتاح التعليم على الخادم.','Check the Hub address and Education key on the server.','Перевірте адресу центру й ключ освіти на сервері.'],
 HUB_ACCESS_DENIED:['رفض المركز صلاحية التعليم. راجع مفتاح القطاع وصلاحياته مع الإدارة.','Hub access denied. Verify the Education key and permissions.','Доступ відхилено. Перевірте ключ і дозволи модуля освіти.'],
 HUB_PROTOCOL_ERROR:['ردّ المركز غير مطابق لمواصفات V3.0. راجع إصدار المركز وتوقيت الرد.','Unexpected Hub response. Check the V3.0 format and time.','Перевірте формат відповіді V3.0 та час центру.'],
 INVALID_CLOCK_POLICY:['تحقّق من توقيت الخادم وفترة صلاحية الرسائل.','Check the server time and message age limit.','Перевірте час сервера та термін дії повідомлень.'],
 INVALID_GIS_REGISTRY:['راجع سجلّ المناطق ومجموعات المنشآت على الخادم.','Check the server registry for zone and facility group IDs.','Перевірте реєстр зон і груп об’єктів на сервері.'],
 UNKNOWN_GIS_ID:['تعذّرت مطابقة المنطقة أو مجموعة المنشآت مع سجلّ GIS.','The zone or facility group is absent from the GIS registry.','Зону чи групу об’єктів не знайдено в реєстрі GIS.'],
 REGISTRATION_FAILED:['لم يؤكّد المركز تسجيل الوكلاء الخمسة. راجع قائمة الوكلاء المعتمدة.','Registration incomplete. Check all five agent IDs.','Перевірте реєстрацію п’яти агентів.'],
 HUB_UNAVAILABLE:['تعذّر الوصول إلى المركز. تحقّق من الاتصال ثم أعد الفحص.','Cannot reach the Hub. Check the connection and retry.','Перевірте з’єднання й повторіть спробу.'],
 rehearsal:['محاكاة محلية فقط. سُجّل الوكلاء الخمسة في مركز الاختبار المحلي.','Local simulation only. Five agents registered with the local test Hub.','Локальна симуляція. Зареєстровано п’ять агентів у тестовому центрі.'],
 ready:['المركز متاح وسُجّل الوكلاء الخمسة. زامن لمراجعة رسائل القطاعات وإقراراتها.','Hub ready. Five agents registered. Sync to check sector messages and receipts.','Центр доступний. Зареєстровано п’ять агентів. Синхронізуйте повідомлення та підтвердження.']
};
export function hubText(key){
 const lang=document.documentElement.lang.split('-')[0];
 return Object.hasOwn(messages,key)?messages[key][lang==='uk'?2:lang==='en'?1:0]:'';
}
export async function checkHubReadiness(){
 try{
  const response=await fetch('/health',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
  const body=await response.json();
  if(!response.ok){
   const reason=body?.error?.details?.reason;
   return typeof reason==='string'&&/^(?:HUB_|INVALID_|REGISTRATION_)/.test(reason)&&hubText(reason)?reason:'HUB_UNAVAILABLE';
  }
  if(body?.status!=='ok'||body.version!=='3.0'||!Number.isFinite(Date.parse(body.time)))return 'HUB_PROTOCOL_ERROR';
  const mode=response.headers.get('X-Education-Mode');
  return mode==='local-rehearsal'?'rehearsal':mode==='configured-hub'?'ready':'HUB_PROTOCOL_ERROR';
 }catch{return 'HUB_UNAVAILABLE'}
}
export function addHubCheck(sync,anchor){
 const button=document.createElement('button'),status=document.createElement('p');
 button.id='checkHub';button.type='button';status.id='hubReadiness';
 status.setAttribute('role','status');button.setAttribute('aria-controls',status.id);
 sync.before(button);anchor.after(status);
 let result='';
 function draw(){
  button.textContent=hubText('check');
  status.hidden=!result;status.textContent=hubText(result);
  status.classList.toggle('bad',!!result&&!['checking','ready','rehearsal'].includes(result));
 }
 draw();
 new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 // A previous probe is no longer current once a sync begins.
 sync.addEventListener('click',()=>{result='';draw()});
 button.onclick=async()=>{
  button.disabled=true;button.setAttribute('aria-busy','true');result='checking';draw();
  try{
   const state=await checkHubReadiness();
   if(result==='checking')result=state;
  }
  finally{
   button.disabled=false;button.removeAttribute('aria-busy');draw();
   if(result&&document.activeElement===button)status.scrollIntoView({block:'nearest'});
  }
 };
}
