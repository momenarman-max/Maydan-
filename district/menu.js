import {icon} from './icons.js';
import {lessons} from './model.js';

// The same destinations are used on both the mission screen and the secondary pages.
export function destinations({offline=false,lang='ar',key}={}){
 const i=lang==='uk'?2:lang==='en'?1:0;
 const topic=Object.hasOwn(lessons,key)?'?case='+key:'';
 const items=offline?[
  ['book','education-offline.html','مختبر البيانات','Data lab','Лабораторія даних']
 ]:[
  ['book','index.html#lessons','دروس المواد وخريطة المدينة','Lessons and map','Уроки та карта'],
  ['market','sectors.html?lang='+['ar','en','uk'][i],'قطاعات المدينة ومؤسساتها','Sectors and schools','Сектори й заклади освіти']
 ];
 items.push(
  ['teacher','review.html'+topic+'#live','الوكلاء وسجلّ التعاون','Agents and history','Агенти й історія'],
  ['pin','council.html'+topic,'مجلس الخليل ٢٠٣٠','Hebron Council 2030','Рада Хеврона 2030']
 );
 return items.map(([id,url,...labels])=>'<a class="menuLink" href="'+url+'">'+icon(id,22)+'<span>'+labels[i]+'</span>'+icon('arrow',17)+'</a>').join('');
}
