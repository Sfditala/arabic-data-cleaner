# Generates data/customers.csv: 500 customer rows with planted problems, counted exactly,
# plus data/truth.csv (the right answer for every row) and data/customers-month2.csv.
#   python3 dev/make-data.py
import csv, json, random, os
random.seed(7)
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'data')
IND = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')

FIRST = ['محمد', 'أحمد', 'فاطمة', 'سارة', 'عمر', 'ليلى', 'يوسف', 'رنا', 'خالد', 'هبة', 'إبراهيم', 'آمنة', 'علي', 'مريم', 'زيد', 'نور', 'سامي', 'دانة', 'حمزة', 'رهف', 'أسامة', 'جنى', 'مالك', 'لين']
LAST = ['العلي', 'الخطيب', 'حداد', 'النجار', 'الزعبي', 'العمري', 'الشامي', 'عودة', 'الحسن', 'مصطفى', 'البدور', 'القاسم', 'الرفاعي', 'سليمان']
EN = {'محمد': 'Mohammad', 'أحمد': 'Ahmad', 'فاطمة': 'Fatima', 'سارة': 'Sara', 'عمر': 'Omar', 'ليلى': 'Laila', 'يوسف': 'Yousef', 'رنا': 'Rana', 'خالد': 'Khaled', 'هبة': 'Hiba',
      'إبراهيم': 'Ibrahim', 'آمنة': 'Amna', 'علي': 'Ali', 'مريم': 'Mariam', 'زيد': 'Zaid', 'نور': 'Noor', 'سامي': 'Sami', 'دانة': 'Dana', 'حمزة': 'Hamza', 'رهف': 'Rahaf',
      'أسامة': 'Osama', 'جنى': 'Jana', 'مالك': 'Malek', 'لين': 'Leen', 'العلي': 'Al-Ali', 'الخطيب': 'Al-Khatib', 'حداد': 'Haddad', 'النجار': 'Al-Najjar', 'الزعبي': 'Al-Zoubi',
      'العمري': 'Al-Omari', 'الشامي': 'Al-Shami', 'عودة': 'Odeh', 'الحسن': 'Al-Hasan', 'مصطفى': 'Mustafa', 'البدور': 'Al-Bdour', 'القاسم': 'Al-Qasem', 'الرفاعي': 'Al-Rifai', 'سليمان': 'Suleiman'}
CITIES = {  # the right name → the ways it gets typed
  'عمّان': ['عمان', 'عمّان', 'Amman', 'amman', 'AMMAN', 'امان', 'عمان ', ' عمان', 'عمّان - الأردن', 'عمان/الاردن', 'Amman, Jordan', 'عمَان', 'عمان العاصمة', 'Aman'],
  'إربد': ['إربد', 'اربد', 'Irbid', 'irbid', 'اربد ', 'Irbed'],
  'الزرقاء': ['الزرقاء', 'الزرقا', 'زرقاء', 'Zarqa', 'zarqa', 'Zarka'],
  'العقبة': ['العقبة', 'العقبه', 'Aqaba', 'aqaba'],
  'السلط': ['السلط', 'سلط', 'Salt', 'As-Salt'],
  'مادبا': ['مادبا', 'Madaba', 'مأدبا'],
  'جرش': ['جرش', 'Jerash'],
  'الكرك': ['الكرك', 'Karak', 'كرك'],
}
CITY_W = [50, 12, 12, 7, 6, 5, 4, 4]

def name_variant(first, last):
  """Same person, typed differently: hamza / ta marbuta / alef maqsura, as a duplicate would be."""
  s = f'{first} {last}'
  s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا') if random.random() < .5 else s
  s = s.replace('ة', 'ه') if random.random() < .6 else s
  return s

def phone_formats(local9):  # local9 = '791234567'
  return [f'0{local9}', f'+962{local9}', f'00962{local9}', f'962-{local9[:2]}-{local9[2:5]}-{local9[5:]}', f'0{local9[:2]} {local9[2:5]} {local9[5:]}',
          f'0{local9}'.translate(IND), f'+962 {local9[:2]} {local9[2:]}', f'({local9[:2]}) {local9[2:]}']

def date_formats(y, m, d):
  return {'iso': f'{y}-{m:02d}-{d:02d}', 'dmy': f'{d:02d}/{m:02d}/{y}', 'dmy_dash': f'{d}-{m}-{y}', 'dmy_ind': f'{d:02d}/{m:02d}/{y}'.translate(IND), 'ymd_slash': f'{y}/{m:02d}/{d:02d}'}

people, rows, truth = [], [], []
emails = set()
def unique_email(first, last):
  while True:
    e = f'{EN[first].lower()}.{EN[last].lower().replace("al-", "")}{random.randint(1, 99)}@example.com'
    if e not in emails: emails.add(e); return e
counts = dict(duplicates=0, duplicates_english_name=0, city_variants=0, phones_reformatted=0, phones_invalid=0, phones_arabic_digits=0,
              dates_reformatted=0, dates_ambiguous=0, dates_invalid=0, emails_invalid=0, extra_spaces=0, empty_phone=0)
used = set()
for i in range(460):
  while True:
    first, last = random.choice(FIRST), random.choice(LAST)
    local9 = '7' + random.choice('789') + ''.join(random.choice('0123456789') for _ in range(7))
    if local9 not in used: used.add(local9); break
  city = random.choices(list(CITIES), CITY_W)[0]
  y, m, d = random.choice([2023, 2024, 2025]), random.randint(1, 12), random.randint(1, 28)
  email = unique_email(first, last)
  people.append(dict(first=first, last=last, local9=local9, city=city, date=(y, m, d), email=email, spent=random.choice([0, 15.5, 42, 88.25, 120, 230.75, 310])))

def emit(p, dup_of=None, english=False):
  n = len(rows) + 1
  t = dict(row=n, name=f'{p["first"]} {p["last"]}', phone=f'+962{p["local9"]}', city=p['city'], signup_date='%d-%02d-%02d' % p['date'], email=p['email'],
           duplicate_of=dup_of or '', review='')
  name = f'{EN[p["first"]]} {EN[p["last"]]}' if english else (name_variant(p['first'], p['last']) if dup_of else f'{p["first"]} {p["last"]}')
  if not english and random.random() < .08: name = '  ' + name.replace(' ', '  ') + ' '; counts['extra_spaces'] += 1
  # phone
  r = random.random()
  if r < .03: phone = ''; t['phone'] = ''; t['review'] += 'phone missing;'; counts['empty_phone'] += 1
  elif r < .07: phone = '07' + p['local9'][1:5]; t['phone'] = ''; t['review'] += 'phone invalid;'; counts['phones_invalid'] += 1
  else:
    phone = random.choice(phone_formats(p['local9']))
    if phone != f'+962{p["local9"]}': counts['phones_reformatted'] += 1
    if any(ch in phone for ch in '٠١٢٣٤٥٦٧٨٩'): counts['phones_arabic_digits'] += 1
  # city
  city = random.choice(CITIES[p['city']])
  if city != p['city']: counts['city_variants'] += 1
  # date
  y, m, d = p['date']; fm = date_formats(y, m, d)
  r = random.random()
  if r < .04: date = f'{d:02d}/{m:02d}/{y}' if d <= 12 and m <= 12 and d != m else fm['iso']
  else: date = fm[random.choice(['iso', 'iso', 'dmy', 'dmy_dash', 'dmy_ind', 'ymd_slash'])]
  if date != fm['iso']:
    if d <= 12 and m <= 12 and d != m and '/' in date and not date.startswith(str(y)) or ('-' in date and not date.startswith(str(y)) and d <= 12 and m <= 12 and d != m):
      t['signup_date'] = ''; t['review'] += 'date ambiguous (day/month);'; counts['dates_ambiguous'] += 1
    else: counts['dates_reformatted'] += 1
  if random.random() < .015: date = '31/02/2024'; t['signup_date'] = ''; t['review'] = t['review'].replace('date ambiguous (day/month);', '') + 'date invalid;'; counts['dates_invalid'] += 1
  # email
  email = p['email']
  if random.random() < .05: email = random.choice([email.replace('@', ''), email.replace('.com', ''), email.replace('@', '@@'), email.split('@')[0] + '@gmail']); t['email'] = ''; t['review'] += 'email invalid;'; counts['emails_invalid'] += 1
  rows.append(dict(customer_id=f'C{1000 + n}', name=name, phone=phone, city=city, email=email, signup_date=date, total_spent=str(p['spent'])))
  truth.append(t)
  return n

first_row = {}
for p in people: first_row[p['local9']] = emit(p)
# 40 duplicates: the same person again, 10 of them with the name in English
for k, p in enumerate(random.sample(people, 40)):
  emit(p, dup_of=first_row[p['local9']], english=k < 10)
  counts['duplicates'] += 1; counts['duplicates_english_name'] += k < 10
random.shuffle_rows = None
order = list(range(len(rows))); random.shuffle(order)
rows = [rows[i] for i in order]; truth = [truth[i] for i in order]
old_to_new = {truth[j]['row']: j + 1 for j in range(len(truth))}
for j, t in enumerate(truth):
  t['row'] = j + 1; rows[j]['customer_id'] = f'C{1001 + j}'
  if t['duplicate_of']: t['duplicate_of'] = f'C{1000 + old_to_new[int(t["duplicate_of"])]}'
# the review counts, from the final truth (a planted invalid date can replace an ambiguous one)
for key, word in [('dates_ambiguous', 'ambiguous'), ('dates_invalid', 'date invalid'), ('phones_invalid', 'phone invalid'), ('empty_phone', 'phone missing'), ('emails_invalid', 'email invalid')]:
  counts[key] = sum(word in t['review'] for t in truth)
# after shuffling, the copy that comes FIRST in the file is the original, the later one the duplicate
for j, t in enumerate(truth):
  if t['duplicate_of']:
    k = int(t['duplicate_of'][1:]) - 1001
    if k > j:   # the "original" comes after its copy: swap the roles
      truth[k]['duplicate_of'] = f'C{1001 + j}'; t['duplicate_of'] = ''
# a duplicate whose phone was planted as missing/invalid can't be matched by phone: count separately
counts['duplicates_findable_by_phone'] = sum(1 for t in truth if t['duplicate_of'] and t['phone'] and truth[int(t['duplicate_of'][1:]) - 1001]['phone'])

with open(os.path.join(DATA, 'customers.csv'), 'w', newline='', encoding='utf-8') as f:
  w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
with open(os.path.join(DATA, 'truth.csv'), 'w', newline='', encoding='utf-8') as f:
  w = csv.DictWriter(f, fieldnames=list(truth[0])); w.writeheader(); w.writerows(truth)
json.dump(counts, open(os.path.join(DATA, 'planted.json'), 'w'), ensure_ascii=False, indent=1)
print(len(rows), 'rows'); print(json.dumps(counts, ensure_ascii=False, indent=1))

# ---- Month 2: a new export from the same store, to test the saved recipe with no one approving ----
# Same formats, new customers, plus what the recipe has never seen: a new city (الرمثا, 9 rows) and a new column (notes).
rows.clear(); truth.clear()
CITIES['الرمثا'] = ['الرمثا', 'Ramtha', 'رمثا']
month2 = []
for i in range(150):
  while True:
    first, last = random.choice(FIRST), random.choice(LAST)
    local9 = '7' + random.choice('789') + ''.join(random.choice('0123456789') for _ in range(7))
    if local9 not in used: used.add(local9); break
  city = 'الرمثا' if i < 9 else random.choices(list(CITIES)[:-1], CITY_W)[0]
  y, m, d = 2026, random.randint(1, 10), random.randint(1, 28)
  month2.append(dict(first=first, last=last, local9=local9, city=city, date=(y, m, d), email=unique_email(first, last), spent=random.choice([0, 20, 55.5, 99])))
for p in month2: emit(p)
for i, r in enumerate(rows): r['customer_id'] = f'C{2001 + i}'; r['notes'] = random.choice(['', '', '', 'عميل VIP', 'اتصل مساءً', 'توصيل للبيت'])
with open(os.path.join(DATA, 'customers-month2.csv'), 'w', newline='', encoding='utf-8') as f:
  w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
print('month 2:', len(rows), 'rows ·', sum(1 for p in month2 if p['city'] == 'الرمثا'), 'in a city the recipe has never seen · new column: notes')
