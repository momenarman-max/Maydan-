// The same planning rules drive the administrator's draft and the student's notice.
const hebronSectors=['transport','energy','water','emergency','health','waste'];
const hebronPlaces=['university','school'];
function validHebronInputs(i){
  return i && hebronPlaces.includes(i.place)&&Array.isArray(i.alerts)&&i.alerts.length<=6&&
    i.alerts.every(s=>hebronSectors.includes(s))&&new Set(i.alerts).size===i.alerts.length&&
    Number.isInteger(i.slot)&&i.slot>=9&&i.slot<=12&&
    (i.format===undefined||['theory','lab'].includes(i.format))&&
    (i.connected===undefined||typeof i.connected==='boolean')&&
    (i.room===undefined||typeof i.room==='boolean')&&
    (i.access===undefined||[0,9,10,11,12,13,14].includes(i.access))&&
    (i.subject===undefined||['energy','water','shelter'].includes(i.subject))&&
    (i.review===undefined||[15,30,60].includes(i.review));
}
function hebronDecision({alerts,slot,format='theory',connected=false,room=false,access=0}){
  const has=k=>alerts.includes(k);
  let mode='onsite',reason='regular',hour=slot,conflict=0;
  const building=alerts.some(k=>['water','energy','waste'].includes(k));
  const blocked=(building&&!room)||has('health')||(has('transport')&&!access);
  if(has('emergency')){mode='hold';reason='warning'}
  else if(blocked){
    mode=format==='lab'?'reschedule':connected?'remote':'offline';
    reason=format==='lab'?'equipment':has('transport')&&!access?'road':has('health')?'gathering':'facility';
  }else if(has('transport')&&access>slot){mode='delay';reason='arrival';hour=access}
  else if(building&&room){reason='alternative'}
  if(['hold','reschedule','offline'].includes(mode))hour=null;
  else if([10,12].includes(hour)){conflict=hour;hour++}
  return {mode,hour,conflict,reason,level:has('emergency')?'high':alerts.length?'moderate':'normal'};
}
