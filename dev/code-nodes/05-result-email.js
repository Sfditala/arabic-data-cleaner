// The result, in plain Arabic for the business owner: quality before → after, and what changed.
const q = $('Quality score').first().json;
const res = $('Clean (Python)').first().json;
const by = {};
for (const c of res.changes || []) by[c.rule || c.column] = (by[c.rule || c.column] || 0) + 1;
const lines = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li>${k}: ${n}</li>`).join('');
const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:600px">
  <h2 style="margin:0">${q.client}: جودة الملف ${q.quality_before}% ← ${q.quality_after}%</h2>
  <p>${q.rows_before} سطر قبل · ${q.rows_after} بعد · انحذف ${q.duplicates_removed} مكرر · ${q.changes} تغيير · ${q.review} سطر بحاجة مراجعة</p>
  <ul>${lines}</ul>
  <p style="color:#777;font-size:13px">كل تغيير مكتوب بسجل التغييرات. الأسطر اللي ما قدرنا نقرر فيها (تاريخ غامض، رقم ناقص، إيميل غلط) ما انلمست، وهي بشيت "بحاجة مراجعة".</p></div>`;
return [{ json: { subject: `${q.client}: الملف نظيف (${q.quality_before}% ← ${q.quality_after}%)`, html } }];
