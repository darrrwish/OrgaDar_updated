# OrgaDar

تطبيق ويب (PWA) خفيف **Offline‑First** لتنظيم:

- ✅ المهام
- 📝 الملاحظات
- 💡 الأفكار
- 🧭 المسارات
- 🔔 الإشعارات (داخل التطبيق + إشعارات نظام المتصفح)

هذا المشروع مبني بدون إطار عمل (Vanilla JS + Tailwind CDN) بهدف سهولة التعديل والدمج.

---

## تشغيل المشروع محليًا

> ملاحظة: تشغيل ملفات ES Modules يحتاج سيرفر (لا تفتح `index.html` مباشرة عبر File System).

### خيار 1: Python

```bash
cd orga
python -m http.server 8080
```

ثم افتح: `http://localhost:8080/`

### خيار 2: Node

```bash
npx http-server -p 8080
```

---

## هيكلة الملفات

```
assets/
  manifest.json           # إعدادات PWA
  icons/                  # أيقونات التطبيق

src/
  css/
    styles.css            # ستايل إضافي فوق Tailwind

  js/
    main.js               # Entry
    app.js                # تهيئة التطبيق وربط الصفحات
    config.js             # إعدادات التشغيل (Google/PocketBase)
    constants.js          # ثوابت + بيانات Seed

    components/           # واجهات + Controllers (Tasks/Notes/...)
    services/             # خدمات خارجية (Google Drive / PocketBase)
    store/                # State Management + Persistence
    utils/                # Helpers (DOM, debounce, validation, ...)

sw.js                     # Service Worker (Cache + notification click)
offline.html              # صفحة Offline
index.html                # واجهة التطبيق
```

---

## الألوان (Brand Palette)

تم توحيد الألوان في الواجهة على هذه القيم (مع درجاتها/شفافيتها):

```js
primary: "#f0995c"
background-light: "#f8f7f6"
background-dark: "#211811"
surface-dark: "#2F221A"
surface-light: "#FFFFFF"
```

---

## صفحة الإعدادات + صفحة الإشعارات

تم تحويلهما إلى صفحات كاملة داخل التطبيق:

- `#settingsPage` (الإعدادات)
- `#notificationsPage` (الإشعارات)

### التواصل مع المطور

من **الإعدادات → التواصل مع المطور** يتم فتح نافذة منبثقة (Modal) بها:

- نوع الرسالة: **عطل / نصيحة / طلب ميزة**
- عنوان الموضوع
- تفاصيل الموضوع
- بريد إلكتروني أو رقم هاتف

يتم حفظ نسخة من الرسالة محليًا داخل الإشعارات، ويمكن (اختياريًا) إرسالها إلى PocketBase.

---

## تحديث واجهة الشاشات (الشاشات البديلة)

تم دمج شاشات واجهة مُحدّثة (بديلة) داخل نفس التطبيق، وأصبحت هناك صفحات فرعية كاملة ضمن نفس الـSPA:

### المهام

- قائمة مهام مُجمّعة (اليوم / غدًا / القادم).
- فلترة: **الكل / اليوم / الأولوية / مكتملة / متأخرة**.
- صفحة **مهمة جديدة** مستقلة (`#taskNewPage`).

### الملاحظات

- قائمة ملاحظات (عرض على شكل أعمدة / Masonry) + فلاتر التصنيف.
- صفحة محرر الملاحظة **إضافة/تعديل** (`#noteEditorPage`).

### المسارات

- شاشة مسارات مُحسّنة + فلترة + بحث.
- صفحة **تفاصيل مسار** (`#pathDetailPage`) مع خطوات (Checklist) وإضافة/حذف/تأشير.

### الأفكار

- إضافة فكرة عبر مربع نص واحد + حالات (جديدة / قيد التنفيذ / مؤجلة / مكتملة) + بحث.
- زر **اطلب من AI وضع خطة** (اختياري) يعتمد على مفتاح DeepSeek في الإعدادات.

---

---

## إشعارات النظام (Browser + Phone)

التطبيق يدعم إشعارات النظام عبر **Service Worker**:

1. من صفحة الإعدادات اضغط **"طلب صلاحية إشعارات النظام"**.
2. بعد السماح، سيتم إرسال إشعارات نظام عند إضافة إشعار جديد داخل التطبيق.

> على iPhone: إشعارات الويب تعمل عادة بعد **Add to Home Screen** (PWA) وعلى iOS حديث (تقريبًا 16.4+).

---

## الذكاء الاصطناعي DeepSeek (اختياري)

### تفعيلها

1. افتح **الإعدادات** → قسم **الذكاء الاصطناعي (DeepSeek)**.
2. ضع مفتاح `DeepSeek API Key`.
3. (اختياري) غيّر `Base URL` أو `Model`.

افتراضياً:

- `Base URL`: `https://api.deepseek.com`
- `Model`: `deepseek-chat`

### ملاحظات مهمة

- المفتاح يُحفظ **محلياً** في `localStorage` (لأن التطبيق Frontend). لا تشارك ملف الإعدادات مع أحد.
- إذا ظهر خطأ **CORS** (منع الاتصال من المتصفح)، فالحل الأفضل هو عمل **Proxy** عبر PocketBase أو أي باك اند.

---

## النسخ الاحتياطي على Google Drive

منطق النسخ الاحتياطي موجود في:

- `src/js/services/googleDriveService.js`

وواجهة التحكم موجودة في:

- `src/js/components/settings.js`

### 1) إعداد Google Cloud

1. أنشئ مشروع في Google Cloud.
2. فعّل **Google Drive API**.
3. أنشئ OAuth Client ID (Web).
4. أضف **Authorized JavaScript origins** مثل:
   - `https://YOUR_DOMAIN`
   - `http://localhost:8080`

### 2) ضع Client ID داخل المشروع

افتح:

`src/js/config.js`

وضع قيمة:

```js
export const GOOGLE_OAUTH_CLIENT_ID = "YOUR_CLIENT_ID";
```

### 3) الاستخدام داخل التطبيق

من **الإعدادات → Google Drive**:

- **تسجيل الدخول إلى Google**
- **إنشاء نسخة احتياطية الآن** (يحفظ ملف JSON داخل `appDataFolder`)
- **استعادة من النسخة الاحتياطية**

> النسخ يتم داخل `appDataFolder` لحماية الخصوصية (لا يظهر الملف في Drive العادي غالبًا).

---

## إعداد PocketBase (موجود مسبقًا عندك)

أنت ذكرت أن PocketBase مثبت وجاهز على:

`https://pb.ahmeddarwish.info`

### 1) CORS

من لوحة PocketBase:

- Settings → Security / CORS
- أضف Origin الخاص بالتطبيق (Domain) + localhost أثناء التطوير.

### 2) Collection للرسائل (Feedback)

أنشئ Collection اسمها:

`feedback`

حقول مقترحة:

- `type` (text)  — bug / tip / feature
- `subject` (text)
- `message` (text)
- `contact` (text)
- `meta` (json) — اختياري

قواعد الوصول (Rules) مقترحة:

- **Create:** `true` (للسماح بإرسال الرسائل بدون تسجيل دخول)
- **List/View/Update/Delete:** `false`

### 2.5) (اختياري) Collection لمزامنة بيانات المستخدم

لو حابب تعمل **Sync** للبيانات بين الأجهزة عبر PocketBase (بدلاً من Drive أو بالإضافة له)،
أنشئ Collection اسمها مثلًا:

`user_data`

حقول مقترحة:

- `owner` (relation → users) **single** + required
- `data` (json) — حالة التطبيق كاملة (tasks/notes/ideas/paths/notifications/settings)
- `updatedAt` (date) — اختياري

Rules مقترحة (عشان كل مستخدم يشوف بياناته فقط):

- **List:** `@request.auth.id != "" && owner.id = @request.auth.id`
- **View:** `@request.auth.id != "" && owner.id = @request.auth.id`
- **Create:** `@request.auth.id != ""`
- **Update:** `@request.auth.id != "" && owner.id = @request.auth.id`
- **Delete:** `@request.auth.id != "" && owner.id = @request.auth.id`

> ملاحظة: تفعيل تسجيل المستخدمين يتم من إعدادات `users` في PocketBase (Email/Password auth).

### 3) ربط الواجهة بالخادم

الإرسال يتم من:

`src/js/services/pocketbaseService.js`

والإعداد موجود في:

`src/js/config.js`

```js
export const POCKETBASE_URL = "https://pb.ahmeddarwish.info";
```

---

## ملاحظات سريعة

- الإشعارات وGoogle Drive تحتاج HTTPS في بيئة الإنتاج.
- كل البيانات محليًا تحفظ في `localStorage` (مع تصدير/استيراد JSON).
- يمكنك لاحقًا إضافة مزامنة كاملة عبر PocketBase (تسجيل دخول + user_data).
