const preference='citylab-language';
const names={ar:'العربية',en:'English',uk:'Українська'};
const labels={ar:'لغة الموقع',en:'Site language',uk:'Мова сайту'};

export function languageControl(select=document.createElement('select')){
 select.classList.add('siteLanguage');
 for(const [code,name] of Object.entries(names)){
  const option=new Option(name,code);
  option.lang=code;option.dir=code==='ar'?'rtl':'ltr';select.add(option);
 }
 return select;
}

export function preferredLanguage(){
 const requested=new URLSearchParams(location.search).get('lang');
 if(Object.hasOwn(names,requested))return requested;
 try{
  const saved=localStorage.getItem(preference);
  if(Object.hasOwn(names,saved))return saved;
 }catch{}
 return 'ar';
}

export function applyLanguage(select,lang,save){
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 select.value=lang;
 select.setAttribute('aria-label',labels[lang]);
 const url=new URL(location.href);
 if(!save&&url.searchParams.get('lang')!==lang)return;
 try{localStorage.setItem(preference,lang)}catch{}
 if(save&&url.protocol!=='file:'&&url.searchParams.has('lang')){
  url.searchParams.set('lang',lang);history.replaceState(history.state,'',url);
 }
}
