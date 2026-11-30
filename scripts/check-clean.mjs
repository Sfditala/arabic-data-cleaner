// Runs in CI. Fails if a workflow export carries credentials, tokens, a real Supabase project,
// or a personal address, or if a connection points at a node that doesn't exist.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const files = ['workflow.json'];
const problems = [];
const patterns = [
  [/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, 'JWT-like token (Supabase key?)'],
  [/\bsb_(secret|publishable)_[A-Za-z0-9_-]{10,}/, 'Supabase key'],
  [/\bsk[-_][A-Za-z0-9_-]{16,}/, 'API key'],
  [/\bAIza[A-Za-z0-9_-]{20,}/, 'Google API key'],
  [/[\w.+-]+@(gmail|outlook|hotmail|yahoo)\.[a-z.]+/i, 'personal email address'],
  [/notify_email: (?!'YOUR_EMAIL')/, 'a real notify address'],
  [/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,}/, 'a real Google Sheet link'],
  [/https:\/\/(?!YOUR_PROJECT)[a-z0-9]{20}\.supabase\.co/, 'real Supabase project URL'],
];
for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const wf = JSON.parse(text);
  for (const [re, label] of patterns) if (re.test(text)) problems.push(`${file}: ${label}`);
  const names = new Set(wf.nodes.map((n) => n.name));
  for (const n of wf.nodes) {
    if (n.webhookId) problems.push(`${file} · ${n.name}: webhookId`);
    for (const [type, c] of Object.entries(n.credentials || {})) if (c.id) problems.push(`${file} · ${n.name}: ${type} credential id`);
  }
  for (const [from, conn] of Object.entries(wf.connections)) {
    if (!names.has(from)) problems.push(`${file}: connection from missing node ${from}`);
    for (const t of Object.values(conn).flat(2)) if (t && !names.has(t.node)) problems.push(`${file}: connection to missing node ${t.node}`);
  }
  console.log(`${file}: ${wf.nodes.length} nodes`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('All clean.');
