// The four tabs of the result spreadsheet, as rows. One Code node per tab, picked by TAB below.
const res = $('Clean every row').first().json;
const q = $('Quality score').first().json;
const TAB = '__TAB__';
let out;
if (TAB === 'clean') out = res.clean_rows;
else if (TAB === 'changes') out = res.changes.map((c) => ({ 'رقم العميل': c.customer_id, 'العمود': c.column, 'قبل': c.before, 'بعد': c.after, 'شو صار': c.rule }));
else if (TAB === 'review') out = res.review.map((r) => ({ 'رقم العميل': r.customer_id, 'العمود': r.column, 'القيمة': r.value, 'السبب': r.reason }));
else out = [
  ['جودة الملف قبل', `${q.quality_before}%`], ['جودة الملف بعد', `${q.quality_after}%`],
  ['عدد الأسطر قبل', q.rows_before], ['عدد الأسطر بعد', q.rows_after], ['مكرر انحذف', q.duplicates_removed],
  ['خلايا تغيّرت', q.changes], ['أسطر بحاجة مراجعة', q.review_rows],
  ...Object.entries(q.by_rule).map(([k, v]) => [`تغيير: ${k}`, v]), ...Object.entries(q.by_reason).map(([k, v]) => [`مراجعة: ${k}`, v]),
  ...q.alerts.map((a) => ['⚠️ تنبيه', a]),
].map(([k, v]) => ({ 'البند': k, 'القيمة': v }));
if (!out.length) out = [{ 'ملاحظة': 'ما في شي هون' }];
return out.map((json) => ({ json }));
