const lessonKeys={water:0,energy:1,shelter:1,waste:1,crisis:0,health:0,waitmean:0,insulate:1,factopinion:0};
async function lessonSessions(req,url,bucket,owner){
  const action=url.searchParams.get('action'),root='teaching/v1/';
  const textOk=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
  const read=async k=>(await bucket.get(root+k))?.json();
  const write=(k,data,first=false)=>bucket.put(root+k,JSON.stringify(data),first?{onlyIf:{etagDoesNotMatch:'*'}}:undefined);
  async function list(prefix){let cursor,rows=[];do{const page=await bucket.list({prefix:root+prefix,cursor});rows.push(...await Promise.all(page.objects.map(async o=>(await bucket.get(o.key))?.json())));cursor=page.truncated?page.cursor:undefined}while(cursor);return rows.filter(Boolean)}
  const teacherOnly=['create','list','review','ticket','verify','assess','send-practice','send-energy-hint','schedule-energy-check','send-energy-decision','field-note'].includes(action);
  const teacher=teacherOnly?await teacherRole(req,bucket):null;
  if(teacherOnly&&!teacher||action==='verify'&&!owner)return json({},403);
  let d={};if(req.method==='POST'){
    if(req.headers.get('origin')!==url.origin)return json({},403);
    const raw=await req.text();if(raw.length>4000)return json({},413);
    try{d=JSON.parse(raw)}catch{return json({},400)}if(!d||typeof d!=='object')return json({},400);
  }else if(req.method!=='GET')return json({},405);
  const get=['cards','list','review','mine','entry'].includes(action);
  if(get!==(req.method==='GET'))return json({},405);
  if(action==='cards')return json(await list('cards/'));
  if(action==='verify'){
    if(!Object.hasOwn(lessonKeys,d.lesson)||!['grade','unit','book','page'].every(k=>textOk(d[k],140)))return json({},400);
    await write('cards/'+d.lesson,{lesson:d.lesson,grade:d.grade,unit:d.unit,book:d.book,page:d.page,date:Date.now()});return json({ok:true});
  }
  if(action==='list')return json((await list('rooms/')).filter(r=>owner||r.teacher===teacher.id).sort((a,b)=>b.time-a.time));
  if(action==='create'){
    if(!Object.hasOwn(lessonKeys,d.lesson)||!hebronPlaces.includes(d.place))return json({},400);
    for(let n=0;n<5;n++){const code=crypto.randomUUID().replaceAll('-','').slice(0,7).toUpperCase(),room={code,teacher:teacher.id,lesson:d.lesson,place:d.place,field:d.lesson==='crisis'&&d.field===true,time:Date.now()};
      if(await write('rooms/'+code,room,true))return json(room)}return json({},503);
  }
  const code=url.searchParams.get('code');if(!/^[A-F0-9]{7}$/.test(code||''))return json({},400);
  const room=await read('rooms/'+code);if(!room)return json({},404);
  if(teacherOnly&&!owner&&room.teacher!==teacher.id)return json({},403);
  if(action==='entry')return json({field:!!room.field,lesson:room.lesson});
  const path='work/'+code+'/',ticket=await read(path+'ticket');
  const notice=await (await bucket.get('education/hebron/notices/'+room.place))?.json();
  const active=notice&&Date.now()<notice.approvedAt+notice.review*60000;
  if(action==='ticket'){
    if(!['mistake','q','solution'].every(k=>textOk(d[k],600)))return json({},400);
    if(!(await list(path+'initial/')).length&&!(room.lesson==='energy'&&(await list(path+'lab/')).some(r=>r.reason)))return json({},409);
    const ok=await write(path+'ticket',{mistake:d.mistake,q:d.q,solution:d.solution,time:Date.now()},true);return json({ok:!!ok},ok?200:409);
  }
  async function labWork(id){const stages=room.lesson==='crisis'?Object.keys(roadRounds):room.lesson==='energy'?['energy']:[];
    return Object.fromEntries(await Promise.all(stages.map(async s=>[s,await read(path+'lab/'+id+'/'+s)])));
  }
  if(action==='field-note'){
    if(!room.field||!textOk(d.note,600))return json({},400);
    await write(path+'field-note',{note:d.note.trim(),time:Date.now()});return json({ok:true});
  }
  async function work(id){const [initial,exit,assessment,ack]=await Promise.all([read(path+'initial/'+id),read(path+'exit/'+id),read(path+'assess/'+id),notice?read(path+'ack/'+notice.approvedAt+'/'+id):null]);return {initial,exit,assessment,ack,lab:await labWork(id)}}
  async function targetFor(id){
    const task=await read(path+'practice/'+id);
    if(!task)return null;
    const result=await read(path+'practice-answer/'+id);
    const prompt=practicePrompt(task.key,task.readings);
    let follow=null;
    if(prompt.energy&&result&&!result.correct){
      const hint=await read(path+'energy-hint/'+id);
      if(hint){
        const [started,solo]=await Promise.all([read(path+'energy-solo-start/'+id),read(path+'energy-solo-result/'+id)]);
        follow={sent:hint.time,started:started?.time,result:solo,readings:hint.readings};
        if(solo?.correct){
          const schedule=await read(path+'energy-check/'+id);
          if(schedule){
            const result=await read(path+'energy-check-result/'+id);
            follow.check={due:schedule.due,ready:Date.now()>=schedule.due,result};
            if(canSendEnergyDecision(result)&&await read(path+'energy-decision/'+id)){
              follow.check.decision={result:await read(path+'energy-decision-result/'+id)};
            }
          }
        }
      }
    }
    return {...prompt,sent:task.sent,result,follow};
  }
  if(action==='review'||action==='send-practice'){
    const people=await list(path+'people/');
    const students=await Promise.all(people.map(async p=>{
      const [attempt,practice]=await Promise.all([work(p.id),targetFor(p.id)]);
      return {...p,...attempt,mistake:roomMistake(room.lesson,attempt),practice};
    }));
    const groups=new Map();
    for(const s of students)if(s.mistake)groups.set(s.mistake,(groups.get(s.mistake)||0)+1);
    const issues=[...groups].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).map(([key])=>practicePrompt(key));
    if(action==='send-practice'){
      if(!issues.some(item=>item.key===d.key))return json({},409);
      const targets=students.filter(s=>s.mistake===d.key&&!s.practice);
      const sent=Date.now();
      const saved=await Promise.all(targets.map(s=>write(path+'practice/'+s.id,{key:d.key,sent,readings:issueDrill(d.key)},true)));
      return json({sent:saved.filter(Boolean).length});
    }
    return json({room,ticket,notice,issues,fieldNote:room.field?await read(path+'field-note'):null,active:!!active,students});
  }
  if(action==='send-energy-decision'){
    if(room.lesson!=='energy'||typeof d.id!=='string'||!/^[a-f0-9]{64}$/.test(d.id))return json({},400);
    if(!canSendEnergyDecision(await read(path+'energy-check-result/'+d.id)))return json({},409);
    await write(path+'energy-decision/'+d.id,{time:Date.now()},true);return json({ok:true});
  }
  if(action==='schedule-energy-check'){
    if(room.lesson!=='energy'||typeof d.id!=='string'||!/^[a-f0-9]{64}$/.test(d.id))return json({},400);
    const solo=await read(path+'energy-solo-result/'+d.id);
    if(!solo?.correct)return json({},409);
    await write(path+'energy-check/'+d.id,{due:solo.time+48*3600000},true);
    return json({ok:true});
  }
  if(action==='send-energy-hint'){
    if(room.lesson!=='energy'||typeof d.id!=='string'||!/^[a-f0-9]{64}$/.test(d.id))return json({},400);
    const task=await targetFor(d.id);
    if(!task?.energy||!task.result||task.result.correct)return json({},409);
    const n=i=>parseInt(d.id.slice(i,i+2),16);
    const readings={libraryKW:2+n(0)%3,libraryHours:7+n(2)%5,theatreKW:5+n(4)%3,theatreHours:1+n(6)%2};
    await write(path+'energy-hint/'+d.id,{time:Date.now(),readings},true);
    return json({ok:true});
  }
  if(action==='assess'){
    if(!/^[a-f0-9]{64}$/.test(d.id)||!['understood','again'].includes(d.result)||!await read(path+'exit/'+d.id))return json({},400);
    await write(path+'assess/'+d.id,d.result);return json({ok:true});
  }
  const token=req.headers.get('X-Learner-Key')||'';if(!/^[a-f0-9-]{36}$/i.test(token))return json({},403);
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+token))),v=>v.toString(16).padStart(2,'0')).join('');
  const personKey=path+'people/'+id;
  if(action==='join'){if(!textOk(d.name,60))return json({},400);await write(personKey,{id,name:room.field?'ط-'+id.slice(0,6).toUpperCase():d.name.trim()},true);return json({ok:true})}
  if(!await read(personKey))return json({},403);
  if(action==='start-energy-solo'||action==='answer-energy-solo'){
    const hint=await read(path+'energy-hint/'+id);
    if(room.lesson!=='energy'||!hint)return json({},409);
    if(action==='start-energy-solo'){
      await write(path+'energy-solo-start/'+id,{time:Date.now()},true);return json({ok:true});
    }
    if(!await read(path+'energy-solo-start/'+id))return json({},409);
    const result=scoreRoomSoloEnergy(d,false,hint.readings);if(!result)return json({},400);
    await write(path+'energy-solo-result/'+id,result,true);return json(await read(path+'energy-solo-result/'+id));
  }
  if(action==='answer-energy-decision'){
    if(room.lesson!=='energy'||!await read(path+'energy-decision/'+id))return json({},409);
    const result=scoreEnergyDecision(d);if(!result)return json({},400);
    await write(path+'energy-decision-result/'+id,result,true);return json(await read(path+'energy-decision-result/'+id));
  }
  if(action==='answer-energy-check'){
    const schedule=await read(path+'energy-check/'+id);
    if(room.lesson!=='energy'||!schedule||Date.now()<schedule.due)return json({},409);
    const result=scoreRoomSoloEnergy(d,true);if(!result)return json({},400);
    await write(path+'energy-check-result/'+id,result,true);return json(await read(path+'energy-check-result/'+id));
  }
  if(action==='answer-practice'){
    const task=await read(path+'practice/'+id);
    if(!task||task.key!==d.key)return json({},409);
    const result=scoreRoomPractice(task.key,d,task.readings);if(!result)return json({},400);
    await write(path+'practice-answer/'+id,result,true);return json(await read(path+'practice-answer/'+id));
  }
  if(action==='mine')return json({room:{code:room.code,place:room.place,lesson:room.lesson,time:room.time,field:room.field},practice:await targetFor(id),ticket:ticket?{q:ticket.q}:null,notice,active:!!active,...await work(id)});
  if(action==='road'){
    const lab=await labWork(id),stage=d.stage,now=Date.now();
    if(room.lesson!=='crisis'||!roadStageAllowed(stage,lab,now))return json({},409);
    const result=roadResult(stage,d);if(!result||stage==='corrected'&&!result.correct)return json({},400);
    const key=path+'lab/'+id+'/'+stage;
    const row={...result,time:now};await write(key,row,true);return json(await read(key));
  }
  if(action==='energy-lab'){
    if(room.lesson!=='energy'||!textOk(d.reason,600)||!['rise','same','fall'].includes(d.prediction)||!Number.isInteger(d.choice)||d.choice<0||d.choice>2||!textOk(d.report,64))return json({},400);
    const board=await (await bucket.get('education/power-project/current'))?.json();
    const report=energyHoursReport(board);
    if(report.id!==d.report)return json({},409);
    const values=report.devices.map(x=>x.kw*x.hours),winner=values[0]===values[1]?2:values[0]>values[1]?0:1;
    const row={prediction:d.prediction,choice:d.choice,report,correct:d.choice===winner,reason:d.reason.trim(),time:Date.now()};
    const key=path+'lab/'+id+'/energy';await write(key,row,true);return json(await read(key));
  }
  if(action==='initial'||action==='exit'){
    if(!textOk(d.reason,600))return json({},400);
    if(action==='initial'&&![0,1].includes(d.choice))return json({},400);
    if(action==='exit'&&(!ticket||(!await read(path+'initial/'+id)&&!await read(path+'lab/'+id+'/energy'))))return json({},409);
    const row={reason:d.reason.trim(),time:Date.now()};if(action==='initial')Object.assign(row,{choice:d.choice,correct:d.choice===lessonKeys[room.lesson]});
    const ok=await write(path+action+'/'+id,row,true);return json({ok:!!ok},ok?200:409);
  }
  if(action==='ack'){
    if(!active||d.version!==notice.approvedAt)return json({},409);
    if(!['ready','paper'].includes(d.answer))return json({},400);
    await write(path+'ack/'+notice.approvedAt+'/'+id,d.answer);return json({ok:true});
  }
  return json({},400);
}
