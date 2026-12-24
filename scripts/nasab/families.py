"""أشجار الأسر الخاصة في صفحات الأشخاص، مأخوذة من تراجمهم في «الجوهرة».

كل اسم هنا يتحقق build.py من وروده في فقرات ترجمة صاحب الصفحة (key هو النص الذي يُبحث عنه إن خالف الاسم المعروض).
لا يُسند ولد إلى أب أو أم إلا إذا نص الكتاب على ذلك. والأرقام ترتيب الأزواج حيث نص الكتاب على تعاقبهم.

البنية: top = الوالدان (أو الأم وحدها)، groups = مجموعات، لكل مجموعة label وhead اختياري وmembers.
العضو: name، id (إن كانت له صفحة)، self، note (وصف قصير)، spouses (لكلٍّ منهم kids)، kids.
"""


def m(name, id=None, key=None, n=None, note=None, self=None, spouses=None, kids=None):
    return {k: v for k, v in dict(name=name, id=id, key=key or name, n=n, note=note, self=self, spouses=spouses, kids=kids).items() if v is not None}


PROPHET = lambda n=None, kids=None: m('محمد ﷺ', 'prophet', key='رسول الله', n=n, kids=kids)

FAMILY = {
  'khadija': {
    'top': [m('خويلد بن أسد'), m('فاطمة بنت زائدة')],
    'groups': [
      {'label': 'أزواجها وأولادها', 'members': [m('خديجة', 'khadija', self=True, spouses=[
        m('أبو هالة', key='أبي هالة', n=1, kids=[m('هند بن أبي هالة'), m('هالة بن أبي هالة')]),
        m('عتيق بن عائذ', n=2),
        PROPHET(3, kids=[m('القاسم', 'qasim'), m('عبد الله', 'abdullah-son', key='الطيب'), m('زينب', 'zaynab'),
                          m('رقية', 'ruqayya'), m('أم كلثوم', 'ummkulthum'), m('فاطمة', 'fatima')]),
      ])]},
    ]},
  'sawda': {
    'top': [m('زمعة بن قيس'), m('الشموس بنت قيس')],
    'groups': [
      {'label': 'زوجاها', 'members': [m('سودة', 'sawda', self=True, spouses=[m('السكران بن عمرو', n=1), PROPHET(2)])]},
    ]},
  'aisha': {
    'top': [m('أبو بكر الصديق', key='أبي بكر الصديق'), m('أم رومان')],
    'groups': [
      {'label': 'إخوتها', 'members': [m('عبد الرحمن', key='شقيقها عبد الرحمن', note='شقيقها'), m('الطفيل', key='فولدت له الطفيل', note='أخوها لأمها')]},
      {'label': 'زوجها', 'members': [m('عائشة', 'aisha', self=True, spouses=[PROPHET()])]},
    ]},
  'hafsa': {
    'top': [m('عمر بن الخطاب'), m('زينب بنت مظعون')],
    'groups': [
      {'label': 'أخوها', 'members': [m('عبد الله بن عمر')]},
      {'label': 'أخوالها', 'nolink': True, 'members': [m('عثمان', key='أخت عثمان'), m('عبيد الله', key='وعبيد الله'), m('قدامة'), m('السائب')]},
      {'label': 'زوجاها', 'members': [m('حفصة', 'hafsa', self=True, spouses=[m('خنيس بن حذافة', n=1), PROPHET(2)])]},
    ]},
  'zaynab-khuzayma': {
    'top': [m('خزيمة بن الحارث'), m('هند بنت عوف')],
    'groups': [
      {'label': 'أختها لأمها', 'members': [m('ميمونة', 'maymuna')]},
      {'label': 'زوجاها', 'members': [m('زينب بنت خزيمة', 'zaynab-khuzayma', self=True, spouses=[m('عبد الله بن جحش', 'abdullah-jahsh', n=1), PROPHET(2)])]},
    ]},
  'umm-salama': {
    'top': [m('أبو أمية', key='أبي أمية'), m('عاتكة بنت عامر')],
    'groups': [
      {'label': 'إخوتها لأبيها', 'members': [m('زهير'), m('المهاجر'), m('عبد الله', key='وعبد الله'), m('عامر'), m('مسعود')]},
      {'label': 'زوجاها وأولادها', 'members': [m('أم سلمة', 'umm-salama', self=True, spouses=[
        m('أبو سلمة', 'abusalama', key='أبي سلمة', n=1, kids=[m('سلمة'), m('عمرو', key='وعمرو'), m('أم كلثوم', key='وأم كلثوم'), m('زينب', key='وزينب')]),
        PROPHET(2),
      ])]},
    ]},
  'zaynab-jahsh': {
    'top': [m('جحش بن رئاب'), m('أميمة', 'umayma')],
    'groups': [
      {'label': 'إخوتها', 'members': [m('عبد الله', 'abdullah-jahsh'), m('أبو أحمد', 'abuahmad', key='أبي أحمد'), m('عبيد الله', 'ubaydullah-jahsh')]},
      {'label': 'زوجاها', 'members': [m('زينب بنت جحش', 'zaynab-jahsh', self=True, spouses=[m('زيد بن حارثة', n=1), PROPHET(2)])]},
    ]},
  'umm-habiba': {
    'top': [m('أبو سفيان بن حرب', key='أبي سفيان بن حرب'), m('صفية بنت أبي العاصي')],
    'groups': [
      {'label': 'أخوها', 'members': [m('معاوية')]},
      {'label': 'زوجاها وولدها', 'members': [m('أم حبيبة', 'umm-habiba', self=True, spouses=[
        m('عبيد الله بن جحش', 'ubaydullah-jahsh', key='عبيد الله ابن جحش', n=1, kids=[m('حبيبة', key='ابنتها حبيبة')]),
        PROPHET(2),
      ])]},
    ]},
  'juwayriya': {
    'top': [m('الحارث بن أبي ضرار')],
    'groups': [
      {'label': 'إخوتها', 'members': [m('عبد الله', key='أخوها عبد الله بن الحارث'), m('عمرة', key='عمرة بنت الحارث')]},
      {'label': 'زوجاها', 'members': [m('جويرية', 'juwayriya', key='جويرة', self=True, spouses=[m('مسافع بن صفوان', n=1), PROPHET(2)])]},
    ]},
  'maymuna': {
    'top': [m('هند بنت عوف')], 'topNote': 'أمّهن كلّهن',
    'groups': [
      {'label': 'أخواتها لأبيها وأمها', 'head': m('الحارث بن حزن'), 'members': [
        m('ميمونة', 'maymuna', self=True, spouses=[PROPHET()]),
        m('لبابة الكبرى', spouses=[m('العباس', 'abbas', key='العباس بن عبد المطلب', kids=[m('عبد الله بن عباس', 'ibnabbas', key='خالة عبد الله بن عباس')])]),
        m('لبابة الصغرى', spouses=[m('الوليد بن المغيرة', kids=[m('خالد بن الوليد', key='أم خالد')])]),
        m('عصماء', spouses=[m('أبي بن خلف', kids=[m('أبو أبي', key='أبا أبي')])]),
        m('عزة', spouses=[m('زياد بن عبد الله الهلالي', key='زياد بن عبد الله بن مالك الهلالي')]),
      ]},
      {'label': 'أختاها لأمها', 'head': m('عميس', key='بنت عميس'), 'members': [
        m('أسماء', key='أسماء بنت عميس', spouses=[m('جعفر', 'jafar', key='جعفر بن أبي طالب', n=1), m('أبو بكر', key='أبو بكر الصديق', n=2), m('علي', 'ali', key='علي بن أبي طالب', n=3)]),
        m('سلمى', key='سلمى بنت عميس', spouses=[m('حمزة', 'hamza', key='حمزة بن عبد المطلب', n=1), m('شداد بن الهادي', n=2, kids=[m('عبد العزيز', key='فولدت له عبد العزيز')])]),
      ]},
      {'label': 'أختها لأمها', 'head': m('خزيمة', key='زينب بنت خزيمة'), 'members': [
        m('زينب بنت خزيمة', 'zaynab-khuzayma', spouses=[PROPHET()]),
      ]},
    ]},
  'safiyya': {
    'top': [m('حيي بن أخطب')],
    'groups': [
      {'label': 'عمها', 'nolink': True, 'members': [m('أبو ياسر بن أخطب')]},
      {'label': 'زوجاها', 'members': [m('صفية', 'safiyya', self=True, spouses=[m('كنانة', n=1), PROPHET(2)])]},
    ]},
  'mariya': {
    'top': [],
    'groups': [
      {'label': 'أختها', 'members': [m('سيرين', spouses=[m('حسان بن ثابت', kids=[m('عبد الرحمن')])])]},
      {'label': 'ولدها', 'members': [m('مارية', 'mariya', self=True, spouses=[PROPHET(kids=[m('إبراهيم', 'ibrahim')])])]},
    ]},
}


def walk(fam):
    yield from fam['top']
    for g in fam['groups']:
        if g.get('head'): yield g['head']
        for x in g['members']:
            yield x
            for s in x.get('spouses', []):
                yield s
                yield from s.get('kids', [])
            yield from x.get('kids', [])


# ---- شجرة الخلفاء الأربعة: من كعب بن لؤي إلى كل خليفة، ومعهم النبي ﷺ ----
# السلاسل من الكتاب: النبي ﷺ (فقرة 83)، أبو بكر (3748)، عمر (3851، على الرواية الأولى)، عثمان (4040)، علي: أبو طالب بن عبد المطلب (104).
def t(name, *kids, key=None, cls=None, note=None):
    return {k: v for k, v in dict(name=name, key=key or name, cls=cls, note=note, kids=list(kids) or None).items() if v is not None}

def chain(names, leaf):
    node = leaf
    for nm in reversed(names):
        k = None
        if isinstance(nm, tuple): nm, k = nm
        node = t(nm, node, key=k)
    return node

CALIPH_TREE = t('كعب بن لؤي',
  t('مرة', 
    t('كلاب', t('قصي', t('عبد مناف',
      t('هاشم', t('عبد المطلب',
        t('عبد الله', t('محمد ﷺ', key='رسول الله', cls='prophet')),
        t('أبو طالب', t('علي', key='علي بن أبي طالب', cls='caliph')))),
      chain(['عبد شمس', 'أمية', ('أبو العاص', 'أبي العاصي'), 'عفان'], t('عثمان', key='عثمان بن عفان', cls='caliph')),
      note='يلتقي فيه عثمان وعلي'))),
    chain(['تيم', 'سعد', 'كعب', 'عمرو', 'عامر', ('أبو قحافة', 'أبي قحافة')], t('أبو بكر', key='أبو بكر', cls='caliph')),
    key='مرة بن كعب', note='يلتقي فيه أبو بكر معهما'),
  chain(['عدي', 'رزاح', 'رياح', 'قرط', 'عبد الله', 'عبد العزى', 'نفيل', 'الخطاب'], t('عمر', key='عمر بن الخطاب', cls='caliph')),
  note='يلتقي فيه الخلفاء الأربعة')
CALIPH_TREE_PARAS = [83, 104, 3748, 3850, 3851, 4039, 4040, 4181, 4182]

# أسرهم: أزواج نص الكتاب على أنهن أمهات أولاد بأعيانهم، ثم بقية الأولاد. n حيث نص الكتاب على الترتيب.
CALIPH_FAMILIES = [
  {'name': 'أبو بكر', 'paras': list(range(3747, 3850)), 'spouses': [
      m('أم رومان', kids=[m('عبد الرحمن', key='فأما عبد الرحمن'), m('عائشة', 'aisha', key='أخو عائشة')]),
      m('قيلة', kids=[m('عبد الله', key='عبد الله بن أبي بكر'), m('أسماء', key='شقيق أسماء')]),
      m('أسماء بنت عميس', kids=[m('محمد', key='محمد بن أبي بكر')]),
      m('حبيبة بنت خارجة', kids=[m('أم كلثوم', key='والثالثة أم كلثوم')]),
  ]},
  {'name': 'عمر', 'paras': list(range(3850, 4037)) + [3542], 'spouses': [
      m('زينب بنت مظعون', kids=[m('حفصة', 'hafsa', key='حفصة بنت عمر')]),
      m('مليكة بنت جرول', kids=[m('عبيد الله', key='وأم عبيد الله')]),
      m('جميلة بنت ثابت', kids=[m('عاصم', key='عاصم بن عمر')]),
      m('أم كلثوم بنت علي', 'ummkulthum-ali', kids=[m('زيد', key='زيد بن عمر')]),
    ], 'kids': [m('عبد الله', key='عبد الله بن عمر'), m('عبد الرحمن الأكبر'), m('عبد الرحمن الأوسط'), m('عبد الرحمن الأصغر')]},
  {'name': 'عثمان', 'paras': list(range(4039, 4179)), 'spouses': [
      m('رقية', 'ruqayya', key='رقية بنت رسول الله', n=1, kids=[m('عبد الله الأصغر', 'abdullah-uthman')]),
      m('أم كلثوم', 'ummkulthum', key='أختها أم كلثوم', n=2),
      m('فاختة بنت غزوان', kids=[m('عبد الله الأكبر')]),
      m('نائلة'), m('أم البنين'),
    ], 'kids': [m('عمرو', key='وعمرا'), m('أبان', key='وأبانا'), m('خالد', key='وخالدا'), m('عمر', key='وعمر'), m('سعيد', key='وسعيدا'),
                m('الوليد', key='والوليد'), m('المغيرة', key='والمغيرة'), m('عبد الملك', key='وعبد الملك')]},
  {'name': 'علي', 'paras': list(range(4181, 4401)), 'spouses': [
      m('فاطمة', 'fatima', key='فاطمة بنت رسول الله', kids=[m('الحسن', 'hasan'), m('الحسين', 'husayn'), m('محسن', 'muhsin', key='ومحسنا'),
                                                         m('أم كلثوم', 'ummkulthum-ali', key='وأم كلثوم الكبرى'), m('زينب', 'zaynab-ali', key='وزينب الكبرى')]),
      m('أسماء بنت عميس', kids=[m('يحيى', key='ويحيى')]),
    ], 'kids': [m('محمد ابن الحنفية', key='محمدا وهو ابن الحنفية'), m('أبو بكر', key='وأبا بكر'), m('عثمان', key='وعثمان والعباس'), m('العباس', key='والعباس'),
                m('جعفر', key='وجعفر'), m('عبد الله', key='وعبد الله وإبراهيم'), m('إبراهيم', key='وإبراهيم'), m('عبيد الله', key='وعبيد الله قتله'), m('عمر', key='وعمر: أمه تغلبية', note='أمه تغلبية')]},
]


def walk_tree(n):
    yield n
    for k in n.get('kids', []): yield from walk_tree(k)

def walk_caliph(f):
    for s in f['spouses']:
        yield s
        yield from s.get('kids', [])
    yield from f.get('kids', [])
