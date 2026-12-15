import http from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function fixtureEvents(){
 const dir=new URL('./fixtures/',import.meta.url);
 return readdirSync(dir).filter(f=>f.endsWith('.json')&&!f.startsWith('education.')).flatMap(f=>JSON.parse(readFileSync(new URL(f,dir),'utf8')));
}
export function mockHub(key,items=fixtureEvents(),receiveSchedule){
 const agents=new Map(),events=new Map();
 const server=http.createServer(async(req,res)=>{
  const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))};
  try{
   const url=new URL(req.url,'http://localhost');
   if(url.pathname==='/health')return send(200,{status:'ok',version:'3.0',time:new Date().toISOString()});
   if(req.headers['x-api-key']!==key)return send(401,{error:{code:'UNAUTHORIZED'}});
   if(req.method==='GET'&&url.pathname==='/v1/events'){
    const start=Number(url.searchParams.get('since')||0);return send(200,{items:items.slice(start),next_cursor:String(items.length)});
   }
   let text='';for await(const chunk of req){text+=chunk;if(text.length>65536)return send(413,{})}
   const body=JSON.parse(text);
   if(req.method==='POST'&&url.pathname==='/v1/agents'&&body.module_id==='education'){
    agents.set(body.agent_id,body);return send(200,{agent_id:body.agent_id,registered:true});
   }
   if(req.method==='POST'&&url.pathname==='/v1/events'){
    if(!agents.has(body.source_agent_id)||body.source_module!=='education'||!(body.target_module==='platform'&&body.message_type==='agent_activity'||body.message_type==='event'&&body.source_agent_id==='education.city-data'&&body.target_module==='energy'&&body.relationship_id==='R15'&&body.event_type==='education.facility.context'))return send(403,{});
    if(events.has(body.message_id)&&JSON.stringify(events.get(body.message_id))!==text)return send(409,{});
    if(receiveSchedule&&body.event_type==='education.facility.context'&&!events.has(body.message_id)){
     try{await receiveSchedule(body)}catch{return send(503,{error:{code:'RECEIVER_UNAVAILABLE'}})}
    }
    events.set(body.message_id,body);return send(202,{message_id:body.message_id,accepted:true});
   }
   send(404,{});
  }catch{send(400,{error:{code:'INVALID_MESSAGE'}})}
 });
 return {server,agents,events};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.env.HUB_API_KEY)throw Error('Set HUB_API_KEY for the local mock');
 mockHub(process.env.HUB_API_KEY).server.listen(4199,'127.0.0.1',()=>console.log('Mock Hub on http://127.0.0.1:4199'));
}
