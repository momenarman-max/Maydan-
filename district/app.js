import {languageControl,localize} from './language.js';
import {enterStep} from './step.js';
import {guide} from './landing.js';
import {destinations} from './menu.js';
import {measure,compare} from './measure.js';
import {classActions} from './class.js';
import {order,lessons,inputs,simulate,solved,summary,validTicket,num} from './model.js';

import {icon as I} from './icons.js';
import {masthead,watchTheme} from './header.js';
watchTheme();
const $=id=>document.getElementById(id),main=$('content'),sheet=$('sheet'),local=location.protocol==='file:';
const image='district/school.jpg';
const offline=local||location.pathname.endsWith('/start.html');
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('district.1.'+key))??fallback}catch{return fallback}};
let saving=true,metric='energy';
function put(key,data){try{localStorage.setItem('district.1.'+key,JSON.stringify(data))}catch{saving=false;toast('الحفظ غير متاح. نزّل بطاقتك قبل إغلاق الصفحة.')} }
function safe(t){try{return !!validTicket(t)}catch{return false}}
function readList(name){const list=get(name,[]);return Array.isArray(list)?list.filter(safe):[]}
const mine=readList('mine'),room=readList('room');
let key=order.includes(location.hash.slice(1))?location.hash.slice(1):'energy',view='landing',stage=0,choice=null,first=null,x=0,cloud=true,tries=0,latest=null,toastTimer;
function toast(msg){$('notice').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').textContent='',4500)}
function button(action,label,cls='',attrs=''){return '<button type="button" class="'+cls+'" data-do="'+action+'" '+attrs+'>'+label+'</button>'}
function link(url,label,cls=''){return '<a class="'+cls+'" href="'+url+'">'+label+'</a>'}
function go(action,label,cls='primary'){return button(action,label+I('arrow'),cls)}
function money(k=key){return '<span class="coin" style="--accent:'+lessons[k].color+'">'+I(k,26)+'</span>'}
function selector(){return '<label class="select">المهمّة <select id="choose">'+order.map(k=>'<option value="'+k+'" '+(key===k?'selected':'')+'>'+lessons[k].name+'</option>').join('')+'</select></label>'}
function showDialog(text,cls=''){
 sheet.className=cls;sheet.innerHTML='<div class="dialogbody">'+button('close',I('close'),'round close','aria-label="إغلاق"')+text+'</div>';
 if(!sheet.open)sheet.showModal();
}
const live=classActions({showDialog,toast,button,begin:k=>{key=k;start()}});
const languages=languageControl();
function nav(){
 const number=new Set(mine.map(t=>t.key)).size;
 $('top').innerHTML=masthead({button,view,number,offline,lang:document.documentElement.lang});
 $('top').querySelector('.langControl').append(languages);
 $('foot').innerHTML='<span>'+I('pin',16)+' الخليل، فلسطين · بيانات تدريبية</span>'+button('tools','أدوات المشروع '+I('arrow',17),'plain');
}
function tools(){
 showDialog('<h2>أدوات المشروع</h2>'+destinations({offline,key,lang:document.documentElement.lang}));
}
function classTools(){
 const main=offline?'':link('index.html?view=class&tab=rooms','رموز دروس المواد','outline')+link('index.html?view=class','لوحة الصفّ وتحضير الدروس','outline');
 const report=link('review.html#student','تقرير التقدّم في المواد','outline');
 const extra=offline?'':link('index.html?view=demo','صفّ تجريبي')+link('index.html?study=teacher','متابعة تجربة المياه')+link('index.html#hebron','استمرارية التعليم');
 return '<section class="classTools paper"><h2>إدارة الصفّ والمتابعة</h2><div class="actions">'+main+report+'</div><details><summary>أدوات إضافية للمعلّم</summary><div class="actions">'+extra+link('council.html#teacher','دليل مجلس الخليل')+'</div></details></section>';
}
const pins={energy:[58,32],water:[11,31],transportation:[37,76],agriculture:[86,76],waste:[18,56],healthcare:[42,55],emergency:[74,52],market:[30,23]};
function art(full=false,front=false){
 const shown=full?order:front?['energy','water','transportation','agriculture']:[...new Set(['energy','water','transportation','agriculture',key])];
 return '<div class="art'+(front?' frontMap':'')+'"><img fetchpriority="high" src="'+image+'" alt="مدرسة بين تلال الخليل، على السطح ألواح شمسية وبجوارها خزّان وحافلة وحديقة">'+shown.map(k=>{
 const [left,top]=pins[k],c=lessons[k];
 return button('pin:'+k,I(k,23)+'<span>'+c.name+'</span>','pin '+(!front&&k===key?'selected':''),'style="left:'+left+'%;top:'+top+'%;--accent:'+c.color+'" aria-label="مهمّة '+c.name+'" aria-pressed="'+(!front&&k===key)+'"');
 }).join('')+'<div class="mapCaption">'+I('pin',16)+' الخليل، فلسطين</div>'+(full?'':button('expand',I('expand',18),'expand round','aria-label="تكبير خريطة المهمّات"'))+'</div>';
}
function shelf(front=false){
 return '<section class="shelf" id="missions" aria-labelledby="missionTitle"><div class="line"><h2 id="missionTitle">مهمّات المدينة</h2><div class="minor">'+(offline?button('expand','افتح الخريطة '+I('arrow',17),'plain'):link('sectors.html#institutions','المدارس والجامعات '+I('arrow',17),'route-primary plain'))+'</div></div>'+
 '<div class="tiles">'+order.map(k=>button('pick:'+k,money(k)+'<strong>'+lessons[k].name+'</strong>'+(mine.some(t=>t.key===k)?'<i>'+I('check',14)+'</i>':''),'tile','style="--accent:'+lessons[k].color+'" aria-pressed="'+(!front&&k===key)+'"')).join('')+'</div></section>';
}
function landing(){
 const next=order.find(k=>!mine.some(t=>t.key===k));
 const begin=next?go('nextcase:'+next,'ابدأ مهمّة '+lessons[next].name):go('journal','راجع إنجازاتك');
 return '<section class="intro front"><div class="copy"><div class="eyebrow">'+I('book',18)+' ٨ مهمّات تفاعليّة</div>'+
 '<h1>المدينة صفّك، <br><em>والمستقبل قرارك.</em></h1><p>هل تكفي طاقة المدرسة لتشغيل مختبرين؟ اختر موقعًا على الخريطة، وافحص الأرقام قبل أن تقرّر.</p>'+
 '<div class="actions">'+begin+button('home','كلّ المهمّات '+I('arrow',18),'plain')+'</div></div>'+art(false,true)+'</section>'+guide(offline)+shelf(true);
}
function home(){
 const c=lessons[key];
 const title=key==='energy'?'هل تكفي <br><em>طاقة المدرسة؟</em>':c.title;
 return '<section class="welcome intro"><div class="copy"><div class="eyebrow">'+I(key,19)+' مهمّة '+c.name+'<span></span>'+I('clock',17)+' ٣ دقائق</div>'+
 '<h1>'+title+'</h1><p>'+c.story+'</p><div class="actions">'+go('start','ابدأ المهمّة')+button('help',I('book',19)+' كيف ألعب؟','plain')+'</div></div>'+art()+'</section>'+shelf();
}
const terms=['افحص الدليل','جرّب قرارك','اختبر فهمك'];
function header(){
 const c=lessons[key];
 return '<div class="taskhead">'+button('home',I('back',19)+' المهمّات','plain')+'<strong>'+I(key,19)+c.name+'</strong><span>الخطوة '+num(stage+1)+' من ٣</span></div><ol class="track">'+terms.map((item,i)=>'<li class="'+(i<=stage?'current':'')+'" '+(i===stage?'aria-current="step"':'')+'>'+(i<stage?I('check',17):num(i+1))+' '+item+'</li>').join('')+'</ol>';
}
function choicePanel(){
 const c=lessons[key],pre=stage===0,answers=pre?c.options:c.choices,correct=pre?c.correct:c.best;
 const question=pre?c.question:'ماذا تقرّر الآن؟';
 const guidance=choice===correct?'أصبت. ':pre?'راجع الدليل. ':'خلّينا نراجع القرار. ';
 const reading=pre?c.fact:c.twist;
 const timeline=key==='energy'&&pre?'<div class="timeline"><div><b>وقت العدّاد</b><bdi dir="ltr">09:00 – 10:00</bdi></div><div><b>حصّة المختبر</b><bdi>10:00 – 10:52</bdi></div></div>':'';
 return '<div class="split"><article class="evidence"><div class="crop"><img src="'+image+'" style="object-position:center '+pins[key][1]+'%" alt=""></div><div class="pad"><h3>'+money()+(pre?'ما وصل من '+(key==='market'?'السوق':'قطاع '+c.name):'تغيّرت الظروف')+'</h3><p>'+reading+'</p>'+timeline+
 '<small>'+(pre?'بيانات تدريبية · '+c.relation:'حالة جديدة من المهمّة نفسها')+'</small></div></article>'+
 '<article class="work"><div class="eyebrow">'+(pre?'اقرأ ثم احكم':'قرار مستقلّ دون تلميح')+'</div><h2>'+question+'</h2>'+
 answers.map((s,i)=>button('answer:'+i,'<b>'+(i?'ب':'أ')+'</b><span>'+s+'</span>'+(choice!==null&&i===correct?I('check'):''),'option '+(choice===null?'':i===correct?'good':i===choice?'miss':''),choice===null?'':'disabled')).join('')+
 (choice===null?'':'<div class="response" role="status"><b>'+guidance+'</b>'+(pre?c.why:c.check)+'</div>'+go(pre?'next':'finish',pre?'جرّب بنفسك':'اعرض بطاقة القرار'))+
 '</article></div>';
}
function metrics(){
 const r=simulate(key,x,cloud),max=Math.max(1,...r.bars.map(b=>Math.max(b.value,b.limit*1.23))),pass=solved(key,x,cloud);
 return '<div class="bars">'+r.bars.map(b=>'<div><div class="line"><span>'+b.label+'</span><strong>'+num(b.value)+' '+b.unit+'</strong></div><div class="meter"><span class="'+(b.limit&&b.value>b.limit?'excess':'')+'" style="width:'+100*b.value/max+'%"></span>'+(b.limit?'<i style="inset-inline-start:'+100*b.limit/max+'%"></i>':'')+'</div></div>').join('')+'</div>'+
 (key==='energy'?'<small>الخط المتقطّع يمثّل حدّ الساعة · ١٥٠ ك.و.س</small>':'')+
 '<div class="impact '+(pass?'ok':'')+'">'+r.impact+'</div>'+(r.trace?'<div class="trace" dir="ltr">'+r.trace.map(s=>'<bdi dir="ltr">'+s+'</bdi>').join('')+'</div>':'');
}
function simulator(){
 const [label,lo,hi,step,,unit]=inputs[key],r=simulate(key,x,cloud);
 return '<div class="split"><article class="evidence pad panel"><h2>'+r.heading+'</h2><p id="context">'+r.context+'</p><div id="metrics" aria-live="polite">'+metrics()+'</div></article><article class="work"><div class="eyebrow">تجربة افتراضية</div><h2>'+r.objective+'</h2>'+
 (key==='energy'?'<div class="weather">'+button('cloud',I('cloud')+' غيوم','','aria-pressed="'+cloud+'"')+button('sun',I('sun')+' شمس','','aria-pressed="'+!cloud+'"')+'</div>':'')+
 '<label class="line" for="dial">'+label+'<output id="amount">'+num(x)+' '+unit+'</output></label><div class="range">'+button('minus','−','round','aria-label="أنقص"')+'<input type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'" id="dial">'+button('plus','+','round','aria-label="زد"')+'</div><div id="adjust" role="status"></div>'+go('check','ثبّت قراري')+'</article></div>';
}
function updateDial(v){
 const [,lo,hi,,,unit]=inputs[key];x=Math.min(hi,Math.max(lo,v));$('dial').value=x;
 $('amount').textContent=num(x)+' '+unit;$('metrics').innerHTML=metrics();$('adjust').textContent='';
 rememberStep();
}
function task(){return live.banner()+header()+(stage===1?simulator():choicePanel())}
function ticket(t){
 const c=lessons[t.key],a=t.first===c.correct,b=t.last===c.best;
 return '<article class="paper"><div class="line"><h3>'+money(t.key)+c.name+'</h3><small>بطاقة قرار · '+new Date(t.time).toLocaleDateString('ar-EG')+'</small></div><h2>'+c.title+'</h2>'+
 '<section><strong>حُكمي الأول · '+(a?'دقيق':'احتاج مراجعة')+'</strong><p>'+c.options[t.first]+'</p></section><section><strong>ما اختبرته · '+num(t.tries)+' محاولة</strong><p>'+simulate(t.key,t.x,true).note+'</p></section>'+
 '<section><strong>قراري في الحالة الجديدة · '+(b?'دقيق':'احتاج مراجعة')+'</strong><p>'+c.choices[t.last]+'</p><small>'+c.check+'</small></section>'+
 '<div class="impact ok"><strong>للمرّة القادمة</strong><br>'+c.tip+'</div>'+
 '<small>مَيْدان · بيانات تدريبيّة · '+c.relation+' · '+t.id+'</small></article>';
}
function result(){
 const c=lessons[key],next=order.find(k=>!mine.some(t=>t.key===k));
 const tune=latest.last===c.best;
 return '<div class="split finish">'+ticket(latest)+'<article class="work"><div class="eyebrow">'+I('trophy')+' انتهت المهمّة</div><h1>'+(tune?'طبّقت الفكرة على حالة جديدة.':'اكتشفت أين تحتاج إلى مراجعة.')+'</h1><p>'+c.tip+'</p><div class="actions">'+
 (['energy','water','waste','transportation'].includes(key)?button('calculator','جرّب بأرقام مدرستك','outline'):'')+(tune&&next?go('nextcase:'+next,'مهمّة '+lessons[next].name):go('start','جرّب من جديد'))+button('journal','إنجازاتي','outline')+'</div>'+
 live.sendButton(latest)+'<hr><h3>شارك النتيجة مع المعلّم</h3><p>نزّل البطاقة وأرسل الملف لمعلّمك بالطريقة المتّفق عليها. لا تحتوي البطاقة على اسمك.</p><div class="actions">'+button('download',I('save')+' نزّل البطاقة','outline')+button('print',I('print')+' طباعة','plain')+'</div><p class="muted">'+(saving?'حُفظت في إنجازاتك على هذا المتصفّح.':'احفظ نسخة قبل الإغلاق.')+'</p>'+
 link('review.html?case='+key+'#live','تدرّب مع الوكلاء الخمسة '+I('arrow',18),'plain')+'</article></div>';
}
function journal(){
 const count=new Set(mine.map(t=>t.key)).size;
 return '<div class="pageTitle"><div><div class="eyebrow">على هذا المتصفّح فقط</div><h1>إنجازاتي</h1></div>'+go('home','استكشف المهمّات')+'</div><section class="paper"><h2>'+num(count)+' من ٨ مهمّات</h2><div class="meter"><span style="width:'+(count*12.5)+'%"></span></div>'+
 (mine.length?mine.map((t,i)=>button('show:'+i,money(t.key)+'<span>'+lessons[t.key].title+'<small>'+new Date(t.time).toLocaleString({ar:'ar-EG',en:'en-GB',uk:'uk-UA'}[document.documentElement.lang])+' · '+(t.last===lessons[t.key].best?'حلّ مستقل صحيح':'راجع القرار الثاني')+'</small></span>'+I('arrow'),'entry')).join(''):'<p>أكمل مهمّتك الأولى لتظهر هنا بطاقة تشرح ما جرّبته وكيف تغيّر قرارك.</p>')+'</section>'+
 (mine.length?button('clearMine','مسح بطاقات هذا المتصفّح','plain danger'):'');
}
function teacher(){
 const c=lessons[key],s=summary(room,key);
 return '<div class="pageTitle"><div><div class="eyebrow">حصّة قصيرة · دون تسجيل أسماء</div><h1>مساحة المعلّم</h1></div>'+'<div class="actions">'+button('calculator','حاسبة المدرسة','outline')+selector()+'</div></div>'+
 (offline?'':'<div class="roomHint line"><span>اجمع النتائج مباشرة برمز واحد، من غير أسماء.</span>'+button('host',live.host()?'تابع حصّة '+lessons[live.host().key].name:'افتح حصّة مباشرة','primary','id="hostButton"')+'</div>')+
 '<div class="split"><section class="paper prep"><h3>'+money()+c.skill+'</h3><h2>'+c.title+'</h2><ol class="lesson"><li>دقيقة واحدة<p>اعرض السؤال. اطلب من كل طالب اختيار جواب قبل النقاش.</p></li><li>٣ دقائق<p>'+simulate(key,inputs[key][4],true).objective+'</p></li><li>دقيقتان<p>اطلب قرارًا مستقلًا بعد تغيّر الظروف، ثم اجمع البطاقات.</p></li></ol><div class="actions">'+go('start','اعرض المهمّة')+button('worksheet',I('print')+' ورقة عمل','outline')+'</div></section>'+
 '<section class="paper"><div class="line"><h2>أين تعثّر الصفّ؟</h2><small>'+num(s.total)+' بطاقة</small></div>'+
 (s.total?'<div class="bars">'+[['أصابوا في السؤال الأول',s.first],['احتاجوا أكثر من محاولة في التجربة',s.repeat],['أصابوا في الحالة الجديدة',s.last]].map(([name,n])=>'<div><div class="line"><span>'+name+'</span><b>'+num(n)+' من '+num(s.total)+'</b></div><div class="meter"><span style="width:'+(100*n/s.total)+'%"></span></div></div>').join('')+'</div>':
 '<p>اختر ملفات البطاقات التي استلمتها من الطلاب، أو أضف بطاقات هذا الجهاز. تُفصل المهمّات ويُستبعد الملف المكرّر تلقائيًا.</p>')+
 '<div class="impact ok"><b>الخطوة المقترحة</b><br>'+s.next+'</div><div class="actions">'+button('upload',I('folder')+' استيراد البطاقات','primary')+button('include','بطاقات هذا الجهاز','plain')+'</div><input id="files" type="file" accept=".json" multiple hidden><small>العدد للبطاقات، وقد يُكمل الطالب أكثر من جولة. لا تقيس هذه المقارنة أثرًا تعليميًا سببيًا. تبقى الملفات في المتصفّح.</small>'+
 '<div class="actions">'+(s.total?button('print',I('print',17)+' طباعة الملخّص','plain'):'')+(room.length?button('clearRoom','مسح جميع البطاقات المستوردة','plain danger'):'')+'</div></section></div>'+classTools();
}
function worksheet(){
 const c=lessons[key],r=simulate(key,inputs[key][4],true);
 return '<article class="paper worksheet"><div class="line"><h3>مَيْدان · '+c.name+'</h3><small>رمز المجموعة ____________</small></div><h1>'+c.title+'</h1><h3>١. افحص الدليل</h3><p>'+c.fact+(key==='energy'?' كانت قراءة العدّاد من التاسعة إلى العاشرة، والحصة من العاشرة إلى العاشرة و٥٢ دقيقة.':'')+'</p><b>'+c.question+'</b><p>□ '+c.options[0]+'<br>□ '+c.options[1]+'</p>'+
 '<h3>٢. جرّب قرارك</h3><p>'+r.context+' '+r.objective+'</p><p>قراري وحساباتي</p><div class="blank"></div><h3>٣. اختبر فهمك</h3><p>'+c.twist+'</p><p>□ '+c.choices[0]+'<br>□ '+c.choices[1]+'</p><p>ما الدليل الذي استندت إليه؟</p><div class="blank"></div><small>بيانات تدريبية · قطاع التعليم · '+c.relation+'</small></article><div class="actions">'+button('print',I('print')+' طباعة ورقة العمل','primary')+button('teacher','عودة للمعلّم','outline')+'</div>';
}
function recalc(){
 const f=$('measure');
 const raw=Array.from(f.querySelectorAll('input'),n=>n.value);
 $('comparison').innerHTML=compare(metric,raw);
}
let lastScreen,previousStage=0;
function render(scroll=true){
 nav();main.className='wrap '+view;
 document.title='مَيْدان | '+({landing:'المدينة صفّك، والمستقبل قرارك.',teacher:'مساحة المعلّم',journal:'إنجازاتي',calculator:'حاسبة المدرسة',worksheet:'ورقة عمل'}[view]||lessons[key].title);
 main.innerHTML=({landing,home,task,result,journal,teacher,worksheet,calculator:()=>measure(metric,button)})[view]();
 if(view==='calculator'){recalc();$('measure').onsubmit=e=>e.preventDefault()}
 const screen=view==='task'?key+'-'+stage:view==='home'?key:view;
 if(lastScreen&&screen!==lastScreen)enterStep(view==='home'?main.querySelector('.copy'):main,view==='task'&&stage<previousStage?-1:1);
 lastScreen=screen;previousStage=view==='task'?stage:0;
 if(view==='task')rememberStep();
 if(scroll){main.focus({preventScroll:true});window.scrollTo(0,0)}
}
function openView(v){view=v;render()}
function setAddress(name){
 const fragment=name?'#'+name:'';
 if(local||location.hash===fragment)return;
 history.pushState(null,'',location.pathname+location.search+fragment);
}
function showMissions(){
 if(view!=='landing')openView('landing');
 $('top').querySelector('.tab[aria-current]')?.removeAttribute('aria-current');
 $('top').querySelector('.tab[data-do="home"]').setAttribute('aria-current','location');
 main.querySelector('.tile').focus({preventScroll:true});
 $('missions').scrollIntoView({block:'center'});
}
// Answers stay in this document only. Back / Forward can revisit the current
// attempt without creating a second completion card or replaying a submission.
let attempt=0;
const snapshots=new Map();
function rememberStep(){snapshots.set(stage,{key,choice,first,x,cloud,tries})}
function visitStep(index){
 stage=index;choice=null;
 if(!local)history.pushState({attempt,step:index},'',location.href);
 openView('task');
}
function returnToPage(){
 const id=location.hash.slice(1);
 if(sheet.open)sheet.close();
 const mark=history.state;
 const draft=mark?.attempt===attempt&&snapshots.get(mark.step);
 if(draft){
  ({key,choice,first,x,cloud,tries}=draft);stage=mark.step;openView('task');return;
 }
 live.leave();
 if(mark?.ticket){
  const saved=mine.find(t=>t.id===mark.ticket);
  if(saved){latest=saved;key=saved.key;openView('result');return}
 }
 if(id==='missions'){showMissions();return}
 if(order.includes(id)){key=id;openView('home');return}
 openView(['teacher','journal','calculator'].includes(id)?id:'landing');
 if(id==='join'&&!offline)live.join();
}
window.addEventListener('popstate',returnToPage);
function start(){
 snapshots.clear();attempt++;first=null;cloud=true;tries=0;x=inputs[key][4];visitStep(0);
}
function collect(rows){
 let added=0,rejected=0,dup=0,firstAdded;
 for(const t of rows){
  if(!safe(t)){rejected++;continue}
  if(room.some(a=>a.id===t.id)){dup++;continue}
  const {v,id,key:k,x,first,last,tries,time}=t;
  room.push({v,id,key:k,x,first,last,tries,time});firstAdded??=k;added++;
 }
 if(firstAdded&&!rows.some(t=>safe(t)&&t.key===key))key=firstAdded;
 put('room',room);if(view==='teacher')render(false);
 toast('أضيفت '+num(added)+' · مكرّرة '+num(dup)+' · غير صالحة '+num(rejected));
}
document.addEventListener('change',async e=>{
 if(e.target.id==='metric'){metric=e.target.value;render(false);$('metric').focus()}
 if(e.target.id==='choose'){key=e.target.value;render(false);$('choose').focus()}
 if(e.target.id==='files'){
  const files=[...e.target.files];e.target.value='';
  if(files.length>200)return toast('حمّل حتى ٢٠٠ بطاقة في كل دفعة.');
  const rows=await Promise.all(files.map(async f=>{try{if(f.size<4096)return JSON.parse(await f.text())}catch{}return null}));
  collect(rows);
 }
});
document.addEventListener('input',e=>{if(e.target.closest('#measure'))recalc();if(e.target.id==='dial')updateDial(+e.target.value)});
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-do]');if(!target)return;
 const [action,arg]=target.dataset.do.split(':');
 if(['join','host','submitRoom','endRoom','copyInvite'].includes(action)){live.act(action,key,latest,target);return}
 if(sheet.open)sheet.close();
 if(['landing','home','teacher','journal','worksheet'].includes(action)){
  live.leave();
  if(action==='home'){setAddress('missions');showMissions();return}
  if(action!=='worksheet')setAddress(action==='landing'?'':action);
  openView(action);return;
 }
 if(['pin','pick','nextcase'].includes(action)){
  key=arg;
  if(action==='nextcase'){setAddress(key);start()}
  else{setAddress(key);view='home';render(false);window.scrollTo(0,0);
   document.querySelector('[data-do="'+action+':'+key+'"]')?.focus({preventScroll:true})}
  return;
 }
 switch(action){
 case 'calculator':setAddress('calculator');metric=['water','waste','transportation'].includes(key)?key:'energy';openView('calculator');break;
 case 'clearNumbers':$('measure').querySelectorAll('input').forEach(n=>n.value='');recalc();$('measure').querySelector('input').focus();break;
 case 'restoreNumbers':render(false);break;
 case 'tools':tools();break;
 case 'help':showDialog('<h2>ثلاث خطوات، وقرار واحد</h2><ol class="lesson"><li>افحص الدليل<p>اختر مهمّة من الرسم أو من القائمة، واقرأ ما وصل من القطاع.</p></li><li>جرّب قرارك<p>حرّك المؤشّر وراقب تغيّر النتيجة. جرّب أكثر من احتمال.</p></li><li>اختبر فهمك<p>خذ قرارًا في حالة جديدة، ثم احفظ بطاقتك أو شاركها مع معلّمك.</p></li></ol>'+go('start','ابدأ المهمّة'));break;
 case 'expand':showDialog('<h2>اختر موقعًا للمهمّة</h2>'+art(true),'full');break;
 case 'start':start();break;
 case 'answer':if(choice!==null)return;choice=+arg;if(stage===0)first=choice;render(false);
  main.querySelector('.response').scrollIntoView({block:'nearest'});main.querySelector('.work .primary').focus({preventScroll:false});break;
 case 'next':visitStep(1);break;
 case 'plus':case 'minus':updateDial(x+(action==='plus'?1:-1)*inputs[key][3]);break;
 case 'sun':case 'cloud':cloud=action==='cloud';render(false);main.querySelector('[data-do="'+action+'"]').focus({preventScroll:true});break;
 case 'check':
  tries=Math.min(999,tries+1);rememberStep();
  if(!solved(key,x,cloud)){
   $('adjust').textContent=key==='energy'&&!cloud?'بدّل الطقس إلى غيوم لاختبار خطتك مع الإنتاج الأقلّ.':tries>1?'جرّب قيمة '+num(findGoal())+' وراقب ما تغيّر.':'جرّب تعديلًا آخر. راجع المطلوب وقارن القيمتين.';
   return;
  }
  visitStep(2);break;
 case 'finish':{
  const id=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
  snapshots.clear();
  if(!local)history.replaceState({ticket:id},'',location.href);
  latest={v:1,id,key,first,last:choice,x,tries,time:Date.now()};live.finished(latest);mine.unshift(latest);put('mine',mine);openView('result');break}
 case 'show':latest=mine[+arg];key=latest.key;
  if(!local)history.pushState({ticket:latest.id},'',location.href);
  openView('result');break;
 case 'print':window.print();break;
 case 'upload':$('files').click();break;
 case 'include':collect(mine);break;
 case 'download':{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(latest)],{type:'application/json'}));a.download='MAYDAN-'+key+'-'+latest.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);break}
 case 'clearMine':case 'clearRoom':showDialog('<h2>تأكيد المسح</h2><p>سيتم مسح '+(action==='clearMine'?'بطاقات إنجازاتك':'كل البطاقات المستوردة للمعلّم')+' من هذا المتصفّح. تبقى الملفات المنزّلة على جهازك.</p><div class="actions">'+button('close','إلغاء','primary')+button('confirm:'+action,'مسح','outline danger')+'</div>');break;
 case 'confirm':if(arg==='clearMine'){mine.length=0;put('mine',mine)}else{room.length=0;put('room',room)}render();break;
 }
});
function findGoal(){const [,a,b,inc]=inputs[key];for(let n=a;n<=b;n+=inc)if(solved(key,n,true))return n}
if(!local&&location.pathname==='/'&&location.hash&&!['#teacher','#journal','#join','#calculator','#missions'].includes(location.hash)&&!/^#join-[A-F0-9]{8}$/.test(location.hash)&&!order.includes(location.hash.slice(1)))location.replace('index.html'+location.search+location.hash);
else{
 if(order.includes(location.hash.slice(1)))view='home';
 if(['#teacher','#journal','#calculator'].includes(location.hash))view=location.hash.slice(1);
 render(false);
 localize(languages,()=>{
  if(view==='journal')render(false);else nav();
  if(sheet.open&&sheet.querySelector('.menuLink'))tools();
 });
 if(location.hash==='#missions')showMissions();
 const invitation=location.hash.match(/^#join-([A-F0-9]{8})$/);
 if(invitation&&!offline)live.join(invitation[1]);
 if(location.hash==='#join'&&!offline)live.join();
}
