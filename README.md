<p align="center"><img src="assets/banner.svg" alt="A customer file goes from 46% to 93% clean. The AI plans from 20 rows, the owner approves, and code cleans every row with every change logged." width="100%"></p>

> **Demo · fictional store, fictional customers.** Day 7 of my *7 Days · 7 Projects* challenge.

A small business uploads its customer file. Cities are spelled 42 ways, phones come in eight formats and in Arabic-Indic digits, dates could be day-first or month-first, and the same customer is in there twice, once as «هبة العلي» and once as «Hiba Al-Ali». Someone spends two days a month fixing it by hand, and next month it's broken again.

Here the AI reads **20 rows and a summary of each column, never the whole file**, and proposes a cleaning plan in plain Arabic. Nothing changes until the owner clicks *approve* in the email. Then code runs the plan on every row and returns a Google Sheet with four tabs: the clean file, a log of every changed cell, the rows it would not guess, and a summary. The approved plan is saved as a recipe: next month's file is cleaned the same way, with no one approving, and anything the recipe has never seen is reported instead of guessed.

## Documented as a case study

This project's documentation is written for the business owner, not for a developer: the problem in their words, before and after, three steps with no jargon, what stays in their hands. **[docs/case-study.md](docs/case-study.md)** (Arabic)

## Result of the real run

500 demo customers with planted problems, counted exactly ([`data/planted.json`](data/planted.json)), and the right answer for every row ([`data/truth.csv`](data/truth.csv)).

**Quality 46.4% → 92.9% · 38 of 40 duplicates removed, 0 wrong · 157 of 157 problem rows sent to review, 0 extra · 1,270 changes, every one logged.**

| | Month 1 · plan + approval | Month 2 · saved recipe, no one approving |
|---|---|---|
| Rows | 500 → 462 | 150 → 150 |
| Quality | 46.4% → 92.9% | 48.0% → 92.1% |
| Cells changed (all logged) | 1,270 | 364 |
| Rows sent to review | 157 | 53 |
| What the AI saw | 20 rows + a profile of each column | nothing: the recipe ran |
| Alerts | none | a new column «notes» and a new city (الرمثا, 3 spellings), left untouched |

The 2 duplicates not found have neither a valid phone nor a valid email: nothing reliable to match them on. The 7.1% left after cleaning is exactly the review tab: ambiguous dates, missing phones, broken emails. **It doesn't guess.**

<table><tr>
<td width="50%"><img src="assets/email-plan.png" alt="The plan email in Arabic: what is wrong with the file, 8 steps each with a one-line reason, the city mapping summarised, and a green button: approve and clean the file. A note says the AI saw 20 rows only."></td>
<td width="50%"><img src="assets/email-month2.png" alt="The month-2 result email: quality from 48% to 92.1%, with no one approving, and an orange box listing what the recipe did not cover: a new column notes and the city Ramtha written three ways, all left untouched for review."></td>
</tr><tr>
<td>1 · The plan, before anything changes</td>
<td>2 · Month 2: the recipe ran alone, and said what it didn't know</td>
</tr></table>

## The one rule

**The model plans. The code cleans.** The AI may only choose from seven operations (trim, Arabic digits → Latin, normalise phone, unify values, parse date, validate email, dedupe), and code checks every plan before the owner sees it:

- an operation not on the list is dropped;
- a mapping may only use values that really appear in the file;
- a dedupe on a column that is different on every row (an ID) is dropped, because it could never find anything. The first real plan tried exactly that.

And the engine never guesses: `7-12-2025` is 7 December or 12 July, so it goes to review untouched. A phone that isn't a Jordanian mobile goes to review, not "fixed".

## The workflow

<img src="assets/workflow.png" alt="The workflow's path. In: upload form or demo, read the file, config, find the client's saved recipe. No recipe (first file): profile columns from 20 rows, Gemini plans with 7 allowed steps, code checks the plan, draft recipe saved, plan emailed, wait for the owner's approval. Recipe found (later files): use the saved recipe with no approval, report new columns and values. Then both: clean every row with a change log and review list, quality score, Google Sheet with 4 tabs, recipe updated, result email." width="100%">

**Upload (form) or demo** → *Find saved recipe* →
- **no recipe:** profile the columns → Gemini plans → *Check plan* (code) → draft recipe → **plan emailed, wait for approval**
- **recipe found:** use it, and note any column it has never seen

→ *Clean every row* (code) → *Quality score* (code, measured separately from the cleaning) → Google Sheet with 4 tabs → recipe updated → result email.

**Stack:** n8n · Gemini · Google Sheets · Gmail · Supabase (recipes). The engine is JavaScript inside n8n, because n8n Cloud's Python can't import pandas. **The same engine in Python + pandas** is in [`cleaner/`](cleaner/), with 46 tests against the truth, for running outside n8n.

## What went wrong on the way

| What happened | Fix |
|---|---|
| The AI planned to dedupe on `customer_id`, different on every row: 0 duplicates would ever be found | *Check plan* drops a dedupe on a 100%-unique column |
| The AI matched duplicates on name + phone and missed «Hiba Al-Ali» = «هبة العلي» (26 of 33) | The prompt says not to match on names |
| Matching on email removed 3 customers who weren't duplicates: my generator had given two people the same email | Demo data fixed: unique emails, like real data. Rechecked: 0 wrong on phone, email or both |
| Month 2 flagged «جرش» as new: the AI hadn't mapped a value that was already correct | Unmapped values are saved as "kept as is", and listed in the plan email |
| «92.9%» showed as «%92.9» inside Arabic text | Wrapped in a left-to-right isolate |

## What it doesn't do

- **The customers are generated,** with problems planted on purpose. Real files have problems nobody planted.
- **Jordan only** for phones (+962 7X…). Other countries need another rule.
- **Duplicates need a phone or an email.** Two rows of the same person with neither are not found.
- **Hijri dates** are not parsed; they go to review as invalid.
- **One recipe per client name.** A different spelling of the client's name starts a new plan.

## Run it yourself

1. In Supabase, open **SQL Editor** and run [`dev/schema.sql`](dev/schema.sql).
2. In n8n, import [`workflow.json`](workflow.json). In **Config**, set `supabase_url` and `notify_email`.
3. Credentials: **Supabase** on the 3 Supabase nodes, **Google Sheets**, **Gmail**, and **n8n free credits** (or a Gemini key) on *Plan the cleaning (AI)*.
4. Publish the workflow (the approval link needs it), then run **Demo: month 1**. Approve the plan from the email. Then run **Demo: month 2**.
5. For your own file: open the form (*Upload file* → production URL), enter the client's name and upload the CSV.

To run the plan again from scratch, delete the client's row in `cleaning_recipes`.

Tests: `node dev/run-local.mjs` (the JavaScript engine against the truth) and `python -m pytest cleaner/tests -q` (the pandas engine). The workflow file is built from the sources with `npm install && node dev/build.mjs`; it contains no credentials or IDs, and [a check](scripts/check-clean.mjs) runs on every push.

## العربية

<div dir="rtl">

صاحب المشروع بيرفع ملف العملاء: مدن مكتوبة بـ42 شكل، هواتف بتمان صيغ وبأرقام هندية، تواريخ ما بتعرف إذا اليوم قبل الشهر، ونفس العميل مسجّل مرتين، مرة «هبة العلي» ومرة «Hiba Al-Ali».

الذكاء الاصطناعي بيشوف 20 سطر بس، وبيقترح خطة تنظيف بكلام بسيط. ما في شي بيتغيّر قبل ما صاحب المشروع يوافق من الإيميل. بعدها الكود بينفّذ الخطة على كل سطر، وبيطلع شيت فيه 4 صفحات: الملف النظيف، سجل بكل خلية تغيّرت، الأسطر اللي ما قدر يقرر فيها، وملخص. والخطة بتنحفظ كوصفة، وبتتطبّق الشهر الجاي لحالها، وأي شي جديد ما بتعرفه بتبلّغ عنه بدل ما تخمّن.

النتيجة: جودة الملف من 46% لـ 93%، وانحذف 38 مكرر من 40 بدون ولا غلطة، وكل تغيير مكتوب.

التوثيق هالمرة دراسة حالة لصاحب المشروع، مش للمبرمج: [docs/case-study.md](docs/case-study.md)

المشروع تجريبي على متجر وعملاء خياليين، وهو اليوم السابع والأخير من تحدي "7 أيام · 7 مشاريع".

</div>

---

<p align="center">Built by <a href="https://portfolio-mauve-seven-44.vercel.app/"><b>Tala Safadi</b></a>, AI Engineer · <a href="https://www.linkedin.com/in/talasfdi">LinkedIn</a><br>More systems: <a href="https://github.com/Sfditala/broker-listing-dedup">Broker Listing Dedup</a> · <a href="https://github.com/Sfditala/cod-order-guard">COD Order Guard</a> · <a href="https://github.com/Sfditala/receipt-vat-checker">Receipt VAT Checker</a> · <a href="https://github.com/Sfditala/parent-voice-report">Parent Voice Report</a> · <a href="https://github.com/Sfditala/blind-cv-screener">Blind CV Screener</a> · <a href="https://github.com/Sfditala/review-to-kitchen-report">Review to Kitchen Report</a></p>
