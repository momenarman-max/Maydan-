// Stored lessons and team messages use their original keys and units. Translate at display time.
const cityPhrases = new Map();
function registerCityTranslations(rows){
  for(const [source,en,uk] of rows)cityPhrases.set(source.trim(),{en:en.trim(),uk:uk.trim()});
}

const cityLanguage = (() => {
  const languages={ar:'العربية',en:'English',uk:'Українська'};
  const labels={ar:'لغة الموقع',en:'Site language',uk:'Мова сайту'};
  const key='citylab-language';
  const originals=new WeakMap();
  const attributes=new WeakMap();
  const ignored='script,style,textarea,input,code,pre,[translate="no"],[contenteditable="true"]';
  const attributeNames=['title','alt','aria-label','placeholder'];
  const dictionaries=new Map();
  let locale='ar',preferred='ar',phrases=new Map(),matcher,selection=0;
  const saved=appStore.getItem(key);
  if(Object.hasOwn(languages,saved))preferred=saved;
  function translated(source){
    if(locale==='ar'||!matcher||!/[\u0600-\u06ff]/.test(source))return source;
    const phrase=phrases.get(source.trim());
    if(phrase)return source.replace(source.trim(),()=>phrase);
    // A numeric cue uses "from" for subtraction, while a page count uses "of".
    const withCues=source.replace(/اطرح ([٠-٩\d]+) من ([٠-٩\d]+)/gu,
      locale==='en'?'Subtract $1 from $2':'Відніми $1 від $2');
    const output=withCues.replace(matcher,(match,and,phrase,offset)=>{
      const words=(and?(locale==='en'?'and ':'та '):'')+phrases.get(phrase);
      const next=withCues.charAt(offset+match.length);
      return /\p{L}$/u.test(words)&&/[0-9٠-٩]/.test(next)?words+' ':words;
    });
    return output.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))
      .replace(/٪/g,'%').replace(/،/g,',').replace(/؛/g,';').replace(/؟/g,'?');
  }
  function sourceText(node){
    if(node.nodeType===Node.TEXT_NODE){
      const record=originals.get(node);
      return record?.shown===node.data?record.original:node.data;
    }
    return Array.from(node.childNodes,sourceText).join('');
  }
  function renderText(node){
    if(!node.parentElement||node.parentElement.closest(ignored))return;
    const original=sourceText(node);
    if(!originals.has(node)&&!/[\u0600-\u06ff]/.test(original))return;
    const shown=translated(original);
    originals.set(node,{original,shown});
    if(node.data!==shown)node.data=shown;
  }
  function renderAttributes(element){
    if(element.closest(ignored))return;
    for(const name of attributeNames){
      if(!element.hasAttribute(name))continue;
      const current=element.getAttribute(name);
      const records=attributes.get(element)||{};
      const original=records[name]?.shown===current?records[name].original:current;
      const shown=translated(original);
      records[name]={original,shown};attributes.set(element,records);
      if(shown!==current)element.setAttribute(name,shown);
    }
    if(element instanceof HTMLOptionElement&&!element.hasAttribute('value'))element.value=sourceText(element);
  }
  function renderTree(node){
    if(node.nodeType===Node.TEXT_NODE){renderText(node);return}
    if(!(node instanceof Element)||node.closest(ignored))return;
    renderAttributes(node);
    for(const child of node.childNodes)renderTree(child);
  }
  function addPicker(container){
    if(container.querySelector(':scope > .language-picker'))return;
    const label=document.createElement('label');
    label.className='language-picker';label.translate=false;
    const select=document.createElement('select');
    for(const [code,name] of Object.entries(languages)){
      const option=new Option(name,code);option.lang=code;select.add(option);
    }
    select.value=locale;select.setAttribute('aria-label',labels[locale]);label.title=labels[locale];
    select.onchange=()=>setLanguage(select.value,true);
    label.append(select);
    container.prepend(label);
  }
  function selectPickers(code){
    for(const picker of document.querySelectorAll('.language-picker')){
      picker.title=labels[code];
      const select=picker.querySelector('select');
      select.value=code;select.setAttribute('aria-label',labels[code]);
    }
  }
  async function dictionary(code){
    if(!dictionaries.has(code)){
      const request=fetch('/locales/'+code+'.json').then(async response=>{
        if(!response.ok)throw Error('Dictionary unavailable');
        const entries=new Map(Object.entries(await response.json()));
        // A feature can register additional phrases before the picker starts.
        for(const [source,values] of cityPhrases)entries.set(source,values[code]);
        const keys=[...entries.keys()].filter(k=>k.length>1).sort((a,b)=>b.length-a.length);
        const escaped=keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
        return {entries,matcher:new RegExp('(?<![ء-يً-ْ])(و)?('+escaped.join('|')+')(?![ء-يً-ْ])','gu')};
      }).catch(error=>{dictionaries.delete(code);throw error});
      dictionaries.set(code,request);
    }
    return dictionaries.get(code);
  }
  async function setLanguage(code,save){
    if(!Object.hasOwn(languages,code))return;
    const turn=++selection;
    let data;
    try{if(code!=='ar')data=await dictionary(code)}
    catch{
      if(turn!==selection)return;
      selectPickers(locale);
      const active=document.activeElement?.closest('.language-picker');
      const parent=active||document.querySelector('.language-picker');
      if(parent){
        let note=parent.querySelector('[role="status"]');
        if(!note){note=document.createElement('span');note.setAttribute('role','status');parent.append(note)}
        note.textContent={ar:'تعذّر تحميل اللغة. أعد الاختيار للمحاولة.',en:'Language could not be loaded. Select it to retry.',uk:'Не вдалося завантажити мову. Оберіть її ще раз.'}[locale];
      }
      return;
    }
    if(turn!==selection)return;
    phrases=data?.entries||new Map();matcher=data?.matcher;
    locale=code;
    if(save)appStore.setItem(key,locale);
    document.documentElement.lang=code;
    document.documentElement.dir=code==='ar'?'rtl':'ltr';
    renderTree(document.head);renderTree(document.body);
    for(const note of document.querySelectorAll('.language-picker [role="status"]'))note.remove();
    selectPickers(code);
    window.dispatchEvent(new Event('city-language-change'));
  }
  function start(){
    addPicker(document.querySelector('header'));
    document.querySelectorAll('dialog').forEach(addPicker);
    setLanguage(preferred,false);
    const observer=new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='attributes'){renderAttributes(record.target);continue}
        if(record.type==='characterData'){renderText(record.target);continue}
        for(const node of record.addedNodes){
          if(node instanceof HTMLDialogElement)addPicker(node);
          if(node.isConnected)renderTree(node);
        }
      }
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributeNames});
  }
  return {start,sourceText,translated};
})();
document.addEventListener('DOMContentLoaded',cityLanguage.start,{once:true});
