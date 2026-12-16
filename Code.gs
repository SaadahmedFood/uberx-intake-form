/**
 * تسجيل العملاء والشروط
 * سكريبت مربوط بشيت «تسجيل العملاء والشروط».
 *
 * الشروط بتتقري من تاب «الشروط» جوه نفس الشيت وقت الطلب،
 * فأي تعديل في الشروط بيظهر في الفورم على طول من غير نشر جديد.
 *
 * الملف ده بيشتغل بطريقتين:
 *   1) صفحة Apps Script زي الأول (doGet من غير باراميتر) — شغالة زي ما هي.
 *   2) API بسيط للصفحة اللي على GitHub Pages:
 *      - GET  ?action=terms[&callback=fn]  → الشروط JSON (أو JSONP لو فيه callback)
 *      - POST /exec                        → استقبال تسجيل JSON (أو فورم عادي)
 *
 * TERMS_IMAGE_ID اختياري: لو حبيت تعرض صورة فوق الشروط، حط معرّفها هنا.
 */

/** معرّف صورة الشروط (اختياري — سيبها فاضية لو مش عايز صورة) */
const TERMS_IMAGE_ID = '';

/** الشيت اللي فيه تاب الشروط (نفس شيت التسجيل) */
const TERMS_SHEET_ID = '1by38wExHsbwtd7Lv7wBhGmsrrrT8OS16hL7tr7xTUIk';

/** اسم تاب الشروط */
const TERMS_TAB = 'الشروط';

/** اسم تاب البيانات */
const SHEET_NAME = 'البيانات';

/** إصدار الـ API */
const API_VERSION = 'v1';

/** عناوين الأعمدة */
const HEADERS = [
  'الاسم',
  'رقم التليفون',
  'رقم السيارة',
  'قرأت الشروط',
  'وقت التسجيل',
  'موافقة رسوم الفحص'
];

/**
 * بتفتح صفحة الفورم، أو بترجّع بيانات الـ API لو الطلب فيه action.
 * ?action=terms[&callback=fn]  → الشروط
 * ?action=ping                 → اختبار إن الـ API شغال
 */
function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = String(params.action || '').trim();

  if (action === 'terms') {
    var terms = getTerms();
    return jsonOut_({
      ok: terms.ok === true,
      api: API_VERSION,
      reason: terms.reason || '',
      groups: terms.groups || [],
      image: terms.image || null
    }, params.callback);
  }

  if (action === 'ping') {
    return jsonOut_({ ok: true, api: API_VERSION }, params.callback);
  }

  var template = HtmlService.createTemplateFromFile('Index');
  template.termsImageId = TERMS_IMAGE_ID;
  return template
    .evaluate()
    .setTitle('تسجيل العملاء')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * استقبال تسجيل من الصفحة اللي على GitHub Pages.
 * بيقبل JSON في الـ body، أو فورم عادي (application/x-www-form-urlencoded).
 * لو الطلب جاي من iframe (iframe=1) بيرجّع صفحة صغيرة بتبعت النتيجة للأب.
 */
function doPost(e) {
  var data = readPayload_(e);
  var result = submit_(data);
  result.api = API_VERSION;

  if (data && String(data.iframe || '') === '1') {
    return HtmlService.createHtmlOutput(iframeBridge_(result))
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  return jsonOut_(result, '');
}

/**
 * بتقرا بيانات الطلب من JSON أو من باراميترز الفورم.
 */
function readPayload_(e) {
  var out = {};
  try {
    if (e && e.postData && e.postData.contents) {
      var parsed = JSON.parse(e.postData.contents);
      if (parsed && typeof parsed === 'object') out = parsed;
    }
  } catch (err) {
    out = {};
  }
  var params = (e && e.parameter) || {};
  for (var k in params) {
    if (Object.prototype.hasOwnProperty.call(params, k) && out[k] === undefined) {
      out[k] = params[k];
    }
  }
  return out;
}

/**
 * بترجّع نص JSON، أو JSONP لو فيه callback آمن.
 */
function jsonOut_(obj, callback) {
  var body = JSON.stringify(obj);
  var cb = String(callback || '').trim();
  if (cb && /^[A-Za-z_$][A-Za-z0-9_$.]{0,80}$/.test(cb)) {
    return ContentService
      .createTextOutput(cb + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * صفحة صغيرة جوّه الـ iframe بتبعت نتيجة التسجيل للأب وتقفل نفسها بصريًا.
 */
function iframeBridge_(result) {
  var json = JSON.stringify(result).replace(/</g, '\\u003c');
  return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<title>تم</title></head><body>' +
    '<script>(function(){var payload=' + json + ';' +
    'try{window.parent.postMessage({source:"uberx-intake",payload:payload},"*");}catch(e){}' +
    '})();</script>' +
    '</body></html>';
}

/**
 * بتنضّف نص الخلية: تشيل المسافات الزيادة وتخلي السطر واحد.
 */
function cleanText_(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

/**
 * بترجّع صورة الشروط كـ data URL (لو فيه معرّف صورة متسجّل).
 */
function getTermsImage() {
  if (!TERMS_IMAGE_ID) {
    return { ok: false, reason: 'not_configured' };
  }
  try {
    var blob = DriveApp.getFileById(TERMS_IMAGE_ID).getBlob();
    var type = blob.getContentType() || 'image/png';
    if (type.indexOf('image/') !== 0) {
      return { ok: false, reason: 'not_an_image' };
    }
    return {
      ok: true,
      dataUrl: 'data:' + type + ';base64,' + Utilities.base64Encode(blob.getBytes())
    };
  } catch (err) {
    return { ok: false, reason: 'not_found' };
  }
}

/**
 * بتقرا الشروط من تاب الشروط وترجّعها مجموعات:
 * كل بند بعنوانه، وتحته سطور القواعد (❌ رفض / ✅ قبول).
 * القراءة وقت الطلب، فأي تعديل في التاب بيظهر في الفورم فورًا.
 */
function getTerms() {
  var image = null;
  if (TERMS_IMAGE_ID) {
    var img = getTermsImage();
    if (img && img.ok) image = img.dataUrl;
  }

  var groups = [];
  try {
    var ss = SpreadsheetApp.openById(TERMS_SHEET_ID);
    var sheet = ss.getSheetByName(TERMS_TAB) || ss.getSheets()[0];
    var lastRow = sheet.getLastRow();
    if (lastRow < 1) {
      return { ok: false, reason: 'empty_sheet', groups: [], image: image };
    }

    var values = sheet.getRange(1, 1, lastRow, 9).getValues();
    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var name = cleanText_(row[0]);
      var mark = cleanText_(row[2]);

      var parts = [];
      for (var c = 3; c < row.length; c++) {
        var cell = cleanText_(row[c]);
        if (cell) parts.push(cell);
      }
      var text = parts.join(' — ');

      if (name.charAt(0) === '#') {
        groups.push({
          title: name.replace(/^#+\s*/, ''),
          lines: []
        });
        if (text) {
          groups[groups.length - 1].lines.push({ label: '', mark: mark, text: text });
        }
        continue;
      }

      if (!groups.length) continue;
      if (!name && !text) continue;

      groups[groups.length - 1].lines.push({ label: name, mark: mark, text: text });
    }
  } catch (err) {
    return { ok: false, reason: 'terms_failed', groups: [], image: image };
  }

  return { ok: groups.length > 0, groups: groups, image: image };
}

/**
 * بتضيف سطر واحد في تاب البيانات.
 * data: { name, phone, car, termsAccepted, feeAccepted }
 */
function saveSubmission(data) {
  return submit_(data);
}

/**
 * التحقق والحفظ. بترجّع {ok:true, time} أو {ok:false, reason}.
 * نفس القواعد للصفحة القديمة والـ API.
 */
function submit_(data) {
  var name = String((data && data.name) || '').trim();
  var phone = String((data && data.phone) || '').trim();
  var car = String((data && data.car) || '').trim();

  var termsOk = data && (data.termsAccepted === true || data.termsAccepted === 'true');
  var feeOk = data && (data.feeAccepted === true || data.feeAccepted === 'true');

  if (!name || !phone || !car) {
    return { ok: false, reason: 'missing_fields' };
  }
  if (!termsOk) {
    return { ok: false, reason: 'terms_not_accepted' };
  }
  if (!feeOk) {
    return { ok: false, reason: 'fee_not_accepted' };
  }
  if (name.length > 100 || phone.length > 30 || car.length > 60) {
    return { ok: false, reason: 'too_long' };
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return { ok: false, reason: 'busy' };
  }

  try {
    var sheet = getDataSheet_();
    var stamp = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      'yyyy/MM/dd HH:mm:ss'
    );
    sheet.appendRow([name, phone, car, 'نعم', stamp, 'نعم']);
    return { ok: true, time: stamp };
  } catch (err) {
    return { ok: false, reason: 'save_failed' };
  } finally {
    lock.releaseLock();
  }
}

/**
 * بترجّع تاب البيانات، وتكتب سطر العناوين لو التاب فاضي
 * أو لو العمود الأخير في العناوين لسه فاضي.
 */
function getDataSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  } else {
    var lastCol = HEADERS.length;
    var lastHeader = String(sheet.getRange(1, lastCol).getValue() || '').trim();
    if (!lastHeader) {
      sheet.getRange(1, lastCol).setValue(HEADERS[lastCol - 1]);
    }
  }
  return sheet;
}
