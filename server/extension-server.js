async function extensionWork(request,url,bucket,owner){
  const answers={waitmean:2,insulate:0,factopinion:1},id=url.searchParams.get('activity');
  if(!Object.hasOwn(answers,id))return json({},400);
  const prefix='education/extension/'+id+'/';
  if(request.method==='GET'){
    if(!owner)return json({},403);
    const rows=[];let cursor;
    do{const page=await bucket.list({prefix,cursor});rows.push(...await Promise.all(page.objects.map(async o=>(await bucket.get(o.key))?.json())));cursor=page.truncated?page.cursor:undefined}while(cursor);
    return json(rows.filter(Boolean).sort((a,b)=>b.time-a.time));
  }
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin)return json({},403);
  const token=request.headers.get('X-Learner-Key')||'';
  if(!/^[0-9a-f-]{36}$/.test(token))return json({},403);
  const raw=await request.text();if(raw.length>4000)return json({},413);
  let d;try{d=JSON.parse(raw)}catch{return json({},400)}
  if(!d||typeof d.name!=='string'||!d.name.trim()||d.name.length>60||![0,1,2].includes(d.choice)||typeof d.reason!=='string'||!d.reason.trim()||d.reason.length>500)return json({},400);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),v=>v.toString(16).padStart(2,'0')).join('');
  const correct=d.choice===answers[id];
  await bucket.put(prefix+hash,JSON.stringify({name:d.name,choice:d.choice,reason:d.reason.trim(),correct,time:Date.now()}));return json({correct});
}
