# WESKER STORE — الخادم (API)

يشغّل: **الحسابات** (اسم + يوزر + كلمة سر)، **التقييمات والتعليقات** (القراءة للجميع والكتابة للأعضاء)، **المفضلة المرتبطة بالحساب**، **المشاهدات**، و**إشعارات الحسابات الجديدة** (Web Push).
لا يحتاج بريداً ولا SMTP. الاعتماد الوحيد: `web-push`، ويُضاف `firebase-admin` تلقائياً للحفظ الدائم.

## 1) التشغيل (Render مثلاً)
1. ارفع مجلد `backend` كخدمة **Web Service** (Node 18+): `Build: npm install` و `Start: npm start`.
2. أضف المتغيرات (Environment):

| المتغير | الوصف |
|---|---|
| `SECRET` | **إلزامي.** نص عشوائي طويل (32 حرفاً فأكثر) لتوقيع جلسات الأعضاء |
| `ORIGIN` | نطاق موقعك، مثال `https://weskerstore.com` (يمكن أكثر من نطاق بفاصلة). الافتراضي `*` |
| `SITE_URL` | `https://weskerstore.com` (يُستخدم في روابط الإشعارات ومراقبة المنشورات الجديدة) |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | مفاتيح الإشعارات. تولّدها بالأمر `npx web-push generate-vapid-keys` |
| `VAPID_SUBJECT` | اختياري: `mailto:you@example.com` |
| `ADMIN_NOTIFY_KEY` | مفتاح سري يستخدمه تطبيق الأدمن لإرسال الإشعار فور النشر |
| `FIREBASE_SERVICE_ACCOUNT` | **موصى به:** محتوى ملف الـ service account (JSON في سطر واحد) لحفظ الحسابات والتقييمات بشكل دائم |
| `FIREBASE_DATABASE_URL` | افتراضياً `https://wesker-store-default-rtdb.firebaseio.com` |

3. بعد التشغيل ضع رابط الخادم في `js/config.js` بالموقع:
```js
API_URL:"https://اسم-خدمتك.onrender.com"
```
> **مهم:** بدون `API_URL` يعمل الموقع بوضع تجريبي (الحسابات والتقييمات داخل متصفح كل زائر فقط). لتكون الحسابات حقيقية وفريدة لكل شخص يجب تشغيل الخادم ووضع الرابط.

## 2) حفظ البيانات
- بدون Firebase تُحفظ البيانات في `data.json` على قرص الخادم (استضافات مجانية تمسحه عند إعادة النشر).
- مع `FIREBASE_SERVICE_ACCOUNT` تُحفظ كل البيانات في Realtime Database تحت المسار `site/` ولا تضيع أبداً. اجعل قواعد القاعدة من `database.rules.json` (الخادم وحده يصل إليها).

## 3) الحسابات
- اليوزر: حروف إنجليزية صغيرة وأرقام و `_` (3–20) وغير مكرر (لا يفرق بين الكبير والصغير). كلمة السر 6–64 حرفاً وتُخزَّن مشفّرة (scrypt).
- حماية: حد للمحاولات (تسجيل/دخول)، ردود موحّدة لا تكشف وجود اليوزر.
- لا يوجد استرجاع كلمة سر بالبريد؛ العضو يغيّرها من «ملفي الشخصي › الحماية».

## 4) الإشعارات
- مراقب تلقائي كل دقيقة يقرأ `data/posts.json` وأي منشور جديد يُرسَل إشعاره مرة واحدة لكل من فعّل الإشعارات.
- تطبيق الأدمن يرسل الإشعار فوراً عبر `POST /push/notify` (مع `x-admin-key`) ولا يتكرر لنفس المنشور.
- آيفون: الإشعارات تعمل بعد «إضافة إلى الشاشة الرئيسية» (iOS 16.4+).

## 5) المسارات
`POST /auth/register` · `POST /auth/login` · `GET /auth/check?username=` · `GET /me` · `POST /auth/password` ·
`GET /reviews/:postId` (علني) · `PUT|DELETE /reviews/:postId` · `GET /my/reviews` · `GET|PUT /favs` · `GET /stats` · `POST /view/:postId` ·
`GET /push/public-key` · `POST|DELETE /push/subscribe` · `GET /push/stats` و `POST /push/notify` (إدارة) · `GET /health`
