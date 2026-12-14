import {icon as I,logo} from './icons.js';
import {num} from './model.js';
const labels={
 ar:['مَيْدان','المهمّات','إنجازاتي','للمعلّم','انضمّ لحصّة','مهمّات مكتملة','كل أدوات المشروع','الأقسام'],
 en:['MAYDAN','Missions','My work','Teachers','Join class','Completed','Project tools','Sections'],
 uk:['MAYDAN','Завдання','Мої роботи','Учителю','До класу','Виконано','Всі розділи','Розділи']
};
export function masthead({button,lang='ar',view,number,offline,slotted=false}){
 const [name,tasks,work,teach,join,done,tools,sections]=labels[lang]||labels.ar;
 const n=lang==='ar'?num(number):number,all=lang==='ar'?'٨':'8';
 const front=lang==='en'?'Home':lang==='uk'?'Головна':'الرئيسية';
 const tabs=[['landing',front,'home'],['home',tasks,'pin'],['journal',work,'book'],['teacher',teach,'teacher']];
 return '<div class="wrap nav">'+button('landing',logo+name,'brand')+
 '<nav aria-label="'+sections+'">'+tabs.map(([id,label,ic])=>button(id,I(ic,19)+label,'tab',(view===id||id==='home'&&['task','result'].includes(view))?'aria-current="page"':'')).join('')+'</nav>'+
 '<div class="tools">'+(offline?'':button('join',join,'plain joinTop'))+
 button('journal',I('trophy',19)+' <bdi dir="ltr">'+n+' / '+all+'</bdi>','count','aria-label="'+done+' '+n+' / '+all+'"')+
 '<span class="langControl" data-code="'+(lang==='ar'?'عربي':lang==='uk'?'UK':'EN')+'">'+(slotted?'<slot name="language"></slot>':'')+'</span>'+
 button('tools',I('menu'),'round','aria-label="'+tools+'" title="'+tools+'"')+'</div></div>';
}
export function watchTheme(){
 const pref=matchMedia('(prefers-color-scheme: dark)');
 function apply(){
  let value;
  try{value=localStorage.getItem('citylab-theme')}catch{}
  document.documentElement.dataset.theme=(value==='dark'||value==='auto'&&pref.matches)?'dark':'light';
 }
 pref.addEventListener('change',apply);window.addEventListener('storage',e=>{if(e.key==='citylab-theme')apply()});apply();
}
