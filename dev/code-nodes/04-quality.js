// The quality score, before and after, measured here and not by the engine that did the cleaning.
// A cell counts as good if it passes the check for its kind; a duplicate row counts against every cell.
const cfg = $('Config').first().json;
const before = $('Read file').all().map((i) => i.json);
const res = $input.first().json;               // the engine's answer
const after = res.clean_rows || [];
const PHONE = /^\+9627[789]\d{7}$/, DATE = /^\d{4}-\d{2}-\d{2}$/, EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
const cities = new Set(Object.values((($('Check plan').first().json.plan.steps || []).find((s) => s.column === 'city' && s.op === 'unify_values') || { args: { mapping: {} } }).args.mapping));
function score(rows) {
  if (!rows.length) return 0;
  const phones = rows.map((r) => String(r.phone ?? ''));
  const dupes = phones.filter((p, i) => p && phones.indexOf(p) !== i).length;
  let good = 0, all = 0;
  for (const r of rows) for (const [c, v0] of Object.entries(r)) {
    const v = String(v0 ?? '');
    const ok = c === 'phone' ? PHONE.test(v) : c === 'signup_date' ? DATE.test(v) && !isNaN(new Date(v)) : c === 'email' ? EMAIL.test(v)
      : c === 'city' ? cities.has(v) : c === 'name' ? v === v.trim() && !/\s{2,}/.test(v) : true;
    all++; good += ok;
  }
  return Math.round(((good - dupes * Object.keys(rows[0]).length) / all) * 1000) / 10;
}
const q0 = score(before), q1 = score(after);
return [{ json: { client: $('Check plan').first().json.client, quality_before: q0, quality_after: q1,
  rows_before: before.length, rows_after: after.length, changes: (res.changes || []).length, review: (res.review || []).length,
  duplicates_removed: before.length - after.length } }];
