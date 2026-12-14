const studyDay=24*60*60*1000;
const waterStudyPrefix='water-pilot/v1/';
const studyIdPattern=/^\d{13}_[a-f0-9]{12}$/;
function studyRandom(max){
  return crypto.getRandomValues(new Uint32Array(1))[0]%max;
}
function studyQuestions(issued){
  // All forms use whole hundreds and two-digit percentages in multiples of five.
  // In every form the larger percentage yields fewer litres.
  const forms=[],used=new Set();
  while(forms.length<3){
    const low=10+5*studyRandom(4),high=low+5+5*studyRandom(3);
    const a=6+studyRandom(4),b=2+studyRandom(4);
    if(a*low<=b*high)continue;
    const signature=[a,low,b,high].join('/');
    if(used.has(signature)||issued[forms.length].has(signature))continue;
    issued[forms.length].add(signature);
    used.add(signature);
    const rows=[[a*100,low],[b*100,high]];
    forms.push(studyRandom(2)?rows.reverse():rows);
  }
  return {pre:forms[0],practice:forms[1],post:forms[2]};
}
function studyStage(p,now){
  if(!p.pre)return 'pre';
  if(p.post)return 'done';
  if(now>=p.due)return 'post';
  if(p.group==='platform'){
    if(!p.practice)return 'practice';
    if(!p.practice.correct&&!p.retry)return 'retry';
  }
  return 'waiting';
}
function studyStudentView(study,p,now){
  const stage=studyStage(p,now),rows=p.questions[stage==='retry'?'practice':stage];
  return {label:p.label,group:p.group,expires:study.expires,stage,rows,due:p.due,
    ...(stage==='retry'?{hint:p.practice.hint,hintSource:p.practice.hintSource}:{})};
}
async function purgeWaterStudy(bucket,key,id){
  // Purge companion hints first so a failed cleanup leaves an expired index to retry.
  await waterHintPurge({id},bucket);
  await bucket.delete(key);
}
async function sweepWaterStudies(bucket,now){
  // Creation time prefixes sort chronologically. Drain a bounded batch on pilot traffic.
  const oldest=await bucket.list({prefix:waterStudyPrefix,limit:8});
  for(const {key} of oldest.objects){
    const id=key.slice(waterStudyPrefix.length);
    if(Number(id.split('_')[0])+30*studyDay>now)break;
    await purgeWaterStudy(bucket,key,id);
  }
}
function studySummary(study){
  return {id:study.id,created:study.created,expires:study.expires,count:study.people.length};
}
async function newWaterStudy(bucket,teacher,body,now){
  if(body.consent!==true||!Number.isInteger(body.platform)||body.platform<1||body.platform>30||
    !Number.isInteger(body.usual)||body.usual<0||body.usual>30)return json({},400);
  const id=now+'_'+crypto.randomUUID().replaceAll('-','').slice(0,12);
  const study={id,owner:teacher.id,created:now,expires:now+30*studyDay,consentAt:now,hintPilot:body.hintPilot===true,people:[]},codes=[];
  const issued=[new Set(),new Set(),new Set()];
  for(const group of ['platform','usual']){
    for(let n=0;n<body[group];n++){
      const label=(group==='platform'?'P':'U')+String(n+1).padStart(2,'0');
      const secret=crypto.randomUUID().replaceAll('-','').slice(-16);
      const code=id+'.'+secret;
      codes.push({label,group,code});
      study.people.push({label,group,key:await digestKey(code),questions:studyQuestions(issued),opened:{},due:null,pre:null,practice:null,retry:null,post:null});
    }
  }
  const saved=await bucket.put(waterStudyPrefix+id,JSON.stringify(study),{onlyIf:{etagDoesNotMatch:'*'},customMetadata:{owner:await digestKey(teacher.id),count:String(study.people.length)}});
  return saved?json({...studySummary(study),codes},201):json({},409);
}
async function listWaterStudies(bucket,teacher,now){
  const owner=await digestKey(teacher.id),rows=[];let cursor;
  do{
    const page=await bucket.list({prefix:waterStudyPrefix,include:['customMetadata'],cursor});
    for(const {key,customMetadata} of page.objects){
      if(customMetadata?.owner!==owner||customMetadata.closed==='1')continue;
      const id=key.slice(waterStudyPrefix.length),created=Number(id.split('_')[0]),expires=created+30*studyDay;
      if(expires>now)rows.push({id,created,expires,count:Number(customMetadata.count)});
    }
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  return json({studies:rows.sort((a,b)=>b.created-a.created)});
}
async function waterStudyRequest(req,url,env){
  const bucket=env.BUCKET,action=url.searchParams.get('action'),method={create:'POST',list:'GET',review:'GET',delete:'DELETE',mine:'GET',answer:'POST','hint-review':'POST','field-answer':'POST','field-demo':'POST'}[action];
  if(!method||req.method!==method)return json({},405);
  if(method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({},403);
  const teacherAction=!['mine','answer','field-answer','field-demo'].includes(action);
  const teacher=teacherAction?await teacherRole(req,bucket):null;
  if(teacherAction&&!teacher)return json({},403);
  let body={};
  if(method==='POST'){
    const raw=await req.text();if(raw.length>3500)return json({},413);
    try{body=JSON.parse(raw)}catch{return json({},400)}
    if(!body||typeof body!=='object'||Array.isArray(body))return json({},400);
  }
  let field;
  if(action==='field-answer'||action==='field-demo'){
    if(typeof body.id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(body.id)||
        ![body.loss,body.share].every(n=>Number.isFinite(n)&&n>=0&&n<1000000))return json({},400);
    const lossCorrect=body.loss===12.1,shareCorrect=body.share===33.3;
    field={id:body.id,loss:body.loss,share:body.share,lossCorrect,shareCorrect,score:Number(lossCorrect)+Number(shareCorrect)};
    if(action==='field-demo')return json({saved:true,score:field.score,demo:true});
  }
  const code=(req.headers.get('X-Study-Code')||'').trim().toLowerCase();
  if(!teacherAction&&!/^\d{13}_[a-f0-9]{12}\.[a-f0-9]{16}$/.test(code))return json({},403);
  const now=Date.now();
  await sweepWaterStudies(bucket,now);
  if(action==='list')return listWaterStudies(bucket,teacher,now);
  if(action==='create')return newWaterStudy(bucket,teacher,body,now);
  const id=teacherAction?url.searchParams.get('id'):code.split('.')[0];
  if(!studyIdPattern.test(id||''))return json({},404);
  const key=waterStudyPrefix+id,token=teacherAction?null:await digestKey(code);
  // A study document is bounded to 60 learners. ETag updates preserve concurrent
  // submissions, and a missing object cannot be recreated by an in-flight answer.
  for(let retry=0;retry<12;retry++){
    const entry=await bucket.get(key);if(!entry)return json({},404);
    const study=await entry.json(),time=Date.now();
    if(study.expires<=time){await purgeWaterStudy(bucket,key,id);return json({},410)}
    if(teacherAction&&teacher.id!==study.owner)return json({},403);
    if(study.closed){
      await purgeWaterStudy(bucket,key,id);
      return action==='delete'?json({ok:true}):json({},410);
    }
    if(action==='delete'){
      const marked=await bucket.put(key,JSON.stringify({...study,closed:true}),{onlyIf:{etagMatches:entry.etag},customMetadata:{...entry.customMetadata,closed:'1'}});
      if(!marked)continue;
      await purgeWaterStudy(bucket,key,id);return json({ok:true});
    }
    if(action==='hint-review'){
      if(!study.hintPilot)return json({},409);
      const response=await waterHintReview(body,env,study,bucket);
      const latest=await bucket.get(key);
      if(!latest||latest.customMetadata?.closed==='1'||study.expires<=Date.now()){
        await waterHintPurge(study,bucket);return json({},410);
      }
      return response;
    }
    if(action==='review'){
      const students=study.people.map(({label,group,due,pre,practice,retry,post,field})=>({label,group,due,pre,practice,retry,post,field}));
      return json({...studySummary(study),students,hintPilot:study.hintPilot,hints:study.hintPilot?await waterHintDashboard(study,bucket):[],
        groups:{platform:studyStats(students.filter(p=>p.group==='platform')),usual:studyStats(students.filter(p=>p.group==='usual'))}});
    }
    const person=study.people.find(p=>p.key===token);if(!person)return json({},403);
    if(action==='field-answer'){
      if(person.field)return json({saved:true,score:person.field.score,duplicate:person.field.id!==field.id});
      person.field=field;
      if(await bucket.put(key,JSON.stringify(study),{onlyIf:{etagMatches:entry.etag},customMetadata:entry.customMetadata}))return json({saved:true,score:field.score});
      continue;
    }
    const stage=studyStage(person,time);
    if(action==='answer'){
      // Network replay returns the current stage without overwriting the first answer.
      if(['pre','practice','retry','post'].includes(body.stage)&&person[body.stage])return json(studyStudentView(study,person,time));
      if(stage!==body.stage||!['pre','practice','retry','post'].includes(stage)||!person.opened[stage])return json({},409);
      const rows=person.questions[stage==='retry'?'practice':stage],attempt=studyGrade(rows,body,person.opened[stage],time);
      if(!attempt)return json({},400);
      if(stage==='practice'&&!attempt.correct){
        const approved=study.hintPilot?await waterHintForAttempt(study,bucket,attempt.issue,person.label):null;
        attempt.hint=approved?.hint||waterRuleHints[attempt.issue];attempt.hintSource=approved?.source||'rule';
        if(approved?.variant)attempt.hintVersion=approved.variant;
      }
      if(stage==='retry'){attempt.hint=person.practice.hint;attempt.hintSource=person.practice.hintSource}
      person[stage]=attempt;
      if(stage==='pre')person.due=time+7*studyDay;
    }
    const next=studyStage(person,time);
    const start=['pre','practice','retry','post'].includes(next)&&!person.opened[next];
    if(start)person.opened[next]=time;
    if(action==='mine'&&!start)return json(studyStudentView(study,person,time));
    if(await bucket.put(key,JSON.stringify(study),{onlyIf:{etagMatches:entry.etag},customMetadata:entry.customMetadata}))return json(studyStudentView(study,person,time));
  }
  return json({retry:true},409);
}

