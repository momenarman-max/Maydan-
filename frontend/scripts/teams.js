// Local city teams implement the same contracts in the browser and HTTP server.
const cityTeams = (() => {
  const stops = [
    {stop_id:'STOP-01', name_ar:'موقف المدرسة'},
    {stop_id:'STOP-02', name_ar:'موقف المركز الصحي'}
  ];
  const measurements = {
    'STOP-01': {avg_daily_waiting_people:120, avg_wait_minutes:6},
    'STOP-02': {avg_daily_waiting_people:70, avg_wait_minutes:18}
  };
  function respond(request, readings=measurements, dailyTarget=0) {
    const base = {in_reply_to:request.request_id,source:request.to,data_mode:'demo'};
    if(request.to==='municipal_services' && request.action==='get_shelter_options'){
      return {...base,funded_shelters:1,daily_service_target:dailyTarget,eligible_stops:stops.map(stop=>({...stop}))};
    }
    if(request.to==='transportation' && request.action==='get_waiting_statistics'){
      if (!Array.isArray(request.stop_ids) || request.stop_ids.some(id=>!Object.hasOwn(measurements,id))) throw Error('معرّف موقف غير معروف');
      return {...base,period:{...request.period},stops:request.stop_ids.map(stop_id=>({stop_id,...readings[stop_id]}))};
    }
    throw Error('طلب غير مدعوم');
  }
  return {respond};
})();

