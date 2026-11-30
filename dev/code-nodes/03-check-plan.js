// The AI proposed a plan. Code checks it before anyone sees it: only allowed ops, only real columns,
// and a mapping may only use values that actually appear in the file. Then the approval email.
const cfg = $('Config').first().json;
const prof = $('Profile columns').first().json;
const j = $input.first().json;
const parts = j.content?.parts || j.candidates?.[0]?.content?.parts;
let plan = { summary_ar: '', steps: [] };
try { const t = Array.isArray(parts) ? parts.map((p) => p.text || '').join('') : String(j.text ?? '');
  plan = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { plan.summary_ar = 'الذكاء الاصطناعي ما رجّع خطة مفهومة.'; }
const cols = new Set(prof.columns);
const seen = Object.fromEntries(prof.profile.map((p) => [p.column, new Set(p.top.map((t) => t.value))]));
const dropped = [];
const steps = (plan.steps || []).filter((s) => {
  if (!cfg.allowed_ops.includes(s.op)) { dropped.push(`${s.op}: not an allowed step`); return false; }
  if (s.column !== '*' && !cols.has(s.column)) { dropped.push(`${s.op} on «${s.column}»: no such column`); return false; }
  if (s.op === 'unify_values') {
    const m = s.args?.mapping || {};
    for (const k of Object.keys(m)) if (!seen[s.column]?.has(k)) { delete m[k]; dropped.push(`mapping «${k}» in ${s.column}: not in the file`); }
    if (!Object.keys(m).length) return false;
    // Every value in the file that the AI did not map is kept as it is, and saved in the recipe as known:
    // next month it is not reported as new. The owner sees the list in the plan email.
    const targets = new Set(Object.values(m).map((v) => v.trim()));
    s.kept_as_is = [...new Set([...(seen[s.column] || [])].map((v) => v.trim()))].filter((v) => v && !(v in m) && !Object.keys(m).some((k) => k.trim() === v) && !targets.has(v));
    for (const v of s.kept_as_is) m[v] = v;
  }
  if (s.op === 'dedupe') {
    // A column where every row is different (an ID) can never find a duplicate: matching on it is a no-op
    const byCol = Object.fromEntries(prof.profile.map((p) => [p.column, p]));
    const useless = (s.args?.match_on || []).filter((c) => byCol[c] && byCol[c].distinct === prof.row_count);
    if (!(s.args?.match_on || []).length || useless.length) { dropped.push(`dedupe on «${useless.join(', ') || 'nothing'}»: every row is different there, so no duplicate could be found`); return false; }
  }
  return true;
});
const clean = { summary_ar: plan.summary_ar, steps };
const li = steps.map((s, i) => `<li><b>${s.column === '*' ? 'كل الأعمدة' : s.column}</b>: ${s.why_ar || s.op}${s.op === 'unify_values' ? ` <span style="color:#777">(${new Set(Object.values(s.args.mapping)).size} اسم موحّد)</span>${s.kept_as_is?.length ? `<br><span style="color:#b26a00">رح تضل زي ما هي: ${s.kept_as_is.join('، ')}</span>` : ''}` : ''}</li>`).join('');
const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:600px">
  <h2 style="margin:0 0 8px">خطة تنظيف ملف ${prof.client}</h2>
  <p>${prof.row_count} سطر · ${prof.columns.length} عمود</p>
  <p>${clean.summary_ar}</p>
  <ol>${li}</ol>
  <p style="color:#777;font-size:13px">ما في شي رح يتغيّر قبل موافقتك. وكل تغيير رح ينكتب بسجل، والأسطر اللي ما بنقدر نقرر فيها بترجعلك للمراجعة.</p>
  <p><a href="${$execution.resumeUrl}" style="background:#0a7a3d;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">✅ موافقة، نظّف الملف</a></p>
  <p style="color:#999;font-size:12px">الذكاء الاصطناعي شاف ${prof.sample.length} سطر بس من الملف، وملخص كل عمود.</p></div>`;
return [{ json: { client: prof.client, plan: clean, dropped, html, subject: `خطة تنظيف: ${prof.client} (${prof.row_count} سطر)` } }];
