// Offline test: runs the engine on the 500 demo customers with a plan built from the truth,
// and compares every cell with data/truth.csv. No AI, no network.   node dev/run-local.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const csv = (f) => { const [h, ...ls] = readFileSync(join(here, '..', 'data', f), 'utf8').replace(/\r/g, '').trim().split('\n'); const H = h.split(',');
  return ls.map((l) => { const v = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { v.push(cur); cur = ''; } else cur += ch; } v.push(cur); return Object.fromEntries(H.map((k, i) => [k, v[i] ?? ''])); }); };
const { runPlan, trimText } = new Function(readFileSync(join(here, 'code-nodes', 'engine.js'), 'utf8') + '\nreturn { runPlan, trimText };')();
const raw = csv('customers.csv'), truth = csv('truth.csv'), planted = JSON.parse(readFileSync(join(here, '..', 'data', 'planted.json'), 'utf8'));
const mapping = {}; raw.forEach((r, i) => (mapping[trimText(r.city)] = truth[i].city));
const plan = { steps: [
  { column: '*', op: 'arabic_digits_to_latin' }, { column: '*', op: 'trim' }, { column: 'phone', op: 'normalize_phone' },
  { column: 'city', op: 'unify_values', args: { mapping } }, { column: 'signup_date', op: 'parse_date' }, { column: 'email', op: 'validate_email' },
  { column: 'phone', op: 'dedupe', args: { match_on: ['phone'] } }] };
const out = runPlan(raw, plan);
let fail = 0; const ok = (c, m) => { console.log(`${c ? '✅' : '❌'} ${m}`); fail += !c; };
const T = Object.fromEntries(truth.map((t) => [`C${1000 + +t.row}`, t]));
const kept = new Set(out.clean_rows.map((r) => r.customer_id));
const dupTruth = truth.filter((t) => t.duplicate_of).map((t) => `C${1000 + +t.row}`);
const removed = raw.map((r) => r.customer_id).filter((id) => !kept.has(id));
ok(removed.every((id) => dupTruth.includes(id)), `removed only real duplicates: ${removed.length} removed`);
ok(removed.length >= planted.duplicates_findable_by_phone, `duplicates found ${removed.length} of ${planted.duplicates} (${planted.duplicates_findable_by_phone} have a usable phone)`);
for (const col of ['phone', 'city', 'signup_date', 'email']) {
  const bad = out.clean_rows.filter((r) => T[r.customer_id][col] && r[col] !== T[r.customer_id][col]);
  ok(!bad.length, `${col}: every value that has a right answer matches it${bad.length ? ` (${bad.length} wrong, e.g. ${bad[0].customer_id}: ${bad[0][col]} ≠ ${T[bad[0].customer_id][col]})` : ''}`);
}
const reviewIds = new Set(out.review.map((r) => r.customer_id));
const wantReview = truth.filter((t) => t.review).map((t) => `C${1000 + +t.row}`);
ok(wantReview.every((id) => reviewIds.has(id)), `every planted problem in review: ${wantReview.filter((id) => reviewIds.has(id)).length}/${wantReview.length}`);
const extra = [...reviewIds].filter((id) => !wantReview.includes(id));
ok(!extra.length, `nothing sent to review that was fine${extra.length ? ` (${extra.length}: ${extra.slice(0, 3)})` : ''}`);
const rawById = Object.fromEntries(raw.map((r) => [r.customer_id, r]));
const silent = out.clean_rows.flatMap((r) => Object.keys(r).filter((c) => r[c] !== rawById[r.customer_id][c] && !out.changes.some((x) => x.customer_id === r.customer_id && x.column === c)));
ok(!silent.length, `no silent change: ${out.changes.length} changes logged, ${silent.length} unlogged`);
console.log(`\n${out.clean_rows.length} clean rows · ${out.changes.length} changes · ${out.review.length} review cells on ${reviewIds.size} rows`);
console.log(fail ? `\n${fail} failed` : '\nAll passed'); process.exit(fail ? 1 : 0);
