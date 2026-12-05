// يولّد games/<id>.html لكل لعبة في js/data.js:  node tools/build.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(root,'js/data.js'),'utf8');
const GAMES=new Function(src+';return GAMES')();
fs.mkdirSync(path.join(root,'games'),{recursive:true});
for(const f of fs.readdirSync(path.join(root,'games')))if(f.endsWith('.html'))fs.unlinkSync(path.join(root,'games',f));
const DIAG=`<script>
(function(){var miss=[];addEventListener('error',function(e){var t=e.target;if(t&&(t.src||t.href)&&t!==window){if(/fonts\.g/.test(t.src||t.href))return;miss.push((t.src||t.href).split('/').slice(-2).join('/'));show('ملف ناقص أو لم يُرفع: '+miss.join(' ، ')+' — ارفع المجلد كاملاً ثم حدّث الصفحة')}else if(e.message&&!/^Script error/.test(e.message)){show('خطأ: '+e.message)}},true);
function show(m){var d=document.getElementById('diag');if(!d){d=document.createElement('div');d.id='diag';d.onclick=function(){d.remove()};d.style.cssText='position:fixed;bottom:0;inset-inline:0;z-index:99;background:#8B0000;color:#fff;padding:10px 12px;font:13px sans-serif;direction:rtl';(document.body||document.documentElement).appendChild(d)}d.textContent=m}})();
</script>
`;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
for(const g of GAMES){
fs.writeFileSync(path.join(root,'games',g.id+'.html'),`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0A0A0A">
<title>${esc(g.title)} | WESKER STORE</title>
<meta name="description" content="${esc(g.story.ar)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Roboto+Condensed:wght@400;700&family=Cairo:wght@500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/style.css?v=5">
${DIAG}</head>
<body>
<header id="top"></header>
<div id="drawer" class="drawer" hidden></div>
<main id="app"></main>
<div id="sheet" class="sheet" hidden></div>
<script>window.BASE='../';window.GAME=${JSON.stringify(g).replace(/</g,'\\u003c')};</script>
<script src="../js/config.js?v=5"></script>
<script src="../js/i18n.js"></script>
<script src="../js/icons.js?v=5"></script>
<script src="../js/shared.js?v=5"></script>
<script src="../js/auth.js?v=5"></script>
<script src="../js/rewards.js?v=5"></script>
<script src="../js/game.js?v=5"></script>
</body>
</html>
`)}
console.log('built',GAMES.length,'pages');
