import {localize,languageControl} from './language.js';
import {masthead,watchTheme} from './header.js';
import {destinations as menuItems} from './menu.js';
import {icon} from './icons.js';
import {validTicket,lessons} from './model.js';
import layout from './style.css';

function setup(){
 const doc=document.documentElement;
 if(window.parent!==window&&new URLSearchParams(location.search).get('view')==='sector')return;
 if(document.querySelector('city-mast'))return;
 const standalone=document.getElementById('savedLesson');
 if(standalone&&standalone.textContent.trim()!=='null')return;
 watchTheme();
 const local=location.protocol==='file:',home=local?'start.html':'district.html';
 const host=document.createElement('city-mast');
 const root=host.attachShadow({mode:'open'});
 const css=document.createElement('style');
 css.textContent=layout.slice(layout.indexOf(':root')).replace(':root',':host').replace('html{color:',':host{color:')+
 ':host{display:block;background:none;line-height:1.85}header{display:block}nav{flex-wrap:nowrap}a.tab{white-space:nowrap}.menuLink{justify-content:flex-start}'+
 ':host([data-lang=uk]) .brand{font-size:1rem}:host([data-lang=uk]) .count{display:none}@media(min-width:881px){:host([data-lang=uk]) .nav nav{gap:.75rem}}@media(max-width:1240px){:host([data-lang=uk]) .count{display:none}}'+
 '@media(max-width:560px){:host([data-lang=uk]) .brand{font-size:.78rem}:host(:not([data-lang=ar])) .tools{gap:6px}:host(:not([data-lang=ar])) .tab{font-size:.75rem;gap:4px}}'+
 '@media(max-width:560px){:host(:not([data-lang=ar])) .tab svg{display:none}:host([data-lang=uk]) .brand{font-size:0}:host([data-lang=uk]) .brand svg{width:36px}:host([data-lang=uk]) .brand svg{width:28px}}';
 const head=document.createElement('header'),menu=document.createElement('dialog');
 root.append(css,head,menu);
 document.body.prepend(host);
 // Keep the original controls and their handlers, including language persistence.
 if(['school','sectors','lab'].includes(doc.dataset.surface)){
  const header=document.querySelector('body>header');
  if(header){
   header.slot='settings';header.classList.add('preferences');
   host.append(header);
  }
 }
 for(const a of document.querySelectorAll('#directory a')){
  const k=new URL(a.href).searchParams.get('sector');
  if(!Object.hasOwn(lessons,k))continue;
  const badge=document.createElement('span');badge.className='sector-token';
  badge.style.setProperty('--token',lessons[k].color);badge.innerHTML=icon(k,21);
  a.prepend(badge);
 }
 function count(){
  try{return new Set(JSON.parse(localStorage.getItem('district.1.mine')||'[]').filter(validTicket).map(t=>t.key)).size}catch{return 0}
 }
 const language=host.querySelector('.language-picker select,#language,#lang');
 if(language){
  const picker=language.closest('.language-picker')||language;
  picker.slot='language';host.append(picker);
  if(doc.dataset.surface!=='school')host.querySelector('.preferences').hidden=true;
  if(doc.dataset.surface==='sectors'&&doc.lang!=='ar'){
   const section=document.querySelector('#institutions');
   section.lang=doc.lang;section.dir='ltr';localize(null,null,section);
  }
 }else{
  const picker=languageControl();picker.slot='language';host.append(picker);
  localize(picker,()=>window.dispatchEvent(new Event('city-language-change')));
 }
 const destinations={landing:local?home:'/',home:home+'#missions',journal:home+'#journal',teacher:home+'#teacher',join:home+'#join',tools:''};
 const button=(id,html,cls,attrs='')=>id==='tools'?'<button class="round" aria-haspopup="dialog" '+attrs+'>'+html+'</button>':'<a class="'+cls+'" '+attrs+' href="'+destinations[id]+'">'+html+'</a>';
 function draw(){
  const lang=doc.lang.split('-')[0],i=lang==='uk'?2:lang==='en'?1:0;
  host.dataset.lang=lang;host.toggleAttribute('data-night',doc.dataset.theme==='dark');
  const teacher=['#student','#teacher','#class'].includes(location.hash)||['class','demo'].includes(new URLSearchParams(location.search).get('view'));
  head.innerHTML=masthead({button,lang,view:teacher?'teacher':'',number:count(),offline:local,slotted:true});
  const parameters=new URLSearchParams(location.search);
  const key=parameters.get('case')||parameters.get('sector');
  const title=['أدوات المشروع','Project tools','Розділи'][i];
  menu.setAttribute('aria-label',title);
  menu.innerHTML='<div class="dialogbody"><button class="round close" aria-label="'+['إغلاق','Close','Закрити'][i]+'">'+icon('close')+'</button><h2>'+title+'</h2>' +menuItems({offline:local,lang,key})+'<slot name="settings"></slot></div>';
  for(const link of menu.querySelectorAll('.menuLink')){
   const target=new URL(link.href);
   if(target.pathname===location.pathname&&(doc.dataset.surface!=='review'||!teacher))link.setAttribute('aria-current','page');
  }
  const trigger=head.querySelector('.round');
  trigger.setAttribute('aria-expanded',String(menu.open));
  trigger.onclick=()=>{menu.showModal();trigger.setAttribute('aria-expanded','true')};
  menu.onclose=()=>trigger.setAttribute('aria-expanded','false');
  menu.onclick=e=>{if(e.target===menu||e.target.closest('a,button'))menu.close()};
 }
 draw();
 // The city tab shares its hash with a data section below the map.
 if(doc.dataset.surface==='school'&&location.hash==='#city'&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){
  window.addEventListener('load',()=>requestAnimationFrame(()=>{
   if(location.hash==='#city')window.scrollTo({top:0,behavior:'instant'});
  }),{once:true});
 }
 new MutationObserver(draw).observe(doc,{attributes:true,attributeFilter:['lang','data-theme']});
 window.addEventListener('hashchange',draw);
 window.addEventListener('pageshow',draw);
 window.addEventListener('storage',e=>{if(e.key==='district.1.mine')draw()});
}
if(document.readyState==='loading'||document.documentElement.dataset.surface==='school'&&document.readyState==='interactive')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
