// The classroom API and the public walkthrough use the same hints, rubric and group measures.
const waterRuleHints={
  percent:'النسبتان محسوبتان من كميتين مختلفتين. كيف تحوّل كل نسبة إلى لترات حتى تقارن؟',
  calculation:'ما الكمية التي تمثّل مئة بالمئة في كل صف؟ احسب جزء التوفير من كمية الحديقة نفسها.',
  comparison:'اقرأ ناتج كل حديقة باللترات. أيّ الناتجين أكبر؟ فسّر اختيارك بوحدة اللتر.'
};

function studyGrade(rows,body,opened,now){
  const {values,choice,reason}=body;
  if(!Array.isArray(values)||values.length!==2||!values.every(v=>Number.isFinite(v)&&v>=0&&v<=1000000)||
    ![0,1].includes(choice)||typeof reason!=='string'||!reason.trim()||reason.length>450)return null;
  const expected=readingRound('water',rows).results,winner=expected[0]>expected[1]?0:1;
  const amounts=values.reduce((total,v,i)=>total+Number(v===expected[i]),0),score=amounts+Number(choice===winner);
  // Only diagnose using evidence in the answer; the student's prose remains for the teacher.
  const usedRates=values.every((v,i)=>v===rows[i][1]);
  const text=reason.normalize('NFKC').toLowerCase();
  const citesRate=/نسب|percent|відсот/u.test(text)&&/أعلى|اعلى|أكبر|اكبر|higher|larger|вищ|більш/u.test(text);
  const percentageMistake=usedRates||(choice!==winner&&citesRate);
  const issue=score===3?'correct':percentageMistake?'percent':amounts<2?'calculation':'comparison';
  return {rows,values,choice,reason:reason.trim(),score,correct:score===3,issue,seconds:Math.max(0,Math.round((now-opened)/1000)),submitted:now};
}
// Scripted classroom for the public walkthrough. Scores encode the planned answers.
const waterPilotExample=[
  ['P01','platform',0,3],['P02','platform',0,2],['P03','platform',3,3],
  ['P04','platform',0,3],['P05','platform',3,3],['P06','platform',0,null],
  ['U01','usual',0,3],['U02','usual',3,3],['U03','usual',0,0],['U04','usual',0,null]
];
function studyStats(people){
  const started=people.filter(p=>p.pre),paired=started.filter(p=>p.post);
  const mean=(rows,read)=>rows.length?rows.reduce((sum,p)=>sum+read(p),0)/rows.length:null;
  return {count:people.length,started:started.length,completed:paired.length,paired:paired.length,
    preMean:mean(started,p=>p.pre.score),postMean:mean(paired,p=>p.post.score),pairedGain:mean(paired,p=>p.post.score-p.pre.score),
    independent:paired.filter(p=>p.post.correct).length,postSeconds:mean(paired,p=>p.post.seconds)};
}
