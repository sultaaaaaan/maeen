"""يبني content/projects/nasab/tree.json لمشروع «شجرة النسب» من كتاب «الجوهرة في نسب النبي وأصحابه العشرة» للبُرّي (الشاملة 26484).

لكل شخص: اسم قصير للشجرة، واسم كامل لصفحته، وصلته بالنبي ﷺ (من عملنا للتنظيم)، وروابط القرابة،
والفقرات التي ذكره فيها الكتاب بأرقامها في sources/nasab/book.json؛ فلا يُكتب نص منسوب إلى الكتاب باليد.
لا يدخل الموالي ولا الخيل ولا الخدم ولا ما خرج عن شجرة العائلة (بطلب صاحب المشروع).
"""
import json, re, html, os

B = json.load(open('sources/nasab/book.json', encoding='utf-8'))['paras']
OUT = 'content/projects/nasab/tree.json'

def nz(s): return re.sub(r'[\u064B-\u0652]', '', s)

AMINA_DEATH = 3503
ORD = 'الأول الثاني الثالث الرابع الخامس السادس السابع الثامن التاسع العاشر'.split()
ORD += ['الحادي عشر'] + [o + ' عشر' for o in ORD[1:9]] + ['العشرون']
# (id, اسم الشجرة, الاسم الكامل, الصلة, الطبقة, الآباء, الأزواج, الفقرات, كلمة يجب أن ترد في نصه)
P = []
def p(id, short, full, rel, tier, parents=(), spouses=(), paras=(), key=None, note=None, names=(), **kw):
    P.append(dict(id=id, short=short, full=full, rel=rel, tier=tier, parents=list(parents), spouses=list(spouses), paras=list(paras), key=key or short, note=note, names=list(names), kw=kw))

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
p('abbas', 'العباس', 'العباس بن عبد المطلب', 'عمّه', 'g1', AM + ['nutayla'], [], list(range(3227, 3253)) + [3200, 3201], 'العباس')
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
  ('aisha', 'عائشة', 'عائشة بنت أبي بكر الصديق', [3532, 3533, 3534, 3535, 3536, 3537, 3538, 3539, 3540, 3541]),
  ('hafsa', 'حفصة', 'حفصة بنت عمر بن الخطاب', [3542, 3543, 3544]),
  ('zaynab-khuzayma', 'زينب بنت خزيمة', 'زينب بنت خزيمة الهلالية', [3545, 3579, 3587]),
  ('umm-salama', 'أم سلمة', 'أم سلمة هند بنت أبي أمية', [3546, 3550, 3551, 3552, 3553, 3554, 3555, 3556, 3557, 3558]),
  ('zaynab-jahsh', 'زينب بنت جحش', 'زينب بنت جحش', [3559, 3561, 3563, 3564, 3565, 3566, 3481]),
  ('umm-habiba', 'أم حبيبة', 'أم حبيبة رملة بنت أبي سفيان', [3567, 3568, 3569, 3570, 3571]),
  ('juwayriya', 'جويرية', 'جويرية بنت الحارث', [3572, 3573, 3574, 3575]),
  ('maymuna', 'ميمونة', 'ميمونة بنت الحارث الهلالية', [3577, 3579, 3580, 3581, 3582]),
  ('safiyya', 'صفية', 'صفية بنت حيي بن أخطب', [3583, 3584, 3585, 3586]),
]
KEYW = {'zaynab-khuzayma': 'زينب بنت خزيمة', 'umm-salama': 'أم سلمة', 'zaynab-jahsh': 'زينب بنت جحش', 'umm-habiba': 'أم حبيبة', 'juwayriya': 'جوير'}
for id, sh, full, k in WIVES:
    p(id, sh, full, 'زوجته', 'wife', [], ['prophet'], k, KEYW.get(id, sh))
p('mariya', 'مارية', 'مارية القبطية', 'سُرّيّته، أم ابنه إبراهيم', 'wife', [], ['prophet'], [3593, 3594, 3596, 3526], 'مارية')

# ---- الأولاد ----
p('qasim', 'القاسم', 'القاسم ابن رسول الله ﷺ', 'ابنه', 'child', ['prophet', 'khadija'], [], [3527, 3524], 'القاسم')
p('abdullah-son', 'عبد الله', 'عبد الله ابن رسول الله ﷺ (الطيب والطاهر)', 'ابنه', 'child', ['prophet', 'khadija'], [], [3527], 'الطيِّب',
  note='ذكر الكتاب الخلاف: عند ابن إسحاق الطاهر والطيب ابنان، وعند مصعب أن عبد الله هو الطيب.')
p('zaynab', 'زينب', 'زينب بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['abulas'], [3526, 255, 257], 'زينب')
p('ruqayya', 'رقية', 'رقية بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['uthman', 'utba'], [3526, 3443, 4144, 4150, 4041], 'رق')
p('ummkulthum', 'أم كلثوم', 'أم كلثوم بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['uthman', 'utayba'], [3526, 3448, 4041], 'كلثوم')
p('fatima', 'فاطمة', 'فاطمة بنت رسول الله ﷺ', 'ابنته', 'child', ['prophet', 'khadija'], ['ali'], [3526, 3524] + list(range(4208, 4225)), 'فاطمة')
p('ibrahim', 'إبراهيم', 'إبراهيم ابن رسول الله ﷺ', 'ابنه', 'child', ['prophet', 'mariya'], [], [3526, 3594, 3595], 'إبراهيم')

# ---- أزواج البنات ----
p('abulas', 'أبو العاص', 'أبو العاص بن الربيع', 'زوج ابنته زينب', 'inlaw', [], ['zaynab'], [255, 256, 257], 'أبو العاصي')
p('uthman', 'عثمان', 'عثمان بن عفان', 'زوج ابنتيه رقية وأم كلثوم', 'inlaw', [], ['ruqayya', 'ummkulthum'], list(range(4040, 4150)) + [4150, 4163, 4164, 4165, 4166, 4167, 4168, 4169, 4170, 3482], 'عثمان')
p('ali', 'علي', 'علي بن أبي طالب', 'زوج ابنته فاطمة، وابن عمه', 'inlaw', ['abutalib'], ['fatima'], list(range(4182, 4225)) + list(range(4402, 4525)) + [4381, 4399, 4400, 3404], 'علي')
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

# ---- أبناء عمومته وعماته (الدرجة الرابعة) ----
def c(id, short, full, parent, paras, key=None, f=False, names=(), **kw):
    aunt = parent in ('atika', 'umayma', 'bayda', 'barra-am', 'safiyya-am', 'arwa')
    rel = ('بنت ' if f else 'ابن ') + ('عمّته ' if aunt else 'عمّه ') + P_BY[parent]['short'].replace('أبو ', 'أبي ')
    p(id, short, full, rel, 'cousin', [parent], [], paras, key, names=names, **kw)
    if f: F.add(id)
P_BY = {x['id']: x for x in P}
F = set()
c('talib', 'طالب', 'طالب بن أبي طالب', 'abutalib', [3403, 3404, 3405, 3406, 3407, 3408, 3409, 3410], n=1)
c('aqil', 'عقيل', 'عقيل بن أبي طالب', 'abutalib', [3414, 3415, 3416, 3417, 3418, 3419, 3404], n=2)
c('jafar', 'جعفر', 'جعفر بن أبي طالب', 'abutalib', [3420, 3436, 3404], n=3)
c('ummhani', 'أم هانئ', 'أم هانئ بنت أبي طالب', 'abutalib', [3438, 3404], 'هانئ', f=True)
c('fadl', 'الفضل', 'الفضل بن العباس', 'abbas', [3260, 3261, 3262, 3251])
c('ibnabbas', 'عبد الله', 'عبد الله بن عباس', 'abbas', list(range(3263, 3314)) + [3251], 'عبد الله بن عباس', names=['عبد الله بن عباس', 'ابن عباس'])
c('ubaydullah-abbas', 'عبيد الله', 'عبيد الله بن عباس', 'abbas', list(range(3351, 3367)) + [3251], 'عبيد الله')
c('qutham', 'قثم', 'قثم بن عباس', 'abbas', list(range(3367, 3373)) + [3251], 'قُثَمْ', names=['قثم'])
c('abdrahman-abbas', 'عبد الرحمن', 'عبد الرحمن بن عباس', 'abbas', [3373, 3251], 'عبد الرحمن')
c('mabad', 'معبد', 'معبد بن العباس', 'abbas', [3373, 3251], 'معبد')
c('umama-hamza', 'أمامة', 'أمامة بنت حمزة (أم أبيها)', 'hamza', [3226], 'أُمامة', f=True, names=['أمامة', 'أم أبيها'])
c('abusufyan-h', 'أبو سفيان', 'أبو سفيان بن الحارث', 'harith', list(range(3451, 3467)) + [3450], 'أبو سفيان', names=['أبو سفيان', 'أبي سفيان', 'أبا سفيان'])
c('nawfal', 'نوفل', 'نوفل بن الحارث', 'harith', list(range(3467, 3474)) + [3450], 'نوفل')
c('rabia', 'ربيعة', 'ربيعة بن الحارث', 'harith', [3475, 3476, 3477, 3450], 'ربيعة')
c('abdshams-h', 'عبد شمس', 'عبد شمس (عبد الله) بن الحارث', 'harith', [3474, 3450], 'عبد شمس')
c('arwa-h', 'أروى', 'أروى بنت الحارث', 'harith', [3450], 'أروى', f=True)
c('muattib', 'معتّب', 'معتّب بن أبي لهب', 'abulahab', [3447, 3442], 'معتِّب', names=['معتب'])
c('abdullah-abiumayya', 'عبد الله', 'عبد الله بن أبي أمية', 'atika', [3547, 3548, 3480], 'عبد الله بن أبي أمية', names=['عبد الله بن أبي أمية'])
c('zuhayr', 'زهير', 'زهير بن أبي أمية', 'atika', [3547, 3480], 'زهير')
c('muhajir', 'المهاجر', 'المهاجر بن أبي أمية', 'atika', [3547, 3480], 'المهاجر')
c('abdullah-jahsh', 'عبد الله', 'عبد الله بن جحش', 'umayma', [3481, 3545], 'عبد الله بن جحش', names=['عبد الله بن جحش', 'عبد الله'])
c('abuahmad', 'أبو أحمد', 'أبو أحمد بن جحش', 'umayma', [3481], 'أبي أحمد', names=['أبي أحمد', 'أبو أحمد'])
c('ubaydullah-jahsh', 'عبيد الله', 'عبيد الله بن جحش', 'umayma', [3481, 3567], 'عبيد الله')
c('arwa-kurayz', 'أروى', 'أروى بنت كريز', 'bayda', [3482, 4040], 'أروى', f=True)
c('abusalama', 'أبو سلمة', 'أبو سلمة بن عبد الأسد', 'barra-am', [3551, 3550, 3483], 'أبا سلمة', names=['أبو سلمة', 'أبي سلمة', 'أبا سلمة'])
c('abusabra', 'أبو سبرة', 'أبو سبرة بن أبي رهم', 'barra-am', [3483], 'سَبرة', names=['أبا سبرة', 'أبو سبرة'])
c('zubayr-awwam', 'الزبير', 'الزبير بن العوام', 'safiyya-am', [3484, 307], 'الزُّبير', names=['الزبير'])
c('tulayb', 'طليب', 'طليب بن عمير', 'arwa', [3485], 'طُليب', names=['طليب', 'طليبا'])
# من هم في الشجرة أصلًا ويُعدّون من أبناء العمومة أيضًا
P_BY = {x['id']: x for x in P}
P_BY['ali']['kw']['n'] = 4
P_BY['zaynab-jahsh']['parents'] = ['umayma']
P_BY['utba']['parents'] = P_BY['utayba']['parents'] = ['abulahab']
P_BY['uthman']['parents'] = ['arwa-kurayz']

# ---- شجرة الخلفاء: من لهم ترجمة في الكتاب (صفحات بلا مكان في الشجرة الكبرى) ----
p('abuquhafa', 'أبو قحافة', 'أبو قحافة عثمان بن عامر', 'والد أبي بكر', 'cal', [], [], [3832, 3748], 'أبي قحافة', names=['أبو قحافة', 'أبي قحافة', 'أبا قحافة'])
p('abubakr', 'أبو بكر', 'أبو بكر الصديق عبد الله بن أبي قحافة', 'أبو زوجته عائشة، وخليفته الأول', 'cal', ['abuquhafa'], [],
  list(range(3748, 3780)) + [3831] + list(range(3833, 3850)), 'أبو بكر', names=['أبو بكر', 'أبي بكر', 'أبا بكر', 'الصديق'])
p('umar', 'عمر', 'عمر بن الخطاب', 'أبو زوجته حفصة، وخليفته الثاني', 'cal', [], [],
  list(range(3851, 3906)) + list(range(3987, 4029)) + [4029, 4036], 'عمر بن الخطاب', names=['عمر', 'عمر بن الخطاب'])
for id_, sh, full, par, ks, key, nm in [
    ('abdrahman-abubakr', 'عبد الرحمن', 'عبد الرحمن بن أبي بكر', 'abubakr', [3780] + list(range(3787, 3801)), 'عبد الرحمن', ['عبد الرحمن']),
    ('abdullah-abubakr', 'عبد الله', 'عبد الله بن أبي بكر', 'abubakr', list(range(3806, 3820)), 'عبد الله بن أبي بكر', ['عبد الله']),
    ('muhammad-abubakr', 'محمد', 'محمد بن أبي بكر', 'abubakr', list(range(3820, 3828)), 'محمد بن أبي بكر', ['محمد بن أبي بكر', 'محمد']),
    ('ummkulthum-abubakr', 'أم كلثوم', 'أم كلثوم بنت أبي بكر', 'abubakr', [3828, 3830], 'أم كلثوم', ['أم كلثوم']),
    ('abdullah-umar', 'عبد الله', 'عبد الله بن عمر', 'umar', list(range(3907, 3942)), 'عبد الله بن عمر', ['عبد الله بن عمر', 'ابن عمر']),
    ('abdrahman-akbar', 'عبد الرحمن الأكبر', 'عبد الرحمن الأكبر بن عمر', 'umar', [3942], 'عبد الرحمن بن عمر', ['عبد الرحمن']),
    ('abdrahman-awsat', 'عبد الرحمن الأوسط', 'عبد الرحمن الأوسط بن عمر (أبو شحمة)', 'umar', [3943], 'عبد الرحمن بن عمر الأوسط', ['عبد الرحمن', 'أبو شحمة']),
    ('abdrahman-asghar', 'عبد الرحمن الأصغر', 'عبد الرحمن الأصغر بن عمر', 'umar', [3944, 3945, 3946], 'عمر الأصغر', ['عبد الرحمن']),
    ('ubaydullah-umar', 'عبيد الله', 'عبيد الله بن عمر', 'umar', list(range(3947, 3955)), 'عبيد الله بن عمر', ['عبيد الله']),
    ('asim-umar', 'عاصم', 'عاصم بن عمر', 'umar', list(range(3955, 3971)), 'عاصم بن عمر', ['عاصم']),
    ('zayd-umar', 'زيد', 'زيد بن عمر', 'umar', list(range(3971, 3986)), 'زيد بن عمر', ['زيد']),
    ('zayd-khattab', 'زيد بن الخطاب', 'زيد بن الخطاب', None, list(range(4029, 4036)), 'زيد بن الخطاب', ['زيد بن الخطاب', 'زيد']),
    ('fatima-khattab', 'فاطمة بنت الخطاب', 'فاطمة بنت الخطاب', None, [4036], 'فاطمة بنت الخطاب', ['فاطمة']),
    ('amr-uthman', 'عمرو', 'عمرو بن عثمان', 'uthman', [4151, 4161], 'عمرو', ['عمرو']),
    ('abdullah-akbar-uthman', 'عبد الله الأكبر', 'عبد الله الأكبر بن عثمان', 'uthman', [4152, 4153], 'عبد الله الأكبر', ['عبد الله']),
    ('khalid-uthman', 'خالد', 'خالد بن عثمان', 'uthman', [4154], 'خالد', ['خالد']),
    ('aban-uthman', 'أبان', 'أبان بن عثمان', 'uthman', [4162], 'أبان بن عثمان', ['أبان']),
    ('ummaban-uthman', 'أم أبان', 'أم أبان بنت عثمان', 'uthman', [4171, 4172], 'أم أبان', ['أم أبان']),
    ('ibnhanafiyya', 'محمد ابن الحنفية', 'أبو القاسم محمد بن علي ابن الحنفية', 'ali', list(range(4385, 4399)), 'ابن الحنفية', ['ابن الحنفية', 'محمد']),
    ('abbas-ali', 'العباس', 'العباس بن علي', 'ali', [4384], 'العباس بن علي', ['العباس']),
]:
    rel = {'abubakr': 'ابن أبي بكر', 'umar': 'ابن عمر', 'uthman': 'ابن عثمان', 'ali': 'ابن علي', None: 'أخو عمر'}[par]
    if sh.startswith('أم ') or sh.startswith('فاطمة'): rel = rel.replace('ابن', 'بنت').replace('أخو', 'أخت')
    p(id_, sh, full, rel, 'cal', [par] if par else [], [], ks, key, names=nm)
P_BY = {x['id']: x for x in P}
P_BY['aisha']['parents'] = ['abubakr']
P_BY['hafsa']['parents'] = ['umar']
P_BY['zayd-umar']['parents'] = ['umar', 'ummkulthum-ali']
P_BY['abdullah-uthman']['parents'] = ['uthman', 'ruqayya']
for x in ('ibnhanafiyya', 'abbas-ali'): P_BY[x]['parents'] = ['ali']
F |= {'ummkulthum-abubakr', 'ummaban-uthman', 'fatima-khattab'}

# ---- ترتيب الزوجات على سياق الكتاب («ثم»)، والأولاد على ترتيب ذكرهم، وأزواج البنات على ترتيب زواجهم ----
for i, w in enumerate(['khadija', 'sawda', 'aisha', 'hafsa', 'zaynab-khuzayma', 'umm-salama', 'zaynab-jahsh', 'umm-habiba', 'juwayriya', 'maymuna', 'safiyya'], 1):
    P_BY[w]['kw']['n'] = i
# إذا لم يُذكر إلا الأكبر: يأخذ رقم 1 وحده، ولا يُرقَّم الباقون
P_BY['zaynab']['kw']['n'] = 1    # «وأكبرهن زينب بلا خلاف»
P_BY['harith']['kw']['n'] = 1    # «والحارث وهو أكبر ولد عبد المطلب»
P_BY['ruqayya']['spouses'] = ['utba', 'uthman']
P_BY['ummkulthum']['spouses'] = ['utayba', 'uthman']
# أزواج زوجاته قبله، كما ذكرهم الكتاب (معرّف إن كان في الشجرة، وإلا الاسم)
BEFORE = {
  'khadija': ['أبو هالة زرارة بن تباش التميمي', 'عتيق بن عائذ المخزومي'],
  'sawda': ['السكران بن عمرو'],
  'hafsa': ['خنيس بن حذافة السهمي'],
  'zaynab-khuzayma': ['abdullah-jahsh', 'وقيل: الطفيل بن الحارث ثم أخوه عبيدة بن الحارث'],
  'umm-salama': ['abusalama'],
  'zaynab-jahsh': ['زيد بن حارثة'],
  'umm-habiba': ['ubaydullah-jahsh'],
  'juwayriya': ['مسافع بن صفوان المصطلقي'],
  'maymuna': ['أبو رهم بن عبد العزى'],
  'safiyya': ['كنانة بن أبي الحقيق'],
}
BEFORE_NOTE = {'aisha': 'لم يتزوج ﷺ بكرًا غيرها'}
for w, v in BEFORE.items(): P_BY[w]['kw']['before'] = v
for w, v in BEFORE_NOTE.items(): P_BY[w]['kw']['beforeNote'] = v

F |= {'salma', 'fatima-amr', 'barra-uzza', 'amina', 'atika', 'umayma', 'bayda', 'barra-am', 'arwa', 'safiyya-am', 'hala', 'nutayla', 'samra', 'lubna',
     'khadija', 'sawda', 'aisha', 'hafsa', 'zaynab-khuzayma', 'umm-salama', 'zaynab-jahsh', 'umm-habiba', 'juwayriya', 'maymuna', 'safiyya', 'mariya',
     'zaynab', 'ruqayya', 'ummkulthum', 'fatima', 'umama', 'ummkulthum-ali', 'zaynab-ali'}
# أسماء إضافية تُلوَّن في النص
NAMES = {
  'prophet': ['رسول الله', 'محمد'], 'abutalib': ['أبو طالب', 'أبي طالب', 'أبا طالب'], 'abulahab': ['أبو لهب', 'أبي لهب', 'أبا لهب'],
  'abulas': ['أبو العاصي', 'أبي العاصي', 'أبا العاصي'], 'abdullah-son': ['عبد الله', 'الطيب', 'الطاهر'], 'juwayriya': ['جويرة', 'جويرية'],
  'zaynab-jahsh': ['زينب'], 'zaynab-khuzayma': ['زينب'], 'hasan': ['حسن'], 'husayn': ['حسين'], 'muhsin': ['محسنا', 'محسن'],
  'fatima-amr': ['فاطمة بنت عمرو'], 'barra-uzza': ['برة'], 'barra-am': ['برة'], 'muqawwim': ['المقوم'], 'ghaydaq': ['الغيداق', 'حجل'],
  'umama': ['أمامة'], 'abdullah-uthman': ['عبد الله الأصغر'], 'safiyya-am': ['صفية'], 'utayba': ['عتيبة'],
}
# ---- أشجار الأسر في صفحات الأشخاص (scripts/nasab/families.py) ----
import sys
sys.path.insert(0, os.path.dirname(__file__))
from families import FAMILY, walk, CALIPH_TREE, CALIPH_TREE_PARAS, CALIPH_FAMILIES, walk_tree, walk_caliph, BD, CALIPH_PAGES
# المولد والوفاة: الفقرة التي فيها العبارة تُضاف إلى نص الشخص إن لم تكن فيه، والعبارة تؤخذ من الكتاب بحركاتها
def raw_snip(k, snip):
    pat = ''
    for ch in nz(snip):
        if ch.isspace(): pat += r'[\s⟪⟫]+'
        elif ch in '،.:؛': pat += r'[⟪⟫\s]*' + re.escape(ch) + r'[⟪⟫]*'
        else: pat += re.escape(ch) + DIA0
    m = re.search(pat, B[k]['t'])
    assert m, (k, snip)
    return re.sub(r'\s*[⟪⟫]\s*', ' ', m.group(0)).strip()
DIA0 = '[\u064B-\u0652\u0670]*'
BD_OUT = {}
for pid_, items in BD.items():
    ks = [e if isinstance(e, int) else e[0] for e in P_BY[pid_]['paras']]
    for kind, k, snip, *alt in items:
        if k not in ks: P_BY[pid_]['paras'].append(k); ks.append(k)
        BD_OUT.setdefault(pid_, []).append({'kind': kind, 'text': raw_snip(k, snip), **({'alt': True} if alt else {})})
P_BY['juwayriya']['paras'].append(3576)   # أختها عمرة، تتمة ترجمتها
P_BY['maymuna']['paras'].insert(1, 3578)   # أختها سلمى بنت عميس، تتمة ترجمتها
WIVES_IDS = {'khadija', 'sawda', 'aisha', 'hafsa', 'zaynab-khuzayma', 'umm-salama', 'zaynab-jahsh', 'umm-habiba', 'juwayriya', 'maymuna', 'safiyya', 'mariya'}
for pid_, fam in FAMILY.items():
    ks = [e if isinstance(e, int) else e[0] for e in P_BY[pid_]['paras']]
    blob = nz(' '.join(B[k]['t'] for k in ks))
    for x in walk(fam):
        assert nz(x['key'].replace('ﷺ', '')).strip() in blob, (pid_, x['key'])   # كل اسم في الشجرة مذكور في ترجمته
        x.pop('key')
        if x.get('id') in WIVES_IDS and not x.get('self'): x['wife'] = True

def _check(names, paras, label):
    blob = re.sub(r'[⟪⟫]', '', nz(' '.join(B[k]['t'] for k in paras)))
    for x in names:
        assert nz(x['key'].replace('ﷺ', '')).strip() in blob, (label, x['key'])
        x.pop('key')
        if x.get('id') in WIVES_IDS: x['wife'] = True
_check(list(walk_tree(CALIPH_TREE)), CALIPH_TREE_PARAS, 'شجرة الخلفاء')
for f in CALIPH_FAMILIES:
    _check(list(walk_caliph(f)), f.pop('paras'), f['name'])
# شجرة الأسرة في صفحة كل خليفة
for pid_, cp in CALIPH_PAGES.items():
    _check(cp['top'] + cp.get('siblings', []), cp['paras'], pid_)
    f = next(x for x in CALIPH_FAMILIES if x['name'] == cp['name'])
    groups = []
    if cp.get('siblings'): groups.append({'label': 'إخوته', 'members': cp['siblings']})
    me = {'name': cp['name'], 'id': pid_, 'self': True, 'spouses': f['spouses']}
    if f.get('kids'): me['kids'] = f['kids']; me['kidsLabel'] = 'وأولاد آخرون'
    groups.append({'label': 'أزواجه وأولاده', 'members': [me]})
    FAMILY_OUT = {'top': cp['top'], 'groups': groups}
    FAMILY[pid_] = FAMILY_OUT

# ---------- العرض ----------
DIA = '[\u064B-\u0652\u0670]*'
def name_re(names):
    alts = []
    for n in sorted({nz(x).replace('ﷺ', '').strip() for x in names if x}, key=len, reverse=True):
        pat = ''
        for ch in n:
            if ch == ' ': pat += '\\s+'
            elif ch in 'اأإآ': pat += '[اأإآ]' + DIA
            elif ch in 'ةه': pat += '[ةه]' + DIA
            else: pat += re.escape(ch) + DIA
        alts.append(pat + '(?:ا' + DIA + ')?')
    return re.compile('(?<!أبو )(?<!أبي )(?<!أبا )(?<![\u0621-\u064A\u064B-\u0652])([وفبلك]' + DIA + ')?(' + '|'.join(alts) + ')(?![\u0621-\u064A])')

def render(t, rx=None):
    t = html.escape(t, quote=False)
    t = re.sub(r'\s*[⟪⟫]\s*', ' ', t)
    # الآيات في نص الشاملة بين قوسين معكوسين ) ... ( : تُعرض بين قوسي المصحف
    t = re.sub(r'\)\s*([^()]+?)\s*\(', lambda m: ' <span class="hl-ayah">﴿' + m.group(1) + '﴾</span> ', t)
    if rx: t = rx.sub(lambda m: (m.group(1) or '') + '<mark class="nm">' + m.group(2) + '</mark>', t)
    t = re.sub(r'^\s*[\d١-٩]+\s*[\d١-٩]*\s*-\s*', '', t)
    return re.sub(r'\s+([،.؛:])', r'\1', re.sub(r'[ \u00a0]{2,}', ' ', t)).strip()

def poem(t): return ' ... ' in t and len(t) < 140

ids = {x['id'] for x in P}
def rel_pbuh(r):
    w = r.split(' ')
    if len(w) < 2 or w[0] in ('جدّه', 'جدّته') or w[1].startswith('ل'): return r
    for i, word in enumerate(w):
        core = word.rstrip('،')
        if core.endswith('ه') and core not in ('زوجة',):
            w[i] = core + ' ﷺ' + word[len(core):]
            return ' '.join(w)
    return r
for x in P: x['rel'] = rel_pbuh(x['rel'])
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
    rx = name_re([x['short']] + x['names'] + NAMES.get(x['id'], []))
    body = []
    for k in ks:
        t = piece(k)
        if t.startswith('['): continue
        if k == 83: t = '⟪محمد رسول الله⟫ ' + t   # تتمة العنوان الذي قبله في الكتاب
        # الفقرة المقطوعة بحدّ صفحة في الشاملة تُوصل بما بعدها
        if body and body[-1]['k'] + 1 == k and not re.search(r'[.!؟?"»\)]\s*$', B[body[-1]['k']]['t']) and not poem(t) and not body[-1].get('poem'):
            body[-1]['html'] += ' ' + render(t, rx); body[-1]['k'] = k; continue
        item = {'html': render(t, rx), 'k': k}
        if spec[k]: item['cut'] = True
        if poem(t): item['poem'] = True
        body.append(item)
    people.append({k: v for k, v in dict(id=x['id'], f=(x['id'] in F) or None, short=x['short'], full=x['full'], rel=x['rel'], tier=x['tier'],
                   parents=x['parents'], spouses=x['spouses'], note=x['note'], text=body, family=FAMILY.get(x['id']), bd=BD_OUT.get(x['id']), **x['kw']).items() if v not in (None, [])})

# الأولاد يُحسبون من الآباء
kids = {}
for x in people:
    for pa in x.get('parents', []): kids.setdefault(pa, []).append(x['id'])
for x in people:
    if x['id'] in kids:
        byid = {y['id']: y for y in people}
        x['children'] = sorted(kids[x['id']], key=lambda k: (byid[k].get('n') or 99, kids[x['id']].index(k)))

meta = {'book': {'title': 'الجوهرة في نسب النبي وأصحابه العشرة', 'author': 'محمد بن أبي بكر الأنصاري التلمساني المعروف بالبُرّي', 'died': 'بعد 645هـ',
                 'editor': 'د. محمد التونجي', 'publisher': 'دار الرفاعي، الرياض', 'edition': 'الأولى، 1403هـ - 1983م', 'shamela': 'https://shamela.ws/book/26484'},
        'chain': [c for c, _ in CHAIN], 'caliphs': {'tree': CALIPH_TREE, 'families': CALIPH_FAMILIES}, 'people': people}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(meta, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(people), 'شخصًا،', sum(len(x.get('text', [])) for x in people), 'فقرة')
