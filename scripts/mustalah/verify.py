"""يتحقق أن كل نص معروض في «مصطلح الحديث» منسوبًا إلى الكتاب موجود فيه حرفيًا (بعد إسقاط الترقيم وأرقام الحواشي)."""
import json, re, html, sys
d = json.load(open('content/projects/mustalah/terms.json')); b = json.load(open('sources/mustalah/book.json'))
def norm(s):
    s = re.sub(r'‹?\([٠-٩]{1,2}\)›?', '', s)
    return re.sub(r'\s+', '', re.sub(r'[⟦⟧⟪⟫‹›"«»()\[\]،.:؛\-]', '', s))
full = norm(' '.join(p['t'] for p in b['paras']))
bad = n = 0
for t in d['terms']:
    for sec in [t['def'], t['ex']] + [m['body'] for m in t['more']]:
        for e in sec:
            n += 1
            if norm(html.unescape(re.sub(r'<[^>]+>', '', e['html']))) not in full: bad += 1; print('✗', t['id'])
    if len(t['rel']) > 2: bad += 1; print('✗ أكثر من مقارنتين', t['id'])
    if __import__('re').sub(r'[\u064B-\u0652]', '', t['voc']).replace('آ', 'آ') != t['name'].replace('ً', ''):
        print('! اسم مشكول يخالف الاسم:', t['id'], t['voc'])
print(f'{"✓" if not bad else "✗"} مصطلح الحديث: {n} مقطعًا منقولًا، المخالف {bad}')
sys.exit(1 if bad else 0)
