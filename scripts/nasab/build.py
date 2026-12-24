"""يبني content/projects/nasab/tree.json لمشروع «شجرة النسب» من كتاب «الجوهرة في نسب النبي وأصحابه العشرة» للبُرّي (الشاملة 26484).

لكل شخص: اسم قصير للشجرة، واسم كامل لصفحته، وصلته بالنبي ﷺ (من عملنا للتنظيم)، وروابط القرابة،
والفقرات التي ذكره فيها الكتاب بأرقامها في sources/nasab/book.json؛ فلا يُكتب نص منسوب إلى الكتاب باليد.
لا يدخل الموالي ولا الخيل ولا الخدم ولا ما خرج عن شجرة العائلة (بطلب صاحب المشروع).
"""
import json, re, html, os

B = json.load(open('sources/nasab/book.json', encoding='utf-8'))['paras']
OUT = 'content/projects/nasab/tree.json'

def nz(s): return re.sub(r'[\u064B-\u0652]', '', s)

AMINA_DEATH = (3503, [(None, 'فتوفيت وهو معها،'), ('فكفله', None)])
ORD = 'الأول الثاني الثالث الرابع الخامس السادس السابع الثامن التاسع العاشر'.split()
ORD += ['الحادي عشر'] + [o + ' عشر' for o in ORD[1:9]] + ['العشرون']
# (id, اسم الشجرة, الاسم الكامل, الصلة, الطبقة, الآباء, الأزواج, الفقرات, كلمة يجب أن ترد في نصه)
P = []
def p(id, short, full, rel, tier, parents=(), spouses=(), paras=(), key=None, note=None):
    P.append(dict(id=id, short=short, full=full, rel=rel, tier=tier, parents=list(parents), spouses=list(spouses), paras=list(paras), key=key or short, note=note))

# ---- سلسلة الآباء (من عبد مناف إلى عدنان) ----
CHAIN = [('adnan', 'عدنان'), ('maad', 'معد'), ('nizar', 'نزار'), ('mudar', 'مضر'), ('ilyas', 'إلياس'), ('mudrika', 'مدركة'),
         ('khuzayma', 'خزيمة'), ('kinana', 'كنانة'), ('nadr', 'النضر'), ('malik', 'مالك'), ('fihr', 'فهر'), ('ghalib', 'غالب'),
         ('luayy', 'لؤي'), ('kaab', 'كعب'), ('murra', 'مرة'), ('kilab', 'كلاب'), ('qusayy', 'قصي'), ('abdmanaf', 'عبد مناف')]
CHAIN_PARAS = {
  'adnan': [83, 84], 'maad': [83], 'nizar': [83, 2131], 'mudar': [2131, 2138], 'ilyas': [1524], 'mudrika': [1293],
  'khuzayma': [940], 'kinana': [792], 'nadr': [772, 773, 695], 'malik': [771], 'fihr': [694, 732], 'ghalib': [688],
  'luayy': [589], 'kaab': [486, 487], 'murra': [386], 'kilab': [358, 291], 'qusayy': [283, 284, 287, 291, 304], 'abdmanaf': [104, 106],
}
CHAIN_FULL = {'qusayy': 'قصي بن كلاب', 'kilab': 'كلاب بن مرة', 'murra': 'مرة بن كعب', 'kaab': 'كعب بن لؤي', 'luayy': 'لؤي بن غالب',
  'ghalib': 'غالب بن فهر', 'fihr': 'فهر بن مالك', 'malik': 'مالك بن النضر', 'nadr': 'النضر بن كنانة', 'kinana': 'كنانة بن خزيمة',
  'khuzayma': 'خزيمة بن مدركة', 'mudrika': 'مدركة بن إلياس', 'ilyas': 'إلياس بن مضر', 'mudar': 'مضر بن نزار', 'nizar': 'نزار بن معد',
  'maad': 'معد بن عدنان', 'adnan': 'عدنان', 'abdmanaf': 'عبد مناف بن قصي'}
KEYS = {'malik': 'مالك بن النضر', 'nadr': 'النضر', 'kilab': 'كلاب', 'murra': 'مرة', 'maad': 'معد', 'nizar': 'نزار'}
prev = None
for i, (cid, nm) in enumerate(CHAIN):
    p(cid, nm, CHAIN_FULL[cid], 'جدّه ' + ORD[len(CHAIN) - i + 1], 'chain', [prev] if prev else [], [], CHAIN_PARAS[cid], KEYS.get(cid, nm))
    prev = cid

# ---- الأجداد ----
p('hashim', 'هاشم', 'هاشم بن عبد مناف', 'جدّه الثاني', 'g3', ['abdmanaf'], ['salma'], [104, 106, 107, 108, 109, 3195])
p('salma', 'سلمى', 'سلمى بنت عمرو النجارية', 'أم جدّه عبد المطلب', 'g3', [], ['hashim'], [3188, 3192, 3195], 'سلمى')
p('abdulmuttalib', 'عبد المطلب', 'عبد المطلب بن هاشم', 'جدّه لأبيه', 'g2', ['hashim', 'salma'], ['fatima-amr'], [3186, 3187, 3193, 3194, 3195, 104, 3504], 'عبد المطلب')
p('fatima-amr', 'فاطمة بنت عمرو', 'فاطمة بنت عمرو بن عائذ المخزومية', 'جدّته لأبيه', 'g2', [], ['abdulmuttalib'], [3197, 3198], 'فاطمة بنت عمرو')
p('wahb', 'وهب', 'وهب بن عبد مناف بن زهرة', 'جدّه لأمه', 'g2', [], ['barra-uzza'], [3490, 3491, 3495], 'وهب')
p('barra-uzza', 'برّة', 'برّة بنت عبد العزى', 'جدّته لأمه', 'g2', [], ['wahb'], [3490], 'عبد العُزَّى')

# ---- الوالدان ----
p('abdullah', 'عبد الله', 'عبد الله بن عبد المطلب', 'أبوه', 'g1', ['abdulmuttalib', 'fatima-amr'], ['amina'], [3488, 3493, 3494, 3495, 3496, 3197, 3198], 'عبد الله')
p('amina', 'آمنة', 'آمنة بنت وهب', 'أمه', 'g1', ['wahb', 'barra-uzza'], ['abdullah'], [3490, 3492, 3493, 3495, 3498, 3499, AMINA_DEATH], 'آمنة')

# ---- الأعمام والعمات (أولاد عبد المطلب) ----
AM = ['abdulmuttalib']
p('harith', 'الحارث', 'الحارث بن عبد المطلب', 'عمّه', 'g1', AM + ['samra'], [], [3450, 3186, 3202], 'الحارث')
p('zubayr-am', 'الزبير', 'الزبير بن عبد المطلب', 'عمّه', 'g1', AM, [], [3186, 3476], 'الزبير')
p('abutalib', 'أبو طالب', 'أبو طالب عبد مناف بن عبد المطلب', 'عمّه', 'g1', AM + ['fatima-amr'], [], list(range(3385, 3406)) + [3197, 3198, 3505, 3509, 3510], 'أبو طالب')
p('hamza', 'حمزة', 'حمزة بن عبد المطلب', 'عمّه', 'g1', AM + ['hala'], [], list(range(3206, 3227)) + [3199], 'حمزة')
p('abbas', 'العباس', 'العباس بن عبد المطلب', 'عمّه', 'g1', AM + ['nutayla'], [], list(range(3227, 3250)) + [3251, 3252, 3200, 3201], 'العباس')
p('dirar', 'ضرار', 'ضرار بن عبد المطلب', 'عمّه', 'g1', AM + ['nutayla'], [], [3439, 3186, 3200], 'ضرار')
p('muqawwim', 'المقوّم', 'المقوّم بن عبد المطلب', 'عمّه', 'g1', AM + ['hala'], [], [3440, 3199], 'المقوَّم')
p('abulahab', 'أبو لهب', 'أبو لهب عبد العزى بن عبد المطلب', 'عمّه', 'g1', AM + ['lubna'], [], [3441, 3442, 3203, 3186], 'أبو لهب')
p('ghaydaq', 'الغيداق', 'الغيداق حجل بن عبد المطلب', 'عمّه', 'g1', AM + ['hala'], [], [3449, 3186, 3199], 'الغيداق')
for id, sh, full, k in [('atika', 'عاتكة', 'عاتكة بنت عبد المطلب', [3480, 3486]), ('umayma', 'أميمة', 'أميمة بنت عبد المطلب', [3481]),
                        ('bayda', 'البيضاء', 'البيضاء أم حكيم بنت عبد المطلب', [3482]), ('barra-am', 'برّة', 'برّة بنت عبد المطلب', [3483]),
                        ('arwa', 'أروى', 'أروى بنت عبد المطلب', [3485, 3486])]:
    p(id, sh, full, 'عمّته', 'g1', AM + ['fatima-amr'], [], k + [3187, 3197, 3198], sh.replace('برّة', 'برَّة'))
p('safiyya-am', 'صفية', 'صفية بنت عبد المطلب', 'عمّته', 'g1', AM + ['hala'], [], [3484, 3486, 3208, 3187, 3199], 'صفية')
# أمهات الأعمام (يُذكرن في صفحات أبنائهن فقط، ولا يظهرن في الشجرة)
for id, sh, full, k, key in [('hala', 'هالة', 'هالة بنت أهيب', [3199, 3225], 'هالة'), ('nutayla', 'نتيلة', 'نتيلة بنت جناب', [3200, 3201, 3227], 'جناب'),
                             ('samra', 'سمراء', 'سمراء بنت جندب', [3202], 'سمراء'), ('lubna', 'لبنى', 'لبنى بنت هاجر', [3203], 'لبنى')]:
    p(id, sh, full, 'زوجة جدّه عبد المطلب', 'ext', [], ['abdulmuttalib'], k, key)

# ---- النبي ﷺ ----
p('prophet', 'محمد ﷺ', 'محمد رسول الله ﷺ', '', 'self', ['abdullah', 'amina'],
  ['khadija', 'sawda', 'aisha', 'hafsa', 'zaynab-khuzayma', 'umm-salama', 'zaynab-jahsh', 'umm-habiba', 'juwayriya', 'maymuna', 'safiyya'],
  [83, 84, 3492, 3497, AMINA_DEATH, 3506, 3507], 'رسول الله')

# ---- الزوجات (المجتمع عليهن إحدى عشرة) ومارية ----
WIVES = [
  ('khadija', 'خديجة', 'خديجة بنت خويلد', [3523, 3524, 3525, 3526, 3527, 3528, 3506]),
  ('sawda', 'سودة', 'سودة بنت زمعة', [3529, 3530, 3531]),
  ('aisha', 'عائشة', 'عائشة بنت أبي بكر الصديق', [3532, 3533, 3534, 3535, 3536, 3537, 3538, 3539, 3540]),
  ('hafsa', 'حفصة', 'حفصة بنت عمر بن الخطاب', [3542, 3543, 3544]),
  ('zaynab-khuzayma', 'زينب بنت خزيمة', 'زينب بنت خزيمة الهلالية', [3545, 3579, 3587]),
  ('umm-salama', 'أم سلمة', 'أم سلمة هند بنت أبي أمية', [3546, 3550, 3551, 3552, 3553, 3554, 3555, 3556, 3557]),
  ('zaynab-jahsh', 'زينب بنت جحش', 'زينب بنت جحش', [3559, 3561, 3563, 3564, 3565, 3566, 3481]),
  ('umm-habiba', 'أم حبيبة', 'أم حبيبة رملة بنت أبي سفيان', [3567, 3568, 3569, 3570, 3571]),
  ('juwayriya', 'جويرية', 'جويرية بنت الحارث', [3572, 3573, 3574, 3575]),
  ('maymuna', 'ميمونة', 'ميمونة بنت الحارث الهلالية', [3577, 3579, 3580, 3581]),
  ('safiyya', 'صفية', 'صفية بنت حيي بن أخطب', [3583, 3584, 3585, 3586]),
]
KEYW = {'zaynab-khuzayma': 'زينب بنت خزيمة', 'umm-salama': 'أم سلمة', 'zaynab-jahsh': 'زينب بنت جحش', 'umm-habiba': 'أم حبيبة', 'juwayriya': 'جوير'}
for id, sh, full, k in WIVES:
    p(id, sh, full, 'زوجته', 'wife', [], ['prophet'], k, KEYW.get(id, sh))
p('mariya', 'مارية', 'مارية القبطية', 'سُرّيّته، أم ابنه إبراهيم', 'wife', [], ['prophet'], [3593, (3594, [('أهداها', 'سيرين.'), ('وأمسك', 'إبراهيم،')]), 3596, 3526], 'مارية')

# ---- الأولاد ----
p('qasim', 'القاسم', 'القاسم ابن رسول الله ﷺ', 'ابنه', 'child', ['prophet', 'khadija'], [], [3527, 3524], 'القاسم')
p('abdullah-son', 'عبد الله', 'عبد الله ابن رسول الله ﷺ (الطيب والطاهر)', 'ابنه', 'child', ['prophet', 'khadija'], [], [3527], 'الطيِّب',
  note='ذكر الكتاب الخلاف: عند ابن إسحاق الطاهر والطيب ابنان، وعند مصعب أن عبد الله هو الطيب.')
p('zaynab', 'زينب', 'زينب بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['abulas'], [3526, 255, 257], 'زينب')
p('ruqayya', 'رقية', 'رقية بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['uthman', 'utba'], [3526, 3443, 4144, 4150, 4041], 'رق')
p('ummkulthum', 'أم كلثوم', 'أم كلثوم بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['uthman', 'utayba'], [3526, 3448, 4041], 'كلثوم')
p('fatima', 'فاطمة', 'فاطمة بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['ali'], [3526, 3524] + list(range(4208, 4225)), 'فاطمة')
p('ibrahim', 'إبراهيم', 'إبراهيم ابن رسول الله ﷺ', 'ابنه', 'child', ['prophet', 'mariya'], [], [3526, (3594, [('وأمسك', 'إبراهيم،'), ('ولما مات', None)]), (3595, [('ما رأيت أحدا كان أرحم', None)])], 'إبراهيم')

# ---- أزواج البنات ----
p('abulas', 'أبو العاص', 'أبو العاص بن الربيع', 'زوج ابنته زينب', 'inlaw', [], ['zaynab'], [255, 256, 257], 'أبو العاصي')
p('uthman', 'عثمان', 'عثمان بن عفان', 'زوج ابنتيه رقية وأم كلثوم', 'inlaw', [], ['ruqayya', 'ummkulthum'], [4040, 4041, 4042, 4144, 4150, 3482], 'عثمان')
p('ali', 'علي', 'علي بن أبي طالب', 'زوج ابنته فاطمة، وابن عمه', 'inlaw', ['abutalib'], ['fatima'], [4182, 4183, 4184, 4208, 4223, 4224, 3404], 'علي')
p('utba', 'عتبة', 'عتبة بن أبي لهب', 'زوج ابنته رقية قبل عثمان', 'inlaw', ['abulahab'], ['ruqayya'], [3442, 3443], 'عتبة')
p('utayba', 'عتيبة', 'عتيبة بن أبي لهب', 'عقد على ابنته أم كلثوم ولم يدخل بها', 'inlaw', ['abulahab'], ['ummkulthum'], [3442, 3448], 'عتيبة')

# ---- الأحفاد ----
p('umama', 'أمامة', 'أمامة بنت أبي العاص', 'حفيدته من زينب', 'grand', ['abulas', 'zaynab'], [], [255], 'أمامة')
p('abdullah-uthman', 'عبد الله بن عثمان', 'عبد الله بن عثمان بن عفان', 'حفيده من رقية', 'grand', ['uthman', 'ruqayya'], [], [4150], 'عبد الله الأصغر')
p('hasan', 'الحسن', 'الحسن بن علي', 'حفيده من فاطمة', 'grand', ['ali', 'fatima'], [], [4226, 4227, 4228, 4229, 4223], 'الحسن')
p('husayn', 'الحسين', 'الحسين بن علي', 'حفيده من فاطمة', 'grand', ['ali', 'fatima'], [], [4292, 4227, 4228, 4223], 'الحسين')
p('muhsin', 'محسّن', 'محسّن بن علي', 'حفيده من فاطمة', 'grand', ['ali', 'fatima'], [], [4223], 'محسِّن')
p('ummkulthum-ali', 'أم كلثوم', 'أم كلثوم الكبرى بنت علي', 'حفيدته من فاطمة', 'grand', ['ali', 'fatima'], [], [4223, 4227], 'أمَّ كلثوم')
p('zaynab-ali', 'زينب', 'زينب الكبرى بنت علي', 'حفيدته من فاطمة', 'grand', ['ali', 'fatima'], [], [4224, 4227], 'زينب')

F = {'salma', 'fatima-amr', 'barra-uzza', 'amina', 'atika', 'umayma', 'bayda', 'barra-am', 'arwa', 'safiyya-am', 'hala', 'nutayla', 'samra', 'lubna',
     'khadija', 'sawda', 'aisha', 'hafsa', 'zaynab-khuzayma', 'umm-salama', 'zaynab-jahsh', 'umm-habiba', 'juwayriya', 'maymuna', 'safiyya', 'mariya',
     'zaynab', 'ruqayya', 'ummkulthum', 'fatima', 'umama', 'ummkulthum-ali', 'zaynab-ali'}
# ---------- العرض ----------
def render(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'⟪\s*(.*?)\s*⟫', lambda m: f' <b class="lead">{m.group(1).strip()}</b> ' if len(m.group(1)) <= 40 else f' {m.group(1)} ', t)
    t = t.replace('⟪', '').replace('⟫', '')
    t = re.sub(r'^\s*[\d١-٩]+\s*[\d١-٩]*\s*-\s*', '', t)
    return re.sub(r'\s+([،.؛:])', r'\1', re.sub(r'[ \u00a0]{2,}', ' ', t)).strip()

def poem(t): return ' ... ' in t and len(t) < 140

ids = {x['id'] for x in P}
people = []
for x in P:
    for r in x['parents'] + x['spouses']: assert r in ids, (x['id'], r)
    spec = {}
    for e in x['paras']:
        k, cuts = (e if isinstance(e, tuple) else (e, None))
        spec[k] = cuts
    ks = list(spec)   # فقرات الشخص في بابه أولًا، ثم ما ذُكر عنه في غيره
    def piece(k):
        t, cuts = B[k]['t'], spec[k]
        if not cuts: return t
        out = []
        for a, b in cuts:
            i = 0 if a is None else t.index(a)
            j = len(t) if b is None else t.index(b, i) + len(b)
            out.append(t[i:j].strip())
        return (' … '.join(out)) + (' …' if cuts[-1][1] is not None else '')
    blob = nz(' '.join(piece(k) for k in ks))
    assert nz(x['key']) in blob, (x['id'], x['key'])
    for k in ks:
        assert not re.match(r'^⟪?\s*و?من موالي', B[k]['t']), (x['id'], k)
    body = []
    for k in ks:
        t = piece(k)
        if t.startswith('['): continue
        if k == 83: t = '⟪محمد رسول الله⟫ ' + t   # تتمة العنوان الذي قبله في الكتاب
        item = {'html': render(t), 'k': k}
        if spec[k]: item['cut'] = True
        if poem(t): item['poem'] = True
        body.append(item)
    people.append({k: v for k, v in dict(id=x['id'], f=(x['id'] in F) or None, short=x['short'], full=x['full'], rel=x['rel'], tier=x['tier'],
                   parents=x['parents'], spouses=x['spouses'], note=x['note'], text=body).items() if v not in (None, [])})

# الأولاد يُحسبون من الآباء
kids = {}
for x in people:
    for pa in x.get('parents', []): kids.setdefault(pa, []).append(x['id'])
for x in people:
    if x['id'] in kids: x['children'] = kids[x['id']]

meta = {'book': {'title': 'الجوهرة في نسب النبي وأصحابه العشرة', 'author': 'محمد بن أبي بكر الأنصاري التلمساني المعروف بالبُرّي', 'died': 'بعد 645هـ',
                 'editor': 'د. محمد التونجي', 'publisher': 'دار الرفاعي، الرياض', 'edition': 'الأولى، 1403هـ - 1983م', 'shamela': 'https://shamela.ws/book/26484'},
        'chain': [c for c, _ in CHAIN], 'people': people}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(meta, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(people), 'شخصًا،', sum(len(x.get('text', [])) for x in people), 'فقرة')
