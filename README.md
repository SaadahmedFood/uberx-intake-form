# نموذج تسجيل العملاء — UberX Intake Form

> **الريبو ده نسخة للتحكم في الإصدارات، مش مصدر الحقيقة.**
> اللي بيشتغل فعلاً قدام الناس هو مشروع Apps Script المنشور، والشيت المرتبط بيه.
> أي تعديل هنا مش هيبان في الفورم الحقيقي غير لما تعمله push بـ clasp وتنشر نسخة جديدة.
> والعكس كمان: لو حد عدّل في محرر Apps Script أو في الشيت، الريبو هنا مش هيعرف لوحده.

> **This repository is a copy kept for version control, not the source of truth.**
> What actually runs is the deployed Apps Script project and the spreadsheet it is bound to.
> Editing a file here changes nothing until you push it with clasp and deploy a new version.
> And the other way round: edits made in the Apps Script editor or in the sheet are not reflected here on their own.

---

## 1. المشروع ده إيه — What this is

فورم تسجيل عميل بسيط، صفحة واحدة على الموبايل:

1. العميل يكتب **الاسم**، **رقم التليفون**، **رقم السيارة**.
2. يدوس **«اقرأ الشروط»** فتفتح الشروط في صندوق بيسكرول.
3. لازم ينزل لآخر الشروط لحد ما يعلّم على **«قرأت الشروط»**، ولو رجع لفوق تاني العلامة بتتشال والزرار بيتقفل.
4. يدوس **«إرسال البيانات»** فيظهر إقرار **رسوم الفحص**، ولازم يدوس **«موافق»**.
5. البيانات تتكتب سطر جديد في تاب **«البيانات»** جوه الشيت.

A single-page mobile form. The visitor enters name, phone and vehicle number, opens the terms and has to scroll to the bottom before the acknowledgement checkbox unlocks (scrolling back up locks it again), then confirms a fee consent dialog before the row is written to the «البيانات» tab.

### الملفات — Files

| ملف | إيه ده |
| --- | --- |
| `Code.gs` | السيرفر: بيقدّم الصفحة، بيقرا الشروط من الشيت، وبيحفظ السطر |
| `Index.html` | الواجهة: الفورم، صندوق الشروط، علامة القراءة، وإقرار الرسوم |
| `appsscript.json` | مانيفست المشروع (المنطقة الزمنية، صلاحيات الويب أب) |
| `.clasp.json.example` | مثال لإعدادات clasp — انسخه لـ `.clasp.json` |

---

## 2. الشيت — The spreadsheet

<https://docs.google.com/spreadsheets/d/1by38wExHsbwtd7Lv7wBhGmsrrrT8OS16hL7tr7xTUIk/edit>

| تاب | المحتوى |
| --- | --- |
| `البيانات` | سطور التسجيل: الاسم، رقم التليفون، رقم السيارة، قرأت الشروط، وقت التسجيل، موافقة رسوم الفحص |
| `الشروط` | نصوص الشروط اللي الفورم بيقراها وقت الطلب |

السطور بتتكتب بالترتيب ده، والقيم الثابتة اللي السيرفر بيكتبها بنفسه هي `نعم` في عمود «قرأت الشروط» و `نعم` في عمود «موافقة رسوم الفحص»، والوقت بيتكتب بمنطقة المشروع الزمنية.

**مهم:** عمود «وقت التسجيل» بياخد المنطقة الزمنية من إعدادات مشروع Apps Script (`Session.getScriptTimeZone`)، فلازم إعدادات المشروع تكون **Africa/Cairo**، وإلا الوقت هيتكتب غلط.

---

## 3. الشروط بتتقري من الشيت وقت الطلب — Terms are read from the sheet at request time

الفورم **مش** بياخد الشروط من نسخة محفوظة جوه الكود. دالة `getTerms()` بتفتح تاب **«الشروط»** جوه نفس الشيت في كل مرة الصفحة بتطلب الشروط، وبتقرا أول 9 أعمدة (A:I) لحد آخر سطر مشغول.

طريقة القراءة:

- أي خلية في العمود **A** بتبدأ بـ `#` بتعتبر **عنوان مجموعة** جديدة (العلامة `#` بتتشال من العنوان).
- العمود **C** هو علامة السطر (مثلاً ❌ أو ✅)، وبيتعرض جنب النص.
- الأعمدة **D:I** بتتجمع في سطر واحد، والخلايا الفاضية بتتخطى، وبين كل خلية والتانية ` — `.
- السطور اللي مفيهاش اسم ولا نص بتتخطى.

يعني: **تعديل الشروط في تاب «الشروط» بيظهر في الفورم على طول، من غير أي نشر جديد.** ولو التاب فاضي أو حصل خطأ في القراءة، الفورم بيعرض رسالة إن الشروط مش متاحة وبيفضل مقفول، ومحدش يقدر يبعت.

الثوابت في أول `Code.gs`:

- `TERMS_SHEET_ID` — معرّف الشيت اللي فيه تاب الشروط (حالياً نفس شيت التسجيل).
- `TERMS_TAB` — اسم تاب الشروط (`الشروط`).
- `SHEET_NAME` — اسم تاب البيانات (`البيانات`).
- `TERMS_IMAGE_ID` — **اختياري**، فاضي حالياً. لو حبيت تعرض صورة فوق الشروط، حط معرّف صورة من Drive، وهتتحول لـ data URL وبتوصل للصفحة مع الشروط. مش مطلوب.

Terms are read live from the «الشروط» tab on every request, so editing that tab changes the live form with no redeploy. Rows whose first cell starts with `#` are group headings; column C is the per-line mark; columns D:I are joined with ` — `.

---

## 4. خطوة الموافقة — The consent step

قبل الحفظ فيه خطوتين لازم يعديهم العميل:

1. **قرأت الشروط** — علامة الاختيار مقفولة لحد ما يوصل لآخر صندوق الشروط، وبتتقفل تاني لو رجع لفوق.
2. **إقرار رسوم الفحص** — نافذة بتظهر بعد «إرسال البيانات»، فيها نص الرسوم، وزرار **«موافق»** وزرار **«إلغاء»**. لو دوس إلغاء، مفيش حاجة بتتحفظ.

الحفظ نفسه (`saveSubmission`) بيرفض أي طلب مش جاي من الواجهة بالموافقتين، وبيرجع خطأ لو:

- أي حقل من التلاتة فاضي،
- `termsAccepted` مش `true`،
- `feeAccepted` مش `true`،
- أي نص أطول من الحد (الاسم 100 حرف، التليفون 30، السيارة 60).

فالموافقة مش شكل في الواجهة بس، السيرفر بيفرضها.

The acknowledgement unlocks only at the bottom of the terms box, and the fee dialog must be confirmed. `saveSubmission` rejects any request where either flag is not `true`, so the gate is enforced server-side, not just in the page.

---

## 5. النشر — Deployment

**معلومات النشر الحالية (منسوخة من المشروع الشغال):**

- Web app URL (الرابط اللي بيتبعت للناس):
  <https://script.google.com/macros/s/AKfycbzBwDyooRAsO-MI-iB4eRYBPw5GB1xQGdEPHcfYho04JtWbmhdO4WUDr71q0kqGWTvw/exec>
- Deployment ID: `AKfycbzBwDyooRAsO-MI-iB4eRYBPw5GB1xQGdEPHcfYho04JtWbmhdO4WUDr71q0kqGWTvw`
- مشروع Apps Script: <https://script.google.com/u/0/home/projects/1qopUC_xK_YgvaYOffD22i27wCfXGu9aBwWxX_kb52WjcRtPO27XFYWcM/edit>
- النسخة المنشورة: **3**، بتاريخ 16/12/2026 02:58
- التنفيذ باسم: `saadahmedroo@gmail.com` (Execute as: Me)
- الوصول: **أي شخص** (Anyone / ANYONE_ANONYMOUS)

### بعد أي تعديل — خطوات إعادة النشر من المتصفح

1. افتح مشروع Apps Script من الرابط فوق.
2. عدّل اللي إنت عايزه في `Code.gs` أو `Index.html`، واضغط **Save** (Ctrl+S).
3. **Deploy ▸ Manage deployments**.
4. على نفس الـ deployment الشغال، اضغط أيقونة القلم (**Edit**).
5. في خانة **Version** اختار **New version**، واكتب وصف قصير للتغيير.
6. اضغط **Deploy**.
7. افتح رابط الـ `/exec` وجرّب: الشروط بتظهر، العلامة بتفتح في الآخر، والسطر بيتسجل.

**مهم جداً:** عدّل الـ deployment الموجود ومتعملش **New deployment**. الـ New deployment بيطلع **رابط جديد**، والناس اللي معاها الرابط القديم هتفضل على النسخة القديمة.

### Redeploy with clasp instead (من التيرمنال)

```bash
npm install -g @google/clasp
clasp login

cp .clasp.json.example .clasp.json     # أول مرة بس
clasp pull                             # يجيب الملفات الحقيقية من المشروع
# عدّل اللي إنت عايزه، وبعدين:
clasp push
clasp deploy --deploymentId AKfycbzBwDyooRAsO-MI-iB4eRYBPw5GB1xQGdEPHcfYho04JtWbmhdO4WUDr71q0kqGWTvw --description "وصف التغيير"
```

- `clasp deploy --deploymentId ...` بيعمل نسخة جديدة على **نفس** الرابط. من غير `--deploymentId` هيتعمل deployment جديد برابط جديد.
- `clasp pull` بيستبدل الملفات اللي عندك في المجلد بملفات المشروع الحقيقي، فلو عندك تعديل مش متعمله push، اعمله commit الأول.
- أول مرة في مجلد الريبو، الأنضف إنك تعمل `clasp pull` قبل أي `clasp push`، عشان تاخد `appsscript.json` الحقيقي من المشروع. المانيفست اللي في الريبو ده مبني على إعدادات النشر المعروفة، ولو اختلف عن الحقيقي في حاجة (زي الصلاحيات) فالـ push ممكن يغيّرها.
- `.clasp.json` فيه معرّف المشروع، ومتضاف في `.gitignore` عشان ميتعملوش commit.

### Using clasp instead of the browser editor

1. `npm install -g @google/clasp` once, then `clasp login`.
2. Copy `.clasp.json.example` to `.clasp.json` (it holds the script ID; it is git-ignored).
3. `clasp pull` first, so the real `appsscript.json` replaces the reconstructed one here.
4. Edit locally, commit, then `clasp push`.
5. `clasp deploy --deploymentId <id>` to keep the same `/exec` URL.

---

## 6. حاجات لازم تعرفها — Things to know

- **مفيش زرار رفع صور** في الفورم، وده مقصود.
- الشروط نص مش صورة. لو حبيت صورة كمان، املا `TERMS_IMAGE_ID`.
- أي حد عنده الرابط يقدر يفتح الفورم (الوصول: أي شخص)، فالشيت نفسه هو اللي مقفول: مش مسموح لحد غير صاحب الحساب.
- الريبو ده متولد من نسخة المشروع المنشورة (version 3). لو المشروع الحقيقي اتغيّر بعد كده، اعمل `clasp pull` قبل أي تعديل هنا.
