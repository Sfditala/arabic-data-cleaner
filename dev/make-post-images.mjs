// LinkedIn carousel for Day 7, in Eng.Tala Al Safadi's brand (Night Bento + Crimson Stage CTA).
// 5 slides, 1080×1350, rendered at 2× → assets/post/day7-*.png and assets/post/day7-carousel.pdf
//   node dev/make-post-images.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const MIME = { png: 'image/png', jpg: 'image/jpeg', ttf: 'font/ttf' };
// Embedded as data URIs: a page set with setContent can't read file:// URLs
const data = (p) => `data:${MIME[p.split('.').pop()]};base64,${readFileSync(join(root, p)).toString('base64')}`;
const font = (family, file, extra = '') => `@font-face{font-family:'${family}';src:url(${data('dev/fonts/' + file)});${extra}}`;
const TOTAL = 5;

const CSS = `
${font('Manrope', 'Manrope.ttf', 'font-weight:200 800')}
${font('Playfair', 'PlayfairItalic.ttf', 'font-style:italic;font-weight:400 900')}
${font('VT323', 'VT323.ttf')}
${font('JetBrains', 'JetBrainsMono.ttf', 'font-weight:100 800')}
${font('Plex Arabic', 'PlexArabic-400.ttf', 'font-weight:400')}
${font('Plex Arabic', 'PlexArabic-600.ttf', 'font-weight:600')}
${font('Plex Arabic', 'PlexArabic-700.ttf', 'font-weight:700')}
:root{--night:#0B0A0D;--ink:#121014;--card:#17141B;--line:#2A232B;--white:#F7F3F1;--paper:#FFFDFB;
  --wine:#3F0711;--deep:#7E0C20;--crimson:#B3122E;--red:#E0314F;--pink:#FF6D86;--muted:#8F878D;--green:#3DDC97;--amber:#FFB547}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:Manrope,sans-serif;color:var(--white);background:var(--night)}
.bg{position:absolute;inset:0;background:radial-gradient(900px 700px at 100% 0%,rgba(126,12,32,.35),transparent 70%),var(--night)}
.bg:after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(247,243,241,.06) 1.4px,transparent 1.5px);background-size:32px 32px}
.stage{position:absolute;inset:0;background:linear-gradient(160deg,#3F0711 0%,#7E0C20 100%)}
.stage:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.025) 0 22px,transparent 22px 44px)}
.wrap{position:absolute;inset:72px 72px 150px;display:flex;flex-direction:column}
.tag{font-family:VT323;font-size:40px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.tag .p{color:var(--pink)}
.chip{display:inline-block;font-family:VT323;font-size:32px;letter-spacing:.04em;padding:2px 14px;border:1.5px solid var(--line);border-radius:10px;color:var(--muted);background:var(--card)}
h1{font-weight:800;letter-spacing:-.035em;line-height:.98;color:var(--white)}
h1 i{font-family:Playfair;font-style:italic;font-weight:600;color:var(--pink);letter-spacing:-.01em;font-size:1.05em}
.ar{font-family:'Plex Arabic';direction:rtl;text-align:right;opacity:.85;line-height:1.6}
.card{background:var(--card);border:1.5px solid var(--line);border-radius:28px;padding:36px 40px}
.card.hi{border-top:4px solid var(--red)}
.ct{font-weight:700;font-size:36px;letter-spacing:-.02em}
.cx{font-weight:500;font-size:28px;line-height:1.4;color:#d9d2d0}
.mono{font-family:JetBrains;font-size:25px;line-height:1.6}
.k{color:var(--pink)}.c{color:var(--muted)}
.foot{position:absolute;left:72px;right:72px;bottom:48px}
.bar{position:relative;height:2px;background:rgba(143,135,141,.45);margin-bottom:18px}
.bar span{position:absolute;left:0;top:0;height:2px;background:var(--red)}
.bar b{position:absolute;top:-5px;width:12px;height:12px;border-radius:50%;background:var(--red);box-shadow:0 0 12px var(--red)}
.fr{display:flex;justify-content:space-between;font-family:VT323;font-size:30px;color:var(--muted)}
.log{font-family:JetBrains;font-size:28px;line-height:1.5;color:#d9d2d0}
.log .t{color:var(--muted)}.log .b{color:var(--amber)}
.row{display:grid;grid-template-columns:150px 1fr 1fr;gap:0;font-size:30px;border-top:1.5px solid var(--line)}.row div{padding:24px 16px}.row .h{color:var(--muted);font-family:VT323;font-size:28px}
.bubble{background:#212121;border-radius:18px;padding:18px 24px;font-family:'Plex Arabic';direction:rtl;text-align:right;font-size:28px;line-height:1.55;color:#f1f1f1}
`;
const foot = (n) => { const pct = (n / TOTAL) * 100;
  return `<div class="foot"><div class="bar"><span style="width:${pct}%"></span><b style="left:calc(${pct}% - 6px)"></b></div>
  <div class="fr"><span>// Eng.Tala Al Safadi</span><span>${String(n).padStart(2, '0')}/${String(TOTAL).padStart(2, '0')}</span></div></div>`; };

const slides = [
  // 01 · Hook
  `<div class="bg"></div><div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:center"><div class="tag"><span class="p">&gt;</span> DAY 07 · ARABIC DATA CLEANER</div><span class="chip">DEMO · SAMPLE DATA</span></div>
    <h1 style="font-size:104px;margin-top:40px">From 46%<br>to <i>93% clean</i>.</h1>
    <img src="${data('assets/email-result.png')}" style="width:100%;height:330px;object-fit:cover;object-position:right 12%;border-radius:24px;border:1.5px solid var(--line);display:block;margin-top:44px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px;align-items:start">
      <div style="display:contents">
        <div class="card hi" style="padding:26px 30px"><div style="font-family:VT323;font-size:30px;color:var(--amber)">THE AI SAW</div><div style="font-weight:800;font-size:72px;line-height:1">20<span style="color:var(--muted);font-size:40px"> rows</span></div><div class="cx" style="font-size:24px">of 500. Never the whole file.</div></div>
        <div class="card" style="padding:26px 30px"><div style="font-family:VT323;font-size:30px;color:var(--green)">EVERY CHANGE</div><div style="font-weight:800;font-size:72px;line-height:1">1,270</div><div class="cx" style="font-size:24px">cells, each one logged, before and after.</div></div>
      </div>
    </div></div>${foot(1)}`,

  // 02 · The rule
  `<div class="bg"></div><div class="wrap">
    <div class="tag"><span class="p">&gt;</span> THE ONE RULE</div>
    <h1 style="font-size:84px;margin-top:32px;line-height:1.02;letter-spacing:-.03em">The model plans.<br>The code <i>cleans</i>.</h1>
    <div style="display:grid;grid-template-columns:5fr 7fr;gap:24px;margin-top:48px">
      <div class="card"><div class="ct">Gemini</div><div class="cx" style="margin-top:14px">Reads 20 rows + a profile of each column. Picks from 7 allowed steps. Writes the plan in plain Arabic.</div></div>
      <div class="card hi"><div class="ct">Code</div><div class="mono" style="margin-top:16px">step not allowed → <span class="k">dropped</span><br>value not in file → <span class="k">dropped</span><br>dedupe on an ID → <span class="k">dropped</span><br>every row → <span class="k">cleaned + logged</span></div></div>
    </div>
    <div class="card" style="margin-top:24px;padding:28px 36px"><div class="ct">And in between: a person</div><div class="cx" style="margin-top:10px">Nothing changes until the owner clicks approve in the email. Then the plan is saved as a recipe, and next month runs alone.</div></div>
    <div class="card" style="margin-top:24px;padding:24px 34px"><div style="font-family:VT323;font-size:30px;color:var(--muted)">THE ONLY 7 STEPS A PLAN MAY USE</div>
      <div class="mono" style="font-size:24px;margin-top:6px">trim · <span class="k">arabic_digits_to_latin</span> · normalize_phone<br><span class="k">unify_values</span> · parse_date · validate_email · <span class="k">dedupe</span></div></div>
    <div class="ar" style="font-size:27px;margin-top:28px">الموديل بيخطّط، والكود بينظّف. وما في شي بيتغيّر قبل موافقة صاحب المشروع.</div>
  </div>${foot(2)}`,

  // 03 · It doesn't guess
  `<div class="bg"></div><div class="wrap">
    <div class="tag"><span class="p">&gt;</span> IT DOESN'T GUESS</div>
    <h1 style="font-size:76px;margin-top:32px;line-height:1.02;letter-spacing:-.03em">When there's no sure answer,<br>it <i>doesn't touch it</i>.</h1>
    <div class="card" style="margin-top:40px;padding:10px 20px">
      <div class="row" style="border-top:none"><div class="h">FIELD</div><div class="h">BEFORE</div><div class="h">AFTER</div></div>
      <div class="row"><div class="h">PHONE</div><div class="ar" style="text-align:left;opacity:1">٠٧٩٢٢١٤٤٨٠</div><div class="mono" style="font-size:24px;color:var(--green)">+962792214480</div></div>
      <div class="row"><div class="h">CITY</div><div class="ar" style="text-align:left;opacity:1">عمان العاصمة</div><div class="ar" style="text-align:left;opacity:1;color:var(--green)">عمّان</div></div>
      <div class="row"><div class="h">NAME</div><div class="mono" style="font-size:24px">"  علي  سليمان "</div><div class="ar" style="text-align:left;opacity:1;color:var(--green)">علي سليمان</div></div>
      <div class="row"><div class="h">DATE</div><div class="mono" style="font-size:24px">7-12-2025</div><div class="cx" style="font-size:23px;color:var(--amber)">untouched → review<br><span style="color:var(--muted)">7 Dec or 12 Jul?</span></div></div>
    </div>
    <div class="card hi" style="margin-top:24px;padding:26px 34px"><div class="cx">Month 2, no one approving: a new column and a new city (الرمثا) appeared. Left untouched, and the owner got an alert.</div></div>
  </div>${foot(3)}`,

  // 04 · Results
  `<div class="bg"></div><div class="wrap">
    <div class="tag"><span class="p">&gt;</span> DOCUMENTED AS A CASE STUDY</div>
    <h1 style="font-size:76px;margin-top:32px;line-height:1.02;letter-spacing:-.03em">500 customers.<br>Problems planted, <i>counted</i>.</h1>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:44px">
      <div class="card hi" style="padding:26px 30px"><div style="font-weight:800;font-size:92px;line-height:1;letter-spacing:-.04em">38<span style="color:var(--muted)">/40</span></div><div class="cx" style="font-size:25px">duplicates removed, 0 wrong</div></div>
      <div class="card" style="padding:26px 30px"><div style="font-weight:800;font-size:92px;line-height:1;letter-spacing:-.04em">157<span style="color:var(--muted)">/157</span></div><div class="cx" style="font-size:25px">problem rows sent to review, 0 extra</div></div>
      <div class="card" style="padding:26px 30px"><div style="font-weight:800;font-size:92px;line-height:1;letter-spacing:-.04em">42<span style="color:var(--muted)">→8</span></div><div class="cx" style="font-size:25px">ways to write 8 cities</div></div>
      <div class="card" style="padding:26px 30px"><div style="font-weight:800;font-size:92px;line-height:1;letter-spacing:-.04em">0</div><div class="cx" style="font-size:25px">silent changes</div></div>
    </div>
    <div class="card hi" style="margin-top:20px;padding:26px 30px;display:flex;align-items:center;gap:28px"><div style="font-weight:800;font-size:64px;line-height:1;letter-spacing:-.03em;white-space:nowrap">48→92%</div><div class="cx" style="font-size:25px">Month 2, 150 new customers: the saved recipe ran alone. Nobody approved, nothing guessed.</div></div>
    <div class="cx" style="font-size:24px;color:var(--muted);margin-top:24px">Fictional store. Real files have problems nobody planted.</div>
  </div>${foot(4)}`,

  // 05 · CTA (Crimson Stage)
  `<div class="stage"></div><div class="wrap" style="justify-content:center">
    <div class="tag" style="color:#F7F3F1;opacity:.75"><span style="color:#fff">&gt;</span> AUTOMATION · DATA QUALITY</div>
    <h1 style="font-size:96px;margin-top:36px">Two days a month<br>fixing the <i style="color:#fff">same file</i>?</h1>
    <div class="card" style="margin-top:56px;background:var(--white);border:none;color:var(--ink)">
      <div class="ct" style="color:var(--ink)">I build checks like this for your data.</div>
      <div class="cx" style="color:#5E575D;margin-top:10px">Free audit: what to automate first.</div>
      <div style="margin-top:28px;display:flex;align-items:center;gap:20px">
        <span style="font-family:VT323;font-size:56px;color:var(--ink);background:#fff;border:3px solid var(--ink);border-bottom-width:10px;border-radius:14px;padding:0 26px">[ AUDIT ]</span>
        <span class="cx" style="color:#5E575D">send me the word</span></div>
    </div>
    <div class="ar" style="font-size:30px;margin-top:40px;color:#F7F3F1">ابعتلي كلمة AUDIT، وبنشوف شو الإشي اللي بيستاهل يتأتمت أول بشغلك.</div>
  </div>${foot(5)}`,
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
for (const [i, html] of slides.entries()) {
  await page.setContent(`<!doctype html><html><head><meta charset="utf8"><style>${CSS}</style></head><body>${html}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(root, 'assets', 'post', `day7-${i + 1}.png`) });
}
// LinkedIn carousels upload as a PDF document
const pdfPage = await browser.newPage();
await pdfPage.setContent(`<!doctype html><html><head><meta charset="utf8"><style>@page{size:1080px 1350px;margin:0}body{margin:0}img{display:block;width:1080px;height:1350px;page-break-after:always}</style></head><body>${slides.map((_, i) => `<img src="${data(`assets/post/day7-${i + 1}.png`)}">`).join('')}</body></html>`);
await pdfPage.pdf({ path: join(root, 'assets', 'post', 'day7-carousel.pdf'), width: '1080px', height: '1350px', printBackground: true });
await browser.close();
console.log(`${slides.length} slides + PDF → assets/post/`);
