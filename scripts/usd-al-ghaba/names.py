"""استخراج الاسم الكامل من مطلع الترجمة، وتحليله إلى سلسلة نسب."""
import re

TASH = re.compile(r'[ؐ-ًؚ-ٰٟـ]')
CONNECT = {'بن', 'ابن', 'بنت', 'ابنة'}
KUNYA = {'أبو', 'أبي', 'أبا', 'أم', 'ذو', 'ذي', 'ذا', 'آبي'}
STOP_AL = {'الذي', 'التي', 'الذين', 'اللذين', 'اللتين'}
CODES = re.compile(r'^((?:[بدعس]\s*){1,4}):\s*')

def bare(w):
    return TASH.sub('', w)

def full_name(first_para):
    """يُعيد (الرموز، الاسم كما ورد بتشكيله) — يتوقف عند أول علامة ترقيم أو كلمة خارج بنية الاسم."""
    t = first_para.strip()
    codes = ''
    # العلامات: حروف مفردة في أول الترجمة، بنقطتين أو بدونهما (تتفاوت في نسخة الشاملة)
    toks = t.split()
    k = 0
    while k < len(toks) and k < 4 and re.fullmatch(r'[بدعسأ]:?', toks[k]):
        codes += toks[k].rstrip(':'); k += 1
        if toks[k - 1].endswith(':'): break
    if k and k < len(toks) and toks[k] == ':': k += 1
    if k:
        t = ' '.join(toks[k:]); codes = ''.join(ch for ch in codes if ch in 'بدعس')
    t = re.split(r'[،,؛;.:()\[\]«»"؟?]', t, maxsplit=1)[0]
    words = t.split()
    out, prev = [], None   # prev: نوع الكلمة السابقة
    for w in words:
        b = bare(w)
        if b in CONNECT:
            kind = 'conn'
        elif b in KUNYA:
            kind = 'kunya'
        elif b == 'عبد':
            kind = 'abd'
        elif b.startswith('ال') and b not in STOP_AL:
            kind = 'al'
        else:
            kind = 'word'
        if not out:
            ok = kind != 'conn' or b == 'ابن' or b == 'ابنة'
        elif kind == 'word':
            ok = prev in ('conn', 'kunya', 'abd')          # اسم بعد بن/أبو/عبد فقط
        elif kind == 'al':
            ok = True                                       # نسبة أو لقب أو اسم معرّف
        elif kind in ('conn', 'kunya', 'abd'):
            ok = True
        else:
            ok = False
        if not ok:
            break
        out.append(w); prev = kind
    # لا ينتهي الاسم بأداة ناقصة
    while out and bare(out[-1]) in CONNECT | KUNYA | {'عبد'}:
        out.pop()
    return codes, ' '.join(out)

def norm_token(w):
    b = bare(w)
    b = re.sub('[إأآٱ]', 'ا', b).replace('ى', 'ي').replace('ة', 'ه')
    return b

def chain(name):
    """سلسلة النسب: [الشخص، أبوه، جده، ...] كل حلقة نص مطبّع، مع فصل النسب (الكلمات المعرّفة في الطرف الأخير)."""
    words = name.split()
    links, cur = [], []
    for w in words:
        if bare(w) in ('بن', 'ابن', 'بنت', 'ابنة') and cur:
            links.append(cur); cur = []
        else:
            cur.append(w)
    if cur: links.append(cur)
    # النِّسَب: كلمات «ال...ي/ية» في آخر الحلقة الأخيرة بعد الاسم
    nisbas = []
    if links:
        last = links[-1]
        while len(last) > 1 and bare(last[-1]).startswith('ال') and re.search(r'(ي|يه|ية)$', bare(last[-1])):
            nisbas.insert(0, last.pop())
    norm = []
    for l in links:
        toks = [norm_token(x) for x in l]
        toks = ['ابو' if t in ('ابي', 'ابا') else t for t in toks]
        norm.append(' '.join(toks))
    return dict(links=[' '.join(l) for l in links], norm=norm, nisbas=nisbas)
