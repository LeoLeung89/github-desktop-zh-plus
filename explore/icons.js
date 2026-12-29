const glyphs={
 sidebar:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9 4v16M5.8 8h.4m-.4 4h.4',
 games:'M7 6h10q3 0 4 6l1 5q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-5q1-6 4-6Z M6 11h4M8 9v4M15 12h.2M18 10h.2',
 home:'M4.5 5h5l2.5 2.5h7.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18',
 explore:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5z',
 trend:'M2 17l7-7 5 5 8-10M15 5h7v7',
 stars:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z',
 downloads:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
 clones:'M8 8h13v13H8zM16 5V3H3v13h2',
 updates:'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4zM10 20q2 2 4 0M12 2v2',
 system:'M3 11a9 9 0 0 1 15-6l3 3M21 3v5h-5M21 13a9 9 0 0 1-15 6l-3-3m0 5v-5h5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .2-1 2M12 17v.1',
 esp:'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 mac:'M4 4h16v12H4zM2 19h20M10 16v3m4-3v3',
 ai:'M12 3Q11 11 3 12q8 1 9 9 1-8 9-9-8-1-9-9M19 2v5M16.5 4.5h5',
 audio:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 screen:'M3 4h18v13H3zM12 17v3M8 21h8M7 8h3v5H7zM13 8h4m-4 4h2',
 house:'M2 11l10-9 10 9M5 10v11h5v-7h4v7h5V10',
 all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 image:'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 7M10 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 arrow:'M6 18 18 6M7 6h11v11',
 back:'M21 12H4m7-7-7 7 7 7',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6 6 18',
 bookmark:'M5 3h14v18l-7-4-7 4z',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20M12 2q-9 10 0 20 9-10 0-20'
}
function glyph(k){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','glyph');path.setAttribute('d',glyphs[k]||glyphs.all);svg.append(path);return svg
}
