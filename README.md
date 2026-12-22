# مَعين — مشاريع وأدوات معرفية لطلبة العلم الشرعي

المشاريع الحالية: «خير الناس» (الصحابة في أُسْد الغابة)، و«دليل الطبعات»، و«مصطلح الحديث» (كتاب ابن عثيمين).

موقع ثابت (Static) عربي أولًا، بلا اعتماديات برمجية ولا خطوة بناء. يعمل على أي استضافة ثابتة: GitHub Pages أو Netlify أو Cloudflare Pages أو Nginx.

## التشغيل محليًا

يجب تشغيل الموقع عبر خادم ويب، لأن فتح `index.html` مباشرة يمنع المتصفح من تحميل ملفات المحتوى:

```bash
python3 -m http.server 8000
# ثم افتح http://localhost:8000
```

## البنية

```
index.html              نقطة الدخول
assets/css/             نظام التصميم: tokens → base → components → views
assets/js/core/         الموجّه، طبقة المحتوى، التخزين، معالجة العربية، الاستشهاد، مكونات الواجهة
assets/js/views/        صفحة لكل مسار
assets/fonts/fallback/  خطوط بديلة مفتوحة الترخيص (OFL) مع ملفات تراخيصها
assets/fonts/thmanyah/  خط ثمانية الرسمي (Sans) — لا يُرفع إلى مستودع عام (docs/FONTS.md)
content/                المحتوى كله، منفصل عن الشفرة
sources/                النصوص المصدرية للتحقق الآلي (لا تُنشر؛ نص أُسْد الغابة من الشاملة للتحقق فقط)
scripts/                أدوات (مدقق المحتوى)
tests/                  اختبارات المتصفح
docs/                   التوثيق والقرارات وسجل التعديلات
```

## الاختبارات

```bash
node scripts/validate-content.mjs          # بنية المحتوى + مطابقة النصوص للمصدر
python3 tests/smoke.py http://localhost:8000          # كل الصفحات × جوال/حاسوب × فاتح/داكن
python3 tests/interactions.py http://localhost:8000   # 88 اختبارًا للوظائف التفاعلية
python3 scripts/mustalah/verify.py                     # مطابقة نصوص «مصطلح الحديث» للكتاب
```

تحتاج الاختبارات إلى `pip install playwright` ومتصفح Chrome.

## إضافة كتاب

انظر `docs/CONTENT-FORMAT.md`. باختصار: أنشئ مجلدًا باسم معرّف الكتاب في `content/books/`، وأضف المعرّف إلى `content/books/index.json`، وشغّل المدقق.

## قبل الإطلاق العام

- اجعل `showDemoContent` تساوي `false` في `content/config.json`.
- حُلّ مسألة ترخيص خط ثمانية (docs/FONTS.md).
- تأكد أن `rights.public` لكل كتاب صحيحة.
