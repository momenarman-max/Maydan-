
(()=>{
 registerCityTranslations([
  ['غرفة العرض','Review room (Arabic)','Зала демонстрації (арабською)'],
  ['تقرير التقدّم في المواد','Subject progress report (Arabic)','Звіт про успішність (арабською)'],
  ['جرّب مجلس الخليل ٢٠٣٠','Hebron 2030 challenge (Arabic)','Хеврон 2030 (арабською)'],
  ['مجلس الخليل ٢٠٣٠ · دليل المعلّم','Hebron 2030 · Teacher guide (Arabic)','Хеврон 2030 · Для вчителя (арабською)']
 ]);
 const get=id=>document.getElementById(id);
 const actions=get('student-actions');
 // The inbox and profile keep their existing handlers and student identity.
 const inbox=profileButton.previousElementSibling;
 if(inbox?.classList.contains('outline')&&inbox.tagName==='BUTTON')actions.append(inbox);
 actions.append(profileButton);
 const sections={city:get('map-work'),hebron:get('hebron'),agents:get('agents')};
 function route(move){
   const hash=location.hash.slice(1),city=Object.hasOwn(sections,hash);
   // Keep shared classroom links and activity tokens intact.
   if(hash==='institutionRoutes'){location.replace('sectors.html#institutions');return}
   if(hash==='teaching'){location.replace('district.html#teacher');return}
   if((hash==='home'||!hash)&&!location.search){location.replace('district.html');return}
   get('student-space').hidden=city;get('city-space').hidden=!city;
   if(city)get('city-route-hint').textContent={city:'اختر موقعًا على الخريطة لتشاهد كيف تتحوّل بياناته إلى سؤال للطلاب.',hebron:'تابع بلاغات المدينة، ثم راجع خطة المؤسسة وكيف يصل البديل التعليمي للطلاب.',agents:'تتبّع الطلب من فريق المدينة إلى المدرسة، ثم شاهد كيف يستفيد الطالب والمعلّم من الردّ.'}[hash];
   for(const [id,node] of Object.entries(sections))node.hidden=id!==hash;
   document.querySelectorAll('.city-sections a').forEach(a=>{
     if(a.hash===location.hash)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
   });
   if(move&&(city||hash==='lessons'))window.scrollTo({top:0,behavior:'instant'});
 }
 window.addEventListener('hashchange',()=>route(true));
 document.addEventListener('schooldelivery',()=>{if(location.hash!=='#city'){location.hash='city';route(false)}},true);
 route(false);
 if(Object.hasOwn(sections,location.hash.slice(1)))window.addEventListener('load',()=>route(true),{once:true});
})();
