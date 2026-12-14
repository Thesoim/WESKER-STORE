// قالب صفحة المنشور (نسخة من tools/shell.js في مشروع الموقع)
const SHELL=(id,title)=>`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0A0A0A">
<title>${String(title).replace(/[&<>"]/g,'')} | WESKER STORE</title>
<link rel="icon" href="../favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="../icon-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="../icon-192.png">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="manifest" href="../manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Roboto+Condensed:wght@400;700&family=Cairo:wght@500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/style.css?v=13">
</head>
<body>
<header id="top"></header>
<div id="drawer" class="drawer" hidden></div>
<main id="app"></main>
<div id="sheet" class="sheet" hidden></div>
<script>window.BASE='../';window.POST_ID=${JSON.stringify(String(id))};</script>
<script src="../js/config.js?v=13"></script>
<script src="../js/i18n.js?v=13"></script>
<script src="../js/icons.js?v=13"></script>
<script src="../js/shared.js?v=13"></script>
<script src="../js/auth.js?v=13"></script>
<script src="../js/notifications.js?v=13"></script>
<script src="../js/reviews.js?v=13"></script>
<script src="../js/game.js?v=13"></script>
</body>
</html>
`;
