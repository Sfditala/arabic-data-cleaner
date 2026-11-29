# Tests for cleaner.py. The last test runs the whole demo file and compares with data/truth.csv.
#   python -m pytest cleaner/tests -q
import os, sys
import pandas as pd
import pytest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from cleaner import to_latin_digits, trim, arabic_key, normalize_phone, parse_date, is_valid_email, find_duplicates, clean

DATA = os.path.join(os.path.dirname(__file__), '..', '..', 'data')


# 1 · digits
@pytest.mark.parametrize('raw, want', [('٠٧٩١٢٣', '079123'), ('٢٠/٠٧/٢٠٢٣', '20/07/2023'), ('abc 12', 'abc 12'), ('', '')])
def test_to_latin_digits(raw, want):
    assert to_latin_digits(raw) == want


# 2 · spaces
@pytest.mark.parametrize('raw, want', [('  رنا   الرفاعي ', 'رنا الرفاعي'), ('عمان ', 'عمان'), ('سامي', 'سامي'), ('', '')])
def test_trim(raw, want):
    assert trim(raw) == want


# 3 · comparison key
def test_arabic_key_same_person():
    assert arabic_key('فاطمة  الخطيب') == arabic_key('فاطمه الخطيب')
    assert arabic_key('أحمد') == arabic_key('احمد') == arabic_key('إحمد')
    assert arabic_key('عمّان') == arabic_key('عمان')
    assert arabic_key('ليلى') == arabic_key('ليلي')

def test_arabic_key_different_people():
    assert arabic_key('سارة') != arabic_key('سامي')


# 4 · phones
@pytest.mark.parametrize('raw', ['0791234567', '+962791234567', '00962791234567', '962-79-123-4567', '079 123 4567',
                                 '(79) 1234567', '٠٧٩١٢٣٤٥٦٧', '+962 79 1234567'])
def test_phone_formats(raw):
    assert normalize_phone(raw) == '+962791234567'

@pytest.mark.parametrize('raw', ['', '0791234', '0691234567', '12345', 'غير متوفر'])
def test_phone_invalid(raw):
    assert normalize_phone(raw) is None


# 5 · dates
@pytest.mark.parametrize('raw, want', [('2024-03-15', '2024-03-15'), ('15/03/2024', '2024-03-15'), ('15-3-2024', '2024-03-15'),
                                       ('2024/03/15', '2024-03-15'), ('١٥/٠٣/٢٠٢٤', '2024-03-15'), ('05/05/2024', '2024-05-05')])
def test_dates_certain(raw, want):
    assert parse_date(raw) == (want, None)

@pytest.mark.parametrize('raw', ['03/07/2024', '7-3-2024', '٠٣/٠٧/٢٠٢٤'])
def test_dates_ambiguous(raw):
    assert parse_date(raw) == (None, 'ambiguous')

@pytest.mark.parametrize('raw', ['31/02/2024', '2024-13-01', 'غدا', ''])
def test_dates_invalid(raw):
    assert parse_date(raw) == (None, 'invalid')


# 6 · emails
@pytest.mark.parametrize('raw, ok', [('rana.rifai68@example.com', True), ('ranaexample.com', False), ('a@@b.com', False), ('a@gmail', False), ('', False)])
def test_email(raw, ok):
    assert is_valid_email(raw) is ok


# 7 · duplicates
def test_find_duplicates():
    df = pd.DataFrame({'customer_id': ['C1', 'C2', 'C3', 'C4'], 'phone': ['+962791111111', '+962792222222', '+962791111111', '']})
    assert list(find_duplicates(df, ['phone'])) == ['', '', 'C1', '']


# 8 · the whole demo file, against the truth
PLAN = {'steps': [
    {'column': '*', 'op': 'arabic_digits_to_latin', 'args': {}},
    {'column': '*', 'op': 'trim', 'args': {}},
    {'column': 'phone', 'op': 'normalize_phone', 'args': {'country': 'JO'}},
    {'column': 'city', 'op': 'unify_values', 'args': {'mapping': {}}},   # filled from the truth below
    {'column': 'signup_date', 'op': 'parse_date', 'args': {'output': 'YYYY-MM-DD', 'if_ambiguous': 'review'}},
    {'column': 'email', 'op': 'validate_email', 'args': {}},
    {'column': 'phone', 'op': 'dedupe', 'args': {'match_on': ['phone'], 'keep': 'first'}},
]}

@pytest.fixture(scope='module')
def run():
    raw = pd.read_csv(os.path.join(DATA, 'customers.csv'), dtype=str, keep_default_na=False)
    truth = pd.read_csv(os.path.join(DATA, 'truth.csv'), dtype=str, keep_default_na=False)
    mapping = {r: t for r, t in zip(raw['city'].str.strip(), truth['city'])}
    plan = {'steps': [dict(s, args={'mapping': mapping}) if s['op'] == 'unify_values' else s for s in PLAN['steps']]}
    return raw, truth, clean(raw, plan)

def test_every_change_is_logged(run):
    raw, truth, (clean_df, changes, review) = run
    merged = raw.set_index('customer_id').loc[clean_df['customer_id']]
    for col in ['name', 'phone', 'city', 'signup_date', 'email']:
        changed = (merged[col].values != clean_df[col].values).sum()
        logged = changes[(changes['column'] == col) & changes['customer_id'].isin(clean_df['customer_id'])]['customer_id'].nunique()
        assert changed == logged, f'{col}: {changed} cells changed, {logged} logged'

def test_phones_match_truth(run):
    raw, truth, (clean_df, changes, review) = run
    t = truth.set_index('row')
    for _, r in clean_df.iterrows():
        want = t.loc[str(int(r['customer_id'][1:]) - 1000), 'phone']
        if want: assert r['phone'] == want, r['customer_id']

def test_duplicates_found(run):
    raw, truth, (clean_df, changes, review) = run
    findable = truth[(truth['duplicate_of'] != '') & (truth['phone'] != '')]
    removed = set(raw['customer_id']) - set(clean_df['customer_id'])
    found = len(set('C' + str(1000 + int(r)) for r in findable['row']) & removed)
    assert found >= 0.9 * len(findable), f'found {found} of {len(findable)} duplicates'
    assert removed <= set('C' + str(1000 + int(r)) for r in truth[truth['duplicate_of'] != '']['row']), 'removed a row that is not a duplicate'

def test_review_has_every_problem(run):
    raw, truth, (clean_df, changes, review) = run
    want = (truth['review'] != '').sum()
    got = review['customer_id'].nunique()
    assert got >= 0.9 * want, f'{got} rows in review, the truth has {want}'
