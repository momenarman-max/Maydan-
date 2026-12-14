// Each drawing belongs to one data target; its button supplies the accessible label.
function sceneArt(subject,index){
  const path=(d,c='none')=>'<path d="'+d+'" fill="'+c+'"/>';
  const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
  const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const left=index===0,leaf='#9ae646',gold='#ffcf52',pink='#ffb2c9',blue='#80d9ff',plum='#bba3ff',white='#fff';
  let art;
  switch(subject){
    case 'energy':
      art=left?box(26,34,112,65,gold)+path('M19 37 L82 11 145 37Z',plum)+box(44,48,22,48,blue)+box(72,49,18,47,leaf)+path('M97 49 L115 45 125 91 107 95Z',pink):box(22,24,120,75,gold)+path('M26 28 H76 Q71 58 51 62 L58 92 H28Z',pink)+path('M138 28 H89 Q92 56 113 62 L106 92 H138Z',pink)+path('M62 92 H105');
      break;
    case 'water':
      art=left?box(77,53,10,42,gold)+path('M32 69 Q44 21 81 19 Q121 17 134 66 Q108 82 82 68 Q58 84 32 69Z',leaf):path('M66 98 Q75 65 77 47 M72 78 Q43 80 44 57 Q63 57 72 78 M75 65 Q93 44 107 53 Q100 69 75 68',leaf)+dot(80,35,18,pink)+dot(63,41,14,pink)+dot(91,47,15,pink)+dot(76,46,10,gold);
      break;
    case 'waste':
      art=left?path('M32 41 L91 21 130 61 66 88Z',plum)+path('M27 49 L90 30 131 70 65 96Z',white)+path('M50 54 L86 43 M60 64 L97 53'):box(66,15,28,18,blue)+path('M69 33 H92 Q92 45 103 53 V89 Q103 97 95 97 H65 Q58 97 58 89 V53 Q69 43 69 33Z',blue)+box(60,57,41,23,leaf);
      break;
    case 'shelter':
      art=box(31,36,8,58,gold)+box(124,36,8,58,gold)+path('M22 37 Q35 10 82 11 Q124 13 141 37Z',left?plum:blue)+box(50,71,63,9,pink)+path('M57 82 V94 M108 82 V94');
      break;
    case 'health':
      art=box(32,35,99,63,left?blue:plum)+path('M24 36 L82 12 140 36Z',pink)+box(65,66,28,32,white)+path('M77 42 H85 V49 H93 V57 H85 V64 H77 V57 H69 V49 H77Z',white);
      break;
    default:
      art=box(26,48,112,25,left?gold:blue)+path('M42 48 L60 70 M74 48 L92 70 M106 48 L124 70')+path('M40 73 V96 M124 73 V96')+dot(43,35,8,pink)+dot(122,35,8,pink);
  }
  return '<svg viewBox="0 0 164 112" aria-hidden="true" focusable="false" class="scene-art"><g stroke="#282841" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+art+path('M22 101 H142')+'</g></svg>';
}
