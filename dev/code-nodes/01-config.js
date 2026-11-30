// ============================================================
//  ⚙️ CONFIG: the only node you need to edit
// ============================================================
return [{
  json: {
    // Whose file this is: the form's answer, or the demo store. The saved recipe is looked up by this name.
    client: $('Upload file').isExecuted ? String($('Upload file').first().json.client || '').trim() : 'متجر تجريبي',

    // Supabase: approved plans are saved as recipes, one per client. The key is in the credential.
    supabase_url: 'https://YOUR_PROJECT.supabase.co',

    // Who approves the plan and gets the result (demo: you)
    notify_email: 'YOUR_EMAIL',

    // First file from a client: the plan is emailed and nothing changes until it is approved.
    // Set to false only to test the whole run without clicking the link.
    ask_approval: true,

    sample_rows: 20,          // the AI sees this many rows, never the whole file

    // The only steps a plan may contain. Anything else the AI suggests is dropped.
    allowed_ops: ['trim', 'arabic_digits_to_latin', 'normalize_phone', 'unify_values', 'parse_date', 'validate_email', 'dedupe'],
  },
}];
