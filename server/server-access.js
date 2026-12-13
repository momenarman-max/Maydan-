const ownerRequests = new WeakSet();

// Every route receives identity only after it crosses a configured ingress.
async function gatewayRequest(request, env) {
  const headers = new Headers(request.headers);
  const proof = headers.get('x-eduverse-gateway-key');
  headers.delete('x-eduverse-gateway-key');
  const identity = headers.has('oai-authenticated-user-id') || headers.has('oai-authenticated-user-email');
  if (!identity && proof === null) return request;

  const url = new URL(request.url);
  const viaSites = url.protocol === 'https:' && url.hostname.endsWith('.chatgpt.site') &&
    url.origin === env.EDUVERSE_SITES_ORIGIN;
  let trusted = viaSites;
  if (!trusted && proof && typeof env.TEACHER_GATEWAY_SECRET === 'string' && env.TEACHER_GATEWAY_SECRET.length >= 32) {
    // Compare fixed-size digests rather than short-circuiting on a secret prefix.
    const [received, expected] = await Promise.all([proof, env.TEACHER_GATEWAY_SECRET].map(digestKey));
    let difference = 0;
    for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ received.charCodeAt(i);
    trusted = difference === 0;
  }
  if (!trusted) {
    headers.delete('oai-authenticated-user-id');
    headers.delete('oai-authenticated-user-email');
  }
  const forwarded = new Request(request, {headers});
  const owner = (env.TEACHER_OWNER_EMAIL ?? teacherOwnerEmail).trim().toLowerCase();
  if (trusted && owner && headers.get('oai-authenticated-user-id') &&
      headers.get('oai-authenticated-user-email')?.toLowerCase() === owner) {
    ownerRequests.add(forwarded);
  }
  return forwarded;
}
function siteOwner(req){
  return ownerRequests.has(req);
}
async function digestKey(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
async function teacherRole(req,bucket){
  const id=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')?.toLowerCase();
  if(!id||!email)return null;
  if(siteOwner(req))return {id,admin:true};
  const key='access/teachers/'+await digestKey(email),grant=await bucket.get(key);if(!grant)return null;
  const data=await grant.json();
  if(!data.id){
    if(!await bucket.put(key,JSON.stringify({email,id}),{onlyIf:{etagMatches:grant.etag}}))return null;
  }else if(data.id!==id)return null;
  return {id,admin:false};
}
async function manageTeachers(req,url,bucket){
  if(!siteOwner(req))return json({},403);
  if(req.method==='GET'){
    const emails=[];let cursor;
    do{const page=await bucket.list({prefix:'access/teachers/',cursor});
      for(const o of page.objects){const grant=await bucket.get(o.key);if(grant)emails.push((await grant.json()).email)}
      cursor=page.truncated?page.cursor:undefined;
    }while(cursor);return json(emails.sort());
  }
  if(req.method!=='POST'||req.headers.get('origin')!==url.origin)return json({},403);
  const d=await req.json().catch(()=>null),email=typeof d?.email==='string'?d.email.trim().toLowerCase():'';
  if(email.length>254||!/^\S+@[^\s@]+\.\S+$/.test(email)||!['grant','revoke'].includes(d.action))return json({},400);
  const key='access/teachers/'+await digestKey(email);
  if(d.action==='grant')await bucket.put(key,JSON.stringify({email}),{onlyIf:{etagDoesNotMatch:'*'}});
  else await bucket.delete(key);
  return json({ok:true});
}
async function takeQuota(bucket,key,limit,ms){
  const now=Date.now();
  for(let i=0;i<6;i++){
    const old=await bucket.get(key),data=old?await old.json():null,next=data&&data.until>now?data:{until:now+ms,count:0};
    if(next.count>=limit)return Math.max(1,Math.ceil((next.until-now)/1000));
    next.count++;
    if(await bucket.put(key,JSON.stringify(next),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}}))return 0;
  }
  return 1;
}
function secureResponse(res){
  const headers=new Headers(res.headers);
  headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https:; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com");
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
}
