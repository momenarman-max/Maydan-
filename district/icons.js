const drawings={
 arrow:'M20 12H4m7-7-7 7 7 7',back:'M4 12h16m-7-7 7 7-7 7',
 home:'M3 10 12 3l9 7v10H3ZM9 20v-7h6v7',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
 teacher:'M3 3h18v13H3zM8 21l4-5 4 5M7 11l4-4 3 3 3-3',
 menu:'M4 6h16M4 12h16M4 18h16',
 close:'M6 6l12 12M6 18 18 6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 check:'M4 12l5 5L20 6',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 print:'M6 9V3h12v6M6 17H3V9h18v8h-3m-12-3h12v7H6zM17 11h1',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 cloud:'M7 19a5 5 0 1 1 0-10 6 6 0 0 1 12 2 4 4 0 0 1-1 8Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 sound:'M3 9h4l6-5v16l-6-5H3ZM16 9q3 3 0 6m3-9q6 6 0 12',
 reset:'M3 10a9 9 0 1 1 1 7M3 4v6h6',
 folder:'M2 5h7l3 3h10v12H2Z',
 energy:'M14 2 4 14h7l-1 8 10-13h-7z',
 water:'M12 2Q5 10 5 14a7 7 0 0 0 14 0q0-4-7-12ZM9 14q0 2 2 3',
 transportation:'M5 18h14q2 0 2-3V7q0-4-9-4T3 7v8q0 3 2 3ZM3 11h18M4 6h16M7 14v1m10-1v1M6 18v3m12-3v3',
 agriculture:'M12 22v-6Q0 16 2 5q10 0 10 11Zm0-4q0-14 10-15 1 11-9 11M7 10l5 6m0-3 5-4',
 waste:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 healthcare:'M12 21 4 13C-2 6 6 0 12 6c6-6 14 0 8 7ZM2 12h6l2-3 3 6 2-3h7',
 emergency:'M4 20h16M6 17v-5a6 6 0 0 1 12 0v5ZM12 1v2M4 4l1 1m14 0 1-1M2 10h1m18 0h1m-9 0q-3 0-3 3',
 market:'M3 10h18l-2 10H5ZM6 10l4-7m4 0 4 7M10 13v4m4-4v4',
 trophy:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v6m-5 0h10'
};
export function icon(name,size=22){
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+drawings[name]+'"/></svg>';
}
export const logo='<svg viewBox="0 0 50 50" width="46" height="46" aria-hidden="true"><rect width="50" height="50" rx="14" fill="#075b50"/><circle cx="25" cy="11.5" r="4.2" fill="#ffbf38"/><path fill="#fffef5" d="M7 13q10 1 18 10 8-9 18-10v21q-9 0-18 8-9-8-18-8z"/><path d="M13 29v-8q6 3 12 11 6-8 12-11v8" stroke="#075b50" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
