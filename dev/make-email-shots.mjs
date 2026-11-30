// Renders the plan email and the result email (from the real Code-node templates and the numbers of
// runs #269 and #270) to assets/*.png for the README.   node dev/make-email-shots.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const code = (f) => readFileSync(join(here, 'code-nodes', f), 'utf8');
const run = (src, $, extra = {}) => new Function('$', '$input', '$execution', '$now', src)($, extra.$input, { resumeUrl: '#' }, { toISO: () => '' })[0].json;

// Month 2 result (run #270)
const q2 = { client: 'متجر تجريبي', mode: 'recipe', quality_before: 48, quality_after: 92.1, rows_before: 150, rows_after: 150, duplicates_removed: 0, changes: 364, review_rows: 53,
  by_rule: { 'رقم الهاتف بصيغة دولية': 124, 'توحيد الاسم': 119, 'توحيد صيغة التاريخ': 65, 'أرقام هندية ← عادية': 30, 'فراغات زيادة': 26 },
  by_reason: { 'التاريخ غامض: اليوم والشهر ممكن يتبادلوا': 29, 'قيمة جديدة مش بالوصفة': 9, 'إيميل مش صحيح': 6, 'رقم هاتف مش صحيح': 5, 'رقم الهاتف فاضي': 5, 'التاريخ مش صحيح': 5 },
  alerts: ['عمود جديد «notes» ما كان بالملف الأول: ما انلمس', '«رمثا» بعمود city (7 سطر): قيمة جديدة ما بتغطيها الوصفة، تركناها للمراجعة', '«الرمثا» بعمود city (1 سطر): قيمة جديدة ما بتغطيها الوصفة، تركناها للمراجعة', '«Ramtha» بعمود city (1 سطر): قيمة جديدة ما بتغطيها الوصفة، تركناها للمراجعة'] };
// Month 1 result (run #269)
const q1 = { client: 'متجر تجريبي', mode: 'first', quality_before: 46.4, quality_after: 92.9, rows_before: 500, rows_after: 462, duplicates_removed: 38, changes: 1270, review_rows: 157,
  by_rule: { 'رقم الهاتف بصيغة دولية': 409, 'توحيد الاسم': 377, 'توحيد صيغة التاريخ': 205, 'أرقام هندية ← عادية': 144, 'فراغات زيادة': 97, 'مكرر انحذف': 38 },
  by_reason: { 'التاريخ غامض: اليوم والشهر ممكن يتبادلوا': 102, 'إيميل مش صحيح': 26, 'رقم هاتف مش صحيح': 20, 'رقم الهاتف فاضي': 19, 'التاريخ مش صحيح': 6 }, alerts: [] };
const result = (q) => run(code('09-result-email.js'), (n) => ({ first: () => ({ json: n === 'Quality score' ? q : n === 'Create spreadsheet' ? { spreadsheetId: 'demo' } : { runs: 1 } }) })).html;

// The plan email, from the plan of run #269
const plan = { summary_ar: 'الملف يحتوي على تكرار في بيانات الزبائن، بالإضافة إلى كتابة أسماء المدن بطرق مختلفة وباللغتين العربية والإنجليزية، ووجود أرقام وتواريخ مكتوبة بالأرقام الهندية (٠١٢٣).',
  steps: [
    { column: '*', op: 'arabic_digits_to_latin', why_ar: 'لتحويل الأرقام الهندية إلى أرقام لاتينية لتوحيد التنسيق.' },
    { column: '*', op: 'trim', why_ar: 'لإزالة المسافات الزائدة في بداية ونهاية النصوص وبين الكلمات.' },
    { column: 'phone', op: 'normalize_phone', why_ar: 'لتوحيد أرقام الهواتف لتصبح بالصيغة الدولية +962.' },
    { column: 'city', op: 'unify_values', args: { mapping: Object.fromEntries(['Aman', 'AMMAN', 'Amman', 'amman', 'امان', 'عمَان', 'عمّان', 'Amman, Jordan', 'عمان/الاردن', 'عمان العاصمة', 'عمّان - الأردن'].map((k) => [k, 'عمان'])
      .concat([['Irbid', 'إربد'], ['Zarqa', 'الزرقاء'], ['Aqaba', 'العقبة'], ['Salt', 'السلط'], ['Madaba', 'مادبا'], ['Jerash', 'جرش'], ['Karak', 'الكرك']])) }, why_ar: 'لدمج أسماء المدن المكتوبة بطرق مختلفة أو بالإنجليزية تحت اسم واحد بالعربي.' },
    { column: 'signup_date', op: 'parse_date', why_ar: 'لتحويل تواريخ التسجيل إلى صيغة موحدة ومعالجة التواريخ غير الواضحة.' },
    { column: 'email', op: 'validate_email', why_ar: 'للتأكد من صحة صيغة البريد الإلكتروني واستبعاد العناوين الخاطئة.' },
    { column: 'customer_id', op: 'dedupe', args: { match_on: ['phone'] }, why_ar: 'لحذف السجلات المكررة بناءً على رقم الهاتف.' },
    { column: 'customer_id', op: 'dedupe', args: { match_on: ['email'] }, why_ar: 'لحذف السجلات المكررة بناءً على البريد الإلكتروني.' }] };
const prof = { client: 'متجر تجريبي', row_count: 500, columns: ['customer_id', 'name', 'phone', 'city', 'email', 'signup_date', 'total_spent'], sample: new Array(20).fill({}),
  profile: [{ column: 'city', distinct: 42, top: Object.keys(plan.steps[3].args.mapping).map((value) => ({ value })) }, { column: 'phone', distinct: 476, top: [] }, { column: 'email', distinct: 466, top: [] }, { column: 'customer_id', distinct: 500, top: [] }] };
const cfg = { allowed_ops: ['trim', 'arabic_digits_to_latin', 'normalize_phone', 'unify_values', 'parse_date', 'validate_email', 'dedupe'] };
const planHtml = run(code('03-check-plan.js'), (n) => ({ first: () => ({ json: n === 'Config' ? cfg : prof }) }), { $input: { first: () => ({ json: { text: JSON.stringify(plan) } }) } }).html;

const frame = (subject, html) => `<!doctype html><html><head><meta charset="utf8"><style>body{margin:0;background:#f1f3f4;font-family:Tahoma,Arial,sans-serif}
.mail{width:720px;margin:24px auto;background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.15);padding:28px 36px}
.sub{font-size:20px;color:#202124;margin-bottom:18px;direction:rtl;text-align:right}</style></head><body><div class="mail"><div class="sub">${subject}</div>${html}</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 2 });
for (const [file, subject, html] of [['email-plan.png', 'خطة تنظيف: متجر تجريبي (500 سطر)', planHtml],
  ['email-result.png', 'متجر تجريبي: الملف نظيف · جودته من \u206646.4%\u2069 لـ \u206692.9%\u2069', result(q1)], ['email-month2.png', 'متجر تجريبي: الملف نظيف · جودته من \u206648%\u2069 لـ \u206692.1%\u2069', result(q2)]]) {
  await page.setContent(frame(subject, html));
  const h = await page.evaluate(() => document.querySelector('.mail').getBoundingClientRect().bottom + 24);
  await page.setViewportSize({ width: 800, height: Math.ceil(h) });
  await page.screenshot({ path: join(here, '..', 'assets', file) });
}
await browser.close();
console.log('assets/email-plan.png, email-result.png, email-month2.png');
