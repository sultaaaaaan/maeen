"""يستورد قائمة الكتب الموصى بها (ملف صاحب المشروع) إلى content/projects/tabaat/editions.json.
يحافظ على ما بُحث من طبعات وآراء للكتب الموجودة، ويضيف الكتب الجديدة بلا طبعات.
الاستخدام: python3 scripts/tabaat/import_list.py sources/tabaat/recommended_islamic_books.xlsx
"""
import json
# المتون: مختصرات وُضعت أصلًا للحفظ والدراسة وتُشرح (انظر ق-26 في DECISIONS)
MATN = set('b01 b02 b03 b04 b05 b08 b09 b15 b16 b18 b19 b20 b22 b23 b24 b25 b29 b30 b31 b33 b34 b37 b39 b41 b42 b43 b44 b45 b46 b48 b49 b50'.split()), sys, openpyxl

XLSX = sys.argv[1]
OUT = 'content/projects/tabaat/editions.json'

# تجميع الفنون كما وردت في الملف تحت فنون كبرى (للعرض فقط؛ التسمية الأصلية تبقى في fanRaw)
GROUPS = [
    ('aqeedah', 'العقيدة', ['العقيدة']),
    ('quran', 'القرآن وعلومه', ['التفسير', 'التجويد']),
    ('hadith', 'الحديث وعلومه', ['الحديث', 'مصطلح الحديث']),
    ('fiqh', 'الفقه', ['فقه العبادات', 'الفقه الحنبلي', 'الفقه الحنفي', 'الفقه المالكي', 'الفقه الشافعي', 'الفرائض']),
    ('usul', 'أصول الفقه', ['أصول الفقه']),
    ('arabic', 'اللغة العربية', ['النحو', 'الأدب']),
    ('tazkiya', 'التزكية والسلوك', ['التزكية والسلوك']),
    ('siyar', 'السير والتراجم', ['السير والتراجم']),
]
SPLIT = {'الحديث والفقه المالكي': ['الحديث', 'الفقه المالكي'], 'التزكية والحديث': ['التزكية والسلوك', 'الحديث']}
LETTER = {'أ': 'a', 'ب': 'b', 'ج': 'c'}
# أسماء المصادر كما يريد صاحب المشروع أن تظهر للقارئ (بدل تسميات الملف)
SOURCE_NAMES = {'أ': 'الشيخ الدكتور عبدالمحسن القاسم', 'ب': 'الشيخ عثمان الخميس', 'ج': 'الشيخ عبدالعزيز بن باز'}

wb = openpyxl.load_workbook(XLSX)
rows = [r for r in wb['قائمة الكتب'].iter_rows(min_row=2, values_only=True) if r[1]]
srcs = [r for r in wb['المصادر'].iter_rows(min_row=2, values_only=True) if r[0] and r[2]]

data = json.load(open(OUT))
old = {b['id']: b for b in data['books']}
known_titles = {'أُسْد الغابة في معرفة الصحابة': 'usd-al-ghaba'}

books = []
for n, title, author, fan, codes, count in rows:
    bid = f'b{int(n):02d}'
    fans = SPLIT.get(fan, [fan])
    recs = [LETTER[c.strip()] for c in str(codes or '').split('،') if c.strip() in LETTER]
    assert len(recs) == count, (title, recs, count)
    prev = old.get(bid, {})
    books.append({
        'id': bid, 'n': int(n), 'title': title, 'author': author,
        'fanRaw': fan, 'fans': fans, 'recommendedBy': recs, **({'matn': True} if bid in MATN else {}),
        **{k: prev[k] for k in ('died', 'researched', 'searched', 'usedIn') if k in prev},
        'editions': prev.get('editions', []), 'opinions': prev.get('opinions', []),
    })

# أُسْد الغابة: ليس في القائمة، بقي كتابًا تجريبيًا في «السير والتراجم»
for bid in known_titles.values():
    if bid in old:
        b = old[bid]; b.update({'fanRaw': 'السير والتراجم', 'fans': ['السير والتراجم'], 'recommendedBy': [], 'pilot': True})
        books.append(b)

data['groups'] = [{'id': gid, 'title': t, 'fans': f} for gid, t, f in GROUPS]
data['bookSources'] = [{'id': LETTER[c], 'code': c, 'title': SOURCE_NAMES.get(c, t), 'fileLabel': t, 'url': u} for c, t, u in srcs]
data['books'] = books
allfans = {f for b in books for f in b['fans']}
missing = allfans - {f for g in GROUPS for f in g[2]}
assert not missing, missing
json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=2)
print(len(books), 'كتابًا')
