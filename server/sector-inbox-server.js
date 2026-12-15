async function sectorInbox(request,url,bucket,owner){
  const root='education/inbox/',sector=url.searchParams.get('sector');
  if(request.method==='GET'){
    const rows=await Promise.all(hebronSectors.flatMap(s=>hebronPlaces.map(async p=>(await bucket.get(root+'reports/'+s+'/'+p))?.json())));
    return json({owner,reports:rows.filter(Boolean).sort((a,b)=>b.time.localeCompare(a.time))});
  }
  if(request.headers.get('origin')!==url.origin||!hebronSectors.includes(sector))return json({},403);
  const key=root+'keys/'+sector;
  const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).join(',');
  if(request.method==='POST'&&url.searchParams.has('key')&&owner){
    const token=crypto.randomUUID();await bucket.put(key,await hash(token));return json({token});
  }
  if(request.method!=='PUT')return json({},405);
  if(!owner){
    const token=request.headers.get('X-Team-Key');
    if(!token||token.length!==36||await (await bucket.get(key))?.text()!==await hash(token))return json({},403);
  }
  let data;try{const raw=await request.text();if(raw.length>512)return json({},413);data=JSON.parse(raw)}catch{return json({},400)}
  if(!hebronPlaces.includes(data?.place)||typeof data.active!=='boolean'||typeof data.demo!=='boolean')return json({},400);
  const report={sector,place:data.place,active:data.active,demo:data.demo,time:new Date().toISOString()};
  await bucket.put(root+'reports/'+sector+'/'+data.place,JSON.stringify(report));return json(report);
}
