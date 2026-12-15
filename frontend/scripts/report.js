const experimentStages = [
  {id:'first', label:'الغلطة الأولى'},
  {id:'hint', label:'تلميح المرشد'},
  {id:'final', label:'نتيجة المعلّم'}
];

const experimentCaptions = {
  shelter: [
    'اختارت نور موقف المدرسة من غير رقم يدعم الأولوية.',
    'سألها المرشد كيف تؤثّر المقارنة بين ١٢٠ منتظرًا عند المدرسة و٧٠ عند المركز الصحي في قرارها.',
    'في الحيّ الجديد اختارت نور المكتبة واستدلّت بعدد المنتظرين. قرأ المعلّم التوصية وقدّرها «حجّة مدعومة ومفسّرة».'
  ],
  water: [
    'أدخلت نور ٢٥ و٣٠ لترًا. نقلت نسبتي التوفير إلى خانتي الكمية واختارت الورد.',
    'طلب المرشد ضرب النسبة في استهلاك كل حديقة. صحّحت نور الوفر إلى ٢٠٠ لتر للزيتون و١٥٠ للورد.',
    'في المسألة الجديدة حسبت نور ١٢٠ لترًا للزيتون و١٣٥ للورد، واختارت الورد دون مساعدة.'
  ],
  waste: [
    'قارنت نور الوزنين النهائيين، ٩٠ و٥٥ كغ، واختارت الورق.',
    'طلب المرشد طرح الوزن الأول من الأخير لكل مادة، ثم مقارنة الزيادتين.',
    'في الجدول الجديد زاد الورق ٣٥ كغ والبلاستيك ١٠ كغ. اختارت نور الورق باستقلالية.'
  ],
  health: [
    'أدخلت نور ساعتي انتهاء اللقاءين، ١٢ و١٣، في خانتي البدء.',
    'وجّهها المرشد إلى عمود البدء في إعلان كل مركز.',
    'قرأت نور الموعدين الجديدين، ٨ للشرق و١١ للغرب، وحدّدت أن لقاء الشرق يبدأ أولًا.'
  ],
  crisis: [
    'حسبت نور إغلاق طريق السوق من ٨:٥٠ إلى ٩:١٠ على أنه ٦٠ دقيقة.',
    'طلب المرشد حساب الدقائق حتى رأس الساعة، ثم إضافة ما بقي حتى الفتح.',
    'اختارت نور الطريق الصحيح لكنها أدخلت ٨٥ دقيقة بدل ٤٥. ظهر للمعلّم اقتراح بتقسيم الفترة على خط زمني.'
  ],
  energy: [
    'أدخلت نور قدرة الجهازين، ٣ و٢، بوصفها الطاقة المستهلكة واختارت المكتبة.',
    'طلب المرشد ضرب القدرة في ساعات التشغيل لكل مبنى. عدّلت نور الناتجين إلى ٦ و١٠ كيلوواط ساعة.',
    'حسبت نور ١٢ كيلوواط ساعة للمكتبة و٨ للمسرح، ثم اختارت المسرح. حدّدت شاشة المعلّم الخطأ في الاختيار.'
  ]
};

function addExperimentReportButton(onOpen){
  const button=el('button','تقرير التجارب');
  button.classList.add('report-link');
  button.onclick=onOpen;
}

function openExperimentReport(initialActivity){
  const viewer=document.createElement('dialog');
  viewer.className='experiment-viewer';viewer.dataset.entrance='scale';
  viewer.setAttribute('aria-labelledby','experiment-title');
  document.body.append(viewer);
  const close=make(viewer,'button','العودة لشاشة المعلّم');
  close.className='report-back';
  close.onclick=()=>viewer.close();
  make(viewer,'h2','تقرير التجارب').id='experiment-title';
  make(viewer,'p','مراحل من محاولات نور التدريبية.');
  const cover=document.createElement('img');
  cover.className='report-cover';
  const tools=make(viewer,'div');tools.className='report-tools';
  const picker=make(make(tools,'label','اختر النشاط'),'select');
  for(const entry of catalogue){
    make(picker,'option',cases[entry.id]?.title||entry.title).value=entry.id;
  }
  picker.value=Object.hasOwn(experimentCaptions,initialActivity)?initialActivity:'shelter';
  const download=make(tools,'a','تنزيل التقرير الكامل (PDF)');
  download.download='';
  const stages=make(viewer,'div');stages.className='report-stages';
  stages.setAttribute('role','group');stages.setAttribute('aria-label','مرحلة التجربة');
  const figure=make(viewer,'figure');
  const caption=make(figure,'figcaption');caption.setAttribute('aria-live','polite');
  figure.dataset.entrance='fade';
  const image=make(figure,'img');
  const buttons=experimentStages.map((stage,index)=>{
    const button=make(stages,'button',stage.label);
    button.onclick=()=>render(index);
    return button;
  });
  const preview=make(viewer,'details');preview.className='cover-preview';make(preview,'summary','معاينة غلاف التقرير');preview.append(cover);
  preview.open=true;
  const layout=make(viewer,'div');layout.className='report-layout';
  const evidence=make(layout,'div');evidence.append(stages,figure);layout.append(preview);
  let selectedStage=0;
  function render(index){
    const cue=picker.value+'-'+index;if(figure.dataset.motionCue!==cue)figure.dataset.motionCue=cue;
    selectedStage=index;
    const id=picker.value, stage=experimentStages[index];
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
    caption.textContent=experimentCaptions[id][index];
    image.alt=stage.label+' في نشاط '+cityLanguage.sourceText(picker.selectedOptions[0])+' — '+experimentCaptions[id][index];
    updateFiles();
  }
  function updateFiles(){
    const lang=document.documentElement.lang;
    const folder='/experiment-report/'+(lang==='en'||lang==='uk'?lang+'/':'');
    if(cover.getAttribute('src')!==folder+'cover.jpg'){
      cover.src=folder+'cover.jpg';
      cover.alt={ar:'غلاف تقرير التجارب',en:'Experiment report cover',uk:'Обкладинка звіту про випробування'}[lang];
    }
    image.src=folder+picker.value+'-'+experimentStages[selectedStage].id+'.jpg';
    download.href=folder+'experiments.pdf';
    download.hreflang=lang;
  }
  picker.onchange=()=>render(0);
  window.addEventListener('city-language-change',updateFiles);
  viewer.addEventListener('close',()=>{
    window.removeEventListener('city-language-change',updateFiles);
    viewer.remove();
  },{once:true});
  render(0);viewer.showModal();
}
