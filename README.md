# WESKER STORE
1. تعديل الألعاب: js/data.js (كل حساب mode واحد: rent أو buy) ثم `node tools/build.js` لتوليد games/*.html
2. رقم واتساب: js/config.js
3. تسجيل Google: أنشئ OAuth Client ID (Web) في Google Cloud Console، أضف رابط موقعك في Authorized JavaScript origins، وضعه في GOOGLE_CLIENT_ID
4. حسابات وتعليقات مشتركة لكل الزوار: شغّل backend/server.js (انظر أعلاه) وضع رابطه في API_URL
بدون الخطوتين 3 و4 يعمل الموقع بوضع محلي تجريبي على الجهاز.
