const waterFieldDelivery=(()=>{
  const key='citylab-water-field-v1';
  function load(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
  function save(item){localStorage.setItem(key,JSON.stringify(item))}
  let busy=false;
  async function flush(){
    const item=load();if(busy||item?.state!=='pending'||!navigator.onLine)return;
    busy=true;
    try{
      const headers={'Content-Type':'application/json'};if(item.mode==='class')headers['X-Study-Code']=item.code;
      const res=await fetch('/api/water-study?action='+(item.mode==='class'?'field-answer':'field-demo'),{method:'POST',headers,body:JSON.stringify({id:item.id,loss:item.loss,share:item.share}),signal:AbortSignal.timeout(12000)});
      if(load()?.id!==item.id)return;
      if([400,403,404,410].includes(res.status)){delete item.code;save({...item,state:'invalid'});window.dispatchEvent(new Event('water-delivery'));return}
      if(!res.ok)return;const ack=await res.json();
      if(ack.saved!==true||!Number.isInteger(ack.score)||load()?.id!==item.id)return;
      delete item.code;save({...item,state:'sent',score:ack.score,duplicate:ack.duplicate===true});window.dispatchEvent(new Event('water-delivery'));
    }catch{}finally{busy=false}
  }
  window.addEventListener('online',flush);
  window.addEventListener('pageshow',flush);
  setInterval(flush,15000);
  return {key,load,save,flush};
})();
