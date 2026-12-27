(()=>{
  const strings={
    ar:{preparing:'يجري تجهيز الصفحة للعمل دون شبكة…',ready:'جاهز دون إنترنت. يمكنك إعادة فتح هذا الرابط وحل النشاط.',unavailable:'تعذّر تجهيز الصفحة دون شبكة. افتحها متصلًا وحاول مجددًا.',pending:'محفوظ على الجهاز. ستُرسل المحاولة عند عودة الاتصال وفتح هذه الصفحة.',sent:'وصلت الإجابة إلى سجلّ الصف.',sample:'أكّد الخادم استلام المحاولة التجريبية. لم تُضف إلى أي صفّ.',wrong:'راجع رمز الصف أو صلاحيته ثم أعد التسليم.',invalid:'أدخل عددًا صالحًا لكل إجابة.',storage:'تعذّر الحفظ على الجهاز. فعّل التخزين ثم أعد التسليم.',existing:'وصلت محاولة سابقة لهذا الرمز. احتفظ الصفّ بالنتيجة الأولى.',score:'النتيجة من 2'},
    en:{studentSpace:'Student workspace',back:'Water study',title:'Water balance in Bethlehem and Hebron',intro:'Domestic water supply in 2023. The two governorates share a supply system and are reported together.',supply:'Water supplied',use:'Water consumed',unit:'Both figures are in million cubic metres per year.',source:'Source · Palestinian Central Bureau of Statistics, 2023 water table',exercise:'Calculate water losses',loss:'How much water was lost, in million m³?',share:'What percentage of the supply was lost? Round to one decimal place.',mode:'Send result to',demo:'Public practice without a class record',classroom:'My class, using a water study code',code:'Private study code',privacy:'Your device keeps the answer until the server acknowledges it. Class mode temporarily saves the code with the answer.',submit:'Submit answer',again:'Start another attempt',preparing:'Preparing offline access…',ready:'Ready offline. Reopen this link to complete the task.',unavailable:'Offline preparation failed. Open this page online and try again.',pending:'Saved on this device. Reopen this page when online to send it.',sent:'Received by your class.',sample:'The server received the practice answer. No class record was created.',wrong:'Check your class code and its validity, then resubmit.',invalid:'Enter a valid number for each answer.',storage:'Device storage failed. Enable storage and submit again.',existing:'Your class kept the first submission for this code.',score:'Score out of 2'},
    uk:{studentSpace:'Простір учня',back:'Дослідження води',title:'Баланс води у Вифлеємі та Хевроні',intro:'Побутове водопостачання у 2023 році. Дві провінції мають спільну систему й подані разом.',supply:'Подано води',use:'Спожито води',unit:'Обидва показники подані в мільйонах м³ за рік.',source:'Джерело · Палестинське центральне бюро статистики, таблиця за 2023 рік',exercise:'Обчисліть втрати води',loss:'Скільки води втрачено, млн м³?',share:'Який відсоток поданої води втрачено? Округліть до десятих.',mode:'Куди надіслати результат',demo:'Публічна вправа без запису в класі',classroom:'До мого класу за кодом дослідження',code:'Особистий код дослідження',privacy:'Пристрій зберігає відповідь до підтвердження сервером. Для класу код тимчасово зберігається з відповіддю.',submit:'Надіслати відповідь',again:'Почати нову спробу',preparing:'Підготовка до роботи офлайн…',ready:'Готово до роботи офлайн. Відкрийте це посилання знову.',unavailable:'Не вдалося підготувати сторінку. Спробуйте знову онлайн.',pending:'Збережено на пристрої. Відкрийте сторінку за наявності мережі для надсилання.',sent:'Відповідь отримав ваш клас.',sample:'Сервер отримав тренувальну відповідь без запису в класі.',wrong:'Перевірте код класу та його чинність.',invalid:'Введіть число в кожне поле.',storage:'Не вдалося зберегти. Увімкніть сховище й спробуйте ще раз.',existing:'У класі залишено першу спробу для цього коду.',score:'Бал із 2'}
  };
  const get=id=>document.getElementById(id),form=get('work'),fields=form.elements;
  let lang='ar',theme='light';
  try{lang=localStorage.getItem('citylab-language')||lang;theme=localStorage.getItem('citylab-theme')||theme}catch{}
  lang=Object.hasOwn(strings,lang)?lang:'ar';
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  if(theme==='dark'||theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark';
  const {key,load,save,flush}=waterFieldDelivery,status=get('result');
  const words=document.querySelectorAll('[data-word]');
  for(const el of words)strings.ar[el.dataset.word]=el.textContent;
  let t=strings.ar;
  function changeLanguage(){
    const next=strings[document.documentElement.lang]||strings.ar;
    for(const el of words)el.textContent=next[el.dataset.word];
    for(const el of [get('ready'),status]){
      const key=Object.keys(t).find(k=>t[k]===el.textContent);
      if(key)el.textContent=next[key];
      else if(el===status&&el.textContent)paintResult(load(),next);
    }
    t=next;
    document.title=document.querySelector('h1').textContent;
  }
  window.addEventListener('city-language-change',changeLanguage);
  changeLanguage();
  function numeric(s){const n=s.trim().replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٫,]/,'.');return /^\d{1,6}(\.\d{1,3})?$/.test(n)?Number(n):NaN}
  function mode(){get('code-box').hidden=fields.mode.value!=='class';fields.code.required=!get('code-box').hidden}
  fields.mode.onchange=mode;
  function paintResult(item,copy){
    if(!item)return;
    status.textContent=item.state==='sent'?(item.duplicate?copy.existing:item.mode==='class'?copy.sent:copy.sample)+' '+copy.score+' · '+item.score:item.state==='invalid'?copy.wrong:copy.pending;
  }
  function paint(){
    const item=load();form.querySelector('fieldset').disabled=!!item&&item.state!=='invalid';
    get('again').hidden=item?.state!=='sent';
    if(!item){status.textContent='';mode();return}
    for(const k of ['loss','share','mode'])fields[k].value=item[k];
    mode();paintResult(item,t);
  }
  const draftKey=key+'-draft';
  if(!load()){
    try{
      const draft=JSON.parse(localStorage.getItem(draftKey));
      if(draft)for(const k of ['loss','share','mode'])fields[k].value=draft[k];
    }catch{}
  }
  form.oninput=()=>{
    if(load())return;
    try{localStorage.setItem(draftKey,JSON.stringify({loss:fields.loss.value,share:fields.share.value,mode:fields.mode.value}))}catch{}
  };
  form.onsubmit=e=>{
    e.preventDefault();const prev=load();if(prev&&prev.state!=='invalid')return paint();
    const loss=numeric(fields.loss.value),share=numeric(fields.share.value);
    if(!Number.isFinite(loss)||!Number.isFinite(share)){status.textContent=t.invalid;return}
    const item={id:crypto.randomUUID(),loss,share,mode:fields.mode.value,state:'pending'};
    if(item.mode==='class')item.code=fields.code.value.trim();
    try{save(item);localStorage.removeItem(draftKey)}catch{status.textContent=t.storage;return}
    fields.code.value='';paint();flush();
  };
  get('again').onclick=()=>{if(load()?.state!=='sent')return;localStorage.removeItem(key);form.reset();paint()};
  window.addEventListener('water-delivery',paint);window.addEventListener('storage',paint);
  paint();flush();
  async function prepare(){
    get('ready').textContent=t.preparing;
    try{
      if(navigator.serviceWorker.controller&&await caches.match('/water-field.html')){
        get('ready').textContent=t.ready;return;
      }
      const registration=await navigator.serviceWorker.register('/energy-offline-sw.js');
      const installing=registration.installing;
      if(installing)await new Promise((resolve,reject)=>{
        const check=()=>{if(installing.state==='activated')resolve();if(installing.state==='redundant')reject(Error())};
        installing.addEventListener('statechange',check);check();
      });
      await navigator.serviceWorker.ready;
      const cached=await caches.match('/water-field.html');
      if(!cached)throw Error();
      get('ready').textContent=t.ready;
    }catch{get('ready').textContent=t.unavailable}
  }
  prepare();
})();
