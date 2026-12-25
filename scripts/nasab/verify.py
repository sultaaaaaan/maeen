"""يتحقق من أن كل فقرة معروضة في مشروع «شجرة النسب» منقولة بنصها من الكتاب."""
import json, re, html
B = json.load(open('sources/nasab/book.json', encoding='utf-8'))['paras']
D = json.load(open('content/projects/nasab/tree.json', encoding='utf-8'))
def n(s): return re.sub(r'[^\u0621-\u064A0-9]', '', re.sub(r'[\u064B-\u0652]', '', s))
book = n(' '.join(p['t'] for p in B))
bad = tot = 0
for p in D['people']:
    for t in p.get('text', []):
        h = html.unescape(re.sub(r'<[^>]+>', '', t['html']))
        segs = [s for s in h.split('…') if n(s)]
        for s in segs:
            tot += 1
            s2 = n(s.replace('محمد رسول الله', '', 1)) if t['k'] == 83 else n(s)
            if s2 not in book: bad += 1; print('✗', p['id'], t['k'], s[:80])
for p in D['people']:
    for b in p.get('bd', []):
        tot += 1
        if n(b['text']) not in book: bad += 1; print('✗ مولد/وفاة', p['id'], b['text'][:60])
print(f'✓ شجرة النسب: {tot} مقطعًا منقولًا، المخالف {bad}')
