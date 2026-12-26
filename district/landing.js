import {icon} from './icons.js';

// Drawn at display size so the illustrations travel with the offline page.
const illustrations={
 lessons:'<path fill="#a6d8bf" d="M11 25h66v38L44 68l-33-5z"/><path fill="#fffef5" d="M44 64Q34 55 15 57V18q17-1 29 8 12-9 29-8v39Q54 55 44 64Z"/><path d="M44 26v38M22 28q8 0 15 4m-15 4q8 0 15 4m-15 4q6 0 10 2m19 3 7-9 6 4 5-8"/><path fill="#ffbb44" d="m56 10 2-7 3 7 7 3-7 2-3 7-2-7-7-2Z"/>',
 sectors:'<path fill="#fffdf6" d="m8 28 22-8 27 9 22-8v36l-22 8-27-9-22 8Z"/><path fill="#96c9ee" d="m30 20 27 9v36l-27-9Z"/><path d="m10 48 12-4 8 4m27 4 11-8 10-1" stroke-dasharray="3 4"/><path fill="#ffc24d" d="M60 25q0 9-16 25-16-16-16-25a16 16 0 0 1 32 0Z"/><circle cx="44" cy="25" r="6" fill="#fffcf4"/>',
 agents:'<path d="m16 20 28 19 26-18M44 39 19 58m25-19 25 19"/><g fill="#f8f5ff"><circle cx="16" cy="18" r="8"/><circle cx="71" cy="18" r="8"/><circle cx="17" cy="59" r="8"/><circle cx="70" cy="59" r="8"/></g><rect x="26" y="25" width="36" height="28" rx="10" fill="#b6abef"/><path d="M44 24v-9m-7 21v3m14-3v3m-12 6q5 4 10 0"/><circle cx="44" cy="12" r="4" fill="#ffc14a"/>',
 council:'<path fill="#fffaf0" d="M17 28h54v33H17z"/><path fill="#ffcd75" d="m44 8 33 18v4H11v-4Z"/><circle cx="44" cy="21" r="4" fill="#fffdfa"/><path d="M25 31v24m11-24v24m16-24v24m11-24v24"/><path fill="#ffcd75" d="M14 56h60v6H14zM9 62h70v5H9z"/>'
};
function graphic(name){
 return '<svg class="guideArt" viewBox="0 0 88 76" fill="none" stroke="#143e36" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.65" aria-hidden="true">'+illustrations[name]+'</svg>';
}
export function guide(offline){
 const entries=offline?[
  ['lessons','education-offline.html','مختبر البيانات','حلّ مسائل من قراءات المدينة.'],
 ]:[
  ['lessons','index.html#lessons','دروس المواد','الرياضيات والعلوم واللغة العربية'],
  ['sectors','sectors.html','قطاعات المدينة','أنشطة المدارس والجامعات']
 ];
 entries.push(
  ['agents','review.html#live','الوكلاء الخمسة','من قراءة القطاع إلى تقييم إجابتك'],
  ['council','council.html','مجلس الخليل ٢٠٣٠','قارن الخطط ودافع عن قرارك']
 );
 return '<section class="guide" aria-labelledby="guideHeading"><div class="line"><h2 id="guideHeading">استكشف مَيْدان</h2><a class="labLink" href="decision.html">مختبر طاقة المدرسة</a></div><div class="guideGrid">'+entries.map(([name,url,title,detail])=>
  '<a class="guideLink '+name+'" href="'+url+'"><div class="guideTop">'+graphic(name)+icon('arrow',20)+'</div><h3>'+title+'</h3><p>'+detail+'</p></a>').join('')+'</div></section>';
}
