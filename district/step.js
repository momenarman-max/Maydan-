// Steps change synchronously. Motion never delays the next click, focus or saving.
export function enterStep(node,direction=1){
 if(!node?.animate||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||
   new URLSearchParams(location.search).get('nm-speed')==='0')return;
 const sign=document.documentElement.dir==='rtl'?-1:1;
 for(const animation of node.getAnimations())if(animation.id==='step')animation.cancel();
 node.animate([{opacity:.55,translate:(sign*direction*12)+'px 0'},{opacity:1,translate:'0 0'}],
  {id:'step',duration:210,easing:'cubic-bezier(.2,.75,.2,1)'});
}
