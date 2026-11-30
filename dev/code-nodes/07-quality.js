// The quality score, before and after, measured here and not by the engine that did the cleaning.
// Each cell is checked for its kind (phone, date, email, city, name spacing); a duplicate row counts as bad.
const before = $('Read file').all().map((i) => i.json);
const res = $('Clean every row').first().json;
const p = $('Plan to run').first().json;
const after = res.clean_rows || [];
const PHONE = /^\+9627[789]\d{7}$/, DATE = /^\d{4}-\d{2}-\d{2}$/, EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
const cityStep = (p.plan.steps || []).find((s) => s.op === 'unify_values' && s.column === 'city');
const cities = new Set(Object.values(cityStep?.args?.mapping || {}));
const digits = (t) => String(t ?? '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(-9);
function score(rows) {
  if (!rows.length) return 0;
  const seen = new Set(); let good = 0, all = 0;
  for (const r of rows) {
    const key = digits(r.phone); const dup = key.length === 9 && seen.has(key); if (key.length === 9) seen.add(key);
    for (const [c, v0] of Object.entries(r)) {
      if (c === 'notes' || c === 'total_spent' || c === 'customer_id') continue;
      const v = String(v0 ?? '');
      const ok = !dup && (c === 'phone' ? PHONE.test(v) : c === 'signup_date' ? DATE.test(v) : c === 'email' ? EMAIL.test(v)
        : c === 'city' ? cities.has(v) : c === 'name' ? v !== '' && v === v.trim() && !/\s{2,}/.test(v) : true);
      all++; good += ok;
    }
  }
  return Math.round((good / all) * 1000) / 10;
}
const by = {};
for (const c of res.changes) by[c.rule.startsWith('مكرر') ? 'مكرر انحذف' : c.rule] = (by[c.rule.startsWith('مكرر') ? 'مكرر انحذف' : c.rule] || 0) + 1;
const why = {};
for (const r of res.review) why[r.reason] = (why[r.reason] || 0) + 1;
const q = { client: p.client, mode: p.mode, quality_before: score(before), quality_after: score(after),
  rows_before: before.length, rows_after: after.length, duplicates_removed: before.length - after.length,
  changes: res.changes.length, review_cells: res.review.length, review_rows: new Set(res.review.map((r) => r.customer_id)).size,
  by_rule: by, by_reason: why, alerts: res.alerts };
// The «الملخص» tab
q.summary = [
  ['جودة الملف قبل', `${q.quality_before}%`], ['جودة الملف بعد', `${q.quality_after}%`],
  ['عدد الأسطر قبل', q.rows_before], ['عدد الأسطر بعد', q.rows_after], ['مكرر انحذف', q.duplicates_removed],
  ['خلايا تغيّرت', q.changes], ['أسطر بحاجة مراجعة', q.review_rows],
  ...Object.entries(by).map(([k, v]) => [`تغيير: ${k}`, v]), ...Object.entries(why).map(([k, v]) => [`مراجعة: ${k}`, v]),
  ...res.alerts.map((a) => ['⚠️ تنبيه', a]),
].map(([k, v]) => ({ 'البند': k, 'القيمة': v }));
return [{ json: q }];
