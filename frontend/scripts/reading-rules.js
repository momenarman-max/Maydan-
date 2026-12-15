// Shared by the displayed lessons and the Worker that grades issued follow-ups.
const readingSkills={
  water: {names:['الزيتون','الورد'], columns:['الحديقة','الاستهلاك اليومي','نسبة التوفير'], prompt:'احسب الوفر باللتر في كل حديقة، ثم اختر الموقع الذي يوفّر كمية أكبر.'},
  waste: {names:['الورق','البلاستيك'], columns:['المادة','أول الأسبوع (كغ)','آخر الأسبوع (كغ)'], prompt:'احسب الزيادة لكل مادة واختر المادة التي زاد فرزها أكثر.'},
  health: {names:['الشرق','الغرب'], columns:['المركز','بدء اللقاء','انتهاء اللقاء'], prompt:'تكتب إعلانًا للأهالي. دوّن ساعة بدء اللقاء في كل مركز واختر المركز الذي يبدأ أبكر. استخدم نظام ٢٤ ساعة.'},
  crisis: {names:['طريق السوق','طريق الجامعة'], columns:['الطريق','الإغلاق','إعادة الفتح'], prompt:'احسب مدة الإغلاق لكل طريق بالدقائق واختر الطريق الذي بقي مغلقًا مدة أطول.'},
  energy: {names:['المكتبة','المسرح'], columns:['المبنى','القدرة (كيلوواط)','زمن التشغيل (ساعة)'], prompt:'احسب الطاقة المستهلكة في كل مبنى واختر المبنى الأعلى استهلاكًا.'},
  shelter:{names:['الحديقة','المتحف'],columns:['الموقع','عدد المنتظرين','مدة الانتظار بالدقائق'],prompt:'اختر موقعًا للمظلّة وادعم توصيتك برقم وسبب.'}
};
function readingRound(id,data){
  const minutes=t=>{const [hour,minute]=t.split(':').map(Number);return hour*60+minute};
  const formula={
    water:(volume,percent)=>volume*percent/100, waste:(start,end)=>end-start,
    health:start=>start, energy:(power,hours)=>power*hours, crisis:(start,end)=>minutes(end)-minutes(start)
  };
  return {data,results:data.map(([a,b])=>formula[id](a,b)),lower:id==='health'};
}
function learnerRound(id,token){
  const bytes=token.replaceAll('-','').match(/../g).map(v=>parseInt(v,16));
  const n=i=>bytes[(i+id.length)%bytes.length];
  let data;
  if(id==='water'){
    data=[[400+100*(n(0)%5),15+n(1)%6],[200+100*(n(2)%2),20+n(3)%6]];
    if(data[0][0]*data[0][1]===data[1][0]*data[1][1])data[0][0]+=100;
  }else if(id==='waste'){
    const a=60+n(0)%25,b=15+n(1)%20;
    data=[[a,a+5+n(2)%9],[b,b+20+n(3)%12]];
  }else if(id==='health'){
    const a=7+n(0)%3,b=11+n(1)%3;
    data=[[a,a+1+n(2)%3],[b,b+2+n(3)%2]];
  }else if(id==='energy'){
    data=[[2+n(0)%3,9+n(1)%3],[5+n(2)%4,1+n(3)%2]];
  }else if(id==='shelter'){
    data=[[65+n(0)%30,4+n(1)%4],[25+n(2)%25,12+n(3)%9]];
  }else if(id==='crisis'){
    const starts=[480+n(0)%60,540+n(1)%60],durations=[15+n(2)%16,38+n(3)%17];
    data=starts.map((v,i)=>[clockLabel(v),clockLabel(v+durations[i])]);
  }else throw Error('Unknown reading skill');
  if(n(4)%2)data.reverse();
  return id==='shelter'?{data}:readingRound(id,data);
}
function readingReport(id,data){
  const {names,columns,prompt}=readingSkills[id];
  const lines=data.map((row,i)=>names[i]+' — '+row.map((v,j)=>columns[j+1]+': '+v).join('، '));
  return {report:lines.join('. ')+'. ',prompt:lines.join('. ')+'. '+prompt,labels:id==='shelter'?undefined:names};
}
function issuedRecall(id,data){
  const question=readingReport(id,data);
  if(id==='shelter')return question;
  const {results,lower}=readingRound(id,data);
  return {...question,values:results,choice:results.indexOf((lower?Math.min:Math.max)(...results))};
}

// Store the operands and the option order with the assignment; do not store a solution.
function issueDrill(key){
  const kind=key==='power_only'?'energy':key.startsWith('road_')?'crisis':key.split('_')[0];
  const seed=crypto.randomUUID().replaceAll('-','');
  const order=parseInt(seed.slice(-2),16)%3;
  if(key==='mean_total'){
    const middle=6+parseInt(seed.slice(0,2),16)%15;
    return {data:[middle-3,middle,middle+3],order};
  }
  if(!readingSkills[kind]||kind==='shelter'&&key!=='shelter_number')return null;
  return {data:learnerRound(kind,seed).data,order};
}
function drillFromReadings(key,snapshot){
  const {data,order}=snapshot;
  function options(prompt,correct,distractors){
    const values=[...new Set([correct,...distractors])];
    const offset=order%values.length;
    const choices=values.slice(offset).concat(values.slice(0,offset)).map(String);
    return {prompt,choices,answer:choices.indexOf(String(correct))};
  }
  if(key==='mean_total'){
    const sum=data.reduce((a,b)=>a+b,0);
    return options('أزمنة الانتظار بالدقائق: '+data.join('، ')+'. ما متوسط الانتظار؟',sum/data.length,[sum,data.length]);
  }
  const id=key==='power_only'?'energy':key.startsWith('road_')?'crisis':key.split('_')[0];
  const {names}=readingSkills[id],{report,prompt}=readingReport(id,data);
  if(key==='shelter_number')
    return options(report+'كم يزيد عدد المنتظرين في الموقع الأكثر ازدحامًا عن الموقع الآخر؟',Math.abs(data[0][0]-data[1][0]),[data[0][0]+data[1][0],Math.max(data[0][0],data[1][0])]);
  if(key==='road_markers'){
    const [start,end]=data[0];
    const pair=(a,b)=>a+' → '+b;
    return options(report+'حدّد وقت الإغلاق ثم وقت الفتح للطريق الأول.',pair(start,end),[pair(end,start),pair(...data[1])]);
  }
  const {results,lower}=readingRound(id,data);
  if(key.includes('_choice')||key==='power_only'){
    const answer=results.indexOf((lower?Math.min:Math.max)(...results));
    return {prompt,choices:[...names,'القيمتان متساويتان'],answer,results};
  }
  const ask={water:'كم لترًا يوفّر الموقع الأول؟',waste:'كم كيلوغرامًا زاد وزن المادة الأولى؟',health:'ما ساعة بدء اللقاء الأول؟',crisis:'كم دقيقة استمر إغلاق الطريق الأول؟',energy:'كم كيلوواط ساعة استهلك المبنى الأول؟'};
  const [a,b]=data[0],wrong=id==='crisis'?[results[1],results[0]+60]:[Number(b),Number(a)+Number(b),results[1]];
  return options(report+ask[id],results[0],wrong.filter(v=>v!==results[0]).slice(0,2));
}
