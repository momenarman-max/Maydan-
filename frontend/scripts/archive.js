const domainNames={school:'المواصلات',municipality:'الخدمات البلدية',health:'الصحة',water:'المياه',waste:'النفايات',crisis:'الطوارئ',energy:'الطاقة'};
let archiveConnection;
function archiveDb(){
  if(!archiveConnection)archiveConnection=new Promise((resolve,reject)=>{
    const open=indexedDB.open('madinati-school-archive',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('trips',{keyPath:'tripId'});
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>{archiveConnection=null;reject(open.error)};
  });
  return archiveConnection;
}
async function storeTrips(records){
  const db=await archiveDb();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('trips','readwrite'),store=tx.objectStore('trips');
    for(const record of records){
      const check=store.getKey(record.tripId);
      check.onsuccess=()=>{if(check.result===undefined)store.add(record)};
    }
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  });
}
async function migrateTrip(){
  const old=state.schoolDelivery;
  if(!old)return;
  await storeTrips([{...old,tripId:'legacy-'+old.packets[0].request.request_id,savedAt:0}]);
  delete state.schoolDelivery;save();
}
async function readTrips(){
  await migrateTrip();
  const db=await archiveDb();
  return new Promise((resolve,reject)=>{
    const req=db.transaction('trips').objectStore('trips').getAll();
    req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.savedAt-a.savedAt));
    req.onerror=()=>reject(req.error);
  });
}
async function keepDelivery(delivery){
  try{
    await migrateTrip();await storeTrips([delivery]);
    modal.close();document.dispatchEvent(new CustomEvent('schooldelivery',{detail:delivery}));
  }catch{
    show('تعذّر حفظ الرحلة على هذا الجهاز');
    el('p','تحقّق من مساحة المتصفح وإذن التخزين ثم أعد المحاولة.');
    action('إعادة محاولة الحفظ',()=>keepDelivery(delivery));
  }
}
function tripDate(d){return d.savedAt?new Date(d.savedAt).toLocaleString('ar-PS'):'من النسخة السابقة'}
async function schoolArchive(preferred){
  show('أرشيف رحلات المدرسة');modal.classList.add('replay');
  const loading=el('p','جارٍ فتح الأرشيف…');
  let trips;
  try{trips=await readTrips()}catch{loading.textContent='تعذّر فتح التخزين المحلي.';return}
  if(!modal.open||!loading.isConnected)return;
  loading.remove();
  const current=trips.find(t=>t.tripId===preferred);
  const label=el('label','اختر المجال'),filter=make(label,'select');
  make(filter,'option','جميع المجالات').value='';
  for(const [id,name] of Object.entries(domainNames))if(trips.some(t=>t.id===id))make(filter,'option',name).value=id;
  filter.value=current?.id||'';
  const list=el('div','');list.className='archive-list';
  function render(){
    list.replaceChildren();
    const visible=trips.filter(t=>!filter.value||t.id===filter.value);
    if(!visible.length)make(list,'p','بعد تعديل بيانات أي مجال ستجد رحلته هنا.');
    for(const t of visible){
      const button=make(list,'button');
      make(button,'strong',domainNames[t.id]+' · الرحلة '+num(trips.length-trips.indexOf(t)));
      make(button,'small',t.title+' · '+tripDate(t));
      if(t.tripId===preferred)button.setAttribute('aria-current','true');
      button.onclick=()=>showSchoolDelivery(t);
    }
  }
  filter.onchange=render;render();
  if(trips.length)action('تصدير الأرشيف',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({format:'madinati-trips-1',trips})],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='madinati-trips.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const file=make(el('label','استيراد أرشيف الرحلات'),'input');file.type='file';file.accept='.json,application/json';
  file.onchange=async()=>{
    if(!file.files.length)return;
    try{
      const data=JSON.parse(await file.files[0].text());
      if(data.format!=='madinati-trips-1'||!Array.isArray(data.trips)||!data.trips.every(t=>t&&Object.hasOwn(domainNames,t.id)&&typeof t.tripId==='string'&&Number.isFinite(t.savedAt)&&typeof t.title==='string'&&Array.isArray(t.packets)&&t.packets.every(p=>p?.request&&p?.reply)&&Array.isArray(t.rows)&&t.rows.every(r=>Array.isArray(r)&&r.length===3&&r.every(v=>typeof v==='string'))))throw Error();
      await storeTrips(data.trips);schoolArchive();
    }catch{el('p','تعذّر استيراد الملف. اختر أرشيف JSON صادرًا من المدرسة وتحقّق من مساحة التخزين.')}
  };
}
