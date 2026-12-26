// Run checks against one fresh, loopback-only simulated Hub. No external keys.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {mkdirSync} from 'node:fs';
const port=Number(process.env.PORT||4287),url='http://127.0.0.1:'+port;
const checks=process.argv.slice(2);
const suite=checks.length?checks:['live','district','local-v3','decision','council'];
if(suite.some(c=>!['live','district','local-v3','decision','council','film'].includes(c)))throw Error('Unknown test');
const server=spawn(process.execPath,['dev.mjs','--rehearsal','--sqlite'],{
 env:{...process.env,PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','inherit']
});
const timeout=setTimeout(()=>server.kill(),30000);
try{
 const lines=createInterface({input:server.stdout});
 let ready=false;
 for await(const line of lines){
  console.log(line);
  if(line.includes(url)){ready=true;break}
 }
 clearTimeout(timeout);
 if(!ready)throw Error('Server did not start');
 const health=await fetch(url+'/health',{signal:AbortSignal.timeout(6000)});
 if(health.headers.get('x-education-mode')!=='local-rehearsal')throw Error('Expected local rehearsal');
 for(const name of suite){
  const out='run/final-'+name;mkdirSync(out,{recursive:true});
  const check=spawn(process.execPath,['integration/check-'+name+'.mjs',url,name==='council'?out+'/cases.json':out],{windowsHide:true,stdio:'inherit'});
  const [code]=await once(check,'exit');
  console.log(name,code===0?'OK':'FAILED');
  if(code!==0)process.exitCode=1;
 }
}finally{clearTimeout(timeout);server.kill()}
