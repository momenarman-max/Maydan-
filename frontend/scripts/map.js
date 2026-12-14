/* Orthographic city model. Roofs, facades and ground features share a camera. */
(() => {
  const canvas = document.querySelector('#map');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chooser=document.querySelector('#district-domain');
  const pins=[...chooser.options].filter(option=>option.value).map(option=>{
    const pin=document.createElement('button');
    pin.type='button';pin.className='site-pin';pin.dataset.site=option.value;
    pin.textContent=option.textContent.split(' · ')[0];pin.title='تعديل بيانات '+option.textContent;
    canvas.after(pin);return pin;
  });
  const campus=document.createElement('button');
  campus.type='button'; campus.className='site-pin campus'; campus.dataset.site='campus';
  campus.textContent='المدرسة';campus.title='فتح أرشيف رحلات المدرسة';
  canvas.after(campus);pins.push(campus);
  const journeyControl=document.querySelector('#journey-control');
  let journey=null;
  const info = document.querySelector('#map-info');
  const sites = { campus:[-1.9,-1.35], school: [-.85,-.42], clinic: [1.55,1.1], water:[-3,2], waste:[2.75,-.85], energy:[2.4,-1.85], crisis:[.4,-.3], health:[1.55,1.1], municipality:[1.1,-1.8] };
  const home = { angle:-0.65, pitch:.55, x:0, y:0, zoom:1 };
  let camera = {...home}, target = {...home}, selected = '', frame = 0, previous = 0;
  const shapes = [];
  let hitSites=[],drag=null,suppressClick=false,visible=false,orbitWanted=false;
  const spin=document.querySelector('#map-spin');
  function spinState(){spin.setAttribute('aria-pressed',String(orbitWanted));spin.textContent=orbitWanted?'إيقاف الدوران':'تشغيل الدوران'}
  function stopSpin(){orbitWanted=false;spinState()}
  spin.onclick=()=>{orbitWanted=!orbitWanted;spinState();update()};spinState();
  reduced.addEventListener('change',()=>{if(reduced.matches)stopSpin();update()});
  const onscreen=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;previous=0;update()});onscreen.observe(canvas);
  canvas.style.touchAction='pan-y';canvas.tabIndex=0;
  canvas.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='ArrowLeft'||event.key==='ArrowRight')target.angle+=(event.key==='ArrowLeft'?-1:1)*Math.PI/8;
    else target.pitch=Math.max(.27,Math.min(.97,target.pitch+(event.key==='ArrowUp'?.1:-.1)));
    update();
  });
  canvas.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:camera.angle,p:camera.pitch,moved:false};suppressClick=false;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;target.angle=drag.a+dx*.009;target.pitch=Math.max(.27,Math.min(.97,drag.p+dy*.005));update()};
  canvas.onpointerup=canvas.onpointercancel=()=>{suppressClick=!!drag?.moved;drag=null;update()};
  document.addEventListener('visibilitychange',()=>{previous=0;update()});
  function box(x,y,w,h,height,roof,wall,base=0){
    const corners=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    shapes.push({corners,height,base,roof,wall});
  }
  function tree(x,y){
    box(x-.035,y-.035,.07,.07,.18,'#95775a','#967659');
    box(x-.145,y-.145,.29,.29,.43,'#9ae646','#70b644',.17);
    box(x-.09,y-.09,.18,.18,.53,'#b7ed79','#80ac84',.43);
  }
  // A cutaway island, with intersecting roads and two identifiable landmarks.
  box(-3.7,-2.75,7.4,5.5,0,'#d7ffb8','#8cc570',-.19);
  box(-.49,-2.75,.98,5.5,.012,'#838a98','#838a98');
  box(-3.7,-.36,7.4,.72,.014,'#838a98','#838a98');
  for(let i=-3.5;i<3.6;i+=.44)box(i,-.02,.22,.035,.02,'#e6e6bf','#c3d9b1');
  for(let i=-2.65;i<2.6;i+=.42)box(-.02,i,.035,.19,.021,'#e6e6bf','#c3d9b1');
  for(let k=0;k<5;k++)box(.5,-.32+k*.13,.19,.063,.025,'#f0ebcf','#d5d9c6');
  function building(x,y,w,h,z,roof){
    box(x,y,w,h,z,roof,'#c5c6ac');
    box(x-.035,y-.035,w+.07,h+.07,z+.055,roof,'#abb8a6',z);
    for(let i=.13;i<w-.08;i+=.22)box(x+i,y-.018,.11,.023,z*.72,'#80d9ff','#628482',z*.35);
    for(let i=.12;i<h-.07;i+=.2)box(x+w,y+i,.018,.095,z*.7,'#80d9ff','#628482',z*.35);
  }
  building(-2.72,-1.82,1.75,.82,.64,'#ffbf72');
  building(-2.72,-1.04,.64,.44,.46,'#eab58b');
  building(.94,.71,1.52,1.07,.83,'#ffd1df');
  box(1.51,1.11,.4,.105,.916,'#ad5c46','#ad5c46',.887);
  box(1.665,.96,.1,.41,.918,'#ad5c46','#ad5c46',.888);
  for(const [x,y,w,h,z] of [[.85,-2.18,.76,.7,.66],[2,-2.18,.89,.69,.87],[2.36,-1.15,.63,.55,.53],[-3,1.11,.79,.79,.61],[-1.86,1.22,.71,.56,.9]])building(x,y,w,h,z,'#ffdf9e');
  box(-3.35,1.98,.84,.45,.09,"#7fb8c1","#68959f");
  for(let k=0;k<3;k++)box(2.33+k*.2,-.67,.15,.17,.22,"#9cb96a","#659977");
  box(2.09,-2.06,.67,.36,.96,"#537994","#416072",.91);
  for(const [x,y] of [[-3.25,-2.1],[-3.25,-1.4],[-3.23,-.69],[-1.23,-2.22],[-.8,.7],[-.9,1.4],[-.95,2.1],[3.08,.66],[3.06,1.39],[3.1,2.1],[.74,2.15]])tree(x,y);
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const c=Math.cos(camera.angle),s=Math.sin(camera.angle);
    const scale=Math.min(w/8.8,h/5.3)*camera.zoom;
    function project(x,y,z){
      x-=camera.x;y-=camera.y;
      return [w*.5+(x*c-y*s)*scale,h*.53+((x*s+y*c)*Math.sin(camera.pitch)-z*Math.cos(camera.pitch))*scale];
    }
    const faces=[];
    for(const block of shapes){
      const {corners,height,base,roof,wall}=block;
      const depth=([x,y])=>x*s+y*c;
      const center=(depth(corners[0])+depth(corners[2]))/2;
      const top=corners.map(([x,y])=>project(x,y,height));
      const polygons=[];
      for(let i=0;i<4;i++){
        const a=corners[i],j=(i+1)%4,b=corners[j];
        if((depth(a)+depth(b))/2<=center)continue;
        polygons.push({points:[project(...a,base),project(...b,base),top[j],top[i]],fill:wall,shade:i%2===0});
      }
      polygons.push({points:top,fill:roof});
      faces.push({order:height<.03?-100+height:center+base*1.6,polygons});
    }
    for(const face of faces.sort((a,b)=>a.order-b.order))for(const {points,fill,shade} of face.polygons){
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      if(shade){ctx.fillStyle='rgba(23,57,55,.17)';ctx.fill()}
      ctx.lineWidth=.8;ctx.strokeStyle='rgba(37,40,61,.55)';ctx.stroke();
    }
    // Keep labels reachable when two buildings project onto the same pixels.
    const labels=pins.map(pin=>{
      const anchor=project(...sites[pin.dataset.site],.75);
      return {pin,anchor,width:pin.offsetWidth,height:pin.offsetHeight};
    }).sort((a,b)=>a.anchor[1]-b.anchor[1]);
    hitSites=labels.map(({pin})=>{const [x,y]=project(...sites[pin.dataset.site],.32);return {pin,x,y,rx:scale*.65,ry:scale*.49}});
    if(journey)drawPacket(project);
    const placed=[];
    for(const {pin,anchor:[px,py],width,height} of labels){
      const x=Math.max(width/2+4,Math.min(w-width/2-4,px));
      const positions=[];
      for(let y=height+32;y<=h-47;y+=5)positions.push(y);
      positions.sort((a,b)=>Math.abs(a-py)-Math.abs(b-py));
      const y=positions.find(v=>placed.every(p=>Math.abs(p.x-x)>(p.width+width)/2+3 || v-height>p.y+3 || v<p.y-p.height-3))??positions[0]??py;
      placed.push({x,y,height,width});
      pin.style.left=x+'px';pin.style.top=y+'px';
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y-4);ctx.strokeStyle='#234d40';ctx.lineWidth=1.3;ctx.stroke();
      ctx.beginPath();ctx.arc(px,py,2.5,0,2*Math.PI);ctx.fillStyle='#244939';ctx.fill();
    }
  }
  function move(now){
    if(document.hidden||!visible){frame=0;previous=0;return}
    const blend=reduced.matches?1:1-Math.exp(-Math.min(50,now-(previous||now-16))/70);
    const orbit=orbitWanted&&visible&&!document.hidden&&!drag?.moved;
    if(orbit)target.angle+=Math.min(50,now-(previous||now))*.00010;
    previous=now;let remaining=0;
    for(const k of Object.keys(home)){camera[k]+=(target[k]-camera[k])*blend;remaining+=Math.abs(target[k]-camera[k])}
    paint();frame=orbit || remaining>.001 || (journey && !journey.done)?requestAnimationFrame(move):0;if(!frame)previous=0;
  }
  function update(){if(visible&&!document.hidden&&!frame)frame=requestAnimationFrame(move)}
  function describe(){
    const i=selected==='school'?0:1;
    if(journey)return;
    if(!selected){info.textContent='';return}
    if(!['school','clinic'].includes(selected)){info.textContent=cityLanguage.sourceText(chooser.selectedOptions[0]);return}
    const card=document.querySelectorAll('#city article')[i];
    info.textContent=cityLanguage.sourceText(card.querySelector('h3'))+' · '+cityLanguage.sourceText(card.querySelector('strong'))+' منتظرًا يوميًا · '+cityLanguage.sourceText(card.querySelector('footer b'));
  }
  function select(site){
    selected=site;const [x,y]=sites[site]||[0,0];target={...target,x:x*.45,y:y*.45,zoom:site?1.18:1};
    pins.forEach(p=>p.setAttribute('aria-pressed',String(p.dataset.site===site)));describe();update();
  }
  function domainChanged(){
    const site=chooser.value;
    select(site);
    document.querySelector('#open-district').disabled=!site;
  }
  canvas.onclick=e=>{
    if(suppressClick){suppressClick=false;return}
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    let nearest=null,distance=1;
    for(const site of hitSites){
      const d=((x-site.x)/site.rx)**2+((y-site.y)/site.ry)**2;
      if(d<distance){nearest=site;distance=d}
    }
    nearest?.pin.click();
  };
  chooser.onchange=domainChanged;
  document.querySelector('#open-district').onclick=()=>{
    const id=chooser.value;
    if(id==='school'||id==='municipality')openAgentReplay(buildShelterFlow(state.readings),{round:1});
    else exploreCase(id);
  };
    pins.forEach(pin=>pin.onclick=()=>{
    const id=pin.dataset.site;
    if(id==='campus'){
      if(journey && !journey.done){completeJourney();paint()}
      schoolArchive(journey?.delivery.tripId);
      return;
    }
    chooser.value=id;domainChanged();
    if(id==='municipality'){editMunicipalTarget();return}
    if(id==='school'){ensureFlow();editReadings(state.flow);return}
    editCase(id);
  });
  document.querySelector('#turn-right').onclick=()=>{target.angle+=Math.PI/6;update()};
  document.querySelector('#turn-left').onclick=()=>{target.angle-=Math.PI/6;update()};
  document.querySelector('#map-reset').onclick=()=>{target={...home,angle:home.angle+2*Math.PI*Math.round((camera.angle-home.angle)/(2*Math.PI))};chooser.value='';domainChanged()};
  function completeJourney(){
    journey.done=true;
    campus.classList.add('received');
    info.textContent='وصل ردّ '+journey.label+' · اضغط على المدرسة';
    journeyControl.textContent='إعادة الرحلة';
  }
  function drawPacket(project){
    const elapsed=performance.now()-journey.start;
    const duration=reduced.matches?750:2100;
    if(!journey.done && elapsed>=duration*2)completeJourney();
    const returning=elapsed>=duration || journey.done;
    if(!journey.done && journey.returning!==returning){
      journey.returning=returning;
      info.textContent=returning?'الردّ · '+journey.label+' إلى المدرسة':'الطلب · المدرسة إلى '+journey.label;
    }
    const from=project(...sites.campus,.66),to=project(...sites[journey.id],.66);
    const lift=Math.max(32,Math.min(90,Math.abs(to[0]-from[0])*.42));
    const mid=[(from[0]+to[0])/2,(from[1]+to[1])/2-lift];
    ctx.save();ctx.beginPath();ctx.moveTo(...from);ctx.quadraticCurveTo(...mid,...to);
    ctx.strokeStyle=returning?'#538800':'#0076aa';ctx.lineWidth=3;ctx.setLineDash([5,3]);ctx.stroke();
    let t=journey.done?0:reduced.matches?(returning?0:1):returning?2-elapsed/duration:elapsed/duration;
    const pos=from.map((v,i)=>(1-t)**2*v+2*(1-t)*t*mid[i]+t*t*to[i]);
    ctx.setLineDash([]);ctx.beginPath();ctx.arc(...pos,8,0,Math.PI*2);ctx.fillStyle=ctx.strokeStyle;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  function beginJourney(delivery){
    const label=cityLanguage.sourceText(pins.find(p=>p.dataset.site===delivery.id));
    journey={delivery,id:delivery.id,label,start:performance.now(),done:false};
    campus.classList.remove('received');target={...home,angle:target.angle};selected='';
    chooser.value=delivery.id;
    document.querySelector('#open-district').disabled=false;
    pins.forEach(p=>p.setAttribute('aria-pressed',String(p.dataset.site===delivery.id)));
    journeyControl.hidden=false;journeyControl.textContent='تخطّي الحركة';
    canvas.scrollIntoView({block:'center',behavior:'instant'});update();
  }
  journeyControl.onclick=()=>{if(journey.done)beginJourney(journey.delivery);else{completeJourney();paint()}};
  document.addEventListener('schooldelivery',e=>beginJourney(e.detail));
  new MutationObserver(describe).observe(document.querySelector('#city .cards'),{subtree:true,childList:true});
  document.querySelector('dialog').addEventListener('close',update);
  new ResizeObserver(paint).observe(canvas);
  window.addEventListener('city-language-change',update);
})();





