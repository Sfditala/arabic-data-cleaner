"""
محرّك التنظيف · The cleaning engine (Python + pandas)

n8n sends the rows and the approved plan; this file cleans every row and returns:
  clean_df   the clean customers (duplicates removed)
  changes    one row per cell that changed:      customer_id, column, before, after, rule
  review     one row per cell it could not fix:  customer_id, column, value, reason

The one rule: no silent change. Every cell that changes gets a row in `changes`.
A value that can't be fixed with certainty is NOT guessed: it stays as it was and goes to `review`.

Run the tests:   python -m pytest cleaner/tests -q
"""
import pandas as pd


# ---------- 1. one value at a time ----------

def to_latin_digits(text):
    """'٠٧٩١٢٣' → '079123'. Everything else stays as it is."""
    raise NotImplementedError


def trim(text):
    """'  رنا   الرفاعي ' → 'رنا الرفاعي'  (spaces at the ends removed, double spaces inside → one)."""
    raise NotImplementedError


def arabic_key(text):
    """A key for COMPARING names, never written to the clean file.
    Removes tashkeel (ـَ ـّ …) and tatweel (ـ), أ إ آ → ا, ة → ه, ى → ي, lowercase, single spaces.
    'فاطمة  الخطيب' and 'فاطمه الخطيب' → the same key."""
    raise NotImplementedError


def normalize_phone(text, country="JO"):
    """Any Jordanian mobile format → '+9627XXXXXXXX' (7 then 8 digits: 77, 78 or 79 + 7 digits).
    '0791234567', '+962791234567', '00962791234567', '962-79-123-4567', '079 123 4567', '(79) 1234567', Arabic digits…
    Anything that is not a valid Jordanian mobile → None."""
    raise NotImplementedError


def parse_date(text):
    """Returns (iso, problem):
      ('2024-03-15', None)   when the date is certain: '2024-03-15', '15/03/2024', '15-3-2024', '2024/03/15', Arabic digits
      (None, 'ambiguous')    when day and month could be swapped: '03/07/2024' (both ≤ 12 and different)
      (None, 'invalid')      when it can't be a date: '31/02/2024', 'غدا', ''
    Rule: in D/M/Y, the year is the 4-digit part; never guess day vs month."""
    raise NotImplementedError


def is_valid_email(text):
    """True for 'name@example.com'; False for 'nameexample.com', 'a@@b.com', 'a@gmail' (no dot after @)."""
    raise NotImplementedError


# ---------- 2. the whole file ----------

def find_duplicates(df, match_on=("phone",)):
    """Returns a Series (same index as df): for each row, the customer_id of the FIRST row it duplicates, or '' .
    Two rows are the same customer when every column in match_on is equal and not empty.
    Run it on the CLEANED values (after normalize_phone), not the raw ones."""
    raise NotImplementedError


def clean(df, plan):
    """Runs the plan's steps, in order, on a copy of df. Returns (clean_df, changes, review).
    plan = {"steps": [{"column": "phone", "op": "normalize_phone", "args": {...}}, ...]}
    column "*" means every column. Ops: trim, arabic_digits_to_latin, normalize_phone,
    unify_values (args.mapping), parse_date, validate_email, dedupe (args.match_on)."""
    raise NotImplementedError
