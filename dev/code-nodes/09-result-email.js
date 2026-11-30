// The result, in plain Arabic for the business owner.
const q = $('Quality score').first().json;
// \u2066…\u2069 (a left-to-right isolate) keeps "92.9%" from showing as "%92.9" inside Arabic text
const pct = (n) => `\u2066${n}%\u2069`;
const sheet = `https://docs.google.com/spreadsheets/d/${$('Create spreadsheet').first().json.spreadsheetId}`;
const li = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li>${k}: <b>${n}</b></li>`).join('');
const alerts = q.alerts.length ? `<div style="background:#fff4e5;border-right:4px solid #f0a500;padding:10px 14px;margin:14px 0"><b>⚠️ شغلات ما بتغطيها الوصفة، تركناها زي ما هي:</b><ul>${q.alerts.map((a) => `<li>${a}</li>`).join('')}</ul></div>` : '';
const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:620px">
  <p style="color:#777;margin:0">${q.mode === 'first' ? 'أول ملف، بالخطة اللي وافقتي عليها' : 'ملف جديد، بالوصفة المحفوظة، بدون تدخّل'}</p>
  <h2 style="margin:4px 0 12px">${q.client}: جودة الملف من ${pct(q.quality_before)} لـ ${pct(q.quality_after)}</h2>
  <p>${q.rows_before} سطر ← ${q.rows_after} · انحذف ${q.duplicates_removed} مكرر · تغيّرت ${q.changes} خلية · ${q.review_rows} سطر بحاجة مراجعة</p>
  ${alerts}
  <p><b>شو تغيّر</b></p><ul>${li(q.by_rule)}</ul>
  <p><b>شو ضل بحاجة مراجعة</b> (ما انلمس، لأنه ما في جواب أكيد)</p><ul>${li(q.by_reason)}</ul>
  <p><a href="${sheet}" style="background:#0a7a3d;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">افتح الملف النظيف</a></p>
  <p style="color:#999;font-size:12px">بالملف 4 صفحات: النظيف · سجل التغييرات (كل خلية تغيّرت، قبل وبعد) · بحاجة مراجعة · الملخص.</p></div>`;
return [{ json: { subject: `${q.client}: الملف نظيف · جودته من ${pct(q.quality_before)} لـ ${pct(q.quality_after)}`, html,
  recipe_patch: q.mode === 'first'
    ? { status: 'approved', approved_at: $now.toISO(), quality_before: q.quality_before, quality_after: q.quality_after, runs: 1, last_run_at: $now.toISO() }
    : { runs: $('Plan to run').first().json.runs + 1, last_run_at: $now.toISO() } } }];
