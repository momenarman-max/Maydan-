import http from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {eduEnvelope,eduStable,eduRoster,eduUUID,eduDated} from './contract-rules.js';
import contracts from './contracts.json' with {type:'json'};

const allowedAgents=new Set(eduRoster.map(name=>'education.'+name));
const nonempty=value=>typeof value==='string'&&value.trim().length>0;
function validActivity(e){
 const p=e.payload;
 return e.schema_version==='3.0'&&e.simulated===true&&eduUUID.test(e.message_id)&&eduUUID.test(e.correlation_id)&&
  eduDated(e.timestamp)&&/^SCN-[\w-]+$/.test(e.scenario_id)&&
  ['idle','active','processing','waiting','sending','completed','error','offline'].includes(e.status)&&
  !('event_type' in e||'relationship_id' in e||'task_id' in e)&&
  nonempty(p?.action)&&nonempty(p.summary)&&
  (!('counterpart_agent_id' in p)||allowedAgents.has(p.counterpart_agent_id))&&
  (!('related_message_id' in p)||eduUUID.test(p.related_message_id))&&
  Object.keys(p).every(k=>['action','summary','counterpart_agent_id','related_message_id'].includes(k));
}
export function fixtureEvents(){
 const dir=new URL('./fixtures/',import.meta.url);
 return readdirSync(dir).filter(f=>f.endsWith('.json')&&!f.startsWith('education.')).flatMap(f=>JSON.parse(readFileSync(new URL(f,dir),'utf8')));
}
export function mockHub(key,items=fixtureEvents(),receiveSchedule){
 const agents=new Map(),events=new Map(),pending=new Map();
 const server=http.createServer(async(req,res)=>{
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))};
  const fail=(status,code)=>send(status,{error:{code,message:code,details:{}}});
  try{
   const url=new URL(req.url,'http://localhost');
   if(url.pathname==='/health'&&req.method==='GET')return send(200,{status:'ok',version:'3.0',time:new Date().toISOString()});
   if(!key||req.headers['x-api-key']!==key)return fail(401,'UNAUTHORIZED');
   if(req.method==='GET'&&url.pathname==='/v1/events'){
    const start=Number(url.searchParams.get('since')||0);
    if(!Number.isSafeInteger(start)||start<0||start>items.length)return fail(400,'INVALID_CURSOR');
    return send(200,{items:items.slice(start),next_cursor:String(items.length)});
   }
   if(req.method!=='POST'||!['/v1/agents','/v1/events'].includes(url.pathname))return fail(404,'NOT_FOUND');
   req.setEncoding('utf8');
   let text='';for await(const chunk of req){text+=chunk;if(text.length>65536)return fail(413,'PAYLOAD_TOO_LARGE')}
   const body=JSON.parse(text);
   if(url.pathname==='/v1/agents'){
    if(body.module_id!=='education'||!allowedAgents.has(body.agent_id))return fail(403,'UNAUTHORIZED_DIRECTION');
    if(!nonempty(body.display_name)||!nonempty(body.role))return fail(400,'INVALID_MESSAGE');
    agents.set(body.agent_id,body);return send(200,{agent_id:body.agent_id,registered:true});
   }
   if(!agents.has(body.source_agent_id)||body.source_module!=='education')return fail(403,'UNAUTHORIZED_DIRECTION');
   if(body.message_type==='agent_activity'&&body.target_module==='platform'){
    if(!validActivity(body))return fail(400,'INVALID_MESSAGE');
   }else eduEnvelope(body,contracts.$defs,'out');
   const id=body.message_id,active=pending.get(id),prior=events.get(id)||active?.body;
   if(prior&&eduStable(prior)!==eduStable(body))return fail(409,'CONFLICT');
   if(receiveSchedule&&body.event_type==='education.facility.context'&&!events.has(id)){
    if(!active){
     const delivery=Promise.resolve().then(()=>receiveSchedule(body)).then(()=>events.set(id,body)).finally(()=>pending.delete(id));
     pending.set(id,{body,delivery});
    }
    try{await pending.get(id).delivery}catch{return fail(503,'RECEIVER_UNAVAILABLE')}
   }else if(!prior)events.set(id,body);
   return send(202,{message_id:id,accepted:true});
  }catch(e){fail(e.status===403?403:400,e.status===403?'UNAUTHORIZED_DIRECTION':'INVALID_MESSAGE')}
 });
 return {server,agents,events};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.env.HUB_API_KEY)throw Error('Set HUB_API_KEY for the local mock');
 mockHub(process.env.HUB_API_KEY).server.listen(4199,'127.0.0.1',()=>console.log('Mock Hub on http://127.0.0.1:4199'));
}
