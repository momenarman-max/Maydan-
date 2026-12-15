const EnergyDelivery=(()=>{
  const prefix='hebron-energy-answer-v1:';
  let running=false;
  function signal(){window.dispatchEvent(new Event('energy-delivery'))}
  async function flush(){
    if(running||!navigator.onLine)return;
    running=true;
    try{
      for(const key of appStore.keys().filter(k=>k.startsWith(prefix))){
        const item=readStore(key,null);if(!item||item.status!=='pending')continue;
        try{
          const r=await fetch('/api/hebron-energy',{method:'POST',headers:{'Content-Type':'application/json','X-Learner-Key':item.token},body:JSON.stringify(item.answer)});
          if(!r.ok)continue;
          const ack=await r.json();if(ack.saved!==true)continue;
          appStore.setItem(key,JSON.stringify({...item,status:'sent'}));signal();
        }catch{}
      }
    }finally{running=false}
  }
  window.addEventListener('online',flush);window.addEventListener('pageshow',flush);
  window.addEventListener('storage',signal);setInterval(flush,15000);
  return {prefix,flush};
})();
