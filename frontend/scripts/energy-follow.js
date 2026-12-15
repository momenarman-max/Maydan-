function energyFollowPanel(student,key,invite=null){
  const host=document.createElement('section');document.querySelector('main').append(host);
  host.dataset.entrance='fade';
  let signature='',busy=false;
  const focus={choice:'اخترت القاعة ذات القدرة الأعلى. قارن ساعات التشغيل أيضًا، ثم احسب استهلاك كل قاعة.',unit:'راجع الفرق بين وحدة القدرة ووحدة الطاقة المستهلكة خلال الزمن.',values:'احسب طاقة كل قاعة بضرب قدرتها في عدد ساعات التشغيل.'};
  function add(parent,tag,text){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
  async function refresh(){
    const item=readStore(key,null);
    if(busy||!navigator.onLine||(!invite&&item?.status!=='sent'))return;
    const endpoint='/api/hebron-energy?id='+encodeURIComponent(invite?invite.id:item.answer.id)+(invite?'&student='+encodeURIComponent(invite.student):'')+'&follow=';
    const headers={...(invite?{'X-Energy-Invite':invite.pass}:{'X-Learner-Key':student.token}),'Content-Type':'application/json'};
    busy=true;
    try{
      const res=await fetch(endpoint+'status',{headers});if(!res.ok)return;
      const {follow:f}=await res.json(),sig=JSON.stringify(f);
      if(sig===signature)return;signature=sig;host.dataset.motionCue=String(Number(host.dataset.motionCue||0)+1);host.replaceChildren();if(!f)return;
      const retention=Boolean(f.delay?.open);
      if(f.delay){
        for(const elem of document.querySelector('main').children)if(elem!==host&&elem.tagName!=='A')elem.hidden=true;
        if(f.delay.answer){add(host,'h2','اكتملت متابعة اليومين');add(host,'p','وصلت إجابتك المستقلة إلى المعلّم.');return}
        if(!retention){add(host,'h2','مهمّة طاقة بعد يومين');add(host,'p','موعد الإتاحة بتوقيت الخليل: '+new Date(f.delay.due).toLocaleString('ar-PS',{timeZone:'Asia/Hebron'}));return}
      }
      if(f.solo&&!retention){add(host,'h2','نتيجة المسألة المستقلة');add(host,'p',f.solo.correct?'حللت المسألة الجديدة دون تلميح.':'تحتاج المسألة الجديدة إلى مراجعة مع المعلّم.');return}
      const solo=Boolean(f.repair?.correct),names=retention?['قاعة اللغات','قاعة التصميم']:solo?['قاعة الرسم','قاعة الموسيقى']:['قاعة الحاسوب','قاعة القراءة'];
      add(host,'h2',retention?'متابعة اليومين · مسألة مستقلة':solo?'مسألة جديدة دون تلميح':'تمرين من المعلّم على غلطتك');
      if(!solo&&!retention)add(host,'p',focus[f.focus]);
      add(host,'p',retention?'قاعة اللغات قدرتها ٧ كيلوواط وتعمل ساعتين. قاعة التصميم قدرتها ٣ كيلوواط وتعمل ٦ ساعات.':solo?'قاعة الرسم قدرتها ٣ كيلوواط وتعمل ٥ ساعات. قاعة الموسيقى قدرتها ٦ كيلوواط وتعمل ساعتين.':'قاعة الحاسوب قدرتها ٦ كيلوواط وتعمل ساعة. قاعة القراءة قدرتها ٢ كيلوواط وتعمل ٥ ساعات.');
      if(!retention&&!solo&&f.repair)add(host,'p','راجع القيم والوحدة والقاعة المختارة وأعد المحاولة.');
      const form=add(host,'form','');
      function control(label,key,options){
        const l=add(form,'label',label),e=add(l,options?'select':key==='reason'?'textarea':'input','');
        e.name=key;e.required=true;
        if(options){for(const [v,n] of [['','اختر'],...options])add(e,'option',n).value=v}
        else if(key==='reason')e.maxLength=500;
        else{e.inputMode='decimal';e.pattern='[0-9٠-٩]+([.٫][0-9٠-٩]+)?'}
      }
      names.forEach((n,i)=>control('استهلاك '+n,i?'right':'left'));
      control('وحدة الاستهلاك','unit',[['kw','كيلوواط'],['kwh','كيلوواط ساعة']]);
      control('الأكثر استهلاكًا','choice',[['left',names[0]],['right',names[1]]]);
      control('فسّر اختيارك','reason');const button=add(form,'button','تسليم الإجابة'),msg=add(host,'p','');
      form.onsubmit=async ev=>{
        ev.preventDefault();button.disabled=true;const a=Object.fromEntries(new FormData(form));
        for(const k of ['left','right'])a[k]=Number(a[k].replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace('٫','.'));
        try{
          const response=await fetch(endpoint+(retention?'retention':solo?'solo':'repair'),{method:'POST',headers,body:JSON.stringify(a)});
          if(!response.ok)throw Error();signature='';await refresh();
        }catch{msg.textContent='تعذّر التسليم. تأكّد من الاتصال وأعد المحاولة.';button.disabled=false}
      };
    }finally{busy=false}
  }
  const check=()=>refresh().catch(()=>{});window.addEventListener('energy-delivery',check);window.addEventListener('online',check);setInterval(check,4000);check();
}
