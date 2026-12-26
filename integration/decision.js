import {decisionRound,energyPair,example} from './decision-flow.js';
import {checkHubReadiness,hubText} from './hub-check.js';

const $=id=>document.getElementById(id);
const embedded=window.self!==window.top,online=!embedded&&/^https?:$/.test(location.protocol);
let lang=embedded?'en':'ar',cloud=true,count=2,round,hub=null,pair,busy=false,failure='';
const L=(ar,en)=>lang==='ar'?ar:en;
let syncStatus='';
const put=(id,ar,en)=>$(id).textContent=L(ar,en);
const elem=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
const isolate=s=>'\u2066'+s+'\u2069';
const pct=n=>isolate((Math.floor(1000*n)/10).toFixed(1)+'%');
const short=n=>Number(n.toFixed(2));
const planName=n=>[L('كلاهما لاحقًا','Both later'),L('واحد كل ساعة','One per hour'),L('كلاهما الآن','Both now')][n];
const modes=()=>({probe:L('سؤال من القراءتين','Meter question'),coach:L('تدريب مع تلميح','Guided retry'),transfer:L('مثال جديد بلا تلميح','Independent example'),complete:L('اكتملت الجولة','Round complete')});
const sources=()=>({'browser-simulation':L('محاكاة في المتصفّح','Browser simulation'),'local-rehearsal':L('مركز محلي وشريك طاقة محاكى','Local Hub and simulated energy partner'),'configured-hub':L('مركز مُعدّ على الخادم','Configured Hub')});

function labels(){
 document.documentElement.lang=lang;
 document.documentElement.dir=L('rtl','ltr');
 put('language','English','عربي');
 put('close','العودة للعرض','Back to slides');
 put('heading','هل نفتح مختبرَي الحاسوب معًا؟','Can both labs open now?');
 put('story','مدرسة في الخليل تحتاج حصّتين. يستهلك كل مختبر 30 ك.و.س، وحدّ السحب من الشبكة 150 ك.و.س لكل ساعة.','A Hebron school needs two lab sessions. Each uses 30 kWh. The grid limit is 150 kWh in each hour.');
 put('choose','بيانات الطاقة','Energy data');
 const prev=$('example').value;
 const samples=[['120','100 / 120 kWh'],['140','100 / 140 kWh'],['170','100 / 170 kWh'],['missing',L('جرّب قراءة بلا مصدر','Test missing source')]];
 if(hub)samples.unshift(['hub',L('قراءات المركز','Hub readings')]);
 $('example').replaceChildren(...samples.map(([v,t])=>new Option(t.includes('kWh')?isolate(t):t,v)));
 $('example').value=hub?'hub':prev&&prev!=='hub'?prev:'120';
 put('restart','أعد الجولة','Restart'); put('network','كل القطاعات','All sectors');
 put('sync','استورد من المركز','Sync with Hub');
 put('sun','شمس','Sunny');put('cloud','غيوم','Cloudy');
 put('planTitle','جدول الحصص','Class schedule');
 put('compareLabel','قارن الخطط الثلاث','Compare all three plans');
 put('answerLabel','إجابتك لأقرب منزلتين','Answer to two decimals');
 put('submit','تحقّق','Check');
 put('agentTitle','كيف يتعاون الوكلاء؟','How the agents work together');
 put('historyLabel','كيف اختاروا الخطوة التالية؟','Why this next step?');
 put('rule','يبدأ تقدير الإتقان عند 40%. يحدّثه ED5 بالتتبّع البايزي. الإجابة بمساعدة تؤثّر أقلّ. يتطلّب الإنهاء 90% على الأقل ونجاحين متتاليين بلا مساعدة. هذه قيم تدريبية.','ED5 starts at 40% and updates its estimate with Bayesian knowledge tracing. Coached answers count less. ED2 requires at least 90% and two consecutive independent successes. The model uses illustrative parameters.');
 put('bridge','التبادل بين الطاقة والتعليم','Energy and education exchange');
 put('download','نزّل سجلّ التبادل','Download trace');
 put('eventLabel','تفاصيل الرسائل','Message details');
 put('retry','أعد محاولة الربط','Retry connection');
 put('disclosure','بيانات اصطناعية للتعلّم. يبقى قرار توزيع المختبرات داخل الصفّ. يعود إلى الطاقة سياق موعد الحصّة فقط. الاعتماد المشترك مع فرق المدينة ما زال معلّقًا.','Synthetic classroom data. The lab plan stays in class. Only timetable context goes back to Energy. Joint validation with the city teams is pending.');
}

function plans(s){
 const p=s.selected,[before,after]=s.data.values;
 $('cloud').setAttribute('aria-pressed',cloud);
 $('sun').setAttribute('aria-pressed',!cloud);
 put('assume','نفترض حملًا أساسيًا '+after+' ثم '+before+' ك.و.س من قراءتَي فترتين مختلفتين. تنتج الألواح '+p.sun+' في الساعة الأولى فقط.',
  'We use readings from two periods as assumed loads of '+after+' and '+before+' kWh. Solar adds '+p.sun+' kWh in hour one only.');
 for(const b of $('plans').children){b.textContent=planName(+b.value);b.setAttribute('aria-pressed',+b.value===count)}
 const chart=$('chart'),max=Math.max(200,p.peak*1.05);
 chart.replaceChildren();
 chart.style.setProperty('--cap',15000/max+'%');
 [p.first,p.second].forEach((v,i)=>{
  const line=elem('div','');line.className='measure'+(v>150?' over':'');
  const rail=elem('div','');rail.className='rail';
  const bar=elem('i','');bar.style.width=100*v/max+'%';rail.append(bar);
  line.append(elem('span',i?L('الساعة 2','Hour 2'):L('الساعة 1','Hour 1')),rail,elem('b',String(short(v))));chart.append(line);
 });
 $('verdict').dataset.over=String(p.over>0);
 $('verdict').textContent=p.over>0?L('تجاوز الحدّ بمقدار '+short(p.over)+' ك.و.س. جرّب توقيتًا آخر.','Peak draw exceeds the limit by '+short(p.over)+' kWh. Try another time.'):
  L('الساعتان ضمن الحدّ. ذروة السحب '+short(p.peak)+' ك.و.س.','Both hours fit. Peak draw is '+short(p.peak)+' kWh.');
 $('alternatives').replaceChildren(...s.options.map(o=>elem('p',planName(o.count)+'  ·  '+short(o.first)+' / '+short(o.second)+' kWh  ·  '+(o.over<=0?L('ضمن الحدّ','Within limit'):L('تجاوز','Over limit')))));
 const saving=short(s.options[0].peak-(s.best?.peak??0));
 $('strategy').textContent=s.best?
  L('أقل ذروة ضمن الحدّ مع خطة «'+planName(s.best.count)+'». تنخفض الذروة '+saving+' ك.و.س مقارنةً بفتحهما الآن. هذا فرق في الذروة فقط.',
  'Lowest feasible peak with “'+planName(s.best.count)+'”. Peak reduction versus both now is '+saving+' kWh. This measures peak draw only.'):
  L('لا تنجح أي خطة في هاتين الساعتين. اطلب وقتًا إضافيًا أو خفّض الحمل قبل الموافقة.','No plan fits these two hours. Request another slot or reduce demand before approval.');
}

function tutor(s){
 const {history,next,data,advice,task}=s,last=history.at(-1),mode=modes();
 const streak=history.slice(-2).reverse().findIndex(x=>!x.correct||x.coached);
 const independent=streak<0?Math.min(history.length,2):streak;
 $('stage').textContent=mode[next.mode];
 $('prompt').textContent=task?.text||L('فسّر أيّ ساعة تجاوزت الحدّ، وما الذي يتغيّر عند ظهور الشمس.','Explain which hour exceeded the limit and what changes in sunlight.');
 $('attempt').hidden=!task;
 const verdict=last?(last.correct?L('صحيح','Correct'):L('محاولة غير صحيحة','Incorrect'))+' · '+pct(next.prior):L('بانتظار أول إجابة.','Waiting for the first answer.');
 const rows=[
  [L('بيانات المدينة','City data'),L('طابق المصدر والمدّة. ','Matched source and duration. ')+isolate(data.values.join(' / ')+' kWh')],
  [L('المنهاج','Curriculum'),next.goal+' · '+mode[next.mode]],
  [L('تصميم النشاط','Activity design'),s.best?L('قارن 3 خطط. أقلّ ذروة ممكنة ','Compared 3 plans. Lowest feasible peak ')+short(s.best.peak)+' kWh':L('لا خطة ضمن الحدّ.','No feasible plan.')],
  [L('الإرشاد','Guidance'),advice||(!task?L('انتهى التدريب.','Practice finished.'):L('حجب التلميح للحلّ المستقل.','Withheld hints for independent work.'))],
  [L('التقييم','Assessment'),verdict+(last?L(' · أعاد النتيجة إلى ED2.',' · Sent the result back to ED2.'):'')]
 ];
 $('roster').replaceChildren(...rows.map(([name,detail],i)=>{
  const li=elem('li','');li.dataset.agent='ED'+(i+1);
  li.classList.toggle('active',i===({coach:3,probe:2,transfer:1,complete:4})[next.mode]);
  li.append(elem('b',li.dataset.agent),elem('strong',name),elem('p',detail));return li;
 }));
 $('progress').textContent=L('تقدير الإتقان ','Mastery estimate ')+pct(next.prior)+L('  ·  نجاح مستقل متتالٍ ','  ·  Independent streak ')+isolate(independent+'/2');
 $('log').replaceChildren(...history.map(h=>elem('li',mode[h.mode]+' · '+(h.correct?L('صحيح','Correct'):L('راجع الإجابة','Try again'))+' · '+pct(h.mastery))));
}

function delivery(s,proof){
 const connected=!!hub;
 const status={waiting:L('بانتظار إكمال التحدّي.','Complete the challenge to return the timetable.'),
  completed:connected?L('أكّد مستقبِل الطاقة معالجة موعد الحصّة.','Energy acknowledged the timetable.'):L('فحص محاكي الطاقة موعد الحصّة داخل المتصفّح. لم تُرسل أي رسالة عبر الشبكة.','The in-browser energy simulator accepted the timetable. No network traffic.'),
  error:L('رفض مستقبِل الطاقة الموعد.','Energy rejected the timetable.'),pending:L('أقرّ المركز الاستلام. لم يتأكد ردّ الطاقة بعد.','The Hub acknowledged receipt. Energy confirmation is pending.')};
 const prefix=connected?proof.handoffs.length+L(' من 8 تسليمات مطابقة. ',' of 8 matched handoffs. '):L('محاكاة محلية. ','Local simulation. ');
 $('receipt').textContent=busy?L('تجري المطابقة…','Matching messages…'):prefix+status[proof.returnStatus];
 const records=$('records');records.replaceChildren();
 function record(title,id){const p=elem('p',title);p.append(elem('code',id));records.append(p)}
 record(L('معرّف التتبّع','Correlation ID'),proof.correlation_id);
 for(const m of s.data.events)record('E2 → ED1 · '+m.payload.energy_kwh+' kWh · '+m.payload.facility_group,m.message_id+' / '+m.payload.window_start+' — '+m.payload.window_end+' / '+m.payload.source_ref);
 for(const h of proof.handoffs)record(h.from+' → '+h.to+' · '+h.phase,h.send+' / '+h.receive);
 if(proof.schedule)record('ED1 → E2 · education.facility.context',proof.schedule.message_id+' / '+proof.schedule.payload.window_start+' — '+proof.schedule.payload.window_end);
 if(proof.receipt)record('E2 · '+proof.receipt.status,proof.receipt.message_id+' / '+proof.receipt.related_message_id);
}

function render(){
 $('syncStatus').hidden=!syncStatus;
 $('syncStatus').textContent=hubText(syncStatus)||({
  loading:L('جارٍ جلب القراءات…','Loading readings…'),
  teacher:L('يلزم تسجيل الدخول بحساب المعلّم المخوّل لاستيراد القراءات.','Sign in as the authorized teacher to import readings.'),
  empty:L('لا توجد قراءتان متوافقتان من قطاع الطاقة. يمكنك متابعة التدريب.','No comparable pair from Energy yet. You can keep practising.'),
  failed:L('تعذّر استيراد قراءات المركز. جرّب المزامنة لاحقًا.','Could not import readings. Try syncing again later.')
 })[syncStatus]||'';
 $('source').textContent=sources()[hub?.environment||'browser-simulation'];
 $('problem').hidden=!!round&&!failure;
 $('experiment').hidden=!round;
 $('attempt').inert=busy||!!failure;
 $('problem').textContent=!round&&!failure?L('أوقف ED1 المقارنة لأنّ القراءة الثانية بلا مصدر. لم يبدأ أي نشاط. اختر قراءتين موثّقتين أعلاه.','ED1 stopped the comparison because the second reading has no source. No activity started. Choose a valid pair above.'):
  failure==='sync'?L('تعذّرت المزامنة أو لا توجد قراءتان متوافقتان. افتح حساب المعلّم وتحقّق من الربط.','Sync unavailable or no valid pair. Check teacher access and the Hub.'):
  L('لم نتحقق من التسليم. أعد المحاولة قبل المتابعة.','Delivery unconfirmed. Retry before continuing.');
 $('retry').hidden=failure!=='relay'&&round?.evidence().returnStatus!=='pending';
 for(const id of ['sync','restart','example','retry','download'])$(id).disabled=busy;
 $('submit').disabled=busy||!!failure;
 if(!round)return;
 if(hub&&!round.evidence().intake){
  document.querySelector('.grid').hidden=true;
 }else document.querySelector('.grid').hidden=false;
 const state=round.state(lang,cloud,count);
 plans(state);tutor(state);delivery(state,round.evidence());
}

async function relay(){
 if(!round||busy)return;
 busy=true;failure='';render();
 try{await round.relay()}catch{failure='relay'}
 finally{busy=false;render()}
}

function start(messages,connection=null){
 syncStatus='';
 pair=messages;hub=connection;failure='';round=null;
 cloud=true;count=2;
 $('answer').value='';$('invalid').hidden=true;
 for(const id of ['compare','history','events'])$(id).open=false;
 try{round=decisionRound(pair,hub)}catch{if(hub)failure='sync'}
 labels();render();return relay();
}

async function post(path,body){
 const response=await fetch('/api/education/hub/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(85000)});
 if(!response.ok)throw Error([401,403].includes(response.status)?'TEACHER':'HUB');
 return response.json();
}
$('sync').hidden=!online;
$('sync').onclick=async()=>{
 if(busy)return;
 // Keep the original exercise and any pending receipt until a valid pair arrives.
 busy=true;syncStatus='checking';render();
 try{
  const state=await checkHubReadiness();
  if(!['ready','rehearsal'].includes(state)){syncStatus=state;return}
  syncStatus='loading';render();
  const response=await post('sync',{});
  if(response.environment!==(state==='ready'?'configured-hub':'local-rehearsal'))throw Error('HUB');
  const readings=energyPair(response.items);
  busy=false;await start(readings,{environment:response.environment,post});
 }catch(e){syncStatus=e.message==='TEACHER'?'teacher':e.message==='NO_PAIR'?'empty':'failed'}
 finally{busy=false;render()}
};
$('retry').onclick=relay;
$('network').hidden=embedded;
$('close').hidden=!embedded;
$('close').onclick=()=>parent.postMessage('maydan-close-lab','*');
$('language').onclick=()=>{lang=lang==='ar'?'en':'ar';labels();render()};
$('example').onchange=e=>start(example(e.target.value));
$('restart').onclick=()=>{
 if(!round){$('example').value='120';return start(example())}
 return start(pair,hub);
};
for(const n of [2,1,0]){
 const button=elem('button','');button.value=n;
 button.onclick=()=>{count=n;render()};
 $('plans').append(button);
}
$('cloud').onclick=()=>{cloud=true;render()};
$('sun').onclick=()=>{cloud=false;render()};
$('attempt').onsubmit=async e=>{
 e.preventDefault();if(!round||busy||failure)return;
 try{round.answer($('answer').value)}
 catch{put('invalid','أدخل رقمًا صالحًا.','Enter a valid number.');$('invalid').hidden=false;return}
 $('answer').value='';$('invalid').hidden=true;
 await relay();
 if(!$('attempt').hidden)$('answer').focus({preventScroll:true});
 else $('delivery').scrollIntoView({block:'nearest'});
};
$('download').onclick=()=>{
 const proof=round.evidence();
 const blob=new Blob([JSON.stringify(proof,null,2)],{type:'application/json'});
 const a=elem('a','');a.href=URL.createObjectURL(blob);a.download='MAYDAN-R15-'+proof.environment+'.json';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
start(example());
