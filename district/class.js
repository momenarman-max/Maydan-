import {num,lessons,order} from './model.js';
const $=id=>document.getElementById(id);
const loopback=['localhost','127.0.0.1'].includes(location.hostname);
let timer,session=null,enrolled=null,current=null;
const remember=room=>{
 session=room;
 try{if(room)sessionStorage.setItem('district-host',JSON.stringify(room));else sessionStorage.removeItem('district-host')}catch{}
};
try{const saved=JSON.parse(sessionStorage.getItem('district-host'));if(saved?.until>Date.now()&&order.includes(saved.key)&&/^[A-F0-9]{8}$/.test(saved.code))session=saved}catch{}
async function call(action,values){
 const res=await fetch('/api/district-room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...values}),signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Object.assign(Error(),{status:res.status});
 return res.json();
}
export function classActions({showDialog,toast,button,begin}){
 const sheet=$('sheet');
 const fail=err=>{
  if([404,410].includes(err.status))return 'تحقّق من الرمز. قد تكون الحصّة انتهت.';
  if(err.status===403)return 'فتح الحصّة يحتاج إلى حساب معلّم.';
  if(err.status===409)return 'بلغت الحصّة حدّها وهو ١٥٠ بطاقة.';
  return 'تعذّر الاتصال بالحصة. أعد المحاولة.';
 };
 sheet.addEventListener('close',()=>clearInterval(timer));
 function panel(){
  const room=session,code=room.code,url=location.origin+'/district.html#join-'+code;
  showDialog('<h2>حصّة '+lessons[room.key].name+' المباشرة</h2><p>رمز الانضمام · صالح لمدة ٤٥ دقيقة من بدء الحصّة</p><strong class="roomCode" dir="ltr">'+code+'</strong><div id="tally" role="status">بانتظار الاتّصال…</div><div class="actions"><a class="primary" href="'+url+'" target="_blank" rel="noopener">جرّب كطالب</a>'+button('copyInvite','انسخ الرابط','outline')+'</div><small>'+(loopback?'هذه البروفة على جهازك. افتح رابط الطالب في نافذة أخرى على الجهاز نفسه.':'شارك الرابط مع صفّك فقط. يستطيع أي شخص معه الرمز إرسال نتيجة.')+'</small>'+button('endRoom','أنه الحصّة وامسح سجلّها','plain danger'));
  const tally=$('tally');
  let busy=false;
  async function read(){
   if(busy||!sheet.open||!tally.isConnected)return;
   busy=true;
   try{
    const s=await call('read',{code});
    const tip=!s.total?'بانتظار أول بطاقة.':s.last/s.total<.8?lessons[s.key].tip:s.repeat>s.total/2?'أعد التجربة واسأل الصفّ عن سبب كل تعديل.':'اطلب مثالًا آخر من حياة الطلاب.';
    const counts=[['البطاقات المستلمة',s.total],['صحيح من البداية',s.first],['احتاجوا محاولة أخرى',s.repeat],['صحيح في الحالة الجديدة',s.last]];
    const text='<div class="counts">'+counts.map(([a,n])=>'<div><b>'+num(n)+'</b>'+a+'</div>').join('')+'</div><div class="impact ok">'+tip+'</div>';
    if(tally.innerHTML!==text)tally.innerHTML=text;
   }catch(err){
    tally.textContent=fail(err);
    if([404,410].includes(err.status)&&session===room){remember(null);clearInterval(timer)}
   }finally{busy=false}
  }
  clearInterval(timer);timer=setInterval(read,2400);read();
 }
 function join(code=''){
  showDialog('<h2 id="joinTitle">انضم إلى حصّة</h2><form id="joinForm"><label for="roomCode">أدخل رمز الحصّة</label><small id="codeHelp">٧ خانات لدرس مادّة، أو ٨ لمهمّة مباشرة</small><input dir="ltr" enterkeyhint="go" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" pattern="[0-9A-Fa-f]{7,8}" id="roomCode" value="'+code+'" aria-describedby="codeHelp joinState"><p id="joinState" role="status"></p><button class="primary">دخول الحصّة</button></form>');
  const form=$('joinForm'),field=$('roomCode'),status=$('joinState'),submit=form.querySelector('button');
  field.setAttribute('aria-errormessage','joinState');
  field.focus();
  field.oninvalid=e=>{
   e.preventDefault();field.setAttribute('aria-invalid','true');
   status.textContent='أدخل ٧ أو ٨ خانات من الأرقام والحروف من A إلى F';
   field.focus();
  };
  const normalize=value=>value.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16)).toUpperCase();
  field.oninput=()=>{
   const value=normalize(field.value);
   if(field.value!==value)field.value=value;
     field.removeAttribute('aria-invalid');
   status.textContent='';
  };
  field.onpaste=e=>{
   const value=normalize(e.clipboardData.getData('text'));
   if(/^[A-F0-9]{7,8}$/.test(value)){
    e.preventDefault();field.value=value;field.oninput();
   }
  };
  form.onsubmit=async e=>{
   e.preventDefault();
   const id=field.value.toUpperCase();
   if(submit.disabled||!/^[0-9A-F]{7,8}$/.test(id))return;
   submit.disabled=true;field.readOnly=true;status.textContent='جارٍ التحقّق…';
   try{
    if(id.length===7){
     const res=await fetch('/api/sessions?action=entry&code='+id,{cache:'no-store',signal:AbortSignal.timeout(8000)});
     if(!sheet.open||!field.isConnected)return;
     if(!res.ok)throw Object.assign(Error(),{status:res.status});
     location.assign('/?room='+id);
     return;
    }
    const data=await call('peek',{code:id});if(!sheet.open||!field.isConnected)return;
    enrolled={key:data.key,code:id};current=null;sheet.close();begin(data.key);
   }catch(err){
    status.textContent=err.status===404&&id.length===7?'لم نجد هذا الدرس. راجع الرمز مع المعلّم.':fail(err);
    submit.disabled=false;field.readOnly=false;field.focus();
   }
  };
 }
 return {
  join,host:()=>session,
  banner:()=>enrolled?'<aside class="roomHint">حصّة <bdi>'+enrolled.code+'</bdi> · لن تُشارَك النتيجة إلا بموافقتك.</aside>':'',
  leave(){enrolled=null},
  finished(t){current=enrolled?{...enrolled,id:t.id}:null;enrolled=null},
  sendButton(t){return current?.id===t.id?'<section class="impact ok"><p>شارك عدد المحاولات بصيغة محاولة واحدة أو أكثر، وصحّة القرارين، دون اسمك أو نصّ إجابتك.</p>'+button('submitRoom',current.done?'أُضيفت إلى الحصّة ✓':'شارك نتيجتي مع المعلّم','primary',current.done?'disabled':'')+'</section>':''},
  async act(action,key,t,target){
   try{
    if(action==='host'){
     if(session&&session.until>Date.now()){panel();return}
     target.disabled=true;
     try{remember(await call('open',{key}));panel()}catch(err){
      if(err.status===403&&loopback){showDialog('<h2>حساب المعلّم المحلي</h2><p>ادخل إلى البروفة ثم افتح الحصّة للمهمّة المختارة.</p><div class="actions"><a class="primary" href="/dev/district">افتح حساب البروفة</a></div>');return}
      if(err.status===403){
       showDialog('<h2>فتح الحصّة يحتاج إلى حساب معلّم</h2><div class="actions"><a class="primary" href="/signin-with-chatgpt?return_to=%2Fdistrict.html%23teacher" target="_top">تسجيل الدخول</a></div>');
       return
      }
      throw err
     }finally{target.disabled=false}
    }else if(action==='join')join();
    else if(action==='copyInvite'){
     const url=location.origin+'/district.html#join-'+session.code;
     try{await navigator.clipboard.writeText(url);target.textContent='نُسخ الرابط'}catch{const field=document.createElement('input');field.value=url;target.after(field);field.select()}
    }else if(action==='endRoom'){
     if(session)await call('end',{code:session.code});remember(null);sheet.close();toast('أُغلقت الحصّة.');
     if($('hostButton'))$('hostButton').textContent='افتح حصّة مباشرة';
    }else if(action==='submitRoom'&&current?.id===t.id){
     target.disabled=true;
     const r=current,c=lessons[t.key];
     try{
      await call('share',{code:r.code,key:t.key,id:t.id,first:t.first===c.correct,last:t.last===c.best,repeat:t.tries>1});
      r.done=true;target.textContent='أُضيفت إلى الحصّة ✓';
     }catch(err){target.disabled=false;throw err}
    }
   }catch(err){if(sheet.open&&$('tally'))$('tally').textContent=fail(err);else toast(fail(err))}
  }
 };
}
