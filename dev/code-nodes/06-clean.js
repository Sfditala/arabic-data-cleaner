//@include engine.js
const p = $('Plan to run').first().json;
const rows = $('Read file').all().map((i) => i.json);
const out = runPlan(rows, p.plan);
return [{ json: { ...out, alerts: [...p.alerts, ...out.alerts] } }];
