// Builds the importable workflow from the Code-node sources in ./code-nodes:
//   npm install && node dev/build.mjs
// dev/build-sdk.mjs writes n8n Workflow SDK code (placeholders, no real IDs); the SDK turns it into
// n8n JSON. Node IDs are made stable so a rebuild only changes what really changed.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parseWorkflowCode } from '@n8n/workflow-sdk';

const here = dirname(fileURLToPath(import.meta.url));
execFileSync(process.execPath, [join(here, 'build-sdk.mjs')], { stdio: 'ignore' });

const uuid = (s) => { const h = createHash('sha1').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`; };
const CRED = { // node type → the credential to pick after import
  'n8n-nodes-base.gmail': { gmailOAuth2: { name: 'Gmail' } },
  '@n8n/n8n-nodes-langchain.googleGemini': { googlePalmApi: { name: 'n8n free credits (Gemini)' } },
  'n8n-nodes-base.googleSheets': { googleSheetsOAuth2Api: { name: 'Google Sheets' } },
};
const credFor = (n) => {
  if (CRED[n.type]) return CRED[n.type];
  if (n.parameters?.nodeCredentialType === 'supabaseApi') return { supabaseApi: { name: 'Supabase' } };
  return undefined;
};

for (const [sdk, out, name] of [['workflow-sdk.js', 'workflow.json', 'Arabic data cleaner']]) {
  const src = readFileSync(join(here, 'out', sdk), 'utf8').replace(/^import .*\n/, '');
  const wf = parseWorkflowCode(src);
  const nodes = wf.nodes.map(({ webhookId, credentials, ...n }) => {
    const c = credFor(n);
    return { ...n, id: uuid(`d7:${out}:${n.name}`), ...(c ? { credentials: c } : {}) };
  });
  // The SDK stacks sticky notes on top of each other; place them by their first line (same layout as on n8n)
  const json = { name, nodes, connections: wf.connections, settings: { executionOrder: 'v1' }, pinData: {}, meta: { templateCredsSetupCompleted: false } };
  writeFileSync(join(here, '..', out), JSON.stringify(json, null, 2) + '\n');
  console.log(`${out}: ${nodes.length} nodes`);
}
