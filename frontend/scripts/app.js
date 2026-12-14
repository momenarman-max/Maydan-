const modal=document.querySelector('dialog'),panel=document.querySelector('#panel');
let learner=readStore('citylab-learner',null);
const sharedParams=new URLSearchParams(location.hash.slice(1)),sharedId=new URLSearchParams(location.search).get('activity');
const classLesson=['water','shelter'].includes(sharedId)&&/^[\da-f-]{36}$/i.test(sharedParams.get('lesson')||'')?{id:sharedId,goal:(sharedParams.get('goal')||'').slice(0,500),prompt:(sharedParams.get('prompt')||'').slice(0,800),excerpt:(sharedParams.get('excerpt')||'').slice(0,1000)}:null;
let key=classLesson?'citylab-custom-'+(learner?.token||'guest')+'-'+sharedParams.get('lesson'):learner?'citylab-progress-'+learner.token:'citylab-shelter-v1';
const defaults={goal:'كتابة توصية للمجلس البلدي ودعمها بدليل وشرح سبب الاختيار.',lesson:'',draft:'',revision:'',stage:'write'};
function readLessonState(key){
  const stored=readStore(key,{});
  const lessons=stored.lessons&&typeof stored.lessons==='object'&&!Array.isArray(stored.lessons)?stored.lessons:{};
  return {...defaults,...stored,lessons};
}
let state=readLessonState(key);
function save(){try{appStore.setItem(key,JSON.stringify(state))}catch{}}
function show(title,open=true){panel.dataset.entrance=modal.open?'slide':'scale';panel.dataset.motionCue=String(Number(panel.dataset.motionCue||0)+1);modal.classList.remove('replay','comparison');panel.replaceChildren();if(typeof explainWindow==='function')explainWindow(title);const h=document.createElement('h2');h.id='dialog-title';h.textContent=title;panel.append(h);modal.scrollTop=0;if(open&&!modal.open)modal.showModal()}
function el(tag,label){const n=document.createElement(tag);n.textContent=label;panel.append(n);return n}
function field(label,value){const l=el('label',label),a=el('textarea','');a.id='field-'+panel.children.length;l.htmlFor=a.id;a.value=value;return a}
function action(label,fn){el('button',label).onclick=fn}
function setup(){show('إعداد درس الكتابة الإقناعية');el('p','ارفع نصّ الدرس أو الصقه، ثم اعتمد الهدف الذي سيظهر للطالب.');const l=el('label','ملف الدرس بصيغة TXT'),f=el('input','');f.id='txtfile';l.htmlFor=f.id;f.type='file';f.accept='.txt,text/plain';const lesson=field('نصّ الدرس',state.lesson),goal=field('الهدف التعليمي',state.goal);f.onchange=async()=>{if(f.files[0])lesson.value=await f.files[0].text()};action('اعتماد الدرس',()=>{if(!goal.value.trim()){goal.focus();return}if(state.goal!==goal.value.trim() || state.lesson!==lesson.value){state.flow=null;state.previousTrip=null;state.stage="write";state.draft="";state.revision=""}state.goal=goal.value.trim();state.lesson=lesson.value;ensureFlow();save();modal.close()})}

const agentNames=['المنهاج','الربط','تصميم النشاط','الإرشاد','التقييم'];
const num=n=>n.toLocaleString('ar-EG');
function record(agent,title,payload){
  state.flow.events.push({agent,title,payload});
  cityEvent(agent===4?'argument.reviewed':'hint.created',agent===4?'assessment':'guidance',1);
}
function buildShelterFlow(readings,feed){
  const flow={events:[]};
  const log=(agent,title,payload)=>flow.events.push({agent,title,payload});
  const objective=shelterWorkflow.curriculum(classLesson?.id==='shelter'?classLesson.goal:state.goal,classLesson?.id==='shelter'?classLesson.excerpt:state.lesson);
  log(0,'هدف الدرس ومعايير التقييم',objective);
  const runId=Date.now().toString(36);
  function exchange(to,body){
    const request={request_id:runId+'-'+to,from:'education.integration',to,...body};
    const team=to==='municipal_services'?'البلدية':'المواصلات';
    if(feed && to==='transportation'){
      Object.assign(request,{method:'GET',service_origin:feed.origin,period:feed.period});
      log(1,'طلب إلى '+team,request);
      const reply={source:to,in_reply_to:request.request_id,data_mode:feed.mode,period:feed.period,stops:feed.stops};
      log(1,'ردّ '+team,reply);return reply;
    }
    log(1,'طلب إلى '+team,request);
    const reply=cityTeams.respond(request,readings,state.dailyTarget);
    log(1,'ردّ '+team,reply);
    return reply;
  }
  const context=shelterWorkflow.integrate(exchange);
  if(feed){context.fetched_at=new Date().toISOString();context.transport_origin=feed.origin;}
  if(feed && feed.mode==='external')context.data_mode='mixed';
  log(1,'تسليم بيانات المدينة لوكيل النشاط',context);
  flow.activity=shelterWorkflow.design(objective,context);
  if(classLesson?.id==='shelter')flow.activity.prompt=classLesson.prompt;
  log(2,'النشاط الذي يستلمه الطالب',flow.activity);
  return flow;
}
function ensureFlow(){
  if(state.flow?.activity)return;
  state.flow=buildShelterFlow(state.readings);
  save();
  refresh();
}
function refresh(){
  state.flow?.activity?.context.options.forEach((stop,i)=>{
    const card=document.querySelectorAll('#city article')[i];
    card.querySelector('strong').textContent=num(stop.avg_daily_waiting_people);
    card.querySelector('footer b').textContent=num(stop.avg_wait_minutes)+' دقائق';
  });
  const root=document.querySelector('#history');
  root.replaceChildren();
  const button=document.createElement('button');
  button.textContent=state.flow?'اعرض مسار الوكلاء خطوة بخطوة':'شغّل العرض التفاعلي';
  button.onclick=trace;
  root.append(button);
  document.querySelectorAll('#agents li').forEach((node,i)=>{
    node.classList.toggle('executed',!!state.flow?.events.some(e=>e.agent===i));
  });
}
function trace(){ ensureFlow(); openAgentReplay(state.flow); }
function evidence(context){
  const table=el('table','');
  const header=table.createTHead().insertRow();
  for(const title of ['الموقف','المنتظرون يوميًا','متوسط الانتظار']){const th=document.createElement('th');th.textContent=title;header.append(th)}
  const body=table.createTBody();
  for(const stop of context.options){
    const row=body.insertRow();
    for(const value of [stop.name_ar,num(stop.avg_daily_waiting_people),num(stop.avg_wait_minutes)+' دقائق'])row.insertCell().textContent=value;
  }
  showProvenance(context);
  if(context.daily_service_target)el('p','هدف البلدية خدمة '+num(context.daily_service_target)+' منتظرًا يوميًا. قيّم مدى تحقيقه في الموقع المختار.');
  el('p',context.data_mode==='mixed'?'بيانات المواصلات من خدمة الفريق. ميزانية البلدية تجريبية.':'ميزانية البلدية تكفي لمظلّة واحدة. الأرقام تجريبية.');
}
function run(){
  if(!learner){pendingActivity='shelter';return askName(run)}
  ensureFlow();
  if(state.stage==='done')return report();
  const activity=state.flow.activity;
  const reviewing=state.stage==='review';
  show(reviewing?'مراجعة حجّتك':'رسالتك للمجلس البلدي');
  learningStage(reviewing?1:0);
  el('p',activity.objective.goal).translate=activity.objective.goal===defaults.goal;
  if(activity.objective.lesson){const det=el('details','');const sum=document.createElement('summary');sum.textContent='نصّ الدرس';const content=document.createElement('span');content.translate=false;content.textContent=activity.objective.lesson;det.append(sum,content)}
  const stops=activity.context.options;
  explorePhoto('shelter',stops.map(s=>s.name_ar),['المنتظرون يوميًا','متوسط الانتظار بالدقائق'],stops.map(s=>[s.avg_daily_waiting_people,s.avg_wait_minutes]),state.flow,reviewing?'guided':'first');
  evidence(activity.context);
  if(reviewing){el('h3','سؤال وكيل الإرشاد');el('p',shelterWorkflow.coach(state.draft,activity).question)}
  const a=field(reviewing?'الرسالة بعد المراجعة':activity.prompt,reviewing?state.revision:state.draft);
  a.oninput=()=>{state[reviewing?'revision':'draft']=a.value;save()};
  action(reviewing?'تسليم الرسالة':'مراجعة المسوّدة',()=>{
    if(!a.value.trim()){a.focus();return}
    if(reviewing){
      const evaluation=shelterWorkflow.evaluate(state.draft,state.revision,activity);
      record(4,'مقارنة المحاولتين',{draft:state.draft,revision:state.revision,...evaluation});
      state.stage='done';
    }else{
      record(3,'المسوّدة وسؤال المتابعة',{draft:state.draft,...shelterWorkflow.coach(state.draft,activity)});
      state.stage='review';state.revision=state.draft;
    }
    save();queueEvidence('shelter');refresh();run();
  });
  action('عرض مصدر البيانات',trace);
}
function report(){
  show('تقرير الكتابة');
  el('h3','المسوّدة الأولى');el('blockquote',state.draft).translate=false;
  el('h3','بعد المراجعة');el('blockquote',state.revision).translate=false;
  const result=shelterWorkflow.evaluate(state.draft,state.revision,state.flow.activity);
  el('h3','مؤشرات نصّية للمعلّم');
  const labels=['ذكر موقع','استخدام رقم من البيانات','استخدام عبارة تعليل'];
  for(const [i,key] of ['mentions_site','uses_city_number','explains_priority'].entries()){
    const status=v=>v?'ظهر':'لم يظهر';
    el('p',labels[i]+' · قبل المراجعة: '+status(result.before[key])+'، بعدها: '+status(result.after[key]));
  }
  el('p',result.after.mentions_site&&result.after.uses_city_number&&result.after.explains_priority?'حجّة مدعومة. يمكن تبرير أيّ من الموقعين وفق معيار الأولوية.':'راجع ارتباط الرقم بالموقع وسبب إعطائه الأولوية.');
  action('مسألة جديدة دون تلميح',()=>shelterFollowup());
  action('سجلّ تعاون الوكلاء',trace);
  action('العودة لتعديل الرسالة',()=>{state.stage='review';save();run()});
}
document.querySelector('#trace').onclick=trace;
document.querySelector('#start').onclick=run;
document.querySelector('#setup').onclick=setup;
refresh();







