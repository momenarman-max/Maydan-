import {num} from './model.js';
import {readNumber} from '../council-model.js';
const measures={
 energy:['الطاقة','الاستهلاك (ك.و.س)','ساعات التشغيل','ك.و.س','ساعة',[100,5,120,8,10],'ثبّت عدد الغرف والأجهزة وسجّل اختلاف الطقس عند تفسير الفرق.'],
 water:['المياه','المياه (م³)','ساعات الريّ','م³','ساعة',[8,1,12,2,5],'قارن المساحة نفسها وسجّل هطول المطر وحالة التربة.'],
 waste:['الفرز','الوزن (كغ)','عدد البيوت','كغ','بيت',[40,10,55,20,30],'قارن فترتين متساويتين وميّز ما جُمع عمّا أنتجته البيوت.'],
 transportation:['المواصلات','مجموع التأخّر (دقيقة)','عدد الرحلات','دقيقة','رحلة',[10,5,12,8,10],'راجع أكبر تأخّر في كل فترة. المتوسط لا يصف أكثر الرحلات تأخّرًا.']
};
export function rates(k,raw){
 if(!Object.hasOwn(measures,k)||raw.length!==5)return null;
 const a=raw.map(readNumber);
 if(a.some(x=>x===null||x>10000000||x!==0&&x<0.001)||[a[1],a[3],a[4]].some(v=>v<=0||(['waste','transportation'].includes(k)&&!Number.isInteger(v))))return null;
 const [old,n,current,m,horizon]=a,first=old/n,last=current/m;
 return {first,last,old,current,horizon,delta:first?(last-first)*100/first:null,projected:last*horizon,reference:first*horizon};
}
function display(n){return n>0&&n<.005?'أقلّ من ٠٫٠٠٥':num(n)}
export function measure(k,button){
 const [name,total,count,unit,per,seed]=measures[k];
 const input=(id,label)=>'<label>'+label+'<input type="text" dir="ltr" required inputmode="decimal" name="n'+id+'" value="'+seed[id]+'" maxlength="14" autocomplete="off"></label>';
 return '<div class="pageTitle"><div><div class="eyebrow">تطبيق ميداني · دون رفع البيانات</div><h1>حاسبة المدرسة</h1></div><label class="select">المؤشّر <select id="metric">'+Object.keys(measures).map(id=>'<option '+(id===k?'selected':'')+' value="'+id+'">'+measures[id][0]+'</option>').join('')+'</select></label></div>'+
 '<div class="split"><form class="paper" id="measure"><h2>قارن فترتين</h2><p>القيم الأولى أمثلة تدريبية. استبدلها بمجاميع من مدرستك مع استخدام الوحدة نفسها للفترتين.</p>'+
 [0,1].map(i=>'<fieldset><legend>الفترة '+(i?'الثانية':'الأولى')+'</legend>'+input(i*2,total)+input(i*2+1,count)+'</fieldset>').join('')+
 input(4,'للمرّة القادمة · '+count)+'<div class="actions">'+button('clearNumbers','تفريغ الحقول','plain')+button('restoreNumbers','استرجع المثال','plain')+'</div></form>'+
 '<section class="paper measureResult"><h2>'+name+' لكلّ '+per+'</h2><div id="comparison" aria-live="polite"></div><div class="actions">'+button('print','طباعة المقارنة','outline')+button('teacher','عودة إلى المعلّم','plain')+'</div><small>تبقى الأرقام هنا حتى تغادر الحاسبة. لا تحفظها المنصّة ولا تُرسلها إلى الصفّ.</small></section></div>';
}
export function compare(k,raw){
 const r=rates(k,raw),[,,,unit,per,,tip]=measures[k];
 if(!r)return '<p>أدخل قيمًا غير سالبة. يجب أن تكون أعداد الساعات أو الرحلات أو البيوت أكبر من صفر، والبيوت والرحلات أعدادًا صحيحة. أصغر قيمة موجبة ٠٫٠٠١ وأكبرها عشرة ملايين.</p>';
 const {first,last,old,current,horizon,projected,reference,delta}=r;
 const prefix=old<current?'زاد المجموع':old>current?'انخفض المجموع':'ثبت المجموع';
 const change=delta===null?'كانت البداية صفرًا، لذلك لا نحسب نسبة تغيّر.':Math.abs(delta)<.005?'لم يتغيّر المعدّل عند التقريب إلى منزلتين.':(delta>0?'ارتفع':'انخفض')+' المعدّل بنسبة '+num(Math.abs(delta))+'٪.';
 return '<div class="bars">'+[first,last].map((n,i)=>'<div><div class="line"><span>الفترة '+(i?'الثانية':'الأولى')+'</span><b>'+display(n)+' '+unit+'</b></div><div class="meter"><span style="width:'+100*n/Math.max(first,last,1e-10)+'%"></span></div></div>').join('')+'</div><p>'+prefix+'. '+change+'</p><div class="impact ok"><strong>لو بقي المعدّل الثاني ثابتًا</strong><p>عند '+num(horizon)+' '+per+'، يصبح المجموع التقريبي '+display(projected)+' '+unit+'. ولو استمرّ المعدّل الأوّل لكان '+display(reference)+' '+unit+'.</p></div><p>'+tip+'</p><small>النتيجة مشروطة بثبات الظروف. تُقرّب الأرقام عند العرض فقط.</small>';
}
