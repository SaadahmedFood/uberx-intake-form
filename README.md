# نموذج تسجيل العملاء — UberX Intake Form

فورم تسجيل عميل لفحص عربيات UberX. تلات حتت:

1. **صفحة الفورم** — صفحة ثابتة على GitHub Pages، دي اللي بتتبعت للناس.
2. **الـ API** — مشروع Apps Script منشور كـ web app، بيرجّع الشروط وبيستقبل التسجيلات.
3. **الشيت** — شيت Google Sheets، فيه تاب «البيانات» (التسجيلات) وتاب «الشروط» (نصوص الشروط).

> الريبو ده هو مكان الكود (version control). البيانات نفسها عايشة في الشيت، والشروط عايشة في تاب «الشروط». أي تعديل في الشيت بيظهر في الفورم على طول من غير نشر، لأن الـ API بيقرا الشروط وقت الطلب.

> This repo is where the code lives (version control). The data lives in the spreadsheet, and the terms live in the «الشروط» tab. Editing the sheet changes the live form with no redeploy, because the API reads the terms on every request.

---

## 1. الروابط — Live links

| إيه | الرابط |
| --- | --- |
| الفورم (اللي يتبعت للناس) | https://saadahmedfood.github.io/uberx-intake-form/ |
| الـ API (Apps Script web app) | https://script.google.com/macros/s/AKfycbzBwDyooRAsO-MI-iB4eRYBPw5GB1xQGdEPHcfYho04JtWbmhdO4WUDr71q0kqGWTvw/exec |
| Deployment ID | `AKfycbzBwDyooRAsO-MI-iB4eRYBPw5GB1xQGdEPHcfYho04JtWbmhdO4WUDr71q0kqGWTvw` |
| مشروع Apps Script | https://script.google.com/u/0/home/projects/1qopUC_xK_YgvaYOffD22i27wCfXGu9aBwWxX_kb52WjcRtPO27XFYWcM/edit |
| الشيت | https://docs.google.com/spreadsheets/d/1by38wExHsbwtd7Lv7wBhGmsrrrT8OS16hL7tr7xTUIk/edit |
| الريبو | https://github.com/SaadahmedFood/uberx-intake-form |

الـ API شغال بنسخة منشورة تنفيذها باسم `saadahmedroo@gmail.com`، والوصول ليها **أي شخص**. ده مطلوب عشان الصفحة الثابتة تقدر تناديها من الدومين بتاع GitHub Pages.

---

## 2. الملفات — Files

| ملف | إيه ده |
| --- | --- |
| `docs/index.html` | صفحة الفورم اللي على GitHub Pages (HTML + CSS + JS في ملف واحد، مفيش build ولا framework) |
| `Code.gs` | الـ API + صفحة Apps Script القديمة |
| `Index.html` | صفحة Apps Script (اللي بتفتح من `/exec` من غير باراميتر) — سايبينها زي ما هي |
| `appsscript.json` | مانيفست المشروع (المنطقة الزمنية، إعدادات الويب أب) |
| `.clasp.json.example` | مثال إعدادات clasp — انسخه لـ `.clasp.json` |
| `.claspignore` | بيمنع clasp إنه يرفع `docs/` وباقي ملفات الريبو للمشروع |
| `.gitignore` | بيمنع `.clasp.json` إنه يتعمله commit |

---

## 3. الشيت — The spreadsheet

| تاب | المحتوى |
| --- | --- |
| `البيانات` | الاسم، رقم التليفون، رقم السيارة، قرأت الشروط، وقت التسجيل، موافقة رسوم الفحص، الخدمة، قراءة العداد (كم) |
| `الشروط` | نصوص الشروط اللي الفورم بيقراها وقت الطلب |

- عمود «قرأت الشروط» و«موافقة رسوم الفحص» بيتكتب فيهم `نعم` من السيرفر نفسه، مش من الصفحة.
- «وقت التسجيل» بياخد المنطقة الزمنية من إعدادات مشروع Apps Script (`Session.getScriptTimeZone`)، فلازم إعدادات المشروع تكون **Africa/Cairo**.
- عمود «الخدمة» بيتكتب من الصفحة: «أوبر إكس» أو «أوبر كومفورت». لو الطلب جاي من غير خدمة (الصفحة القديمة) بيتسجل «أوبر إكس»، وأي قيمة تانية بترجع `bad_service`.
- عمود «قراءة العداد (كم)» اختياري: أرقام بس (من 1 لـ 9 أرقام). الفاضي بيتسجل فاضي، وأي حاجة فيها حروف أو رموز بترجع `bad_odometer`. بيتخزن كرقم مش نص.
- التابات محمية بكلمة صاحب الحساب بس.

---

## 4. الشروط بتتقري من الشيت وقت الطلب

`getTerms()` بتفتح تاب **«الشروط»** جوه نفس الشيت في كل طلب، وتقرا أول 9 أعمدة (A:I):

- أي خلية في العمود **A** بتبدأ بـ `#` = عنوان مجموعة جديدة (العلامة بتتشال من العنوان).
- العمود **C** = علامة السطر (❌ / ✅) وبتتعرض جنب النص.
- الأعمدة **D:I** بتتجمع في سطر واحد، الخلايا الفاضية بتتخطى، وبين كل خلية والتانية ` — `.
- السطور اللي مفيهاش اسم ولا نص بتتخطى.

يعني تعديل الشروط في التاب بيظهر في الفورم على طول، من غير نشر جديد. لو التاب فاضي أو حصل خطأ، الفورم بيعرض إن الشروط مش متاحة والعلامة بتفضل مقفولة، ومحدش يقدر يبعت.

الثوابت في أول `Code.gs`: `TERMS_SHEET_ID`، `TERMS_TAB`، `SHEET_NAME`، و`TERMS_IMAGE_ID` (اختياري، فاضي: لو حبيت تعرض صورة فوق الشروط حط معرّف صورة من Drive).

---

## 5. الـ API

### الشروط

```
GET /exec?action=terms            → JSON
GET /exec?action=terms&callback=f → JSONP
GET /exec?action=ping             → {"ok":true,"api":"v1"}
```

الرد:

```json
{ "ok": true, "api": "v1", "groups": [ { "title": "…", "lines": [ { "label": "…", "mark": "✅", "text": "…" } ] } ], "image": null }
```

### التسجيل

```
POST /exec
Content-Type: text/plain;charset=utf-8
{ "name": "…", "phone": "…", "car": "…", "odometer": "123456", "service": "أوبر إكس", "termsAccepted": true, "feeAccepted": true }
```

الرد: `{"ok":true,"api":"v1","time":"2026/12/16 03:20:00"}` أو `{"ok":false,"reason":"…"}`.

الأسباب الممكنة: `missing_fields`، `terms_not_accepted`، `fee_not_accepted`، `too_long`، `bad_service`، `bad_odometer`، `busy`، `save_failed`.

التحقق كله على السيرفر: التلات حقول مطلوبة، والاسم ≤ 100 حرف، والتليفون ≤ 30، والسيارة ≤ 60، ولازم `termsAccepted` و`feeAccepted` يكونوا `true` بالحرف. الخدمة اختيارية، ولو جت لازم تكون «أوبر إكس» أو «أوبر كومفورت». قراءة العداد اختيارية، ولو جت لازم تكون أرقام بس. أي طلب ناقص موافقة بيترفض ومفيش سطر بيتكتب.

### ليه فيه JSONP و iframe؟

Apps Script web apps مش بيبعتوا هيدرز CORS، فالمتصفح مش مضمون إنه يقرا رد `fetch` من دومين تاني. عشان كده الصفحة بتستخدم:

- **JSONP** لقراءة الشروط (سكريبت بيتحمّل من `/exec?action=terms&callback=…`).
- **POST بسيط** (`text/plain`، من غير preflight) للتسجيل. لو المتصفح قرا الرد، خلاص.
- **فورم مخفي في iframe** كخطة بديلة: نفس الـ POST بالـ form-encoded ومعاه `iframe=1`، والسيرفر بيرجّع صفحة صغيرة بتبعت النتيجة بـ `postMessage` للأب.

اللي اتجرّب فعلاً على الصفحة المنشورة: الـ JSONP بيرجّع الشروط، والـ POST البسيط بيرجّع الرد مقروء من دومين GitHub Pages. اتأكدت بطلب ناقص رجّع `missing_fields` من غير ما يكتب سطر. الخطة البديلة بالـ iframe موجودة في الصفحة ومش محتاجة.

الاتنين بيوصلوا لنفس `submit_()` على السيرفر، فالحفظ والتحقق واحد.

---

## 6. خطوة الموافقة

1. **«اقرأ الشروط»** بتفتح الشروط في صندوق بيسكرول.
2. العلامة على **«قرأت الشروط»** مقفولة لحد ما يوصل لآخر الشروط، وبتتقفل وتتفرّغ لو رجع لفوق.
3. **«إرسال البيانات»** بيفتح إقرار **رسوم الفحص**: «موافق» أو «إلغاء». الإلغاء معناها مفيش إرسال.

الموافقة متفرضة على السيرفر كمان، مش في الصفحة بس.

---

## 7. النشر

### الصفحة (GitHub Pages)

الإعداد مرة واحدة: **Settings ▸ Pages ▸ Source: Deploy from a branch ▸ Branch: `main` / folder: `/docs` ▸ Save**.

بعد كده أي commit على `main` في `docs/` بينشر لوحده في خلال دقيقة تقريباً.

> Pages محتاجة الريبو يكون **public** على حساب مجاني. الريبو ده فيه كود الفورم وعنوان الـ API ومعرّف الشيت، ومفيش فيه أي بيانات عملاء ولا كلمات سر. الشيت نفسه مقفول على صاحب الحساب.

### الـ API (Apps Script)

من المتصفح:

1. افتح مشروع Apps Script.
2. عدّل `Code.gs` أو `Index.html`، واضغط **Save**.
3. **Deploy ▸ Manage deployments**.
4. على نفس الـ deployment الشغال، اضغط القلم (**Edit**).
5. **Version: New version**، واكتب وصف قصير.
6. **Deploy**.

**مهم:** عدّل نفس الـ deployment. لو عملت **New deployment** هتطلع **رابط جديد**، والصفحة الثابتة هتفضل على الرابط القديم.

### بـ clasp

```bash
npm install -g @google/clasp
clasp login

cp .clasp.json.example .clasp.json     # أول مرة بس
clasp pull                             # يجيب الملفات الحقيقية من المشروع
# عدّل، وبعدين:
clasp push
clasp deploy --deploymentId AKfycbzBwDyooRAsO-MI-iB4eRYBPw5GB1xQGdEPHcfYho04JtWbmhdO4WUDr71q0kqGWTvw --description "وصف التغيير"
```

- `clasp push` بيرفع ملفات المشروع بس؛ `.claspignore` بيمنع `docs/` والملفات التانية.
- `clasp deploy --deploymentId …` بيعمل نسخة جديدة على **نفس** الرابط. من غير `--deploymentId` هيتعمل deployment جديد برابط جديد.
- `clasp pull` بيستبدل الملفات اللي عندك بملفات المشروع، فاعمل commit الأول.
- أول مرة: `clasp pull` قبل أي `clasp push` عشان تاخد `appsscript.json` الحقيقي. المانيفست اللي في الريبو مبني على إعدادات النشر المعروفة.

---

## 8. لو الرابط غيّر نفسه على الموبايل

بعض المتصفحات بتحوّل `/macros/s/…/exec` لـ `/macros/u/1/s/…/exec` لو الجهاز مسجل بحساب Google تاني. المسار ده بيرجّع «عذرًا، يتعذر فتح الملف في الوقت الحالي». الحل: امسح جزء `/u/1/` من الرابط، أو افتحه في تاب خاص. الصفحة اللي على Pages مش بتواجه المشكلة دي.
