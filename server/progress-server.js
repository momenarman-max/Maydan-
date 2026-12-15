async function teacherProgress(request,url,bucket){
 const role=await teacherRole(request,bucket);
 if(!role)return json({error:'teacher_required'},403);
 const code=url.searchParams.get('code');
 if(!/^D[0-9]{3}$/.test(code))return json({error:'invalid_code'},400);
 const key='training-progress/v1/'+await digestKey(role.id)+'/'+code;
 const file=await bucket.get(key);
 const old=file?await file.json():{rows:[],version:null};
 const view=data=>json({version:data.version,rows:data.rows});
 if(request.method==='GET')return view(old);
 if(request.method!=='POST')return json({},405);
 if(request.headers.get('Origin')!==url.origin)return json({},403);
 let body;
 try{
  const raw=await request.text();if(raw.length>56000)return json({},413);
  body=JSON.parse(raw);
 }catch{return json({},400)}
 if(!body||!['append','decide','restore'].includes(body.mode)||!practiceProgress.valid(body.rows))return json({error:'invalid_record'},400);
 // Replay a save whose network acknowledgement was lost, without creating another measurement.
 if(eduStable(body.rows)===eduStable(old.rows))return view(old);
 if(body.version!==old.version||body.mode==='restore'&&file)return json({error:'refresh'},409);
 if(body.mode==='append'&&(body.rows.length!==old.rows.length+1||eduStable(body.rows.slice(0,-1))!==eduStable(old.rows)))return json({error:'history_changed'},409);
 if(body.mode==='decide'){
  const changes=old.rows.filter((r,i)=>eduStable(r)!==eduStable(body.rows[i]));
  const row=changes[0];
  if(body.rows.length!==old.rows.length||changes.length!==1||old.rows.findLast(r=>r.subject===row.subject)!==row)return json({},409);
  const revised=body.rows[old.rows.indexOf(row)];
  if(!revised.action||['date','subject','present','bus','grade'].some(k=>row[k]!==revised[k]))return json({},409);
 }
 const data={rows:body.rows,version:crypto.randomUUID()};
 const stored=await bucket.put(key,JSON.stringify(data),{onlyIf:file?{etagMatches:file.etag}:{etagDoesNotMatch:'*'}});
 return stored?view(data):json({error:'refresh'},409);
}
