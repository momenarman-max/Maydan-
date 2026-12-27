(()=>{
  const share=new URLSearchParams(location.hash.slice(1));
  if(share.has('follow')){
    for(const elem of document.querySelector('main').children)if(elem.tagName!=='A')elem.hidden=true;
    energyFollowPanel(null,'',{id:share.get('id'),student:share.get('student'),pass:share.get('follow')});return;
  }
  const form=document.querySelector('form'),status=document.querySelector('#status');
  let student=readStore('citylab-learner',null);
  if(!student){student={name:'',token:crypto.randomUUID()};appStore.setItem('hebron-energy-guest',appStore.getItem('hebron-energy-guest')||student.token);student.token=appStore.getItem('hebron-energy-guest')}
  const key=EnergyDelivery.prefix+student.token,draftKey=key+'-draft';
  const fields=form.elements;
  function invalid(field,missing){
    const messages=missing?{ar:'أكمل هذا الحقل',en:'Complete this field',uk:'Заповни це поле'}:
      {ar:'أدخل عددًا صالحًا',en:'Enter a valid number',uk:'Введи коректне число'};
    field.setCustomValidity(messages[document.documentElement.lang]||messages.ar);field.reportValidity();
  }
  window.addEventListener('city-language-change',()=>{
    for(const field of form.querySelectorAll('input,textarea'))field.setCustomValidity('');
  });
  function net(){document.querySelector('#network').textContent=navigator.onLine?'متصل بالشبكة':'دون اتصال · يمكنك متابعة الحلّ'}
  function paint(){
    net();const item=readStore(key,null);
    if(!item?.answer||!['sent','pending'].includes(item.status))return;
    if(status.dataset.motionCue!==item.status)status.dataset.motionCue=item.status;
    const a=item.answer;for(const k of ['name','science','arts','choice','unit','reason'])fields[k].value=a[k];
    form.querySelector('fieldset').disabled=true;
    status.textContent=item.status==='sent'?'وصلت إجابتك إلى المعلّم.':'إجابتك محفوظة على هذا الجهاز. ستُرسل تلقائيًا عند عودة الاتصال وفتح المنصّة.';
  }
  function values(){return Object.fromEntries(new FormData(form))}
  const draft=readStore(draftKey,{});
  fields.name.value=student.name;for(const [k,v] of Object.entries(draft))if(fields[k])fields[k].value=v;
  form.oninput=()=>{appStore.setItem(draftKey,JSON.stringify(values()));for(const i of form.querySelectorAll('input,textarea'))i.setCustomValidity('')};
  form.onsubmit=e=>{
    e.preventDefault();if(readStore(key,null)?.answer){paint();return}
    const a=values();
    for(const k of ['name','reason']){a[k]=a[k].trim();if(!a[k])return invalid(fields[k],true)}
    for(const k of ['science','arts']){
      const n=a[k].trim().replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[٫,]/,'.');
      if(!/^\d+(\.\d+)?$/.test(n)||!Number.isFinite(Number(n)))return invalid(fields[k],false);
      a[k]=Number(n);
    }
    if(!readStore('citylab-learner',null))appStore.setItem('citylab-learner',JSON.stringify({name:a.name,token:student.token}));
    a.id=crypto.randomUUID();appStore.setItem(key,JSON.stringify({status:'pending',answer:a,token:student.token}));appStore.removeItem(draftKey);
    paint();EnergyDelivery.flush();
  };
  for(const e of ['offline','online','energy-delivery'])window.addEventListener(e,paint);paint();EnergyDelivery.flush();energyFollowPanel(student,key);
})();
