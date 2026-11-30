// Draws assets/workflow.png: the workflow's path as a readable diagram (the n8n canvas is one long line).
//   node dev/make-diagram.mjs
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const box = (t, s = '', k = '') => `<div class="b ${k}"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
const arrow = '<div class="a">→</div>';
const html = `<!doctype html><html><head><meta charset="utf8"><style>
body{margin:0;background:#0d1117;font-family:Segoe UI,Inter,Helvetica,Arial,sans-serif;color:#e6edf3;width:1400px}
.wrap{padding:36px 40px}.row{display:flex;align-items:center;gap:10px;margin:14px 0}
.lbl{font-family:Consolas,Menlo,monospace;font-size:14px;color:#8b949e;width:150px;flex:none}
.b{border:1.5px solid #30363d;background:#161b22;border-radius:12px;padding:12px 14px;min-width:120px}
.b .t{font-size:16px;font-weight:600}.b .s{font-size:12.5px;color:#8b949e;margin-top:3px}
.ai{border-color:#a371f7}.ai .t{color:#d2a8ff}.code{border-color:#3fb950}.code .t{color:#7ee787}.you{border-color:#f0a500}.you .t{color:#ffc55a}.out{border-color:#58a6ff}.out .t{color:#79c0ff}
.a{color:#6e7681;font-size:22px}.leg{display:flex;gap:22px;margin-top:22px;font-size:13px;color:#8b949e}.leg span{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
h3{margin:0 0 6px;font-size:15px;color:#8b949e;font-weight:500}
</style></head><body><div class="wrap">
<div class="row"><div class="lbl">IN</div>${box('Upload file', 'form: client + CSV')}<div class="a">/</div>${box('Demo', 'month 1 · month 2')}${arrow}${box('Read file')}${arrow}${box('Config')}${arrow}${box('Find saved recipe', 'Supabase, by client')}</div>
<div class="row"><div class="lbl">NO RECIPE · 1ST FILE</div>${box('Profile columns', '20 rows + stats', 'code')}${arrow}${box('Plan the cleaning', 'Gemini, 7 allowed steps', 'ai')}${arrow}${box('Check plan', 'drops what can\'t be right', 'code')}${arrow}${box('Draft recipe', 'Supabase')}${arrow}${box('Plan emailed', 'nothing changes yet', 'you')}${arrow}${box('Wait for approval', 'owner clicks ✅', 'you')}</div>
<div class="row"><div class="lbl">RECIPE FOUND · LATER FILES</div>${box('Use the saved recipe', 'no approval · new columns and values reported, not touched', 'code')}</div>
<div class="row"><div class="lbl">THEN, BOTH</div>${box('Clean every row', 'change log + review list', 'code')}${arrow}${box('Quality score', 'before → after', 'code')}${arrow}${box('Google Sheet', 'clean · changes · review · summary', 'out')}${arrow}${box('Update recipe', 'Supabase')}${arrow}${box('Result email', 'quality, alerts, link', 'out')}</div>
<div class="leg"><div><span style="background:#a371f7"></span>AI: one call, plans only</div><div><span style="background:#3fb950"></span>code: checks and cleans</div><div><span style="background:#f0a500"></span>a person decides</div><div><span style="background:#58a6ff"></span>what the owner gets</div></div>
</div></body></html>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 400 }, deviceScaleFactor: 2 });
await p.setContent(html); const h = await p.evaluate(() => document.querySelector('.wrap').getBoundingClientRect().height);
await p.setViewportSize({ width: 1400, height: Math.ceil(h) }); await p.screenshot({ path: join(here, '..', 'assets', 'workflow.png') }); await b.close();
console.log('assets/workflow.png');
