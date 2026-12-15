function energyHoursReport(board){
  return board&&board.mode!=='demo'?{id:board.id,source:board.source,mode:board.mode,devices:board.devices}:
    {id:'library-example',source:'سجلّ تدريبي لفريق الطاقة في الخليل',mode:'demo',devices:[{name:'المكتبة',kw:3,hours:2},{name:'المسرح',kw:2,hours:4}]};
}
async function powerProject(request,url,bucket,owner){
  const root='education/power-project/',key=root+'current';
  const item=await bucket.get(key);
  const board=item?await item.json():{id:'demo',source:'مثال تعليمي',mode:'demo',devices:[{name:'مدفأة القاعة',kw:2,hours:1},{name:'مجموعة حواسيب',kw:1,hours:4}]};
  const action=url.searchParams.get('action');
  const prefix=root+board.id+'/answers/';
  if(request.method==='GET'){
    if(action==='brief'||action==='hours'){
      const report=energyHoursReport(board);
      if(action==='hours'&&url.searchParams.get('id')!==report.id)return json({},409);
      return json(action==='hours'?report:{...report,devices:report.devices.map(({name,kw})=>({name,kw}))});
    }
    if(action==='review'){
      if(!owner)return json({},403);
      let cursor;const answers=[];
      do{const page=await bucket.list({prefix,cursor});const rows=await Promise.all(page.objects.map(async o=>(await bucket.get(o.key))?.json()));answers.push(...rows.filter(Boolean));cursor=page.truncated?page.cursor:undefined}while(cursor);
      let page;const reflections=[];do{const batch=await bucket.list({prefix:root+board.id+'/reflections/',cursor:page});reflections.push(...await Promise.all(batch.objects.map(async o=>(await bucket.get(o.key)).json())));page=batch.truncated?batch.cursor:undefined}while(page);
      return json({board,answers,reflections});
    }
    return json({board});
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin)return json({},403);
  const raw=await request.text();if(raw.length>4000)return json({},413);
  let d;try{d=JSON.parse(raw)}catch{return json({},400)}
  if(!d||d.id!==board.id)return json({},409);
  const str=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
  if(action==='answer'){
    const token=request.headers.get('X-Learner-Key')||'';
    if(!/^[a-f0-9-]{36}$/.test(token)||!str(d.name,60)||!str(d.reason,500)||![0,1,2].includes(d.daily)||![0,1,2].includes(d.saving)||!Array.isArray(d.values)||d.values.length!==2||!d.values.every(v=>Number.isFinite(v)&&v>=0&&v<=100000))return json({},400);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),v=>v.toString(16).padStart(2,'0')).join('');
    const energy=board.devices.map(a=>a.kw*a.hours),winner=(a,b)=>Math.abs(a-b)<0.000001?2:a>b?0:1;
    const correct=d.values.every((v,i)=>Math.abs(v-energy[i])<0.005)&&d.daily===winner(...energy)&&d.saving===winner(...board.devices.map(a=>a.kw));
    await bucket.put(prefix+hash,JSON.stringify({name:d.name,reason:d.reason,values:d.values,daily:d.daily,saving:d.saving,correct}));
    return json({correct});
  }
  const measurement=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=10000000;
  if(action==='reflect'){
    const token=request.headers.get('X-Learner-Key')||'';
    if(!board.outcome||!/^[a-f0-9-]{36}$/.test(token)||!str(d.reason,500)||!str(d.name,60))return json({},400);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),v=>v.toString(16).padStart(2,'0')).join('');
    await bucket.put(root+board.id+'/reflections/'+hash,JSON.stringify({name:d.name.trim(),reason:d.reason.trim()}));return json({ok:true});
  }
  if(action==='class'&&!owner)return json({},403);
  if(action==='outcome'||action==='reply'||action==='readings'&&!owner){
    const token=request.headers.get('X-Team-Key')||'';
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))).join(',');
    if(token.length!==36||await (await bucket.get('education/inbox/keys/energy'))?.text()!==hash)return json({},403);
  }
  let next;
  if(action==='readings'){
    if(!str(d.source,140)||!['measured','estimated','demo'].includes(d.mode)||!Array.isArray(d.devices)||d.devices.length!==2||!d.devices.every(v=>v&&str(v.name,50)&&Number.isFinite(v.kw)&&v.kw>0&&v.kw<=1000&&Number.isFinite(v.hours)&&v.hours>=1&&v.hours<=24))return json({},400);
    next={id:crypto.randomUUID(),source:d.source,mode:d.mode,devices:d.devices.map(({name,kw,hours})=>({name,kw,hours})),time:Date.now()};
  }else if(action==='class'){
    if(board.note||!str(d.text,500)||!(await bucket.list({prefix,limit:1})).objects.length)return json({},409);
    if(!measurement(d.prediction))return json({},400);
    next={...board,note:d.text.trim(),prediction:d.prediction};
  }else if(action==='outcome'){
    if(!board.reply||board.outcome)return json({},409);
    if(![d.before,d.after].every(measurement)||!['work','period'].every(k=>str(d[k],500)))return json({},400);
    next={...board,outcome:{before:d.before,after:d.after,work:d.work.trim(),period:d.period.trim(),time:Date.now()}};
  }else if(action==='reply'){
    if(!board.note||board.reply||!str(d.text,500))return json({},409);next={...board,reply:d.text.trim()};
  }else return json({},400);
  const saved=await bucket.put(key,JSON.stringify(next),{onlyIf:item?{etagMatches:item.etag}:{etagDoesNotMatch:'*'}});
  return json({ok:!!saved},saved?200:409);
}
