// Aggregate only. A short-lived room stores no names, free text, raw answers or learner profiles.
async function districtRoom(req,url,bucket){
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin)return json({},403);
 const root='district/rooms/v1/',allowed=['energy','water','waste','transportation','agriculture','market','healthcare','emergency'];
 let body;
 try{const text=await req.text();if(text.length>512)return json({},413);body=JSON.parse(text)}catch{return json({},400)}
 const {action,code}=body||{};
 if(!['open','peek','share','read','end'].includes(action))return json({},400);
 const manager=['open','read','end'].includes(action),teacher=manager?await teacherRole(req,bucket):null;
 if(manager&&!teacher)return json({},403);
 if(action!=='read'){
  const id=await digestKey(teacher?.id||req.headers.get('cf-connecting-ip')||'local');
  if(await takeQuota(bucket,'district/quota/'+id,240,60000))return json({},429);
 }
 if(action==='open'){
  if(!allowed.includes(body.key))return json({},400);
  const room={key:body.key,teacher:teacher.id,until:Date.now()+45*60000,seen:[],first:0,last:0,repeat:0};
  for(let i=0;i<4;i++){
   const ticket=crypto.randomUUID().slice(0,8).toUpperCase();
   if(await bucket.put(root+ticket,JSON.stringify(room),{onlyIf:{etagDoesNotMatch:'*'}}))return json({code:ticket,key:room.key,until:room.until});
  }
  return json({},503);
 }
 if(typeof code!=='string'||!/^([0-9A-F]{8})$/.test(code))return json({},400);
 const path=root+code;
 for(let attempt=0;attempt<10;attempt++){
  const file=await bucket.get(path);
  if(!file)return json({},404);
  const room=await file.json();
  if(room.until<=Date.now())return json({},410);
  if(manager&&room.teacher!==teacher.id)return json({},403);
  const {key,until,first,last,repeat}=room;
  if(action==='peek')return json({key,until});
  if(action==='read')return json({key,until,total:room.seen.length,first,last,repeat});
  if(action==='end'){await bucket.delete(path);return json({closed:true})}
  if(body.key!==key||typeof body.id!=='string'||!/^[a-f0-9]{12}$/.test(body.id)||
   !['first','last','repeat'].every(k=>typeof body[k]==='boolean')||Object.keys(body).length!==7)return json({},400);
  const hash=await digestKey(code+'/'+body.id);
  if(room.seen.includes(hash))return json({counted:true,duplicate:true});
  if(room.seen.length>=150)return json({},409);
  room.seen.push(hash);
  for(const k of ['first','last','repeat'])room[k]+=Number(body[k]);
  if(await bucket.put(path,JSON.stringify(room),{onlyIf:{etagMatches:file.etag}}))return json({counted:true});
 }
 return json({},503);
}
