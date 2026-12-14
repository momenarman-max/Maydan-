// Original classroom illustrations. Shared outlines keep the six subjects visually related.
const storyArt=(()=>{
 const ink='#25283d',green='#9ae646',blue='#80d9ff',pink='#ffb2c9',gold='#ffcf52',violet='#bba3ff';
 const path=(d,fill='none')=>'<path d="'+d+'" fill="'+fill+'"/>';
 const rect=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
 const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
 const face=(x,y)=>'<g transform="translate('+x+' '+y+')">'+circle(-13,0,4,ink)+circle(13,0,4,ink)+path('M-6 11 Q0 18 7 10')+'</g>';
 const sparkle=(x,y)=>'<g transform="translate('+x+' '+y+')">'+path('M0 -10 Q1 -2 9 0 Q1 2 0 11 Q-2 2 -9 0 Q-2 -2 0 -10',gold)+'</g>';
 const book=path('M-71 -10 Q-36 -23 0 -2 Q31 -22 67 -12 L59 51 Q28 45 0 63 Q-36 45 -66 51Z',blue)+path('M0 -2 V60')+path('M-53 4 Q-29 2 -15 13 M14 13 Q33 3 47 4');
 const artLayer=(classes,art)=>'<svg class="'+classes+'" viewBox="0 0 340 270" focusable="false"><g stroke="'+ink+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">'+art+'</g></svg>';
 const readerLayer=(name,art)=>artLayer('reader-layer reader-'+name,art);
 function reader(){
   const outline='M115 141 Q111 113 131 96 Q121 72 144 80 L154 88 Q166 61 181 83 L185 89 Q212 73 210 99 Q240 122 225 167 Q238 192 214 211 Q192 233 157 224 Q118 222 112 194 Q103 167 115 141Z';
   const feet=path('M141 219 L130 237 Q112 235 109 244 L140 244 155 222',ink)+path('M192 218 L203 236 Q222 233 225 244 L194 244 180 222',ink);
   const cover='<g transform="translate(174 167) rotate(-7) scale(.78)">'+book+'</g>';
   const body=path(outline,'url(#reader-green)')+path('M140 89 Q141 64 117 57 Q112 80 140 89Z','#55c540');
   const shading='<defs><linearGradient id="reader-green" x1="0%" y1="20%" x2="100%" y2="85%"><stop stop-color="#a9ed61"/><stop offset=".6" stop-color="'+green+'"/><stop offset="1" stop-color="#79c632"/></linearGradient></defs>';
   const ground='<ellipse cx="169" cy="249" rx="62" ry="4" fill="'+ink+'" opacity=".23" stroke="none"/>';
   return '<span class="story-art reader-scene" aria-hidden="true">'+readerLayer('ground',ground)+
     '<span class="reader-turn">'+readerLayer('stars',sparkle(77,90)+sparkle(263,174))+
     readerLayer('back',path('M120 184 Q94 166 98 149 L109 142 Q115 151 130 153',gold)+feet+path(outline,'#77bf39'))+
     readerLayer('body',shading+body)+readerLayer('face',face(170,130))+
     readerLayer('book',cover+circle(119,173,10,gold)+circle(226,164,10,gold))+'</span></span>';
 }
 // Separate the silhouette from raised details so each illustration has depth.
 const sculptures={
   school:{
     body:rect(84,115,170,98,10,'#ffe19d')+path('M75 117 L168 58 265 117Z',pink)+path('M168 60 V33 L202 42 169 50',green),
     detail:rect(152,164,30,49,9,violet)+rect(100,135,30,25,5,blue)+rect(209,135,30,25,5,blue)+circle(169,122,15,'white')+path('M169 112 V122 L178 125')
   },
   bus:{
     body:rect(79,106,147,78,16,'#78ceb4')+path('M243 108 V193 M233 194 H253')+circle(243,89,24,'#fff5ce'),
     detail:rect(89,119,44,30,5,'#e6f7ff')+rect(142,119,36,30,5,'#e6f7ff')+rect(187,119,27,53,5,'#e6f7ff')+
       path('M90 160 H174')+circle(111,184,13,ink)+circle(196,184,13,ink)+circle(111,184,5,'white')+circle(196,184,5,'white')+path('M243 75 V89 L253 95')
   },
   energy:{
     body:path('M165 43 L101 148 H145 L130 218 225 103 H173 L190 43Z',gold),
     detail:path('M153 79 L123 132 H149','none')
   },
   water:{
     body:path('M166 45 Q83 132 107 177 Q129 219 172 215 Q225 209 229 157 Q230 129 166 45Z',blue),
     detail:face(166,150)
   },
   waste:{
     body:rect(116,85,103,127,16,green),
     detail:rect(104,74,128,18,8,'#5ec66a')+path('M146 68 Q163 42 188 68')+face(167,136)
   },
   health:{
     body:rect(95,97,147,107,17,pink)+path('M132 94 V78 Q132 65 146 65 H186 Q199 65 199 79 V96'),
     detail:path('M153 116 H177 V133 H195 V155 H177 V172 H153 V155 H136 V133 H153Z','white')
   },
   crisis:{
     body:rect(101,115,13,92,5,'#8ea8b5')+rect(218,115,13,92,5,'#8ea8b5')+
       rect(87,202,40,9,4,ink)+rect(204,202,40,9,4,ink)+rect(79,118,174,41,7,'#fff6df')+
       circle(207,78,36,'#86d8dc')+circle(207,78,29,'#fffdf6'),
     detail:path('M90 152 L109 125 H128 L109 152Z M141 152 L160 125 H179 L160 152Z M192 152 L211 125 H230 L211 152Z','#ed9447')+
       path('M207 58 V78 L222 85')+circle(207,78,3,ink)
   },
   shelter:{
     body:path('M169 140 V198 Q168 231 143 207')+path('M75 143 Q90 72 169 74 Q237 72 260 143 Q235 126 214 145 Q193 125 169 145 Q142 126 120 145 Q99 126 75 143Z',violet),
     detail:path('M121 140 Q132 91 168 76 Q198 86 214 140')
   },
   insulation:{
     body:path('M98 93 H224 L213 181 Q211 197 193 197 H132 Q114 197 112 182Z','#f6b58a')+
       path('M225 104 Q263 94 251 128 Q246 145 220 147')+path('M120 79 Q111 69 123 58 M154 79 Q145 65 157 51'),
     detail:path('M107 119 H219 L214 165 H112Z',violet)+path('M124 141 L139 130 L153 149 L170 131 L186 148 L203 136')
   },
   bulletin:{
     body:rect(94,67,148,140,9,'#fff4d4')+path('M104 200 H220 Q233 200 233 187 V100 H248 V193 Q248 207 235 207 H109Z','#e4c680'),
     detail:rect(112,86,98,16,4,'#80d9ff')+rect(112,117,34,34,5,green)+path('M157 119 H210 M157 132 H204 M157 145 H208 M113 166 H211 M113 180 H188')
   }
 };
 function sculpture(id){
   const {body,detail}=sculptures[id]||sculptures.school;
   const layer=(name,art)=>artLayer('sculpture-layer sculpture-'+name,art);
   const shadow='<ellipse cx="169" cy="237" rx="57" ry="5" fill="'+ink+'" stroke="none" opacity=".18"/>';
   return '<span class="story-art sculpture" aria-hidden="true">'+layer('shadow',shadow)+
     '<span class="sculpture-turn">'+layer('stars',sparkle(65,93)+sparkle(273,171))+
     layer('rim',body)+layer('face',body)+layer('detail',detail)+'</span></span>';
 }
 return id=>id==='home'?reader():sculpture(id);
})();

(()=>{
 for(const article of document.querySelectorAll('#lesson-list article'))article.insertAdjacentHTML('afterbegin',storyArt(subjectLessons[article.dataset.lesson]?.art||article.dataset.lesson));
 const unfinished=catalogue.find(e=>e.id==='shelter'?state.draft&&!independentShelter():state.lessons[e.id]?.first&&!state.lessons[e.id]?.transfer);
 if(unfinished){const btn=make(document.querySelector('#student-actions'),'button','تابع نشاطًا بدأت به');btn.onclick=()=>document.querySelector('[data-lesson="'+unfinished.id+'"] button').click()}
})();
