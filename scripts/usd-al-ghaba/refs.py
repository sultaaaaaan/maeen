"""الإحالات داخل نصوص التراجم.

يبحث في نص كل ترجمة عن إحالة المصنف إلى ترجمة أخرى («تقدم نسبه عند أبيه»، «تقدم ذكره في فلان»،
«في ترجمة فلان») وعن القرابة المصرّح بها («أخو فلان»، «زوج فلان»)، ثم يربطها بترجمة صاحبها
إذا طابق الاسم ترجمة واحدة فقط. ما يحتمل أكثر من ترجمة يُترك بلا ربط؛ لا تخمين.

يكتب الحقل r في people.json: [[رقم الفقرة، بداية، نهاية، معرّف الترجمة المحال إليها], ...]
والمواضع بحسب النص الأصلي بتشكيله.

الاستخدام: python3 refs.py <content/projects/khair-alnas>
"""
import json, glob, re, sys, os

ROOT = sys.argv[1] if len(sys.argv) > 1 else 'content/projects/khair-alnas'

TASH = re.compile('[ؐ-ًؚ-ٰٟۖ-ۭـ]')
FOLD = {'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه'}


def fold(ch):
    return '' if TASH.match(ch) else FOLD.get(ch, ch)


def norm_map(s):
    out, m = [], []
    for i, ch in enumerate(s):
        f = fold(ch)
        for c in f:
            out.append(c); m.append(i)
    return ''.join(out), m


def nl(w):
    w = ''.join(fold(c) for c in w).strip()
    return ' '.join('ابو' if x in ('ابي', 'ابا') else x for x in w.split())


PREFIX = {'ابو', 'ابي', 'ابا', 'ام', 'عبد', 'ذي', 'ذو'}
SEP = {'بن', 'ابن', 'بنت'}
STOP = set('الذي التي وهو وهي وقد وكان قال قالت وقال فيه فيها عليه عليها هناك ذكره ذكرها نسبه نسبها ترجمه اسم من عن في الى على'.split())
WORD = re.compile(r'^[ء-ي]+$')

# إحالة المصنف: فعل الإحالة ثم حرف ثم اسم الترجمة
REFER = re.compile(r'(?:تقدم|تقدمت|سياتي|ياتي|نذكره|نذكرها|ذكرناه|ذكرناها|ذكرناهما|المقدم ذكره)[^.،:؛\n«»]{0,40}?(?:في ترجمه|في اسم|عند ذكر|عند|في) ')
STANDALONE = re.compile(r'في ترجمه ')
# قرابة مصرّح بها
KIN = re.compile(r'(?:^|(?<=[\s،.(]))(?:اخو|اخا|اخي|اخت|زوج|زوجه|امراه|ابن عم|بنت عم|ابن اخي|ابن اخت|بنت اخي|بنت اخت|ابن خال|خال|عم|والد|والده|ابنه|حليف|مولى) ')
KIN_SELF = re.compile(r'^(اخيه|اخيها|اخته|اختها|ابيه|ابيها|ابيهما|زوجها|ابنه|ابنها)(?=[\s.،:؛]|$)')


def tokens_from(norm, pos):
    """كلمات النص المطبّع ابتداءً من pos مع مواضعها"""
    out = []
    for m in re.finditer(r'\S+', norm[pos:pos + 160]):
        out.append((m.group(0), pos + m.start(), pos + m.end()))
    return out


def parse_name(toks):
    """اسم على صورة: وحدة (بن وحدة)*، والوحدة كلمة أو كنية/عبد + كلمة. يعيد (حلقات، عدد الكلمات، نهاية)"""
    links, i, end = [], 0, None

    def clean(w):
        w2 = w.rstrip('.،:؛)»')
        return w2, w2 != w

    def unit(i):
        if i >= len(toks): return None
        w, cut = clean(toks[i][0])
        if not WORD.match(w) or w in STOP or w in SEP: return None
        if w in PREFIX and not cut and i + 1 < len(toks):
            w2, cut2 = clean(toks[i + 1][0])
            if WORD.match(w2) and w2 not in PREFIX and w2 not in SEP and w2 not in STOP:
                return (w + ' ' + w2, i + 2, toks[i + 1][1] + len(w2), cut2)
            return None
        if w in PREFIX: return None
        return (w, i + 1, toks[i][1] + len(w), cut)

    u = unit(0)
    if not u: return None
    links.append(u[0]); i, end, cut = u[1], u[2], u[3]
    while not cut and i + 1 < len(toks) and toks[i][0] in SEP:
        u = unit(i + 1)
        if not u: break
        links.append(u[0]); i, end, cut = u[1], u[2], u[3]
    nxt = toks[i][0].rstrip('.،:؛)»') if i < len(toks) and not cut else None
    return [nl(x) for x in links], end, nxt


def main():
    data = json.load(open(os.path.join(ROOT, 'people.json')))
    people = data['people']
    for p in people:
        p['_cn'] = [nl(x) for x in p['c']]
        p['_ns'] = {nl(x) for x in p.get('ns') or []}
    by_first = {}
    for p in people:
        if p['_cn']: by_first.setdefault(p['_cn'][0], []).append(p)
    order = {p['id']: k for k, p in enumerate(people)}

    def match(links, me, direction=0, nisba=None):
        cands = [q for q in by_first.get(links[0], []) if q['_cn'][:len(links)] == links and q['id'] != me['id']]
        if direction and len(cands) > 1:
            f = [q for q in cands if (order[q['id']] < order[me['id']]) == (direction < 0)]
            if f: cands = f
        if len(cands) > 1 and nisba:
            f = [q for q in cands if nisba in q['_ns']]
            if f: cands = f
        return cands[0] if len(cands) == 1 else None

    texts = {}
    files = sorted(glob.glob(os.path.join(ROOT, 'texts', '*.json')))
    for f in files: texts.update(json.load(open(f)))

    total = 0
    stats = {'refer': 0, 'kin': 0, 'self': 0}
    for p in people:
        refs = []
        for pi, (_, _, t) in enumerate(texts.get(p['id'], [])):
            norm, mp = norm_map(t)
            taken = []

            def add(a, b, q, kind):
                if any(a < y and b > x for x, y in taken): return
                s, e = mp[a], mp[b - 1] + 1
                while e < len(t) and TASH.match(t[e]): e += 1
                taken.append((a, b)); refs.append([pi, s, e, q['id']]); stats[kind] += 1

            def at(pos, direction, kind, single_ok):
                toks = tokens_from(norm, pos)
                if not toks: return
                m = KIN_SELF.match(norm[pos:])
                if m:
                    word = m.group(1)
                    rest = tokens_from(norm, pos + m.end())
                    father = p['_cn'][1:]
                    if word.startswith('اب') and not word.startswith('ابن'):
                        if len(father) >= 2:
                            q = match(father[:min(len(father), 4)], p, direction)
                            if q: add(pos, pos + m.end(), q, 'self')
                        return
                    if word.startswith('اخ') and rest:
                        r = parse_name(rest)
                        if r and len(r[0]) == 1 and len(father) >= 1:
                            q = match(r[0] + father[:3], p, direction)
                            if q: add(pos, r[1], q, 'self')
                        return
                    if rest:
                        r = parse_name(rest)
                        if r and (len(r[0]) >= 2 or ' ' in r[0][0]):
                            q = match(r[0], p, direction, r[2])
                            if q: add(rest[0][1], r[1], q, kind)
                    return
                r = parse_name(toks)
                if not r: return
                links, end, nxt = r
                if len(links) == 1 and not single_ok and ' ' not in links[0]: return
                q = match(links, p, direction, nxt)
                if q: add(toks[0][1], end, q, kind)

            for m in REFER.finditer(norm):
                d = 1 if re.match(r'(سياتي|ياتي|نذكر)', m.group(0)) else -1
                at(m.end(), d, 'refer', True)
            for m in STANDALONE.finditer(norm):
                at(m.end(), 0, 'refer', True)
            for m in KIN.finditer(norm):
                at(m.end(), 0, 'kin', False)
        refs.sort()
        if refs: p['r'] = refs; total += len(refs)
        else: p.pop('r', None)
    for p in people:
        p.pop('_cn', None); p.pop('_ns', None)
    with open(os.path.join(ROOT, 'people.json'), 'w') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'إحالات مربوطة: {total} في {sum(1 for p in people if p.get("r"))} ترجمة', stats)


if __name__ == '__main__':
    main()
