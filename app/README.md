# سليم جروب — تطبيق مكتب الشركة (PWA)

بديل صفحة المكتب، موبايل أولًا. اللينك: https://selim-group.pages.dev

## الهيكل

```
public/            الملفات اللي بتتنشر (static)
  index.html       القشرة: شريط علوي + ٤ تابات + شيت
  app.js           المنطق والرسم (كل الشاشات)
  styles.css       نظام التصميم (ألوان زيو، RTL، safe-area)
  sw.js            service worker: كاش القشرة + كاش البيانات + push
  manifest.webmanifest
  icons/           أيقونة زيو (192 / 512 / maskable)
  fonts/           Cairo (woff2 عربي + لاتيني) — self-hosted
  data/            نسخة احتياطية من ملفات المكتب (fallback)
functions/
  _middleware.js   البوابة (كوكي موقّع HMAC، ٣٠ يوم) + قفل بعد ٥ محاولات/دقيقة
  lib/gate.js      التوقيع، المقارنة الآمنة، صفحة الباسورد
  lib/push.js      Web Push: VAPID (ES256) + aes128gcm على WebCrypto
  lib/store.js     تخزين الاشتراكات: KV (OFFICE_KV) أو ملف في ريبو المكتب
  api/unlock.js    POST كلمة السر → كوكي جلسة
  api/data.js      يقرا state/backlog/issues/decisions من GitHub (raw) مع fallback للملفات
  api/decision.js  POST قرار عبدالله → يتكتب في decisions.md (محتاج GITHUB_TOKEN)
  api/push/key.js  مفتاح VAPID العام
  api/push/send.js إرسال إشعار لاشتراك واحد (اختبار من الشاشة)
  api/push/subscribe.js  تسجيل/مسح اشتراك الجهاز
  api/push/notify.js     إرسال لكل المشتركين (محمي بـNOTIFY_KEY)
tools/
  qa.mjs           دخول + فحص المقاسات + إثبات وصول الإشعار (CDP)
  shots.mjs        صور لكل شاشة على 320/390
  verify.mjs       أول شاشة + شيت الإشعارات + فحص المانيفست والتثبيت
  offline.mjs      اختبار الأوفلاين بإنترنت مقطوع
  notify.mjs       إرسال إشعار من الطرفية
```

## أسرار المشروع على كلاودفلير (Pages → selim-group)

| الاسم | الغرض |
|---|---|
| GATE_PASSWORD | نفس كلمة سر المكتب. **ممنوع تتغير** |
| GATE_SECRET | توقيع كوكي الجلسة |
| VAPID_PRIVATE_JWK / VAPID_PUBLIC_KEY | مفاتيح Web Push |
| NOTIFY_KEY | مفتاح /api/push/notify |
| GITHUB_TOKEN | (ناقص) كتابة على abdallah5555/office: تسجيل القرارات + تخزين الاشتراكات |
| OFFICE_KV | (ناقص) KV binding لتخزين الاشتراكات |

## النشر

الكود محفوظ على فرع `office-app` في ريبو المكتب: https://github.com/abdallah5555/office/tree/office-app/app

```bash
cd app
export CLOUDFLARE_API_TOKEN=$(cat /home/sandbox/.vault/cloudflare-api-token-pages-deploy-05a5ab/password)
export CLOUDFLARE_ACCOUNT_ID=1f30ccf3d8d7bbf5ee70ce709d28d4eb
npx --yes wrangler@4 pages deploy public --project-name selim-group --branch main --commit-dirty=true
```

دفع التعديلات على الفرع: `bash app/tools/sync.sh "وصف التغيير"` (بيستخدم deploy key خاص اسمه zewoo-office-app، المفتاح في /home/sandbox/.office_deploy_key).

## الفحص قبل أي تسليم

```bash
CHROME_BIN=/usr/bin/google-chrome node tools/verify.mjs --pwfile /home/sandbox/.vault/item-27663b/password
CHROME_BIN=/usr/bin/google-chrome node tools/offline.mjs --pwfile /home/sandbox/.vault/item-27663b/password
```

## قواعد متفق عليها

- مجاني بالكامل، مفيش أي خدمة مدفوعة.
- كلمة السر ما تتغيرش.
- office-7q2m ما يتلمسش لحد ما نقرر نقفل القديم (وقتها يحوّل على سليم جروب).
- أي شاشة جديدة: تتأكد على 320 و390.

## النشر (من هنا ورايح)

```bash
bash tools/deploy.sh "رسالة الكوميت"
```

بيعمل: بناء → نشر على selim-group → استنى انتشار النسخة → فحص آلي للأرقام (`tools/invariants.mjs`) → فحص الشاشات على 320 و390 (`tools/livecheck.mjs`). لو أي فحص فشل بيوقف ويقول السبب؛ النشر مبيتعدّش ناجح من غير فحص.

فحوصات مستقلة:
- `node tools/invariants.mjs --url <url> --pwfile <pw>` — مجموع موظفين الأقسام لازم يساوي العدد الكلي، وكل قسم عدده صح، ومفيش دور من غير قسم.
- `node tools/livecheck.mjs --url <url> --pwfile <pw>` — كل تاب على 320 و390: مفيش سحب أفقي، مفيش شاشة فاضية، مفيش اسم دور إنجليزي.
