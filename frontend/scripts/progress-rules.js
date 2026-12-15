/** Training only. The record format deliberately has no person, free text or student-answer fields. */
const practiceProgress=(()=>{
 const subjects=['science','math','arabic'];
 const actions=['lab','compare','write','individual'];
 const day=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys.split(' ').sort().join(',');
 const scale=(n,cap)=>Number.isInteger(n)&&n>=0&&n<=cap;
 function valid(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>200)return false;
  const dates=new Set(),latest={};
  for(const r of rows){
   if(!exact(r,'subject date grade present bus action due check')||!subjects.includes(r.subject)||!day(r.date)||!scale(r.grade,100)||!scale(r.present,5))return false;
   if(!['unknown','none','overlap'].includes(r.bus)||!['pending','unrelated','confirmed'].includes(r.check))return false;
   if(r.bus==='overlap'?r.present===5:r.check!=='pending')return false;
   if(r.action===null?r.due!==null:!actions.includes(r.action)||!day(r.due)||r.due<=r.date)return false;
   const key=r.subject+'/'+r.date;
   if(dates.has(key)||latest[r.subject]>=r.date)return false;
   dates.add(key);latest[r.subject]=r.date;
  }
  return true;
 }
 function analyse(rows,subject){
  const list=rows.filter(r=>r.subject===subject),first=list[0],last=list.at(-1);
  if(!last)return null;
  const plan=list.findLast(r=>r.action),diff=list.length>1?last.grade-first.grade:null;
  const prior=list.findLast(r=>r.action&&r.date<last.date);
  const since=prior?last.grade-prior.grade:null;
  const risk=diff===null?'missing':diff<=-15?'sharp':diff<0?'down':diff>0?'up':'steady';
  const recommended=last.grade<50||diff<=-15?'individual':({science:'lab',math:'compare',arabic:'write'})[subject];
  return {list,first,last,plan,prior,since,risk,diff,recommended,low:last.grade<50};
 }
 return {valid,analyse,shift,subjects,actions};
})();
