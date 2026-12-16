import {enterStep} from './district/step.js';
import {cases,records,worlds,plans,balance,scenarios,before,after,meter,lesson,review} from './council-model.js';
const $=id=>document.getElementById(id);
const ar=n=>Number(n).toLocaleString('ar-EG',{maximumFractionDigits:2});
const unit=n=>ar(n)+' ك.و.س';
const hours=p=>'<bdi dir="ltr">'+p.window_start.slice(11,16)+' – '+p.window_end.slice(11,16)+'</bdi>';
const stamp=d=>ar(+d.slice(8,10))+' كانون الأول';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const file=location.protocol==='file:';
const url=new URL(location.href);
let id=url.searchParams.get('case');
if(!Object.hasOwn(cases,id))id='energy';
const energy=id==='energy',item=cases[id],ref=records[id][0];
const key='city-council.v1/'+id;
let state={page:0,world:0,limit:150,notes:'',answers:[]};
try{
 const saved=JSON.parse(sessionStorage.getItem(key));
 if(saved&&worlds[saved.world]&&Number.isInteger(saved.world)&&Number.isInteger(saved.limit)&&saved.limit>=100&&saved.limit<=190&&
 [0,1,2].includes(saved.page)&&Array.isArray(saved.answers)&&saved.answers.length<=2&&saved.answers.every(i=>i===0||i===1)&&
 typeof saved.notes==='string'&&[saved.plan,saved.final].every(i=>i==null||Number.isInteger(i)&&plans[i]))state=saved;
}catch{}
const steps=energy?['افحص الدليل','جرّب عام ٢٠٣٠','دافع عن قرارك']:['افحص الدليل','ما الذي تغيّر؟','محضر القرار'];
const canVisit=i=>i===0||state.answers[0]===item.correct&&(i===1||(energy?state.plan!=null:state.answers[1]===item.best));
if(!Array.isArray(state.readings)||state.readings.length!==3||!state.readings.every(v=>typeof v==='string'))state.readings=['','',''];
try{if(['light','dark'].includes(localStorage.getItem('citylab-theme')))document.documentElement.dataset.theme=localStorage.getItem('citylab-theme')}catch{}
if(!canVisit(state.page))state.page=0;
for(const [k,c] of Object.entries(cases))$('sector').add(new Option(c.name,k,false,k===id));
$('sector').onchange=e=>{url.searchParams.set('case',e.target.value);url.hash='';location.assign(url)};
$('guide').onclick=()=>$('info').showModal();
$('reset').onclick=()=>{$('confirmReset').returnValue='';$('confirmReset').showModal()};
$('confirmReset').onclose=()=>{
 if($('confirmReset').returnValue==='reset'){state={page:0,world:0,limit:150,notes:'',answers:[],readings:['','','']};render()}
};
if(file){
 $('brand').href='?case=energy';$('return').hidden=$('teacherLink').hidden=true;
}else{
 $('return').href='sectors.html?lang=ar&sector='+ref.source_module+'&scenario='+ref.scenario_id;
}
function save(){
 try{
  sessionStorage.setItem(key,JSON.stringify(state));
  $('storage').textContent='تُحفظ الجولة في علامة التبويب هذه فقط.';
 }catch{$('storage').textContent='الحفظ غير متاح. اطبع المحضر قبل مغادرة الصفحة.'}
}
let previousPage=state.page;
if(!file){
 const remember=page=>history.replaceState({councilPage:page},'',location.href);
 if(canVisit(history.state?.councilPage)&&[0,1,2].includes(history.state?.councilPage))state.page=history.state.councilPage;
 remember(state.page);
 window.addEventListener('popstate',event=>{
  const page=event.state?.councilPage;
  if(![0,1,2].includes(page))return;
  state.page=canVisit(page)?page:0;
  render();
 });
}
function render(focus=true){
 $('trail').innerHTML=steps.map((s,i)=>'<button data-page="'+i+'" '+(canVisit(i)?'':'disabled')+(i===state.page?' aria-current="step"':'')+'><span>'+ar(i+1)+'</span>'+s+'</button>').join('');
 $('stage').innerHTML=[evidence,energy?simulation:extension,decision][state.page]();
 if(energy&&state.page===1)refresh();
 if($('notes'))$('notes').value=state.notes;
 if($('review')){
  document.querySelectorAll('[data-reading]').forEach((el,i)=>el.value=state.readings[i]);
  updateReview();
 }
 $('stage').setAttribute('aria-label',steps[state.page]);
 $('trail').style.setProperty('--step',state.page);
 if(previousPage!==state.page)enterStep($('stage'),Math.sign(state.page-previousPage));
 previousPage=state.page;
 if(!file&&history.state?.councilPage!==state.page)history.replaceState({councilPage:state.page},'',location.href);
 if(focus){$('stage').focus({preventScroll:true});window.scrollTo(0,0)}
 save();
}
const next=(label,i)=>'<button class="primary" data-page="'+i+'">'+label+' ←</button>';
function quiz(i){
 const correct=i?item.best:item.correct,selected=state.answers[i],ok=selected===correct;
 return '<h2>'+(i?'كيف تتصرّف الآن؟':item.question)+'</h2><div class="answers">'+(i?item.choices:item.options).map((v,j)=>
 '<button data-answer="'+j+'" aria-pressed="'+(selected===j)+'" '+(ok?'disabled':'')+'>'+v+'</button>').join('')+'</div><div role="status">'+
 (selected==null?'':'<p class="feedback '+(ok?'':'warn')+'">'+(ok?(i?item.check:item.why):(i?'راجع ما تغيّر في المعطيات. هل يبقى تبريرك صالحًا؟':item.hint))+'</p>')+'</div>'+
 (ok?next(i?'اكتب المحضر':energy?'اختبر جدول ٢٠٣٠':'افتح المستجدّ',i+1):'');
}
function evidence(){
 const span=Math.round((Date.parse(lesson.window_end)-Date.parse(lesson.window_start))/60000);
 return `<div class="spread">
 <article class="paper">
 <small>قراءة تدريبية  /  <bdi>${ref.relationship_id}</bdi></small>
 <h1>${item.title}</h1><p class="lead">${item.fact}</p>
 ${energy?`<div class="chart" aria-label="استهلاك الكهرباء بالكيلوواط ساعة">
 ${records.energy.map(r=>`<div><span>${stamp(r.payload.window_start)}</span><b style="width:${r.payload.energy_kwh/after*100}%">${ar(r.payload.energy_kwh)}</b></div>`).join('')}
 <p>زيادة ${unit(after-before)}  ·  ${ar(100*(after-before)/before)}٪ من القراءة الأولى</p></div>
 <h3>صباح ${stamp(meter.window_start)} ٢٠٢٦</h3>
 <div class="timeline" dir="ltr" style="grid-template-columns:60fr ${span}fr"><span dir="auto">العدّاد<br>${hours(meter)}</span><span dir="auto">الحصّة<br>${hours(lesson)}</span></div>`:
 '<h3>سؤال للنقاش</h3><p>ما المعلومة التي تستطيع نقلها من السجلّ كما هي؟ وما الذي يحتاج إلى دليل آخر؟</p>'}
 <details><summary>من أين جاءت الأرقام؟</summary><p>أمثلة ثابتة من ملفات اختبار المشروع. لا نستخدم هنا بيانات صفّ أو مؤسسة فعلية، ولا أي ملف رفعتَه في نشاط آخر.</p>
 <code>${ref.scenario_id} · ${id==='market'?'agriculture.harvest-market':ref.event_type}.json</code>
 ${energy?'<code>education.facility.context.json</code><p>المجموعة نفسها في الرسالتين. قارن نافذتي القياس والدرس بتوقيت الخليل.</p>':''}</details></article>
 <section class="ask">${energy?'<div class="photo" role="img" aria-label="مبنى تعليمي بألواح شمسية"></div>':''}
 <div class="inside"><small>صوت الطالب  /  اختر حجّتك</small>${quiz(0)}</div></section></div>
 ${energy?'<p class="bridge">لو أمكن للمعلّم أن يرى إنتاج السطح قبل الجرس، فهل يترك للمنصّة قرار موعد الحصّة؟</p>':''}`;
}
function extension(){
 return `<div class="spread"><article class="paper"><small>بعد القراءة الأولى  /  افتراض للنقاش</small><h1>${item.title}</h1><p class="lead">${item.twist}</p><hr><h3>ما نعرفه من البداية</h3><p>${item.fact}</p><p>${item.why}</p></article><section class="ask inside">${quiz(1)}</section></div>`;
}
const sources=`<details class="sources"><summary>ثلاث تجارب فلسطينية وراء السؤال</summary>
 <p>تصف <a href="https://www.taqaco.ps/en/Article/73/Public-Schools-Solar-Photovoltaic-%28PV%29-Program" target="_blank" rel="noopener">شركة طاقة</a> تركيب أنظمة شمسية على أسطح ٣٢٩ مدرسة حكومية في الضفة. هذا يجعل توقيت الإنتاج مهمًا عند تخطيط الاستهلاك.</p>
 <p>يوثّق <a href="https://www.moe.edu.ps/uploads/Guidance26-7-2026.pdf#page=116" target="_blank" rel="noopener">دليل وزارة التربية والتعليم العالي، ص ١١٦</a> استخدام الشاشات التفاعلية والأجهزة الذكية في الكلية الذكية بالخليل. ماذا لو بدأت كل الشاشات في الساعة نفسها؟</p>
 <p>تذكر <a href="https://www.ppu.edu/en/about/polices-procedures/sustainable-energy-policy" target="_blank" rel="noopener">بوليتكنك فلسطين</a> مراجعة الاستهلاك سنويًا وتحديث الأجهزة والإضاءة. قد يخفّف تحسّن الكفاءة أثر زيادة عدد الأجهزة.</p>
 <p>هذه أمثلة مستقلة تبرّر اختبار الفكرة. كل أرقام عام ٢٠٣٠ افتراضات صفّية. لا نستنتج منها نمط استهلاك المدارس ولا ننسبها لأيّ مؤسسة.</p></details>`;
function simulation(){
 return `<small>الخليل  /  أيلول ٢٠٣٠  /  الساعة العاشرة</small><h1>هل نفتح كلّ المختبرات معًا؟</h1>
 <p class="lead">تنتظر لينا بثًّا مشتركًا. جرّب كيف يتغيّر قرار المعلّم مع استخدام الأجهزة وإنتاج السطح خلال ساعة واحدة.</p>
 <div class="spread sim"><div class="paper">
 <h2>اختر صباحًا محتملًا</h2>
 <p>الرقم الأول لاستهلاك الأجهزة الإضافي والثاني لما نستخدمه من الشمس، بالكيلوواط ساعة.</p>
 <div class="worlds">${worlds.map((w,i)=>`<button data-world="${i}"><b>${w.name}</b>أجهزة ${ar(w.extra)} · شمس ${ar(w.sun)}</button>`).join('')}</div>
 <p id="story"></p>
 <label for="limit">حدّ السحب من الشبكة في الساعة <output id="cap"></output></label>
 <input type="range" id="limit" min="100" max="190" step="5" value="${state.limit}" dir="ltr">
 <div class="line" dir="ltr"><small>١٠٠</small><small>١٩٠</small></div>
 <details><summary>كيف حسبناها؟</summary><p>نفترض حملًا أساسيًا ثابتًا قدره ${unit(after)} لمجموعة المدارس، مأخوذًا من آخر قراءة تدريبية. نضيف استخدام الأجهزة ثم نطرح إنتاج السطح المستخدم في الساعة نفسها. لا نخزّن الفائض.</p><p>الأرقام الإضافية والحدّ افتراضات للتجربة. نقل نصف النشاط يؤجّل جزءًا من الاستهلاك، ولا يعني توفيره طوال اليوم. نحتاج قياسًا مستقلًا للساعة التالية.</p></details>
 </div>
 <section class="dark inside"><small>السحب من الشبكة  /  كيلوواط ساعة</small>
 <div id="outcome" aria-live="polite"></div>
 <h2>بأيّ خطة تبدأ؟</h2><div class="planlist" id="pick">${plans.map((p,i)=>`<button data-plan="${i}">${p.name}<b></b></button>`).join('')}</div>
 <p id="trade"></p><button id="reveal" class="primary" data-page="2">ثبّت الاختيار وافتح المستجدّ ←</button>
 </section></div>${sources}`;
}
function result(b,limit){
 return `<div class="result"><strong>${ar(b.grid)}</strong> من ${ar(limit)} <span class="${b.fits?'':'over'}">${b.margin===0?'عند الحدّ':b.fits?'يتبقى '+ar(b.margin):'تجاوز بمقدار '+ar(-b.margin)}</span></div>
 <div class="meter"><i style="width:${b.grid/2}%"></i><b style="inset-inline-start:${limit/2}%"></b></div>
 <p>الأساس ${ar(after)} + الأجهزة ${ar(b.added)} − الشمس ${ar(b.demand-b.grid)} = ${unit(b.grid)}</p>`;
}
function refresh(){
 const {world,limit,plan}=state,w=worlds[world];
 $('story').textContent=w.story;
 $('cap').textContent=unit(limit);
 for(const el of document.querySelectorAll('[data-world]'))el.setAttribute('aria-pressed',Number(el.dataset.world)===world);
 $('outcome').innerHTML=(plan==null?'<p>قبل الاختيار · فتح الجميع معًا</p>':'')+result(balance(w,limit,plan??0),limit);
 for(const el of document.querySelectorAll('[data-plan]')){
  const i=Number(el.dataset.plan);
  el.setAttribute('aria-pressed',plan===i);
  el.querySelector('b').textContent=unit(balance(w,limit,i).grid);
 }
 $('trade').textContent=plan==null?'اختر خطة لتعرف أثرها على الصفّ.':plans[plan].cost;
 $('reveal').disabled=plan==null;
 save();
}
function stressTable(){
 const rows=plans.map((p,i)=>scenarios(state.limit,i));
 return `<table><caption>مقارنة الخطط في الصباحات الأربعة · ك.و.س</caption><thead><tr><th>الصباح</th>${plans.map(p=>'<th>'+p.name+'</th>').join('')}</tr></thead>
 <tbody>${worlds.map((w,i)=>'<tr><th>'+w.name+'</th>'+rows.map(r=>'<td class="'+(r[i].fits?'':'high')+'">'+ar(r[i].grid)+(r[i].fits?'':' ↑')+'</td>').join('')+'</tr>').join('')}
 <tr><th>ضمن الحدّ</th>${rows.map(r=>'<td>'+ar(r.filter(x=>x.fits).length)+' من ٤</td>').join('')}</tr></tbody></table>
 <small>↑ فوق الحدّ. عدد الحالات للمقارنة فقط، ولا يعبّر عن احتمال حدوثها.</small>`;
}
function change(){
 const {world,limit,plan,final}=state,w=worlds[world],shock={...w,sun:0};
 const initial=balance(w,limit,plan),later=balance(shock,limit,plan);
 return `<div class="spread"><article class="paper"><small>مستجدّ افتراضي  /  ${w.name}</small><h1>توقّف إنتاج السطح.</h1>
 <p class="lead">اخترت «${plans[plan].name}». مع غياب الشمس يرتفع السحب من ${ar(initial.grid)} إلى ${unit(later.grid)}. الحدّ ${unit(limit)}.</p>
 <p>${later.fits?'خطّتك الأولى تبقى ضمن الحدّ حتى دون إنتاج شمسي. هل تخدم جميع الطلاب؟':'تحتاج خطتك الأولى إلى '+unit(later.required)+' على الأقل من السطح للبقاء ضمن الحدّ. كيف تحافظ على مشاركة لينا؟'}</p>
 <h2>أيّ خطة تعتمد الآن؟</h2><div class="answers">${plans.map((p,i)=>`<button data-final="${i}" aria-pressed="${final===i}">${p.name} · ${unit(balance(shock,limit,i).grid)}</button>`).join('')}</div>
 <div id="verdict" aria-live="polite">${verdict()}</div></article>
 <div class="ask inside">${stressTable()}<hr><h3>قبل أن نُسند القرار للمنصّة</h3>
 <p>هذا الفصل نقارن ساعات متماثلة ونسجّل الغياب. في ٢٠٢٨ نجرّب جدولين في مدرستين. بحلول ٢٠٣٠ نقترح موعدًا مرنًا فقط إذا بقيت الطاقة ضمن الحدّ ولم ترتفع حالات فوات الدرس. يعتمد المعلّم الموعد.</p>${sources}</div></div>
 <details class="follow" ${state.readings.some(Boolean)?'open':''}><summary>بعد التنفيذ · هل صمد قرارك في ثلاثة أيام؟</summary>
 <p>أدخل ثلاث قراءات تدريبية للسحب من الشبكة بالكيلوواط ساعة. افترض تطبيق خطتك الأخيرة لنفس المدارس في الساعة نفسها من ثلاثة أيام دون إنتاج شمسي.</p>
 <div class="tools">${[0,1,2].map(i=>'<label>اليوم '+ar(i+1)+' <input data-reading="'+i+'" inputmode="decimal" maxlength="8" size="7" dir="ltr"></label>').join('')}<button id="example">جرّب أرقامًا</button><button id="clearReadings">امسح القراءات</button></div>
 <p role="status" id="review"></p></details>`;
}
function updateReview(){
 const {world,final,limit,readings}=state;
 if(final==null){$('review').textContent='اختر خطة بعد توقّف الإنتاج لتبدأ المقارنة.';return}
 const expected=balance({...worlds[world],sun:0},limit,final).grid;
 const row=review(readings,expected,limit);
 $('review').textContent=!row?'أدخل ثلاث قيم من صفر إلى ٩٩٩٩٩. نترك اليوم الغائب فارغًا ولا نعدّه صفرًا.':
 'متوسط السحب '+unit(row.mean)+' مقابل '+unit(expected)+' في الخطة. '+(Math.abs(row.gap)<.005?'يطابق المتوسط الحساب.':(row.gap>0?'زيادة ':'انخفاض ')+unit(Math.abs(row.gap))+'. ')+
 ' عدد أيام التجاوز '+ar(row.over)+' من ٣. '+(row.over>=2?'تكرّر التجاوز. راجع الجدول والحمل الأساسي قبل تكرار الخطة.':row.over?'افحص ما اختلف في يوم التجاوز قبل تعميم النتيجة.':'لم تتجاوز القراءات الحدّ. راقب أيضًا من فاتهم الدرس.')+' هذه العيّنة لا تثبت السبب.';
}
function verdict(){
 const {world,limit,final}=state;
 if(final==null)return '';
 const b=balance({...worlds[world],sun:0},limit,final);
 return '<p class="feedback '+(b.fits?'':'warn')+'">'+(b.fits?'ضمن الحدّ. '+plans[final].cost:
 limit<after?'حتى الحمل الأساسي يتجاوز الحدّ. نعلّق اعتماد الجدول ونراجع الفرضيات مع فريق الطاقة.':'تتجاوز هذه الخطة الحدّ بمقدار '+unit(-b.margin)+'. قارنها ببديل أو برّر طلب تعديل الحدّ قبل التنفيذ.')+'</p>';
}
function decision(){
 return (energy?change():`<div class="paper"><small>${item.name} / مراجعة</small><h1>${item.title}</h1><p>${item.fact}</p><p>${item.twist}</p><p class="feedback">${item.check}</p></div>`)+
 `<section class="memo"><h2>محضر الطالب</h2>
 <label for="notes">اكتب قرارك ودليلك. من يتأثّر به؟ ما الذي قد يغيّر رأيك؟</label>
 <textarea rows="3" maxlength="550" id="notes" placeholder="أختار … لأنّ … وسأعيد النظر إذا …"></textarea>
 <div class="tools"><button class="primary" id="print">اطبع المحضر أو احفظه PDF</button><button id="download">نزّل سجلّ الجولة</button></div>
 <p role="status" id="msg"></p></section>
 <article id="report"></article>`;
}
function report(){
 const {answers,world,limit,plan,final,notes}=state;
 const first=item.options[state.first],last=item.options[answers[0]];
 const statements=[['الدليل',item.fact],['حجّتي الأولى',first],['بعد فحص الدليل',last+' '+item.why]];
 if(energy){
  const w=worlds[world],shock={...w,sun:0};
  statements.push(['حدود المقارنة','القراءة من ٩ إلى ١٠ والحصّة تبدأ عند ١٠. لا تداخل بينهما.'],
   ['أيلول ٢٠٣٠ · '+w.name,'حمل أساسي '+unit(after)+'، إضافة محتملة '+unit(w.extra)+'، إنتاج '+unit(w.sun)+'، حدّ الشبكة '+unit(limit)+'.'],
   ['قبل توقّف الإنتاج',plans[plan].name+' · '+unit(balance(w,limit,plan).grid)+'. أدنى إنتاج مطلوب '+unit(balance(w,limit,plan).required)+'.'],
   ['بعد توقّفه',plans[final].name+' · '+unit(balance(shock,limit,final).grid)+'. '+$('verdict').textContent]);
  if(state.readings.some(Boolean))statements.push(['المراجعة التدريبية',state.readings.map(v=>v||'—').join('، ')+' · '+$('review').textContent]);
 }else statements.push(['المستجدّ',item.twist],['أول ردّ',item.choices[state.second]],['بعد المراجعة',item.choices[answers[1]]+' '+item.check]);
 statements.push(['تعليلي',notes.trim()]);
 $('report').innerHTML='<small>مَيْدان · مجلس الخليل ٢٠٣٠ · '+item.name+' · '+ref.relationship_id+'</small><h1>'+item.title+'</h1>'+
 statements.map(([k,v])=>'<p><b>'+k+'</b>　'+escape(v)+'</p>').join('')+(energy?stressTable():'')+
 '<hr><small>محاكاة تعليمية · قراءات اختبار وافتراضات صفّية. يراجع المعلّم التعليل وأثر القرار وشرط مراجعته.</small>';
 return {sector:id,scenario:ref.scenario_id,source:records[id].map(r=>r.message_id),simulated:true,statements:Object.fromEntries(statements)};
}
function exportRound(print){
 if(energy&&state.final==null){$('msg').textContent='اختر خطتك بعد توقّف الإنتاج أولًا.';document.querySelector('[data-final]').focus();return}
 if(!state.notes.trim()){$('msg').textContent='اكتب تعليلك ليظهر في المحضر.';$('notes').focus();return}
 $('msg').textContent='';
 if(energy&&state.readings.some(Boolean)&&!review(state.readings,0,0)){$('msg').textContent='أكمل القراءات الثلاث أو امسحها قبل حفظ المحضر.';document.querySelector('.follow').open=true;$('review').scrollIntoView({block:'center'});return}
 const data=report();
 if(print){window.print();return}
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 link.download='Hebron-2030-'+id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
}
function clearChoice(){delete state.final}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button||button.disabled)return;
 const d=button.dataset;
 if(d.page!=null&&canVisit(+d.page)&&+d.page!==state.page){
  state.page=+d.page;
  if(!file)history.pushState({councilPage:state.page},'',location.href);
  render();
 }
 if(d.answer!=null){
  const i=state.page;
  state[i?'second':'first']??=+d.answer;
  state.answers[i]=+d.answer;
  render(false);
  const target=document.querySelector('.feedback');
  target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});
 }
 if(d.world!=null||d.plan!=null){
  const k=d.world!=null?'world':'plan';
  if(state[k]!==+d[k]){state[k]=+d[k];clearChoice();refresh()}
 }
 if(d.final!=null){
  state.final=+d.final;
  document.querySelectorAll('[data-final]').forEach(b=>b.setAttribute('aria-pressed',b===button));
  $('verdict').innerHTML=verdict();$('msg').textContent='';updateReview();save();
 }
 if(button.id==='example'||button.id==='clearReadings'){
  state.readings=button.id==='example'?['١٤٠','١٥٥','١٥٥']:['','',''];
  document.querySelectorAll('[data-reading]').forEach((el,i)=>el.value=state.readings[i]);
  updateReview();save();
 }
 if(button.id==='print'||button.id==='download')exportRound(button.id==='print');
});
document.addEventListener('input',e=>{
 if(e.target.hasAttribute('data-reading')){state.readings[+e.target.dataset.reading]=e.target.value;updateReview();save()}
 if(e.target.id==='limit'){state.limit=+e.target.value;clearChoice();refresh()}
 if(e.target.id==='notes'){state.notes=e.target.value;$('msg').textContent='';save()}
});
window.addEventListener('beforeprint',()=>{
 if(state.page===2&&state.notes.trim()&&(!energy||state.final!=null))report();
});
render(false);
if(location.hash==='#teacher')$('info').showModal();
