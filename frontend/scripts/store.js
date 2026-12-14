// The session store and in-memory store keep a blocked browser usable for this visit.
function availableStore(name){
  try{const storage=window[name],probe='citylab-probe-'+crypto.randomUUID();storage.setItem(probe,'1');storage.removeItem(probe);return storage}catch{return null}
}
function safeStore(native){
  const backup=new Map();
  return {persistent:!!native,
    getItem(key){try{if(native&&!backup.has(key))return native.getItem(key)}catch{}return backup.get(key)??null},
    setItem(key,value){value=String(value);try{if(native){native.setItem(key,value);backup.delete(key);return}}catch{}backup.set(key,value)},
    removeItem(key){try{native?.removeItem(key)}catch{}backup.delete(key)},
    keys(){let keys=[];try{if(native)keys=Object.keys(native)}catch{}return [...new Set([...keys,...backup.keys()])]}
  };
}
const sessionNative=availableStore('sessionStorage'),localNative=availableStore('localStorage');
const appStore=safeStore(localNative||sessionNative),tabStore=safeStore(sessionNative);
function readStore(key,fallback){
  try{
    const raw=appStore.getItem(key);if(raw===null)return fallback;
    const value=JSON.parse(raw);
    if(!value||typeof value!=='object'||Array.isArray(value)!==Array.isArray(fallback))return fallback;
    if((key==='citylab-learner'||key.startsWith('field-guest-'))&&(typeof value.name!=='string'||!/^[a-f0-9-]{36}$/i.test(value.token||'')))return fallback;
    return value;
  }catch{return fallback}
}
function recoveryCode(token){return btoa(String.fromCharCode(...token.replaceAll('-','').match(/../g).map(pair=>parseInt(pair,16)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
function recoveryToken(code){
  if(!/^[\w-]{22}$/.test(code))return null;
  try{const h=Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'=='),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
    const token=[h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');
    return recoveryCode(token)===code?token:null}catch{return null}
}

const darkPreference=matchMedia('(prefers-color-scheme:dark)');
function applyTheme(){const value=appStore.getItem('citylab-theme')||'light';document.documentElement.dataset.theme=value==='auto'?(darkPreference.matches?'dark':'light'):value}
applyTheme();darkPreference.addEventListener('change',applyTheme);
document.addEventListener('DOMContentLoaded',()=>{
  const host=document.querySelector('header');if(!host)return;
  const select=document.createElement('select');select.className='theme-choice';select.setAttribute('aria-label','مظهر الموقع');
  for(const [value,title] of [['auto','مظهر الجهاز'],['light','مظهر فاتح'],['dark','مظهر داكن']])select.add(new Option(title,value));
  select.value=appStore.getItem('citylab-theme')||'light';select.onchange=()=>{appStore.setItem('citylab-theme',select.value);applyTheme()};
  host.append(select);
});
