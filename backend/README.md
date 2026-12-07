# WESKER STORE API

## المتطلبات الحالية
Node.js، ثم `npm install` وتشغيل `npm start`.

المتغيرات الأساسية السابقة ما زالت مطلوبة:
- `SECRET`: مفتاح توقيع الجلسات.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`: إرسال رموز تسجيل الدخول.
- `ORIGIN=https://weskerstore.com`: النطاق المسموح له بطلبات المتصفح.

## إشعارات Web Push
أنشئ مفاتيح VAPID مرة واحدة بالأمر:

```bash
npx web-push generate-vapid-keys
```

أضف المتغيرات التالية إلى بيئة الاستضافة:
- `VAPID_PUBLIC_KEY`: المفتاح العام الناتج.
- `VAPID_PRIVATE_KEY`: المفتاح الخاص الناتج، لا تضعه في ملفات الموقع.
- `VAPID_SUBJECT=mailto:admin@weskerstore.com`
- `ADMIN_NOTIFY_KEY`: سر طويل عشوائي لاستخدام تطبيق الأدمن فقط.

يخزن الخادم اشتراكات الإشعارات في `data.json` ويرسل التنبيهات الجديدة عبر `/push/notify`. يجب حفظ `data.json` بشكل دائم على الاستضافة؛ فقد تضيع الاشتراكات إذا كانت بيئة الاستضافة تحذف الملفات عند إعادة التشغيل.

بعد نشر API، ضع عنوانه في `API_URL` في `js/config.js`، ثم أدخل عنوان API وقيمة `ADMIN_NOTIFY_KEY` في إعدادات الإشعارات الاختيارية بتطبيق الأدمن. لا تشارك المفتاح الخاص أو مفتاح الإدارة.
