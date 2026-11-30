// Which plan runs: the one just approved (a client's first file), or the client's saved recipe (every
// file after that, with no one approving). A recipe never guesses: a column it has never seen is left
// as it is and reported.
const fileCols = Object.keys($('Read file').first().json);
let plan, mode, recipe, alerts = [];
if ($('Check plan').isExecuted) {
  mode = 'first';
  plan = $('Check plan').first().json.plan;
  recipe = $('Save draft recipe').first().json;
} else {
  mode = 'recipe';
  recipe = $('Find saved recipe').first().json;
  plan = recipe.plan;
  const known = new Set(recipe.columns || []);
  for (const c of fileCols) if (!known.has(c)) alerts.push(`عمود جديد «${c}» ما كان بالملف الأول: ما انلمس`);
  for (const c of known) if (!fileCols.includes(c)) alerts.push(`العمود «${c}» مش موجود بهالملف`);
}
return [{ json: { mode, client: recipe.client, recipe_id: recipe.id, version: recipe.version, runs: recipe.runs || 0, plan, alerts } }];
