// Writes dev/out/workflow-sdk.js: n8n Workflow SDK code for the workflow, with the Code-node sources inlined.
//   node dev/build-sdk.mjs [--local]      (--local fills in my own URLs, email and credential IDs from dev/local.json)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const code = (f) => readFileSync(join(here, 'code-nodes', f), 'utf8');
const J = JSON.stringify;
const local = process.argv.includes('--local') && existsSync(join(here, 'local.json')) ? JSON.parse(readFileSync(join(here, 'local.json'), 'utf8')) : null;
let config = code('01-config.js');
if (local) config = config.replace("'https://YOUR_PROJECT.supabase.co'", J(local.supabase_url)).replace("notify_email: 'YOUR_EMAIL'", `notify_email: ${J(local.notify_email)}`)
  .replace("'https://YOUR-CLEANER.hf.space/clean'", J(local.cleaner_url || 'https://YOUR-CLEANER.hf.space/clean'));
const cred = (type, name) => (local?.credentials?.[type] ? `{ ${type}: { id: ${J(local.credentials[type].id)}, name: ${J(local.credentials[type].name)} } }` : `{ ${type}: newCredential(${J(name)}) }`);
const codeNode = (v, name, src, extra = '') => `const ${v} = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: ${J(name)}${extra}, parameters: { jsCode: ${J(src)} } } });`;
const sb = (v, name, method, path, { body, headers, settings = '' } = {}) => `const ${v} = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: ${J(name)}${settings}, parameters: {
  method: '${method}', url: expr(${J(`{{ $('Config').first().json.supabase_url }}/rest/v1/${path}`)}),
  authentication: 'predefinedCredentialType', nodeCredentialType: 'supabaseApi',
  ${headers ? `sendHeaders: true, headerParameters: { parameters: ${J(headers)} },` : ''}
  ${body ? `sendBody: true, specifyBody: 'json', jsonBody: expr(${J(body)}),` : ''}
  options: {} }, credentials: ${cred('supabaseApi', 'Supabase')} } });`;
const gmail = (v, name, subject, html) => `const ${v} = node({ type: 'n8n-nodes-base.gmail', version: 2.1, config: { name: ${J(name)}, parameters: {
  resource: 'message', operation: 'send', sendTo: expr("{{ $('Config').first().json.notify_email }}"), subject: expr(${J(subject)}), emailType: 'html', message: expr(${J(html)}),
  options: { appendAttribution: false } }, credentials: ${cred('gmailOAuth2', 'Gmail')} } });`;

const sdk = `import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';

const form = trigger({ type: 'n8n-nodes-base.formTrigger', version: 2.7, config: { name: 'Upload file', parameters: {
  formTitle: 'نظّف ملف العملاء', formDescription: 'ارفع ملف العملاء (CSV). رح يوصلك إيميل فيه خطة التنظيف، وما في شي بيتغيّر قبل موافقتك.',
  formFields: { values: [
    { fieldLabel: 'اسم العميل / المشروع', fieldName: 'client', fieldType: 'text', requiredField: true },
    { fieldLabel: 'ملف العملاء (CSV)', fieldName: 'file', fieldType: 'file', multipleFiles: false, acceptFileTypes: '.csv', requiredField: true }] },
  responseMode: 'onReceived', options: { path: 'clean-customers', buttonLabel: 'ارفع', respondWithOptions: { values: { respondWith: 'text', formSubmittedText: 'وصل الملف. خطة التنظيف رح توصلك على الإيميل خلال دقيقة.' } } } } } });
const demo = trigger({ type: 'n8n-nodes-base.manualTrigger', version: 1, config: { name: 'Run demo (500 customers)' } });
const download = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Download demo file', parameters: {
  url: 'https://raw.githubusercontent.com/Sfditala/arabic-data-cleaner/main/data/customers.csv', options: { response: { response: { responseFormat: 'file' } } } } } });
const read = node({ type: 'n8n-nodes-base.extractFromFile', version: 1.2, config: { name: 'Read file', parameters: {
  operation: 'csv', binaryPropertyName: expr('{{ Object.keys($binary)[0] }}'), options: { includeEmptyCells: true, readAsString: true } } } });
${codeNode('config', 'Config', config, ', executeOnce: true')}
${codeNode('profile', 'Profile columns', code('02-profile.js'))}
const plan = node({ type: '@n8n/n8n-nodes-langchain.googleGemini', version: 1.2, config: { name: 'Plan the cleaning (AI)', retryOnFail: true, maxTries: 3, waitBetweenTries: 3000,
  parameters: { resource: 'text', operation: 'message', modelId: { __rl: true, mode: 'id', value: 'models/gemini-3-flash-preview' },
    messages: { values: [{ role: 'user', content: expr('{{ $json.prompt }}') }] }, simplify: true, jsonOutput: true,
    options: { systemMessage: ${J(code('prompt.txt'))}, maxOutputTokens: 8000, temperature: 0, thinkingBudget: 0 } } } });
${codeNode('check', 'Check plan', code('03-check-plan.js'))}
${sb('saveDraft', 'Save draft recipe', 'POST', 'cleaning_recipes', { headers: [{ name: 'Prefer', value: 'return=representation' }],
  body: "{{ JSON.stringify({ client: $json.client, plan: $json.plan, columns: $('Profile columns').first().json.columns, status: 'draft' }) }}" })}
${gmail('askOk', 'Email the plan', "{{ $('Check plan').first().json.subject }}", "{{ $('Check plan').first().json.html }}")}
const wait = node({ type: 'n8n-nodes-base.wait', version: 1.2, config: { name: 'Wait for approval', parameters: {
  resume: 'webhook', httpMethod: 'GET', limitWaitTime: true, limitType: 'afterTimeInterval', resumeAmount: 7, resumeUnit: 'days',
  options: { ignoreBots: true, responseData: 'تمام، بلّشنا التنظيف. النتيجة رح توصلك على الإيميل.' } } } });
const clean = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Clean (Python)', parameters: {
  method: 'POST', url: expr("{{ $('Config').first().json.cleaner_url }}"),
  sendBody: true, specifyBody: 'json', jsonBody: expr("{{ JSON.stringify({ rows: $('Read file').all().map(i => i.json), plan: $('Check plan').first().json.plan }) }}"),
  options: { timeout: 120000 } } } });
${codeNode('quality', 'Quality score', code('04-quality.js'))}
${sb('approve', 'Save approved recipe', 'PATCH', "cleaning_recipes?id=eq.{{ $('Save draft recipe').first().json.id }}",
  { body: "{{ JSON.stringify({ status: 'approved', approved_at: $now.toISO(), quality_before: $json.quality_before, quality_after: $json.quality_after }) }}" })}
${codeNode('result', 'Build result email', code('05-result-email.js'))}
${gmail('sendResult', 'Email the result', '{{ $json.subject }}', '{{ $json.html }}')}

export default workflow('data-cleaner', 'D7 · arabic-data-cleaner')
  .add(form).to(read)
  .add(demo).to(download).to(read)
  .add(read).to(config).to(profile).to(plan).to(check).to(saveDraft).to(askOk).to(wait).to(clean).to(quality).to(approve).to(result).to(sendResult);
`;
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out', 'workflow-sdk.js'), sdk);
console.log('dev/out/workflow-sdk.js', sdk.length);
