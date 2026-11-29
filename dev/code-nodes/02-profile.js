// Profiles every column so the AI can plan without reading the file: how full it is, how many
// different values, the most common ones, which characters appear. Plus a small sample of rows.
// The AI gets this and the sample only, never the whole file.
const cfg = $('Config').first().json;
const rows = $('Read file').all().map((i) => i.json);
const cols = Object.keys(rows[0] || {});
const IND = /[٠-٩]/, AR = /[؀-ۿ]/, LAT = /[A-Za-z]/;
const profile = cols.map((c) => {
  const vals = rows.map((r) => String(r[c] ?? ''));
  const filled = vals.filter((v) => v.trim() !== '');
  const freq = {};
  for (const v of filled) freq[v] = (freq[v] || 0) + 1;
  // A column with few different values (a city, a gender) is sent whole, so every spelling can be mapped.
  // A column with many (names, phones) only shows its 15 most common values.
  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  const top = (sorted.length <= 60 ? sorted : sorted.slice(0, 15)).map(([value, count]) => ({ value, count }));
  const share = (re) => Math.round((filled.filter((v) => re.test(v)).length / Math.max(1, filled.length)) * 100);
  return { column: c, filled_pct: Math.round((filled.length / Math.max(1, rows.length)) * 100), distinct: Object.keys(freq).length, top,
    pct_arabic_digits: share(IND), pct_arabic_letters: share(AR), pct_latin_letters: share(LAT),
    pct_leading_or_double_spaces: share(/^\s|\s$|\s{2,}/) };
});
// A fixed, spread-out sample: every k-th row, so it is the same each run
const k = Math.max(1, Math.floor(rows.length / cfg.sample_rows));
const sample = rows.filter((_, i) => i % k === 0).slice(0, cfg.sample_rows);
const client = $('Upload file').isExecuted ? String($('Upload file').first().json.client || 'عميل').trim() : 'متجر تجريبي';
return [{ json: { client, row_count: rows.length, columns: cols, profile, sample,
  prompt: JSON.stringify({ row_count: rows.length, profile, sample }) } }];
