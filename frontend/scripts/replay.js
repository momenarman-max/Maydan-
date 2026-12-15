// Replay reads recorded messages. The walkthrough adds a separate sample attempt.
function exampleEvents(flow) {
  const activity=flow.activity;
  const [school,clinic]=activity.context.options;
  const difference=school.avg_daily_waiting_people-clinic.avg_daily_waiting_people;
  const draft='أقترح مظلّة عند '+school.name_ar+'.';
  const waitGap=school.avg_wait_minutes-clinic.avg_wait_minutes;
  const longer=waitGap>0?school:clinic;
  const busier=difference>0?school:clinic;
  const waitEvidence=waitGap===0?'متوسط الانتظار متساوٍ عند الموقفين.':'مدة الانتظار عند '+longer.name_ar+' أطول بفارق '+num(Math.abs(waitGap))+' دقائق.';
  let revision=waitEvidence;
  if(difference!==0)revision+=' أوصي بوضع المظلّة عند '+busier.name_ar+' لأنه يخدم '+num(Math.abs(difference))+' شخصًا إضافيًا يوميًا. أعطي الأولوية لعدد المستفيدين.';
  else if(waitGap!==0)revision+=' عدد المنتظرين متساوٍ ('+num(school.avg_daily_waiting_people)+' يوميًا في كلّ موقف)، لذلك أختار '+longer.name_ar+' لتخفيف عبء الانتظار الأطول.';
  else revision+=' كلاهما يخدم '+num(school.avg_daily_waiting_people)+' شخصًا يوميًا. لذلك أطلب بيانات عن الظلّ المتاح قبل ترجيح أحد الموقعين.';
  return flow.events.filter(e=>e.agent<3).concat([
    {agent:3,title:'كيف يراجع المرشد المسوّدة؟',payload:{draft,...shelterWorkflow.coach(draft,activity)}},
    {agent:4,title:'كيف تغيّرت الحجّة؟',payload:{draft,revision,...shelterWorkflow.evaluate(draft,revision,activity)}}
  ]);
}

function openAgentReplay(flow, presentation=null, start=0) {
  const example=exampleEvents(flow);
  let mode=flow.events.some(e=>e.agent===3)?'actual':'example';
  let index=start;
  let playing=Boolean(presentation),timer;
  show(presentation?'نشاط المظلّة · الرحلة '+(presentation.round===1?'الأولى':'الثانية'):'رحلة طلب المظلّة');
  modal.classList.add('replay');
  const tabs=el('div','');tabs.className='replay-tabs';
  function control(parent,label,click){
    const button=document.createElement('button');button.textContent=label;button.onclick=click;parent.append(button);return button;
  }
  const modes=presentation?[]:[['example','مثال العرض'],['actual','محاولتي']];
  const selectors=modes.map(([value,label])=>control(tabs,label,()=>{mode=value;index=0;render()}));
  if(!presentation){
    control(tabs,'تنزيل سجلّ الرحلة (JSON)',()=>{
      const roles=['curriculum','integration','activity_design','guidance','assessment'];
      const record={module:'education',activity:'shelter',data_mode:flow.activity.context.data_mode,attempt_mode:mode,
        events:events().map(({agent,title,payload},index)=>({step:index+1,agent:roles[agent],title,payload}))};
      const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='education-shelter-'+mode+'.json';
      link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    control(tabs,'ربط خدمة المواصلات',()=>connectTransport(flow));
    control(tabs,'تعديل أرقام المواصلات',()=>editReadings(flow));
    if(state.previousTrip)control(tabs,'مقارنة الرحلتين',()=>compareTrips(mode));
  }
  const progress=el('div','');progress.className='replay-progress';
  const scene=el('section','');scene.className='replay-scene';scene.dataset.entrance='slide';scene.setAttribute('aria-live','polite');
  const raw=el('details','');raw.className='exchange';const summary=document.createElement('summary');summary.textContent='بيانات الرسالة · JSON';
  const code=document.createElement('pre');code.dir='ltr';raw.append(summary,code);
  const bar=el('div','');bar.className='replay-bar';
  const back=control(bar,'السابق',()=>{index--;render()});
  const count=document.createElement('span');bar.append(count);
  const ahead=control(bar,'التالي',advance);
  const playback=presentation?control(tabs,'إيقاف مؤقت',()=>{playing=!playing;render()}):null;
  function checkpoint(){return presentation?.round===1 && !presentation.next && events()[index].payload.source==='transportation'}
  function advance(){
    clearTimeout(timer);
    if(checkpoint()){
      editReadings(flow,{
        apply:readings=>{
          presentation.next=readings;
          openAgentReplay(flow,presentation,index+1);
        },
        cancel:()=>openAgentReplay(flow,presentation,index)
      });
    }else if(index<events().length-1){index++;render()}
    else if(presentation?.round===1){
      openAgentReplay(buildShelterFlow(presentation.next),{round:2,before:tripSnapshot(flow)});
    }else if(presentation){
      compareTrips('example',{before:presentation.before,after:tripSnapshot(flow)});
    }else run();
  }
  function events(){return mode==='example'?example:flow.events}
  function line(tag,text,parent=scene){const node=document.createElement(tag);node.textContent=text;parent.append(node);return node}
  let lastIndex=index;
  function render(){
    scene.dataset.motionDir=index<lastIndex?'-1':'1';
    lastIndex=index;
    const list=events(),event=list[index],p=event.payload;
    const team={municipal_services:'البلدية',transportation:'المواصلات'};
    let from,to,body;
    if(event.agent===0){from='وكيل المنهاج';to='وكيل تصميم النشاط';body=p.goal}
    else if(p.request_id){from='وكيل الربط';to=team[p.to];body=p.stop_ids?'يطلب أعداد المنتظرين ومتوسط الانتظار للموقفين '+p.stop_ids.join('، ')+' خلال الفترة نفسها.':'يسأل عن المواقع المؤهّلة وعدد المظلّات التي تغطّيها الميزانية.'}
    else if(p.in_reply_to){from=team[p.source];to='وكيل الربط';body=p.eligible_stops?'تعتمد البلدية '+p.eligible_stops.map(s=>s.name_ar).join(' و')+'، وتموّل '+num(p.funded_shelters)+' مظلّة.':'يرجع كل قياس مع معرّف موقفه حتى يطابقه وكيل الربط مع موقع البلدية.'}
    else if(event.agent===1){from='وكيل الربط';to='وكيل تصميم النشاط';body='يجمع وكيل الربط أسماء المواقع وقياساتها باستخدام معرّف الموقف المشترك.'}
    else if(event.agent===2){from='وكيل تصميم النشاط';to='الطالب';body=p.prompt}
    else if(event.agent===3){from='وكيل الإرشاد';to='الطالب';body=p.question}
    else{from='وكيل التقييم';to='المعلّم';body=p.changed?'يقارن الوكيل الدليل والتعليل في النسختين.':'النصّان متطابقان.'}
    selectors.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===modes[i][0])));
    progress.replaceChildren();list.forEach((step,i)=>{const b=control(progress,num(i+1),()=>{index=i;render()});b.disabled=Boolean(presentation && i>index);b.title=step.title;b.setAttribute('aria-label',step.title);if(i===index)b.setAttribute('aria-current','step')});
    const cue=mode+'-'+index;if(scene.dataset.motionCue!==cue)scene.dataset.motionCue=cue;
    scene.replaceChildren();line('small',mode==='example'?'محاكاة تعليمية · مسوّدة توضيحية':'السجلّ المحفوظ · بيانات مدينة تجريبية');
    line('h3',event.title);
    const route=line('div','');route.className='message-route';
    line('b',from,route);const wire=line('span','',route);wire.className='wire';wire.setAttribute('aria-hidden','true');line('b',to,route);
    if(p.draft){line('small','المسوّدة الأولى');line('blockquote',p.draft)}
    line('p',body);
    if(p.source==='transportation'){const activity=flow.activity;line('h4','أثر البيانات في النشاط');line('blockquote',activity.prompt);const hint=line('p','');const question=shelterWorkflow.coach('أقترح مظلّة عند المدرسة.',activity).question;for(const part of question.split(/([٠-٩0-9]+)/u)){if(/^[٠-٩0-9]+$/u.test(part))line('mark',part,hint);else hint.append(document.createTextNode(part))}}
    if(p.revision){line('small','بعد المراجعة');line('blockquote',p.revision);
      line('p','استخدام رقم من بيانات المدينة · قبل: '+(p.before.uses_city_number?'ظهر':'لم يظهر')+'، بعد: '+(p.after.uses_city_number?'ظهر':'لم يظهر'))}
    const rows=p.stops||p.options||p.context?.options;
    if(rows){const table=line('table','');const head=table.createTHead().insertRow();['الموقف','منتظرون يوميًا','دقائق الانتظار'].forEach(v=>line('th',v,head));const t=table.createTBody();rows.forEach(s=>{const r=t.insertRow();[s.name_ar||s.stop_id,num(s.avg_daily_waiting_people),num(s.avg_wait_minutes)].forEach(v=>line('td',v,r))})}
    code.textContent=JSON.stringify(p,null,2);raw.open=false;
    count.textContent='الخطوة '+num(index+1)+' من '+num(list.length);
    back.disabled=index===0;ahead.textContent=index===list.length-1?'افتح نشاط الطالب':'التالي';
    if(presentation){
      clearTimeout(timer);
      if(checkpoint()){
        playing=false;
        line('p','توقّف العرض عند ردّ المواصلات. عدّل القياسات الآن؛ نكمل الرحلة الأولى بالأرقام الأصلية، ثم نعيد الطلب بالقياسات الجديدة.');
        ahead.textContent='تعديل الأرقام للرحلة الثانية';
      }else if(index===list.length-1){
        ahead.textContent=presentation.round===1?'ابدأ الرحلة الثانية':'اعرض المقارنة النهائية';
      }
      playback.disabled=checkpoint();
      playback.textContent=playing?'إيقاف مؤقت':'متابعة تلقائية';
      if(playing)timer=setTimeout(()=>{if(modal.open && scene.isConnected)advance()},6000);
    }
  }
  render();
}

function connectTransport(flow){
  show('ربط خدمة المواصلات');
  const label=el('label','رابط بيانات الفريق أو الخدمة التوضيحية');
  const input=document.createElement('input');input.type='url';input.dir='ltr';input.required=true;
  input.value=tabStore.getItem('transport-feed')||location.origin+'/api/transport-example';label.append(input);
  const status=el('p','');status.setAttribute('role','status');
  const button=el('button','جلب القراءات وفتح النشاط');
  button.onclick=async()=>{
    if(!input.reportValidity())return;
    button.disabled=true;status.textContent='…';
    try{
      const url=new URL(input.value);
      if(url.protocol!=='https:'&&url.origin!==location.origin)throw Error();
      const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      const data=await response.json(),period=data.period;
      if(!period||![period.from,period.to].every(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d))||period.from>period.to)throw Error();
      const keys=['avg_daily_waiting_people','avg_wait_minutes'];
      const stops=flow.activity.context.options.map(({stop_id})=>{
        const rows=data.stops.filter(s=>s.stop_id===stop_id);
        if(rows.length!==1||keys.some(k=>!Number.isSafeInteger(rows[0][k])||rows[0][k]<0))throw Error();
        return {stop_id,...Object.fromEntries(keys.map(k=>[k,rows[0][k]]))};
      });
      if(!modal.open||!button.isConnected)return;
      const readings=Object.fromEntries(stops.map(({stop_id,...values})=>[stop_id,values]));
      const next=buildShelterFlow(readings,{origin:url.origin,mode:data.data_mode==='demo'?'demo':'external',period,stops});
      if(!url.search&&!url.username&&!url.password)tabStore.setItem('transport-feed',url.href);
      cityEvent('transport.received','integration',stops.length);
      state.previousTrip=tripSnapshot(flow);state.readings=readings;state.flow=next;
      if(state.stage!=='write'&&state.revision.trim())state.draft=state.revision;
      state.stage='write';state.revision='';save();refresh();run();
    }catch{if(modal.open&&button.isConnected&&flow.activity.context.fetched_at)showProvenance(flow.activity.context);status.textContent='تحقّق من الرابط وصيغة الردّ وسماح الخدمة بالوصول من هذا الموقع.'}
    finally{button.disabled=false}
  };
  action('استخدام خدمة الفريق المشتركة',()=>{input.value=location.origin+'/api/transport';input.focus()});
  const link=el('a','مثال على صيغة الرد');link.href='/api/transport-example';link.target='_blank';link.rel='noopener';
}

function editReadings(flow,presentation=null){
  show('تعديل أرقام المواصلات');
  el('p',presentation?'غيّر قياسًا واحدًا على الأقل للمقارنة مع الرحلة الأولى.':'عدّل القياسات التجريبية ثم شغّل الطلب من جديد. تبدأ محاولتك بالنصّ الأخير الذي كتبته.');
  const form=el('form','');
  const controls=[];
  for(const stop of flow.activity.context.options){
    const fieldset=document.createElement('fieldset');
    const legend=document.createElement('legend');
    legend.textContent=stop.name_ar;
    fieldset.append(legend);
    for(const [key,title] of [['avg_daily_waiting_people','المنتظرون يوميًا'],['avg_wait_minutes','متوسط الانتظار بالدقائق']]){
      const label=document.createElement('label');
      label.textContent=title;
      const input=document.createElement('input');
      input.inputMode='numeric';input.required=true;input.dir='ltr';
      input.value=String(stop[key]);input.name=stop.stop_id+'-'+key;
      input.oninput=()=>input.setCustomValidity('');
      label.append(input);fieldset.append(label);
      controls.push({input,id:stop.stop_id,key});
    }
    form.append(fieldset);
  }
  const submit=document.createElement('button');
  submit.textContent=presentation?'اعتماد الأرقام ومتابعة العرض':'اعتماد الأرقام وإعادة تشغيل الرحلة';
  form.append(submit);
  form.onsubmit=event=>{
    event.preventDefault();
    const readings={};
    for(const {input,id,key} of controls){
      const text=input.value.trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
      const value=Number(text);
      if(!/^\d+$/.test(text)||!Number.isSafeInteger(value)){
        input.setCustomValidity('أدخل عددًا صحيحًا يساوي صفرًا أو أكبر.');input.reportValidity();return;
      }
      readings[id]??={};readings[id][key]=value;
    }
    const changed=controls.some(({id,key})=>flow.activity.context.options.find(s=>s.stop_id===id)[key]!==readings[id][key]);
    if(presentation){
      if(!changed){const first=controls[0].input;first.setCustomValidity('عدّل إحدى القيم لعرض الفرق.');first.reportValidity();first.setCustomValidity('');return}
      presentation.apply(readings);return;
    }
    if(changed)state.previousTrip=tripSnapshot(flow);
    state.readings=readings;
    if(state.stage!=='write'&&state.revision.trim())state.draft=state.revision;
    state.stage='write';state.revision='';state.flow=null;
    ensureFlow();
    if(changed)sendSchoolDelivery('school');
    else trace();
  };
  action('رجوع إلى الرحلة',presentation?.cancel||trace);
}

function tripSnapshot(flow){
  const response=flow.events.find(e=>e.payload.source==='transportation').payload;
  function writing(events){
    const coach=events.findLast(e=>e.agent===3);
    const evaluation=events.findLast(e=>e.agent===4);
    return {question:coach?.payload.question||'',argument:evaluation?.payload.revision||''};
  }
  return {
    target:flow.activity.context.daily_service_target||0,
    stops:response.stops.map(row=>({...row,name:flow.activity.context.options.find(s=>s.stop_id===row.stop_id).name_ar})),
    actual:writing(flow.events),
    example:writing(exampleEvents(flow))
  };
}

function compareTrips(mode,presentation=null){
  const before=presentation?.before||state.previousTrip,after=presentation?.after||tripSnapshot(state.flow);
  show('مقارنة الرحلتين');
  modal.classList.add('replay','comparison');
  const tabs=el('div','');tabs.className='replay-tabs';
  for(const [id,title] of presentation?[]:[['example','مثال العرض'],['actual','محاولتي']]){
    const button=document.createElement('button');
    button.textContent=title;button.setAttribute('aria-pressed',String(id===mode));
    button.onclick=()=>compareTrips(id);tabs.append(button);
  }
  el('p',mode==='example'?'نفس المسوّدة التجريبية في الرحلتين. قارن كيف أثّرت القياسات في سؤال المرشد والتوصية.':'السؤال المسجّل والنصّ الذي سلّمه الطالب في كل رحلة.');
  const table=el('table','');table.className='trip-comparison';
  const head=table.createTHead().insertRow();
  for(const label of ['قبل تعديل الأرقام','بعد تعديل الأرقام']){
    const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th);
  }
  const body=table.createTBody();
  function section(title){
    const label=document.createElement('th');label.colSpan=2;label.textContent=title;body.insertRow().append(label);
  }
  if(before.target||after.target){section('هدف البلدية اليومي');const row=body.insertRow();for(const t of [before,after])row.insertCell().textContent=t.target?num(t.target)+' منتظرًا':'لم يُحدّد';}
  section('ردّ المواصلات');
  for(const oldStop of before.stops){
    const newStop=after.stops.find(s=>s.stop_id===oldStop.stop_id);
    const row=body.insertRow();
    for(const stop of [oldStop,newStop]){
      const cell=row.insertCell();const name=document.createElement('b');name.textContent=stop.name;cell.append(name);
      for(const [metric,unit] of [['avg_daily_waiting_people','منتظرًا يوميًا'],['avg_wait_minutes','دقائق انتظار']]){
        const line=document.createElement('div'),value=document.createElement('span');
        value.textContent=num(stop[metric]);if(stop===newStop && stop[metric]!==oldStop[metric])value.className='changed-reading';
        line.append(value,' '+unit);cell.append(line);
      }
    }
  }
  for(const [key,title,empty] of [['question','سؤال وكيل الإرشاد','بانتظار مراجعة المسوّدة.'],['argument','حجّة الطالب بعد المراجعة','بانتظار تسليم الحجّة.']]){
    section(title);
    const row=body.insertRow();
    for(const trip of [before,after]){const cell=row.insertCell();cell.textContent=trip[mode][key]||empty;if(mode==='actual'&&key==='argument'&&trip[mode][key])cell.translate=false}
    if(before[mode][key] && before[mode][key]===after[mode][key]){
      const note=body.insertRow().insertCell();note.colSpan=2;note.textContent='النصّ نفسه في الرحلتين.';note.className='note';
    }
  }
  section('توصية المعلّم للحصة القادمة');
  const recommendation=body.insertRow();
  for(const trip of [before,after]){
    recommendation.insertCell().textContent=shelterAdvice(trip);
  }  if(presentation){
    action('شاشة المعلّم · مثال توضيحي',()=>shelterTourReport(presentation.after));
    action('اختيار نشاط آخر',exploreActivities);
    action('إنهاء العرض',()=>modal.close());
    return;
  }
  action('بيانات نشاط الطالب بعد التعديل',()=>{
    show('بيانات نشاط الطالب · المظلّة');el('p',state.flow.activity.prompt);evidence(state.flow.activity.context);
    action('العودة إلى المقارنة',()=>compareTrips(mode));
  });
  action('اعرض الرحلة الحالية',trace);
  action('افتح نشاط الطالب',run);
  action('تعديل أرقام المواصلات',()=>editReadings(state.flow));
}






function shelterAdvice(trip){
    const [a,b]=trip.stops;
    const people=a.avg_daily_waiting_people-b.avg_daily_waiting_people;
    const wait=a.avg_wait_minutes-b.avg_wait_minutes;
    const advice=people*wait<0?'درّب الطالب على موازنة عدد المستفيدين مع طول الانتظار وتفسير الأولوية.':people===0&&wait===0?'اطلب دليلًا إضافيًا لترجيح أحد الموقعين عند تعادل المؤشّرين.':'اطلب تحديد المعيار الحاسم وشرح كيف تؤيده الأرقام الحالية.';
    return trip.target?('قارن عدد المنتظرين بهدف البلدية ('+num(trip.target)+') واطلب حساب الفرق لكل موقع.'):advice;
}
