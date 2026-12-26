import http from 'node:http';
import {mkdirSync,readFileSync,writeFileSync,renameSync,unlinkSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export function localBucket(dir){
  mkdirSync(dir,{recursive:true});
  const file=key=>join(dir,createHash('sha256').update(key).digest('hex')+'.json');
  function read(key){return existsSync(file(key))?JSON.parse(readFileSync(file(key),'utf8')):null}
  function meta(r){return {key:r.key,etag:r.etag,version:r.etag,customMetadata:r.customMetadata}}
  return {
    async get(key){const r=read(key);if(!r)return null;const bytes=Buffer.from(r.data,'base64');return {...meta(r),body:bytes,text:async()=>bytes.toString(),json:async()=>JSON.parse(bytes.toString()),arrayBuffer:async()=>Uint8Array.from(bytes).buffer}},
    async put(key,value,options={}){
      const bytes=typeof value==='string'?Buffer.from(value):Buffer.from(await new Response(value).arrayBuffer());
      const old=read(key),check=options.onlyIf||{};
      if(check.etagDoesNotMatch==='*'&&old||check.etagMatches&&old?.etag!==check.etagMatches)return null;
      const etag=randomUUID(),r={key,etag,customMetadata:options.customMetadata||{},data:bytes.toString('base64')};
      const temp=file(key)+'.'+etag;writeFileSync(temp,JSON.stringify(r));renameSync(temp,file(key));return meta(r);
    },
    async delete(key){if(existsSync(file(key)))unlinkSync(file(key))},
    async list({prefix='',cursor='',limit=1000}={}){
      const rows=readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>meta(JSON.parse(readFileSync(join(dir,n),'utf8')))).filter(r=>r.key.startsWith(prefix)&&r.key>cursor).sort((a,b)=>a.key<b.key?-1:1);
      const objects=rows.slice(0,limit);return {objects,truncated:rows.length>limit,cursor:objects.at(-1)?.key};
    }
  };
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const owner=process.env.TEACHER_OWNER_EMAIL||'teacher@localhost.test',port=Number(process.env.PORT||4173);
  const root=fileURLToPath(new URL('.',import.meta.url)),url='http://127.0.0.1:'+port,session=randomUUID();
  if(!process.argv.includes('--prebuilt'))execFileSync(process.execPath,['build.mjs'],{cwd:root,env:{...process.env,TEACHER_OWNER_EMAIL:owner},stdio:'inherit'});
  const worker=(await import(new URL('./dist/server/index.js',import.meta.url))).default;
  const rehearsal=process.argv.includes('--rehearsal');
  const sqlite=process.argv.includes('--sqlite');
  const fingerprint=value=>createHash('sha256').update(value).digest('hex').slice(0,12);
  const dir=rehearsal?join(tmpdir(),'eduverse-rehearsal-'+session):process.env.DEV_DATA_DIR||
    (sqlite?join(root,'run','db'):join(tmpdir(),'eduverse-dev-'+fingerprint(root)));
  const database=rehearsal?'rehearsal.sqlite':'education-'+fingerprint(process.env.HUB_URL||'offline')+'.sqlite';
  const bucket=sqlite?(await import('./server/sqlite-bucket.mjs')).sqliteBucket(join(dir,database)):localBucket(dir);
  const env={TEACHER_OWNER_EMAIL:owner,TEACHER_GATEWAY_SECRET:randomUUID(),BUCKET:bucket,LOCAL_ASSETS:path=>readFileSync(join(root,path.slice(1)))};
  // Optional provider credentials stay in the local Worker runtime.
  for(const key of ['OPENAI_API_KEY','WATER_HINT_MODEL','HUB_URL','HUB_API_KEY','EDUCATION_TEST_CLOCK','EDUCATION_MAX_AGE_SECONDS','EDUCATION_GIS_REGISTRY']){
    if(!rehearsal&&process.env[key])env[key]=process.env[key];
  }
  if(rehearsal){
    const {mockHub,fixtureEvents}=await import('./integration/mock-hub.mjs');
    const {energyDecision,rejectionCopy}=await import('./integration/partner-rehearsal.js');
    env.REHEARSAL_MODE=true;
    env.ENERGY_RECEIPT_KEY=randomUUID();
    env.HUB_API_KEY=randomUUID();
    const readings=fixtureEvents(),receipts=new Map();
    const hub=mockHub(env.HUB_API_KEY,[...readings,...readings.map(rejectionCopy)],async event=>{
      if(!receipts.has(event.message_id))receipts.set(event.message_id,energyDecision(event,readings));
      const r=await fetch(url+'/api/education/hub/energy-receipt',{method:'POST',redirect:'error',signal:AbortSignal.timeout(4000),
        headers:{Authorization:'Bearer '+env.ENERGY_RECEIPT_KEY,'Content-Type':'application/json'},body:JSON.stringify(receipts.get(event.message_id))});
      if(!r.ok)throw Error('Could not deliver simulated receipt');
    });
    await new Promise(resolve=>hub.server.listen(0,'127.0.0.1',resolve));
    env.HUB_URL='http://127.0.0.1:'+hub.server.address().port;
    env.EDUCATION_TEST_CLOCK='2026-12-05T10:42:00+02:00';
    console.log('Local simulated Hub only. A new rehearsal starts with empty teacher records.');
  }
  if(env.HUB_URL&&env.HUB_API_KEY){
    const ready=await worker.fetch(new Request(url+'/health'),env);
    if(!ready.ok)console.warn('Hub unavailable. Check /health to retry registration.');
  }
  http.createServer(async(req,res)=>{
    try{
      if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403).end();return}
      if(req.url==='/dev/teacher'||req.url==='/dev/training'||(rehearsal&&['/dev/team','/dev/district','/dev/decision'].includes(req.url))){
        if(req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403).end();return}
        res.writeHead(303,{Location:req.url==='/dev/decision'?'/decision.html':req.url==='/dev/district'?'/district.html#teacher':req.url==='/dev/team'?'/review.html#live':req.url==='/dev/training'?'/review.html#student':'/?view=class','Set-Cookie':'eduverse-dev='+session+'; HttpOnly; SameSite=Strict; Path=/'}).end();return;
      }
      const headers=new Headers(req.headers);
      for(const key of [...headers.keys()])if(key.startsWith('oai-')||key==='cf-connecting-ip'||key==='x-eduverse-gateway-key')headers.delete(key);
      headers.set('cf-connecting-ip',req.socket.remoteAddress||'local');
      if((req.headers.cookie||'').split(/;\s*/).includes('eduverse-dev='+session)){
        headers.set('x-eduverse-gateway-key',env.TEACHER_GATEWAY_SECRET);
        headers.set('oai-authenticated-user-email',owner);headers.set('oai-authenticated-user-id','local-owner');
      }
      const parts=[];let length=0;for await(const ch of req){length+=ch.length;if(length>1024*1024){res.writeHead(413).end();return}parts.push(ch)}
      const result=await worker.fetch(new Request(url+req.url,{method:req.method,headers,body:parts.length?Buffer.concat(parts):undefined}),env);
      res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
    }catch(err){console.error(err.message);res.writeHead(500).end()}
  }).listen(port,'127.0.0.1',()=>console.log(url+' · Teacher: '+url+'/dev/teacher'));
}
