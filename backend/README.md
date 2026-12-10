# WESKER STORE API

Node.js 18+ ثم `npm install` و`npm start`.

## المتغيرات الأساسية
- `SECRET` مفتاح توقيع الجلسات (نص عشوائي طويل)
- `SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM` لإرسال كود الدخول
- `ORIGIN=https://weskerstore.com` و`SITE_URL=https://weskerstore.com`
- `ADMIN_NOTIFY_KEY` مفتاح الإدارة (يضعه المدير في تطبيق الأدمن)

## إشعارات الحسابات الجديدة (Web Push)
`npx web-push generate-vapid-keys` ثم `VAPID_PUBLIC_KEY` و`VAPID_PRIVATE_KEY` و`VAPID_SUBJECT=mailto:admin@weskerstore.com`.
الخادم يراقب `data/posts.json` كل دقيقة ويرسل إشعاراً لكل المشتركين عند أي حساب جديد (بدون تكرار).

## الحجوزات وأكواد التفعيل
- المستخدم يطلب الحجز (`POST /orders`) أو الأدمن ينشئ حجزاً يدوياً (`POST /admin/orders`).
- الأدمن يؤكد ويحدد الأيام فيُولَّد كود 8 رموز فريد (`/admin/orders/:id/confirm`).
- المستخدم يدخل الكود (`POST /orders/redeem`) فيبدأ العد. الكود لمرة واحدة، وللمحاولات الخاطئة حدّ (5 ثم قفل 15 دقيقة).
- عند الانتهاء (فحص كل 15 ثانية): إشعار للمستخدم (Web Push مرتبط بحسابه) وإشعار للأدمن، ويعود الحساب متاحاً تلقائياً.
- الموقع يقرأ حالة الحجز الحالية من `GET /holds` ويعرضها فوق بيانات الحسابات.
- متغيرات اختيارية: `PENDING_TTL_HOURS` (12) مهلة تأكيد الطلب، `CODE_TTL_HOURS` (48) صلاحية الكود غير المستخدم.

## إشعارات الأدمن
- APK: `FIREBASE_SERVICE_ACCOUNT` (JSON حساب الخدمة) + `npm install` (firebase-admin اختياري).
- متصفح: يعمل بنفس مفاتيح VAPID. `ADMIN_URL` اختياري لرابط يفتح الحجز.

> التخزين في `data.json`: استخدم قرصاً دائماً (Persistent Disk) كي لا تضيع الحجوزات والاشتراكات عند إعادة التشغيل.
> iPhone: الإشعارات بعد إضافة الموقع إلى الشاشة الرئيسية (iOS 16.4+).
