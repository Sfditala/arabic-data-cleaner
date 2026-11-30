"""
The cleaning engine in Python + pandas: the same rules as the n8n workflow's "Clean every row" node,
for running outside n8n (a notebook, a script, a server). Give it a DataFrame and an approved plan.

Returns (clean_df, changes, review):
  clean_df   the clean customers (duplicates removed)
  changes    one row per cell that changed:      customer_id, column, before, after, rule
  review     one row per cell it could not fix:  customer_id, column, value, reason

The one rule: no silent change. A value that can't be fixed with certainty is not guessed:
it stays as it was and goes to review.

    python -m pytest cleaner/tests -q
"""
import re, datetime
import pandas as pd
IND = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
def to_latin_digits(t): return str(t).translate(IND)
def trim(t): return re.sub(r'\s+', ' ', str(t)).strip()
def arabic_key(t):
    t = re.sub(r'[ً-ْـ]', '', str(t)); t = re.sub('[أإآ]', 'ا', t).replace('ة', 'ه').replace('ى', 'ي')
    return trim(t).lower()
def normalize_phone(t, country='JO'):
    d = re.sub(r'\D', '', to_latin_digits(t))
    if d.startswith('00962'): d = d[5:]
    elif d.startswith('962'): d = d[3:]
    elif d.startswith('0'): d = d[1:]
    return '+962' + d if re.fullmatch(r'7[789]\d{7}', d) else None
def parse_date(t):
    s = to_latin_digits(t).strip()
    m = re.fullmatch(r'(\d{4})[-/](\d{1,2})[-/](\d{1,2})', s)
    if m: y, mo, d = map(int, m.groups())
    else:
        m = re.fullmatch(r'(\d{1,2})[-/](\d{1,2})[-/](\d{4})', s)
        if not m: return (None, 'invalid')
        d, mo, y = map(int, m.groups())
        if d <= 12 and mo <= 12 and d != mo: return (None, 'ambiguous')
    try: return (datetime.date(y, mo, d).isoformat(), None)
    except ValueError: return (None, 'invalid')
def is_valid_email(t): return bool(re.fullmatch(r'[^@\s]+@[^@\s]+\.[A-Za-z]{2,}', str(t)))
def find_duplicates(df, match_on=('phone',)):
    seen, out = {}, []
    for _, r in df.iterrows():
        key = tuple(r[c] for c in match_on)
        if any(v in ('', None) or pd.isna(v) for v in key): out.append(''); continue
        out.append(seen.get(key, '')); seen.setdefault(key, r['customer_id'])
    return pd.Series(out, index=df.index)
def clean(df, plan):
    df = df.copy(); changes, review = [], []
    def setcol(col, new, rule):
        for i in df.index:
            if df.at[i, col] != new[i]: changes.append(dict(customer_id=df.at[i, 'customer_id'], column=col, before=df.at[i, col], after=new[i], rule=rule))
        df[col] = new
    for s in plan['steps']:
        cols = [c for c in df.columns if c != 'customer_id'] if s['column'] == '*' else [s['column']]
        for col in cols:
            op = s['op']
            if op == 'arabic_digits_to_latin': setcol(col, df[col].map(to_latin_digits), op)
            elif op == 'trim': setcol(col, df[col].map(trim), op)
            elif op == 'normalize_phone':
                p = df[col].map(normalize_phone)
                for i in df.index:
                    if pd.isna(p[i]): review.append(dict(customer_id=df.at[i, 'customer_id'], column=col, value=df.at[i, col], reason='phone missing or invalid'))
                setcol(col, p.where(p.notna(), df[col]), op)
            elif op == 'unify_values': setcol(col, df[col].map(lambda v: s['args']['mapping'].get(v, v)), op)
            elif op == 'parse_date':
                r = df[col].map(parse_date); new = df[col].copy()
                for i in df.index:
                    iso, prob = r[i]
                    if iso: new[i] = iso
                    else: review.append(dict(customer_id=df.at[i, 'customer_id'], column=col, value=df.at[i, col], reason='date ' + prob))
                setcol(col, new, op)
            elif op == 'validate_email':
                for i in df.index:
                    if not is_valid_email(df.at[i, col]): review.append(dict(customer_id=df.at[i, 'customer_id'], column=col, value=df.at[i, col], reason='email invalid'))
            elif op == 'dedupe':
                ok = df[col].map(lambda v: bool(re.fullmatch(r'\+9627\d{8}', str(v))))
                tmp = df[['customer_id'] + s['args']['match_on']].copy(); tmp.loc[~ok, s['args']['match_on'][0]] = ''
                dup = find_duplicates(tmp, s['args']['match_on'])
                for i in df.index[dup != '']: changes.append(dict(customer_id=df.at[i, 'customer_id'], column='*', before='', after='', rule=f'duplicate of {dup[i]}'))
                df = df[dup == '']
    return df.reset_index(drop=True), pd.DataFrame(changes, columns=['customer_id','column','before','after','rule']), pd.DataFrame(review, columns=['customer_id','column','value','reason'])
