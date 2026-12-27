import english from './english.json' with {type:'json'};
import ukrainian from './ukrainian.json' with {type:'json'};
import {applyLanguage,preferredLanguage} from './language-control.js';
export {languageControl} from './language-control.js';

const dictionaries={en:english,uk:ukrainian};
const script=/[\u0621-\u065f]/;

// Only presentation strings are replaced. Keep data, entered text and form values intact.
export function localize(select,onUpdate,scope=document.body){
 const originals=new WeakMap(),attributes=new WeakMap();
 const labels=['title','aria-label','placeholder','alt','label'];
 const ignore='script,style,code,pre,textarea,[contenteditable=true],[translate=no],city-mast,.siteLanguage,.langControl';
 const escape=s=>s.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
 const matchers=new Map();
 function matcher(code){
  if(!matchers.has(code)){
   const patterns=Object.keys(dictionaries[code]).sort((a,b)=>b.length-a.length).map(escape);
   matchers.set(code,new RegExp('(?<![\\u0621-\\u065f])(?:'+patterns.join('|')+')(?![\\u0621-\\u065f])','gu'));
  }
  return matchers.get(code);
 }
 let lang='ar';
 function translate(source){
  if(lang==='ar')return source;
  const dictionary=dictionaries[lang];
  return source.replace(matcher(lang),x=>dictionary[x])
   .replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x))
   .replace(/٫/g,'.').replace(/٬/g,',').replace(/،/g,',').replace(/٪/g,'%').replace(/؟/g,'?').replace(/؛/g,';');
 }
 function update(node){
  if(node.nodeType===3){
   if(!node.parentElement||node.parentElement.closest(ignore))return;
   const previous=originals.get(node);
   const raw=previous?.value===node.data?previous.raw:node.data;
   if(!previous&&!script.test(raw)&&!/[٠-٩٪]/.test(raw))return;
   const value=translate(raw);
   originals.set(node,{raw,value});
   if(value!==node.data)node.data=value;
   return;
  }
  if(node.nodeType!==1||node.closest(ignore))return;
  if(node.tagName==='OPTION'&&!node.hasAttribute('value'))node.value=node.textContent;
  for(const k of labels){
   if(!node.hasAttribute(k))continue;
   const prev=attributes.get(node)||{},now=node.getAttribute(k);
   const raw=prev[k]?.value===now?prev[k].raw:now;
   const value=translate(raw);
   prev[k]={raw,value};attributes.set(node,prev);
   if(value!==now)node.setAttribute(k,value);
  }
  for(const child of node.childNodes)update(child);
 }
 function set(code,save){
  lang=Object.hasOwn(dictionaries,code)?code:'ar';
  if(select)applyLanguage(select,lang,save);
  onUpdate?.(lang);
  update(scope);
  if(select)update(document.querySelector('title'));
 }
 if(select)select.onchange=()=>set(select.value,true);
 set(select?preferredLanguage():document.documentElement.lang,false);
 const observer=new MutationObserver(events=>{
  for(const event of events){
   if(event.type==='childList'){
    for(const node of event.addedNodes)if(node.isConnected)update(node);
   }else update(event.target);
  }
 });
 const options={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:labels};
 observer.observe(scope,options);
 if(select)observer.observe(document.querySelector('title'),options);
}
