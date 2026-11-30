// Writes dev/out/workflow-sdk.js: n8n Workflow SDK code for the workflow, with the Code-node sources inlined
// (a line `//@include file.js` pulls in a shared file).
//   node dev/build-sdk.mjs [--local]      (--local fills in my own URL, email and credential IDs from dev/local.json)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const raw = (f) => readFileSync(join(here, 'code-nodes', f), 'utf8');
const code = (f) => raw(f).replace(/^\/\/@include (\S+)$/gm, (_, inc) => raw(inc));
const J = JSON.stringify;
const local = process.argv.includes('--local') && existsSync(join(here, 'local.json')) ? JSON.parse(readFileSync(join(here, 'local.json'), 'utf8')) : null;
let config = code('01-config.js');
if (local) config = config.replace("'https://YOUR_PROJECT.supabase.co'", J(local.supabase_url)).replace("notify_email: 'YOUR_EMAIL'", `notify_email: ${J(local.notify_email)}`);
if (process.argv.includes('--no-approval')) config = config.replace('ask_approval: true', 'ask_approval: false');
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
// The four tabs of the result spreadsheet. Each "Rows:" node turns the engine's answer into rows for one tab.
const TABS = [
  ['clean', 'النظيف', 'Clean', "$('Clean every row').first().json.clean_rows"],
  ['changes', 'سجل التغييرات', 'Changes', "$('Clean every row').first().json.changes.map((c) => ({ 'رقم العميل': c.customer_id, 'العمود': c.column, 'قبل': c.before, 'بعد': c.after, 'شو صار': c.rule }))"],
  ['review', 'بحاجة مراجعة', 'Review', "$('Clean every row').first().json.review.map((r) => ({ 'رقم العميل': r.customer_id, 'العمود': r.column, 'القيمة': r.value, 'السبب': r.reason }))"],
  ['summary', 'الملخص', 'Summary', "$('Quality score').first().json.summary"],
];
const tabNodes = TABS.map(([k, title, en, rows]) => `${codeNode(`prep_${k}`, `Rows: ${en}`, `// Rows for the «${title}» tab\nconst rows = ${rows};\nreturn (rows.length ? rows : [{ 'ملاحظة': 'ما في شي هون' }]).map((json) => ({ json }));\n`, ', executeOnce: true')}
const write_${k} = node({ type: 'n8n-nodes-base.googleSheets', version: 4.7, config: { name: ${J(`Write: ${en}`)}, parameters: {
  resource: 'sheet', operation: 'append', documentId: { __rl: true, mode: 'id', value: "={{ $('Create spreadsheet').first().json.spreadsheetId }}" },
  sheetName: { __rl: true, mode: 'name', value: ${J(title)} }, columns: { mappingMode: 'autoMapInputData', value: {} }, options: { cellFormat: 'RAW' } },
  credentials: ${cred('googleSheetsOAuth2Api', 'Google Sheets')} } });`).join('\n');
const ifNode = (v, name, left) => `const ${v} = ifElse({ version: 2.2, config: { name: ${J(name)}, parameters: { conditions: {
  options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, combinator: 'and',
  conditions: [{ leftValue: expr(${J(left)}), rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] } } } });`;

const sdk = `import { workflow, node, trigger, ifElse, newCredential, expr } from '@n8n/workflow-sdk';

const form = trigger({ type: 'n8n-nodes-base.formTrigger', version: 2.7, config: { name: 'Upload file', parameters: {
  formTitle: 'نظّف ملف العملاء', formDescription: 'ارفع ملف العملاء (CSV). أول ملف: رح يوصلك إيميل فيه خطة التنظيف، وما في شي بيتغيّر قبل موافقتك. الملفات اللي بعده بتتنظّف بنفس الوصفة لحالها.',
  formFields: { values: [
    { fieldLabel: 'اسم العميل / المشروع', fieldName: 'client', fieldType: 'text', requiredField: true },
    { fieldLabel: 'ملف العملاء (CSV)', fieldName: 'file', fieldType: 'file', multipleFiles: false, acceptFileTypes: '.csv', requiredField: true }] },
  responseMode: 'onReceived', options: { path: 'clean-customers', buttonLabel: 'ارفع', respondWithOptions: { values: { respondWith: 'text', formSubmittedText: 'وصل الملف. رح يوصلك إيميل خلال دقيقة.' } } } } } });
const demo1 = trigger({ type: 'n8n-nodes-base.manualTrigger', version: 1, config: { name: 'Demo: month 1 (500 customers)' } });
const demo2 = trigger({ type: 'n8n-nodes-base.manualTrigger', version: 1, config: { name: 'Demo: month 2 (saved recipe)' } });
const dl1 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Download month 1', parameters: {
  url: 'https://raw.githubusercontent.com/Sfditala/arabic-data-cleaner/main/data/customers.csv', options: { response: { response: { responseFormat: 'file' } } } } } });
const dl2 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'Download month 2', parameters: {
  url: 'https://raw.githubusercontent.com/Sfditala/arabic-data-cleaner/main/data/customers-month2.csv', options: { response: { response: { responseFormat: 'file' } } } } } });
const read = node({ type: 'n8n-nodes-base.extractFromFile', version: 1.2, config: { name: 'Read file', parameters: {
  operation: 'csv', binaryPropertyName: expr('{{ Object.keys($binary)[0] }}'), options: { includeEmptyCells: true, readAsString: true } } } });
${codeNode('config', 'Config', config, ', executeOnce: true')}
${sb('findRecipe', 'Find saved recipe', 'GET', "cleaning_recipes?client=eq.{{ encodeURIComponent($('Config').first().json.client) }}&status=eq.approved&order=version.desc&limit=1", { settings: ', executeOnce: true, alwaysOutputData: true' })}
${ifNode('hasRecipe', 'Has a recipe?', '{{ !!$json.id }}')}
${codeNode('profile', 'Profile columns', code('02-profile.js'))}
const plan = node({ type: '@n8n/n8n-nodes-langchain.googleGemini', version: 1.2, config: { name: 'Plan the cleaning (AI)', retryOnFail: true, maxTries: 3, waitBetweenTries: 3000,
  parameters: { resource: 'text', operation: 'message', modelId: { __rl: true, mode: 'id', value: 'models/gemini-3-flash-preview' },
    messages: { values: [{ role: 'user', content: expr('{{ $json.prompt }}') }] }, simplify: true, jsonOutput: true,
    options: { systemMessage: ${J(code('prompt.txt'))}, maxOutputTokens: 8000, temperature: 0, thinkingBudget: 0 } } } });
${codeNode('check', 'Check plan', code('03-check-plan.js'))}
${sb('saveDraft', 'Save draft recipe', 'POST', 'cleaning_recipes', { headers: [{ name: 'Prefer', value: 'return=representation' }],
  body: "{{ JSON.stringify({ client: $json.client, plan: $json.plan, columns: $('Profile columns').first().json.columns, status: 'draft' }) }}" })}
${ifNode('askIf', 'Ask for approval?', "{{ $('Config').first().json.ask_approval }}")}
${gmail('askOk', 'Email the plan', "{{ $('Check plan').first().json.subject }}", "{{ $('Check plan').first().json.html }}")}
const wait = node({ type: 'n8n-nodes-base.wait', version: 1.2, config: { name: 'Wait for approval', parameters: {
  resume: 'webhook', httpMethod: 'GET', limitWaitTime: true, limitType: 'afterTimeInterval', resumeAmount: 7, resumeUnit: 'days',
  options: { ignoreBots: true, responseData: 'تمام، بلّشنا التنظيف. النتيجة رح توصلك على الإيميل خلال دقيقة.' } } } });
${codeNode('toRun', 'Plan to run', code('05-plan-to-run.js'), ', executeOnce: true')}
${codeNode('clean', 'Clean every row', code('06-clean.js'))}
${codeNode('quality', 'Quality score', code('07-quality.js'))}
const sheet = node({ type: 'n8n-nodes-base.googleSheets', version: 4.7, config: { name: 'Create spreadsheet', parameters: {
  resource: 'spreadsheet', operation: 'create', title: expr("{{ $json.client }} · تنظيف {{ $now.setZone('Asia/Amman').toFormat('yyyy-MM-dd HH:mm') }}"),
  sheetsUi: { sheetValues: ${J(TABS.map(([, title]) => ({ title })))} }, options: {} },
  credentials: ${cred('googleSheetsOAuth2Api', 'Google Sheets')} } });
${tabNodes}
${codeNode('result', 'Build result email', code('09-result-email.js'), ', executeOnce: true')}
${sb('saveRecipe', 'Update recipe', 'PATCH', "cleaning_recipes?id=eq.{{ $('Plan to run').first().json.recipe_id }}", { body: '{{ JSON.stringify($json.recipe_patch) }}' })}
${gmail('send', 'Email the result', "{{ $('Build result email').first().json.subject }}", "{{ $('Build result email').first().json.html }}")}

export default workflow('data-cleaner', 'D7 · arabic-data-cleaner')
  .add(form).to(read)
  .add(demo1).to(dl1).to(read)
  .add(demo2).to(dl2).to(read)
  .add(read).to(config).to(findRecipe).to(hasRecipe
    .onTrue(toRun)
    .onFalse(profile.to(plan.to(check.to(saveDraft.to(askIf
      .onTrue(askOk.to(wait.to(toRun)))
      .onFalse(toRun)))))))
  .add(toRun).to(clean).to(quality).to(sheet).to(prep_clean).to(write_clean).to(prep_changes).to(write_changes).to(prep_review).to(write_review)
    .to(prep_summary).to(write_summary).to(result).to(saveRecipe).to(send);
`;
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out', 'workflow-sdk.js'), sdk);
console.log('dev/out/workflow-sdk.js', sdk.length);
