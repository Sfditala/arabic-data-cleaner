// The cleaning engine: runs an approved plan on every row. Shared by the first run and the monthly run.
// Rule: no silent change. Every cell that changes is logged; what can't be fixed with certainty is left
// as it was and goes to review, with the reason.
const IND = '٠١٢٣٤٥٦٧٨٩';
const toLatinDigits = (t) => String(t ?? '').replace(/[٠-٩]/g, (d) => String(IND.indexOf(d)));
const trimText = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
// A key for comparing Arabic text, never written to the clean file: no tashkeel, one alef, ة→ه, ى→ي
const arabicKey = (t) => trimText(String(t ?? '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')).toLowerCase();
function normalizePhone(t) {
  let d = toLatinDigits(t).replace(/\D/g, '');
  if (d.startsWith('00962')) d = d.slice(5); else if (d.startsWith('962')) d = d.slice(3); else if (d.startsWith('0')) d = d.slice(1);
  return /^7[789]\d{7}$/.test(d) ? '+962' + d : null;
}
function parseDate(t) {
  const s = toLatinDigits(t).trim();
  let y, m, d, x;
  if ((x = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) [y, m, d] = [+x[1], +x[2], +x[3]];
  else if ((x = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) {
    [d, m, y] = [+x[1], +x[2], +x[3]];
    if (d <= 12 && m <= 12 && d !== m) return [null, 'ambiguous'];   // 03/07: March or July? never guessed
  } else return [null, 'invalid'];
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return [null, 'invalid'];   // 31/02
  return [`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, null];
}
const isValidEmail = (t) => /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(String(t ?? ''));
const REASON = { ambiguous: 'التاريخ غامض: اليوم والشهر ممكن يتبادلوا', invalid: 'التاريخ مش صحيح' };

function runPlan(rawRows, plan, opts = {}) {
  const idCol = Object.keys(rawRows[0] || {})[0];
  let rows = rawRows.map((r) => ({ ...r }));
  const changes = [], review = [], alerts = [];
  const set = (r, col, val, rule) => { if (String(r[col] ?? '') !== String(val ?? '')) { changes.push({ customer_id: r[idCol], column: col, before: r[col], after: val, rule }); r[col] = val; } };
  const flag = (r, col, reason) => review.push({ customer_id: r[idCol], column: col, value: r[col], reason });
  for (const s of plan.steps || []) {
    const cols = s.column === '*' ? Object.keys(rows[0] || {}).filter((c) => c !== idCol) : [s.column];
    for (const col of cols) {
      if (rows.length && !(col in rows[0])) { alerts.push(`العمود «${col}» مش موجود بالملف`); continue; }
      if (s.op === 'arabic_digits_to_latin') rows.forEach((r) => set(r, col, toLatinDigits(r[col]), 'أرقام هندية ← عادية'));
      else if (s.op === 'trim') rows.forEach((r) => set(r, col, trimText(r[col]), 'فراغات زيادة'));
      else if (s.op === 'normalize_phone') rows.forEach((r) => { const p = normalizePhone(r[col]); if (p) set(r, col, p, 'رقم الهاتف بصيغة دولية'); else flag(r, col, r[col] ? 'رقم هاتف مش صحيح' : 'رقم الهاتف فاضي'); });
      else if (s.op === 'unify_values') {
        const map = {}; for (const [k, v] of Object.entries(s.args?.mapping || {})) map[trimText(k)] = v;
        const known = new Set(Object.values(map));
        const unseen = {};
        rows.forEach((r) => { const v = trimText(r[col]);
          if (map[v] !== undefined) set(r, col, map[v], 'توحيد الاسم');
          else if (v && !known.has(v)) { flag(r, col, 'قيمة جديدة مش بالوصفة'); unseen[v] = (unseen[v] || 0) + 1; } });
        for (const [v, n] of Object.entries(unseen)) alerts.push(`«${v}» بعمود ${col} (${n} سطر): قيمة جديدة ما بتغطيها الوصفة، تركناها للمراجعة`);
      }
      else if (s.op === 'parse_date') rows.forEach((r) => { if (!String(r[col] ?? '').trim()) return; const [iso, why] = parseDate(r[col]); if (iso) set(r, col, iso, 'توحيد صيغة التاريخ'); else flag(r, col, REASON[why]); });
      else if (s.op === 'validate_email') rows.forEach((r) => { if (!isValidEmail(r[col])) flag(r, col, r[col] ? 'إيميل مش صحيح' : 'الإيميل فاضي'); });
      else if (s.op === 'dedupe') {
        const on = s.args?.match_on?.length ? s.args.match_on : [col];
        const first = {}, keep = [];
        for (const r of rows) {
          const vals = on.map((c) => (c === 'phone' ? normalizePhone(r[c]) : arabicKey(r[c])));
          if (vals.some((v) => !v)) { keep.push(r); continue; }   // an empty or invalid key matches nothing
          const k = vals.join('|');
          if (first[k]) changes.push({ customer_id: r[idCol], column: '*', before: r.name ?? '', after: '', rule: `مكرر: نفس ${on.join(' و')} زي ${first[k]}` });
          else { first[k] = r[idCol]; keep.push(r); }
        }
        rows = keep;
      }
    }
  }
  return { clean_rows: rows, changes, review, alerts };
}
