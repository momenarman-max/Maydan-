async function energyFollow(req,url,bucket,prefix,owner){
  const action=url.searchParams.get('follow'), id=url.searchParams.get('id')||'';
  const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if(!uuid.test(id))return json({},400);
  if(req.method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({},403);
  let student;
  const invite=req.headers.get('X-Energy-Invite');
  if(action==='assign'||action==='schedule'){
    student=url.searchParams.get('student')||'';
    if(!owner||req.method!=='POST'||!/^[0-9a-f]{64}$/.test(student))return json({},403);
  }else if(invite){
    student=url.searchParams.get('student')||'';
    if(!uuid.test(invite)||!/^[0-9a-f]{64}$/.test(student)||!['status','retention'].includes(action))return json({},403);
  }else{
    const token=req.headers.get('X-Learner-Key')||'';
    if(!uuid.test(token))return json({},403);
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
    student=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  }
  const key=prefix+student+'/'+id, item=await bucket.get(key);
  if(!item)return json({},404);
  const record=await item.json();
  const delay=record.follow?.delay;
  if(invite&&(!delay||invite!==delay.invite))return json({},403);
  if(action==='status'&&req.method==='GET'){
    const visible=delay?{due:delay.due,open:Date.now()>=delay.due,answer:delay.answer||null}:null;
    return json({follow:invite?{solo:true,delay:visible}:record.follow?{...record.follow,delay:visible}:null});
  }
  if(req.method!=='POST')return json({},405);
  if(action==='schedule'){
    if(!record.follow?.solo)return json({},409);
    if(delay)return json({saved:true,due:delay.due});
    record.follow.delay={due:Date.now()+48*3600000,invite:crypto.randomUUID()};
  }else if(action==='assign'){
    if(record.correct)return json({},409);
    if(record.follow)return json({saved:true});
    record.follow={assigned:Date.now(),focus:record.choice==='arts'?'choice':record.unit!=='kwh'?'unit':'values'};
  }else{
    const f=record.follow;
    if(!f||!['repair','solo','retention'].includes(action)||(action==='solo'&&!f.repair?.correct))return json({},409);
    if(action==='retention'){
      if(!delay||Date.now()<delay.due)return json({},403);
      if(delay.answer)return json({saved:true});
    }else if(f.solo||action==='repair'&&f.repair?.correct)return json({saved:true});
    const raw=await req.text();if(raw.length>3000)return json({},413);
    let a;try{a=JSON.parse(raw)}catch{return json({},400)}
    if(!a||![a.left,a.right].every(v=>Number.isFinite(v)&&v>=0)||!['left','right'].includes(a.choice)||!['kw','kwh'].includes(a.unit)||typeof a.reason!=='string'||!a.reason.trim()||a.reason.length>500)return json({},400);
    const expected=action==='repair'?[6,10]:action==='solo'?[15,12]:[14,18];
    const correct=a.left===expected[0]&&a.right===expected[1]&&a.unit==='kwh'&&a.choice===(action==='solo'?'left':'right');
    const answer={left:a.left,right:a.right,choice:a.choice,unit:a.unit,reason:a.reason.trim(),correct,time:Date.now()};
    if(action==='retention')delay.answer=answer;else f[action]=answer;
  }
  const saved=await bucket.put(key,JSON.stringify(record),{onlyIf:{etagMatches:item.etag}});
  return saved?json({saved:true}):json({},409);
}
