// أيقونات SVG بنمط ثنائي الطبقة: خط 1.7 + تعبئة خفيفة
const P=(d,a='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a?`<g fill="currentColor" stroke="none" opacity=".18">${a}</g>`:''}${d}</svg>`;
const IC={
home:P('<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5.5h4V20"/>','<path d="M5.5 10 12 4.5 18.5 10v10h-13z"/>'),
heart:P('<path d="M12 20.5s-8.5-5-8.5-11A4.8 4.8 0 0112 6.6a4.8 4.8 0 018.5 2.9c0 6-8.5 11-8.5 11z"/>','<path d="M12 20.5s-8.5-5-8.5-11A4.8 4.8 0 0112 6.6a4.8 4.8 0 018.5 2.9c0 6-8.5 11-8.5 11z"/>'),
gear:P('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13a7.6 7.6 0 000-2l2-1.5-2-3.4-2.3.9a7.6 7.6 0 00-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 00-1.7 1l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 000 2l-2 1.5 2 3.4 2.3-.9c.5.4 1.1.7 1.7 1l.4 2.5h4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.3.9 2-3.4z"/>','<circle cx="12" cy="12" r="3.2"/>'),
sup:P('<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/><path d="M19 20c0 1.4-2 2-5 2"/>','<rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/>'),
filter:P('<path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h3M11 12h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/><circle cx="9" cy="12" r="0"/>','<circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
user:P('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.6 3.7-5.5 7.5-5.5s6.9 1.9 7.5 5.5"/>','<circle cx="12" cy="8" r="4"/>'),
help:P('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 114.2 1.8c-.8.7-1.8 1.2-1.8 2.4M12 16.8h.01"/>','<circle cx="12" cy="12" r="9"/>'),
cart:P('<path d="M3 4h2.6l2.4 11h10.4L21 7.5H6.6"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>','<path d="M6.6 7.5H21l-2.6 7.5H8z"/>'),
search:P('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>','<circle cx="11" cy="11" r="6.5"/>'),
x:P('<path d="M6 6l12 12M18 6 6 18"/>'),
wa:P('<path d="M3.5 20.5 5 16A8.5 8.5 0 118 19z"/><path d="M9.2 8.8c-.3.8 0 1.9 1.1 3.2 1.2 1.4 2.4 2 3.2 1.9l1.2-.9-1.7-1.2-.8.5c-.6-.3-1.2-.9-1.5-1.5l.5-.8-1.2-1.7z"/>','<path d="M3.5 20.5 5 16A8.5 8.5 0 118 19z"/>'),
menu:P('<path d="M4 7h16M4 12h11M4 17h16"/>'),
out:P('<path d="M10 4H5.5v16H10M15 8l4 4-4 4M19 12H9.5"/>'),
gift:P('<rect x="3.5" y="8.5" width="17" height="4.5" rx="1.2"/><path d="M5 13v7h14v-7M12 8.5V20M12 8.5C9.5 8.5 8 7.4 8 6s1.4-2.2 2.6-1.5c.9.5 1.4 2.4 1.4 4zM12 8.5c2.5 0 4-1.1 4-2.5s-1.4-2.2-2.6-1.5c-.9.5-1.4 2.4-1.4 4z"/>','<rect x="3.5" y="8.5" width="17" height="4.5" rx="1.2"/><path d="M5 13h14v7H5z"/>'),
trash:P('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>'),
send:P('<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>','<path d="M21 3l-6.5 18-4-7.5z"/>'),
chat:P('<path d="M4 5.5h16v11H12l-4.5 3.5v-3.5H4z"/>','<path d="M4 5.5h16v11H12l-4.5 3.5v-3.5H4z"/>'),
star:P('<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>','<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>'),
clock:P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>','<circle cx="12" cy="12" r="9"/>'),
pad:P('<path d="M7.5 7h9a4.5 4.5 0 014.4 3.6l.9 4.9a2.6 2.6 0 01-4.6 2L14.9 15H9.1l-2.3 2.5a2.6 2.6 0 01-4.6-2l.9-4.9A4.5 4.5 0 017.5 7z"/><path d="M8 10v3.2M6.4 11.6h3.2"/><circle cx="15.4" cy="10.6" r=".6"/><circle cx="17.3" cy="12.4" r=".6"/>','<path d="M7.5 7h9a4.5 4.5 0 014.4 3.6l.9 4.9a2.6 2.6 0 01-4.6 2L14.9 15H9.1l-2.3 2.5a2.6 2.6 0 01-4.6-2l.9-4.9A4.5 4.5 0 017.5 7z"/>'),
check:P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
copy:P('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5"/>'),
tag:P('<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.2"/>','<path d="M3.5 12.5V4.5h8l9 9-8 8z"/>')};
IC.lock=P('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>','<rect x="5" y="10.5" width="14" height="10" rx="2"/>');
IC.mail=P('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>','<rect x="3.5" y="5.5" width="17" height="13" rx="2"/>');
IC.chev=P('<path d="m9 6 6 6-6 6"/>');
IC.bell=P('<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 20.5a2 2 0 004 0"/>','<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z"/>');
IC.pin=P('<path d="M9 3.5h6l-1 6 3 3.5H7l3-3.5zM12 13v7.5"/>','<path d="M9 3.5h6l-1 6 3 3.5H7l3-3.5z"/>');
IC.orders=P('<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8zM9 8h6M9 12h6"/>','<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/>');
IC.pause=P('<path d="M9 5v14M15 5v14"/>');
IC.play=P('<path d="M8 5.5v13l10-6.5z"/>','<path d="M8 5.5v13l10-6.5z"/>');
IC.steps=P('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>');
