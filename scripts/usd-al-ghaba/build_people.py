"""بناء content/projects/khair-alnas/people.json من صفحات الشاملة.
لا يُنقل أي نص من التراجم سوى الاسم الكامل كما ورد في مطلعها، وعبارة الالتقاء في النسب إن نصّ عليها المصنف.
"""
import json, re, sys
from collections import Counter
from parse import build_entries
from names import full_name, chain, bare, norm_token

E, SECTIONS = build_entries()
from parse import load_pages, vol_of
PAGEID_OF = {(vol_of(pid), pnum): pid for pid, pnum, _ in load_pages()}

# ---------- أقسام الكتاب بحسب مواضعها (معرّف صفحة الشاملة) ----------
# الرجال ← الكنى (ج٦ ص٣) ← المبهمون (ج٦ ص٣٢٩) ← كتاب النساء (ج٧ ص٣) ← كنى النساء (ج٧ ص٢٨٧) ← المجهولات (ج٧ ص٤٠٠)
RANGES = [(1, 'men'), (2839, 'kunya'), (3165, 'mubham'), (3277, 'women'), (3560, 'kunya-f'), (3673, 'mubham-f')]
for e in E:
    m = 'men'
    for pid, kind in RANGES:
        if e['pageId'] >= pid: m = kind
    e['macro'] = m

# ---------- الوسوم من نص الترجمة (بعد إزالة التشكيل) ----------
def B(t): return re.sub('[إأآٱ]', 'ا', bare(t)).replace('ة', 'ه').replace('ى', 'ي').replace('ؤ', 'و')
TAGS = {
    'ten':    dict(title='العشرة المبشرون بالجنة', color='green', icon='checkCircle',
                   criterion='من نصّت ترجمته على أنه «أحد العشرة المشهود لهم بالجنة»، ومن سُمّي في حديث العشرة الذي أورده المصنف في ترجمة عبد الرحمن بن عوف (ج٣ ص٤٧٧) ولم تنص ترجمته على ذلك. وقد يرد الاسم مرتين لأن المصنف يترجم باسم الصحابي وبكنيته.',
                   rx=re.compile(r'(?:وهو|وكان|هو|فهو|^)\s*احد العشره\s+(?:المشهود|الذين شهد لهم|المبشر)|(?:وهو|وكان|هو)\s+احد الذين شهد لهم رسول الله ﷺ بالجنه'), paras=40),
    'wives':  dict(title='من تزوجهن النبي ﷺ', color='pink', icon='shield', manual=True,
                   criterion='ترجمات نصّ فيها الكتاب على أن النبي ﷺ تزوج صاحبتها: بوصفها «زوج النبي ﷺ» أو «أم المؤمنين»، أو بلفظ «تزوجها رسول الله ﷺ». روجعت كل ترجمة يدويًا، واستُبعد ما جاء فيه اللفظ عن غير صاحبة الترجمة، وما نفاه المصنف، وما رُوي بصيغة التمريض («فيما قيل»). وقد يرد الاسم مرتين لأن المصنف يترجم للمرأة باسمها وبكنيتها.'),
    'badr':   dict(title='أهل بدر', color='orange', icon='shield',
                   criterion='ترجمة ورد فيها أن صاحبها شهد بدرًا (عبارة «شهد بدرًا» وما في معناها عن صاحب الترجمة).',
                   rx=re.compile(r'(?:^|[\s،.؛])(?:و|ف)?شهد(?:ا)?\s+(?:هو\s+\S+\s+)?بدرا|(?:^|\s)(?:و)?كان بدريا|من اهل بدر'), paras=6),
    'aqaba':  dict(title='أهل العقبة', color='purple', icon='link',
                   criterion='ترجمة ورد فيها أن صاحبها شهد العقبة.',
                   rx=re.compile(r'(?:^|[\s،.؛])(?:و|ف)?شهد(?:ا)?\s+العقبه'), paras=6),
    'habasha':dict(title='المهاجرون إلى الحبشة', color='teal', icon='seerah',
                   criterion='ترجمة ورد فيها أن صاحبها هاجر إلى الحبشة.',
                   rx=re.compile(r'(?:^|[\s،.؛])(?:و|ف)?هاجر\s+(?:الي|إلى|الى)\s+(?:ارض\s+)?الحبشه|من مهاجره الحبشه|هاجر الهجرتين'), paras=6),
    'ridwan': dict(title='أهل بيعة الرضوان', color='blue', icon='checkCircle',
                   criterion='ترجمة ورد فيها أن صاحبها شهد بيعة الرضوان أو بايع تحت الشجرة.',
                   rx=re.compile(r'(?:شهد|بايع)\s+(?:بيعه\s+)?الرضوان|بايع تحت الشجره|من اهل الشجره|اصحاب الشجره'), paras=6),
}
# ---- مراجعة يدوية (قرئت جمل الدليل في نص كل ترجمة) ----
# من تزوجهن النبي ﷺ: نصّت الترجمة على أن النبي ﷺ تزوج صاحبتها.
# استُبعد: 7222 قريبة (اللفظ عن أم سلمة)، 7497 أم شريك (قال المصنف: لا يصح، وقيل)، 7042 شراف («فيما قيل»).
WIVES = {6710: 'تزوجها', 6716: 'تزوجها', 6741: 'تزوجها', 6829: 'تزوجها', 6852: 'فتزوجها', 6874: 'زوج النبي',
         6897: 'تزوجها', 6932: 'ام المومنين', 6955: 'زوج النبي', 6961: 'زوج النبي', 7022: 'تزوجها', 7035: 'زوج النبي',
         7063: 'وتزوجها', 7092: 'تزوجها', 7093: 'ام المومنين', 7137: 'تزوجها', 7187: 'تزوجها', 7219: 'تزوجها',
         7305: 'زوج النبي', 7343: 'زوج النبي', 7409: 'زوج النبي', 7472: 'زوج النبي'}
# العشرة: من نصّت ترجمته «أحد العشرة المشهود لهم بالجنة» (قاعدة TAGS)، ومن سُمّي في حديث العشرة
# المروي في ترجمة عبد الرحمن بن عوف (ج٣ ص٤٧٧) ولم تنص ترجمته على ذلك:
TEN_HADITH = {3066: 'أبو بكر الصديق', 3830: 'عمر بن الخطاب', 3789: 'علي بن أبي طالب'}
TEN_HADITH_LOC = (3, 477)
EVID = {}
_awf = next(x for x in E if x['num'] == 3370)
TEN_HADITH_TEXT = next(t for t, pg in zip(_awf['paras'], _awf['ppages']) if pg == 477 and 'عشرة في الجنة' in bare(t))

HEDGE = re.compile(r'(?:يقال|قيل|زعم|يزعم|ذكر بعضهم)')
ENEMY = re.compile(r'مع (?:الكفار|المشركين|قريش)|مشركا|كافرا')
NEG = re.compile(r'(?:لم|ولم|لا|ما)\s*$')
MEET = re.compile(r'يجتمع هو و(?:رسول الله ﷺ|النبي ﷺ|(\S+(?:\s(?:بن|ابن)\s\S+){0,3}))\s+في\s+([^،.؛:\n]{1,40})')

def tag_entry(e):
    tags = []
    pp = e.get('ppages', [])
    for tid, T in TAGS.items():
        if T.get('manual'):
            key = WIVES.get(e['num']) if tid == 'wives' else None
            if key:
                for k, para in enumerate(e['paras'][:12]):
                    if key in B(para):
                        pg = pp[k] if k < len(pp) else e['page']
                        tags.append([tid, pg, PAGEID_OF.get((e['vol'], pg), e['pageId']), e['vol']])
                        EVID.setdefault(e['num'], []).append([tid, para, e['vol'], pg, PAGEID_OF.get((e['vol'], pg), e['pageId']), None]); break
                else:
                    raise SystemExit(f'دليل غير موجود للترجمة {e["num"]}')
            continue
        if T.get('women') and e['macro'] not in ('women', 'kunya-f', 'mubham-f'): continue
        for k, para in enumerate(e['paras'][:T['paras']]):
            b = B(para)
            m = T['rx'].search(b)
            if not m: continue
            if NEG.search(b[:m.start()][-6:]): continue
            # صيغة التمريض في الجملة نفسها قبل الدليل، أو المشاركة مع الكفار بعده
            sent_before = re.split(r'[.؛،]', b[:m.start()])[-1]
            if HEDGE.search(sent_before): continue
            if ENEMY.search(b[m.end():m.end() + 30]): continue
            pg = pp[k] if k < len(pp) else e['page']
            tags.append([tid, pg, PAGEID_OF.get((e['vol'], pg), e['pageId']), e['vol']])
            if tid == 'ten':
                txt = para
                if para.rstrip().endswith(':') and k + 1 < len(e['paras']):
                    txt = para + '\n' + e['paras'][k + 1]      # الكلام متصل بالفقرة التالية
                EVID.setdefault(e['num'], []).append([tid, txt, e['vol'], pg, PAGEID_OF.get((e['vol'], pg), e['pageId']), None])
            break
    if e['num'] in TEN_HADITH and not any(t[0] == 'ten' for t in tags):
        tags.append(['ten', TEN_HADITH_LOC[1], PAGEID_OF[TEN_HADITH_LOC], TEN_HADITH_LOC[0], 'حديث العشرة في ترجمة عبد الرحمن بن عوف'])
        EVID.setdefault(e['num'], []).append(['ten', TEN_HADITH_TEXT, TEN_HADITH_LOC[0], TEN_HADITH_LOC[1], PAGEID_OF[TEN_HADITH_LOC], 'من ترجمة عبد الرحمن بن عوف'])
    return tags

def meets(e):
    out = []
    pp = e.get('ppages', [])
    for k, para in enumerate(e['paras'][:4]):
        b = bare(para)
        for m in MEET.finditer(b):
            who = 'رسول الله ﷺ' if m.group(1) is None else m.group(1)
            at = ' '.join(m.group(2).split()[:4])
            at = re.split(r'\s(?:و|ف)?(?:قال|وكان|كان|وهو|هو|من|أسلم|وأمه|أمه)\b', ' ' + at)[0].strip()
            out.append([who, at, pp[k] if k < len(pp) else e['page'], e['pageId']])
    return out

def same_prefix(a, b):
    f = lambda w: re.sub(r'^ال', '', norm_token(w))
    na = [f(x) for x in a.split()]; nb = [f(x) for x in b.split()]
    return bool(na and nb and na[0] == nb[0])

# ---------- الحرف بحسب أبواب المصنف ----------
LETTERS = {'الهمزة': 'أ', 'الألف': 'أ', 'الباء': 'ب', 'التاء': 'ت', 'الثاء': 'ث', 'الجيم': 'ج', 'الحاء': 'ح', 'الخاء': 'خ',
           'الدال': 'د', 'الذال': 'ذ', 'الراء': 'ر', 'الزاي': 'ز', 'السين': 'س', 'الشين': 'ش', 'الصاد': 'ص', 'الضاد': 'ض',
           'الطاء': 'ط', 'الظاء': 'ظ', 'العين': 'ع', 'الغين': 'غ', 'الفاء': 'ف', 'القاف': 'ق', 'الكاف': 'ك', 'اللام': 'ل',
           'الميم': 'م', 'النون': 'ن', 'الهاء': 'هـ', 'الواو': 'و', 'الياء': 'ي'}
def letter_of(section):
    m = re.match(r'(?:باب|حرف):?\s+(ال\S+?)[،,]?(?:\s|$)', section or '')
    return LETTERS.get(m.group(1)) if m else None

people, issues = [], Counter()
for e in E:
    first = e['paras'][0] if e['paras'] else ''
    codes, nm = full_name(first)
    head = e['heading']
    flag = 0
    if not nm:
        nm = head; issues['empty-name→heading'] += 1
        flag = 2
    elif not same_prefix(nm, head):
        flag = 1; issues['heading-mismatch'] += 1
    ch = chain(nm)
    cj = [''] + [('بنت' if bare(w) in ('بنت', 'ابنة') else 'بن') for w in re.findall(r'(?<=\s)(بْن|بن|ابن|بنت|ابنة|بِنْت)(?=\s)', nm)]
    g = 'f' if e['macro'] in ('women', 'kunya-f', 'mubham-f') or (len(cj) > 1 and cj[1] == 'بنت') else 'm'
    macro_start = max(pid for pid, kind in RANGES if e['pageId'] >= pid)
    def kunya_letter(name):
        w = [bare(x) for x in name.split()]
        if len(w) > 1 and w[0] in ('أبو', 'أبي', 'أبا', 'أم', 'ابن', 'آبي'):
            t = re.sub(r'^ال', '', w[1]) or w[1]
            ch = t[0]
            return 'أ' if ch in 'اأإآ' else ('هـ' if ch == 'ه' else ch)
        return None
    if e['macro'] in ('mubham', 'mubham-f'): letter = None
    elif e['secPid'] < macro_start: letter = 'أ'     # أول القسم قبل أي عنوان حرف
    else: letter = letter_of(e['section']) or 'أ'
    if e['macro'] in ('kunya', 'kunya-f'):
        kl = kunya_letter(nm) or kunya_letter(head)
        if kl:
            if e['secPid'] >= macro_start and letter_of(e['section']) and kl != letter: issues['kunya-letter≠heading'] += 1
            letter = kl
    p = dict(n=e['num'], nm=nm, h=head, l=letter,
             sec=(e['section'] or '') if e['macro'] in ('mubham', 'mubham-f') else None, c=ch['links'], cj=cj[:len(ch['links'])], ns=ch['nisbas'], g=g,
             s=e['macro'], v=e['vol'], p=e['page'], i=e['pageId'], k=codes)
    t = tag_entry(e)
    if t: p['t'] = t
    mx = meets(e)
    if mx: p['mx'] = mx
    if flag: p['f'] = flag
    if e['num'] in EVID: p['ev'] = EVID[e['num']]
    p['_paras'] = [[pg, PAGEID_OF.get((e['vol'], pg), e['pageId']), t] for t, pg in zip(e['paras'], e.get('ppages', [e['page']] * len(e['paras'])))]
    people.append(p)

# ترتيب المصنف (بالموضع)، وتنبيه على الأرقام المكررة أو المفقودة
people.sort(key=lambda p: (p['i'], p['n']))
# معرّف فريد للرابط: الرقم نفسه، وللترجمة الثانية من رقم مكرر في الطبعة لاحقة «-٢»
seen_ids = Counter()
for p in people:
    seen_ids[p['n']] += 1
    p['id'] = str(p['n']) if seen_ids[p['n']] == 1 else f"{p['n']}-{seen_ids[p['n']]}"
# ---------- استكمال السلاسل القصيرة (لأداة المقارنة وشجرة الأنساب) ----------
# تُستكمل السلسلة بسلسلة أطول تطابق آخر ثلاث حلقات منها، إذا اتسقت كل الاستكمالات المرشحة.
def jsnorm(link):
    t = re.sub('[إأآٱ]', 'ا', bare(link)).replace('ى', 'ي').replace('ئ', 'ي').replace('ؤ', 'و').replace('ة', 'ه')
    t = ' '.join(t.split()).lower()
    return ' '.join('ابو' if w in ('ابي', 'ابا') else w for w in t.split())
for p in people:
    p['_n'] = [jsnorm(x) for x in p['c']]; p['_en'] = list(p['_n']); p['_ec'] = list(p['c'])
for rnd in range(4):
    win = {}
    for q in people:
        for d in range(len(q['_en']) - 3):
            win.setdefault(tuple(q['_en'][d:d + 3]), []).append((q, d))
    changed = 0
    for p in people:
        if len(p['_en']) < 3: continue
        conts = [(q['_en'][d + 3:], q['_ec'][d + 3:]) for q, d in win.get(tuple(p['_en'][-3:]), []) if q is not p]
        if not conts: continue
        conts.sort(key=lambda c: -len(c[0]))
        if not all(c[0] == conts[0][0][:len(c[0])] for c in conts): continue
        p['_en'] += conts[0][0]; p['_ec'] += conts[0][1]; changed += 1
    if not changed: break
ext_count = 0
for p in people:
    extra = p['_ec'][len(p['c']):]
    if extra: p['x'] = extra; ext_count += 1
    for k in ('_n', '_en', '_ec'): p.pop(k)
print('extended chains', ext_count)

# نصوص التراجم كاملة في ملفات مجزأة (١٠٠ ترجمة لكل ملف) تُحمَّل عند الحاجة
TEXTS = {}
for k, p in enumerate(people):
    p['tb'] = k // 100
    TEXTS.setdefault(p['tb'], {})[p['id']] = p.pop('_paras')
nums = [p['n'] for p in people]
dups = [n for n, c in Counter(nums).items() if c > 1]
issues['duplicate-numbers'] = len(dups)

CATS = []
for tid, T in TAGS.items():
    CATS.append(dict(id=tid, title=T['title'], color=T['color'], icon=T['icon'], criterion=T['criterion'],
                     count=sum(1 for p in people if any(x[0] == tid for x in p.get('t', [])))))
CATS += [
    dict(id='kunya', title='من عُرفوا بالكنى', color='indigo', icon='aqeedah', section='kunya',
         criterion='تراجم قسم الكنى عند المصنف (ج٦ ص٣ وما بعدها).', count=sum(1 for p in people if p['s'] == 'kunya')),
    dict(id='mubham', title='من لم يُسمَّ من الصحابة', color='gray', icon='aqeedah', section='mubham',
         criterion='من ذكرهم المصنف بآبائهم أو أقاربهم أو قبائلهم أو بصحبتهم فقط (ج٦ ص٣٢٩ وما بعدها).', count=sum(1 for p in people if p['s'] == 'mubham')),
    dict(id='women', title='الصحابيات', color='purple', icon='aqeedah', section='women',
         criterion='تراجم «كتاب النساء» عند المصنف (ج٧ ص٣ وما بعدها).', count=sum(1 for p in people if p['s'] == 'women')),
    dict(id='kunya-f', title='الصحابيات بالكنى', color='pink', icon='aqeedah', section='kunya-f',
         criterion='تراجم كنى النساء عند المصنف (ج٧ ص٢٨٧ وما بعدها).', count=sum(1 for p in people if p['s'] == 'kunya-f')),
    dict(id='mubham-f', title='من لم تُسمَّ من الصحابيات', color='gray', icon='aqeedah', section='mubham-f',
         criterion='«أسماء النساء المجهولات» وما بعدها عند المصنف (ج٧ ص٤٠٠).', count=sum(1 for p in people if p['s'] == 'mubham-f')),
]
# من انفرد بهم ابن الأثير (لا علامة لأحد الأربعة)
for p in people:
    if not p['k']:
        p.setdefault('t', []).append(['added', p['p'], p['i'], p['v'], 'لا علامة عليها لأحد الكتب الأربعة'])
CATS.append(dict(id='added', title='مما انفرد به ابن الأثير', color='teal', icon='doc',
                 criterion='تراجم بلا علامة لأحد الكتب الأربعة؛ قال المصنف: «وإذا ذكرت اسمًا ليس عليه علامة أحدهم فهو ليس في كتبهم» (ج١ ص١١١)، ونبّه إلى أن العلامات ربما تسقط في النسخ.',
                 count=sum(1 for p in people if not p['k'])))

out = dict(
    source=dict(title='أُسْد الغابة في معرفة الصحابة', titleFull='أُسْد الغابة في معرفة الصحابة لابن الأثير', author='عز الدين ابن الأثير (ت ٦٣٠ هـ)',
                edition='تحقيق علي محمد معوض وعادل أحمد عبد الموجود، دار الكتب العلمية، ط١ ١٤١٥هـ/١٩٩٤م',
                digital='المكتبة الشاملة، الكتاب ١١١٠ (ترقيمها موافق للمطبوع)', url='https://shamela.ws/book/1110',
                file='usd-al-ghaba.txt'),
    codes={'د': 'ابن منده', 'ع': 'أبو نعيم', 'ب': 'ابن عبد البر', 'س': 'أبو موسى'},
    categories=CATS,
    people=people,
)
dest = sys.argv[1] if len(sys.argv) > 1 else 'people.json'
json.dump(out, open(dest, 'w'), ensure_ascii=False, separators=(',', ':'))
import os
tdir = os.path.join(os.path.dirname(dest), 'texts')
os.makedirs(tdir, exist_ok=True)
for f in os.listdir(tdir): os.remove(os.path.join(tdir, f))
for b, entries in TEXTS.items():
    json.dump(entries, open(os.path.join(tdir, f'{b}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('text buckets', len(TEXTS))
print('people', len(people), '| sections', Counter(p['s'] for p in people))
print('issues', dict(issues), '| dup numbers sample', dups[:10])
print('cats', [(c['id'], c['count']) for c in CATS])
print('max num', max(nums), '| missing numbers', len(set(range(1, max(nums) + 1)) - set(nums)))

# النص المصدري الكامل للتحقق الآلي (لا يُنشر في الموقع)
if len(sys.argv) > 2:
    from parse import load_pages, vol_of
    with open(sys.argv[2], 'w') as f:
        f.write('أُسْد الغابة في معرفة الصحابة — نص المكتبة الشاملة (الكتاب 1110)، للتحقق الآلي فقط ولا يُنشر.\n')
        for pid, pnum, paras in load_pages():
            f.write(f'\n[ج{vol_of(pid)} ص{pnum} | {pid}]\n')
            for _, t in paras: f.write(t + '\n')
    print('source written')
