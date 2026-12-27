const activities = new Set(['shelter','water','waste','health','crisis','energy']);
const json = (data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export default {async fetch(request,env){return secureResponse(await serve(await gatewayRequest(request,env),env))}};
async function serve(request,env){
  const url=new URL(request.url), path=url.pathname;
  if(path==='/api/district-room')return districtRoom(request,url,env.BUCKET);
  if(path==='/api/training')return teacherProgress(request,url,env.BUCKET);
  if(path==='/health'||path.startsWith('/api/education/hub/'))return educationIntegration(request,url,env);
  if(path==='/api/water-study')return waterStudyRequest(request,url,env);
  if(path==='/api/teachers')return manageTeachers(request,url,env.BUCKET);
  if(Object.hasOwn(binaryAssets,path)){
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    const pdf=path.endsWith('.pdf');
    const lang=path.split('/').length===4?path.split('/')[2]:'ar';
    const mime={pdf:'application/pdf',jpg:'image/jpeg',ico:'image/x-icon',png:'image/png'};
    const headers={'Content-Type':mime[path.split('.').pop()],'Cache-Control':'public, max-age=3600'};
    if(path.startsWith('/experiment-report/'))headers['Content-Language']=lang;
    if(path==='/integration/RESULTS-ar.pdf'){
      headers['Content-Language']='ar';
      headers['Content-Disposition']='attachment; filename="MAYDAN-verification-ar.pdf"';
    }else if(pdf){
      const names={ar:'مَيْدان - الأنشطة الستة.pdf',en:'MAYDAN - Experiment Report.pdf',uk:'MAYDAN - Звіт про випробування.pdf'};
      headers['Content-Disposition']='attachment; filename="experiments-'+lang+'.pdf"; filename*=UTF-8\'\''+encodeURIComponent(names[lang]);
    }
    const file=binaryAssets[path];
    headers.ETag='"'+file.hash+'"';
    headers['Content-Length']=String(file.size);
    if(request.headers.get('If-None-Match')===headers.ETag)return new Response(null,{status:304,headers});
    const body=request.method==='HEAD'?null:await readBinaryAsset(path,file,env);
    if(request.method==='GET'&&body==null)return new Response(null,{status:503,headers:{'Retry-After':'15'}});
    return new Response(body,{headers});
  }
  // The old classroom simulator can issue local team keys only in standalone mode.
  if((env.HUB_URL||env.HUB_API_KEY)&&request.method!=='GET'&&['/api/transport','/api/transport/key','/api/sector-inbox'].includes(path)){
    return json({error:{code:'HUB_REQUIRED',message:'Use the V3 Integration Hub',details:{}}},403);
  }
  if(['/api/sessions','/api/extension','/api/power-project','/api/sector-inbox','/api/transport','/api/transport/key','/api/education/events'].includes(path))return cityService(request,url,env);
  if(path==='/api/transport-example' && request.method==='GET')return json({data_mode:'demo',period:{from:'2026-11-01',to:'2026-11-07'},stops:[
    {stop_id:'STOP-01',avg_daily_waiting_people:95,avg_wait_minutes:9},
    {stop_id:'STOP-02',avg_daily_waiting_people:140,avg_wait_minutes:15}
  ]});
  if(path==='/api/hebron-notice'||path==='/api/hebron-energy'){
    const email=request.headers.get('oai-authenticated-user-email');
    const owner=siteOwner(request);
    if(path==='/api/hebron-energy'){
      const prefix='education/hebron/energy-v1/';
      if(url.searchParams.has('follow'))return energyFollow(request,url,env.BUCKET,prefix,owner);
      if(request.method==='GET'){
        if(!owner)return json({},403);
        const result=[];let cursor;
        do{
          const page=await env.BUCKET.list({prefix,cursor});
          for(const entry of page.objects){const item=await env.BUCKET.get(entry.key);if(item)result.push({...await item.json(),student:entry.key.split('/').at(-2),id:entry.key.split('/').at(-1)})}
          cursor=page.truncated?page.cursor:undefined;
        }while(cursor);
        return json(result.sort((a,b)=>b.received-a.received));
      }
      if(request.method!=='POST')return json({},405);
      const token=request.headers.get('X-Learner-Key')||'';
      const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
      if(request.headers.get('Origin')!==url.origin||!uuid.test(token))return json({},403);
      const raw=await request.text();if(raw.length>4000)return json({},413);
      let a;try{a=JSON.parse(raw)}catch{return json({},400)}
      if(!a||!uuid.test(a.id)||typeof a.name!=='string'||!a.name.trim()||a.name.length>60||
        typeof a.reason!=='string'||!a.reason.trim()||a.reason.length>500||
        !['kw','kwh'].includes(a.unit)||!['science','arts'].includes(a.choice)||
        ![a.science,a.arts].every(n=>Number.isFinite(n)&&n>=0))return json({},400);
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
      const student=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
      const {name,reason,science,arts,unit,choice}=a;
      const correct=science===12&&arts===10&&unit==='kwh'&&choice==='science';
      await env.BUCKET.put(prefix+student+'/'+a.id,JSON.stringify({name,reason,science,arts,unit,choice,correct,received:Date.now()}),{onlyIf:{etagDoesNotMatch:'*'}});
      return json({saved:true});
    }
    const noticeKey=place=>'education/hebron/notices/'+place;
    if(request.method==='GET'){
      const notices=(await Promise.all(hebronPlaces.map(async p=>(await env.BUCKET.get(noticeKey(p)))?.json()))).filter(Boolean);
      const previous=await env.BUCKET.get('education/hebron/current-notice');
      if(previous){const legacy=await previous.json();if(validHebronInputs(legacy)&&!notices.some(n=>n.place===legacy.place))notices.push(legacy)}
      notices.sort((a,b)=>(b.approvedAt||0)-(a.approvedAt||0));
      return json({owner,notices,input:notices[0]||null});
    }
    if(request.method!=='POST')return json({},405);
    if(!owner||request.headers.get('Origin')!==url.origin)return json({},403);
    let input;try{input=await request.json()}catch{return json({},400)}
    if(!validHebronInputs(input))return json({},400);
    const {place,alerts,slot,format='theory',room=false,connected=false,access=0,subject='energy',review=30}=input;
    await env.BUCKET.put(noticeKey(place),JSON.stringify({place,alerts,slot,format,room,connected,access,subject,review,approvedAt:Date.now()}));
    return json({saved:true});
  }
  if(path==='/api/recall')return recallRequest(request,url,env.BUCKET);
  if(path==='/api/practice')return practiceRequest(request,url,env.BUCKET);
  if(!path.startsWith('/api/')){
    const filename=path==='/'?([...url.searchParams.keys()].some(key=>key!=='lang')?'/index.html':'/district.html'):path;
    if(!Object.hasOwn(assets,filename))return new Response(null,{status:404});
    const mime=filename.endsWith('.html')?'text/html':filename.endsWith('.js')?'text/javascript':filename.endsWith('.json')?'application/json':'text/css';
    const cache=filename.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache';
    return new Response(request.method==='HEAD'?null:assets[filename],{headers:{'Content-Type':mime+'; charset=utf-8','Cache-Control':cache}});
  }
  if(path==='/api/attempt' && request.method==='POST'){
    if(request.headers.get('Origin')!==url.origin)return json({},403);
    const token=request.headers.get('X-Learner-Key')||'';
    if(!/^[a-f0-9-]{36}$/.test(token))return json({},403);
    const raw=await request.text();
    if(raw.length>90000)return json({},413);
    let body;try{body=JSON.parse(raw)}catch{return json({},400)}
    if(!body || !activities.has(body.activity)||typeof body.name!=='string'||!body.name.trim()||body.name.length>60||!Array.isArray(body.rows)||body.rows.length>18||body.rows.some(r=>!Array.isArray(r)||r.length!==2||r.some(s=>typeof s!=='string')))return json({},400);
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
    const student=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    const ip=request.headers.get('cf-connecting-ip')||'shared-ingress';
    const ipWait=await takeQuota(env.BUCKET,'limits/ip/'+await digestKey(ip),300,60000);
    const wait=ipWait||await takeQuota(env.BUCKET,'limits/student/'+student,80,86400000);
    if(wait)return Response.json({error:'rate_limited'},{status:429,headers:{'Retry-After':String(wait),'Cache-Control':'no-store'}});
    const name=body.name.trim(), activity=body.activity;
    const recordKey='class/'+student+'/'+activity;
    const record={name,activity,rows:body.rows},options={customMetadata:{name:encodeURIComponent(name)}};
    if(activity==='shelter'){
      const previous=await env.BUCKET.get(recordKey);
      if(previous){
        const old=await previous.json();
        if(Object.fromEntries(old.rows)['المسألة الجديدة دون تلميح']===Object.fromEntries(record.rows)['المسألة الجديدة دون تلميح'])record.grade=old.grade;
        options.onlyIf={etagMatches:previous.etag};
      }else options.onlyIf={etagDoesNotMatch:'*'};
    }
    if(!await env.BUCKET.put(recordKey,JSON.stringify(record),options))return json({},409);
    await env.BUCKET.put('city/latest/'+activity,JSON.stringify({module:'education',agent:'assessment',event:'evidence.received',activity,time:new Date().toISOString()}));
    return json({saved:true});
  }
  if(path==='/api/class' && ['GET','PATCH'].includes(request.method)){
    const email=request.headers.get('oai-authenticated-user-email');
    if(!email)return json({},401);
    const role=await teacherRole(request,env.BUCKET);if(!role)return json({},403);
    if(!role.admin)return request.method==='GET'&&!url.searchParams.has('key')?Response.json([],{headers:{'X-Class-Scope':'rooms','Cache-Control':'no-store'}}):json({},403);
    const key=url.searchParams.get('key');
    if(request.method==='PATCH'){
      if(request.headers.get('Origin')!==url.origin||!/^class\/[0-9a-f]{64}\/shelter$/.test(key))return json({},403);
      const body=await request.json().catch(()=>null);
      if(!body||!['pass','practice',''].includes(body.grade))return json({},400);
      const item=await env.BUCKET.get(key);
      if(!item||body.version!==item.version)return json({},409);
      const record=await item.json();
      if(Object.fromEntries(record.rows)['نتيجة المتابعة']==='بانتظار المحاولة المستقلة')return json({},400);
      record.grade=body.grade;
      const saved=await env.BUCKET.put(key,JSON.stringify(record),{customMetadata:item.customMetadata,onlyIf:{etagMatches:item.etag}});
      return json({},saved?200:409);
    }
    if(key){
      if(!/^class\/[0-9a-f]{64}\/\w+$/.test(key))return json({},400);
      const item=await env.BUCKET.get(key);return item?json(await item.json()):json({},404);
    }
    let cursor;const list=[];
    do{const page=await env.BUCKET.list({prefix:'class/',cursor,include:['customMetadata']});
      for(const o of page.objects)list.push({key:o.key,name:decodeURIComponent(o.customMetadata.name),version:o.version});
      cursor=page.truncated?page.cursor:undefined;
    }while(cursor);
    return json(list);
  }
  return json({},404);
}
