async function cityService(request,url,env){
  const owner=siteOwner(request);
  const bucket=env.BUCKET, key='city/transport';
  if(url.pathname==='/api/sessions')return lessonSessions(request,url,bucket,owner);
  if(url.pathname==='/api/extension')return extensionWork(request,url,bucket,owner);
  if(url.pathname==='/api/power-project')return powerProject(request,url,bucket,owner);
  if(url.pathname==='/api/sector-inbox')return sectorInbox(request,url,bucket,owner);
  if(url.pathname==='/api/education/events'){
    if(request.method!=='GET')return json({},405);
    const items=await Promise.all(['transport',...activities].map(async id=>(await bucket.get('city/latest/'+id))?.json()));
    return Response.json({version:1,events:items.filter(Boolean).sort((a,b)=>b.time.localeCompare(a.time))},{headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}});
  }
  if(url.pathname==='/api/transport/key'){
    if(request.method!=='POST'||!owner||request.headers.get('origin')!==url.origin)return json({},403);
    const token=crypto.randomUUID()+crypto.randomUUID();
    await bucket.put('city/transport-key',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)));
    return json({token});
  }
  if(request.method==='GET'){
    const item=await bucket.get(key);
    return Response.json(item?await item.json():{error:'no_readings'},{status:item?200:404,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}});
  }
  if(request.method!=='PUT')return json({},405);
  if(!owner||request.headers.get('origin')!==url.origin){
    const auth=request.headers.get('Authorization')||'';
    if(!/^Bearer [a-f0-9-]{72}$/.test(auth))return json({},403);
    const item=await bucket.get('city/transport-key');if(!item)return json({},403);
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth.slice(7))));
    const stored=new Uint8Array(await item.arrayBuffer());if(!stored.every((v,i)=>digest[i]===v)||stored.length!==32)return json({},403);
  }
  const raw=await request.text();if(raw.length>3000)return json({},413);
  let data;try{data=JSON.parse(raw)}catch{return json({},400)}
  const dt=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
  if(!dt(data?.period?.from)||!dt(data.period.to)||data.period.to<data.period.from||!Array.isArray(data.stops)||data.stops.length!==2)return json({},400);
  const stops=[];
  for(const stop_id of ['STOP-01','STOP-02']){
    const s=data.stops.find(row=>row?.stop_id===stop_id);
    if(!s||![s.avg_daily_waiting_people,s.avg_wait_minutes].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=100000))return json({},400);
    stops.push({stop_id,avg_daily_waiting_people:s.avg_daily_waiting_people,avg_wait_minutes:s.avg_wait_minutes});
  }
  const time=new Date().toISOString();
  await bucket.put(key,JSON.stringify({stops,period:{from:data.period.from,to:data.period.to},updated_at:time,data_mode:'team'}));
  await bucket.put('city/latest/transport',JSON.stringify({module:'transport',agent:'transport',event:'readings.published',count:2,time}));return json({saved:true});
}