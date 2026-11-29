// ============================================================
//  ⚙️ CONFIG: the only node you need to edit
// ============================================================
return [{
  json: {
    // The cleaning engine (Python + pandas, in cleaner/). n8n sends it the rows and the approved plan.
    cleaner_url: 'https://YOUR-CLEANER.hf.space/clean',

    // Supabase: approved plans are saved as recipes, one per client. The key is in the credential.
    supabase_url: 'https://YOUR_PROJECT.supabase.co',

    // Who approves the plan and gets the result (demo: you)
    notify_email: 'YOUR_EMAIL',

    sample_rows: 20,          // the AI sees this many rows, never the whole file
    country: 'JO',            // phone numbers → +962…

    // The only steps a plan may contain. Anything else the AI suggests is dropped.
    allowed_ops: ['trim', 'arabic_digits_to_latin', 'normalize_phone', 'unify_values', 'parse_date', 'validate_email', 'dedupe'],
  },
}];
