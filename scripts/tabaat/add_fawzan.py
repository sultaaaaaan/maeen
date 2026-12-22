"""يضيف ما في «دليلك إلى أكثر من 350 كتاب مع الطبعات الحديثة» لأبي عبدالله الفوزان (صيد الفوائد)،
وقد ذكر في مقدمته أنه راجعه الشيخ عبدالعزيز الطريفي واطلع عليه الشيخ عبدالله السعد؛ يُحسب الجامع شخصًا واحدًا.
النص محفوظ في sources/tabaat/archive/saaid-5814-fawzan.txt (محوّل من ملف الوورد الأصلي بجانبه)، وكل عبارة تُطابَق حرفيًا.
يُحسب ما سمّى فيه طبعة لمتن الكتاب نفسه؛ وما أحال فيه إلى شرحٍ للمتن لا يُحسب.
"""
import json
OUT = 'content/projects/tabaat/editions.json'
ARCH = 'sources/tabaat/archive/saaid-5814-fawzan.txt'
SRC = {'id': 'saaid-fawzan-350', 'title': 'دليلك إلى أكثر من 350 كتاب مع الطبعات الحديثة', 'author': 'أبو عبدالله الفوزان',
       'site': 'صيد الفوائد', 'url': 'https://saaid.org/book/14/5814.doc', 'archived': '2026-12-14', 'file': ARCH}
# كتاب → [(معرّف الطبعة، وصفها إن كانت جديدة، المحقق، الناشر، العبارة بنصها)]
MAP = {
 'b13': [('maarif', 'طبعة مكتبة المعارف (٤ مجلدات)', None, 'مكتبة المعارف', 'تيسير العلي القدير للرفاعي ( ط. مكتبة المعارف 4ج )')],
 'b15': [('zuhairi', None, None, None, 'بلوغ المرام ( ط الزهيري )'), ('awadallah', None, None, None, 'أو(ط.طرق عوض الله)')],
 'b16': [('arnaut', 'تحقيق محمود الأرناؤوط', 'محمود الأرناؤوط', None, 'عمدة الأحكام ( ط الأرناؤوط )')],
 'b21': [('namla', None, None, None, 'روضة الناظر لابن قدامة ( ط النملة 3ج )')],
 'b23': [('ajmi', None, None, None, 'أخصر المختصرات لابن بلبان (ط العجمي)')],
 'b24': [('faryabi', None, None, None, 'دليل الطالب ( ط الفريابي )')],
 'b25': [('bassam', None, None, None, 'عمدة الفقه لابن قدامة ( ط البسام )'),
         ('muallimi', 'طبعة المعلمي', 'المعلمي', None, 'إن حصلت على (ط. المعلمي) فحسن')],
 'b27': [('turki-helw', None, None, None, 'المغني ( 15ج – ط التركي )')],
 'b32': [('old-egypt', None, None, None, 'المبسوط للسرخسي (الطبعة المصرية القديمة لدار المعرفة')],
 'b34': [('gharb', 'طبعة دار الغرب', None, 'دار الغرب', 'متن الرسالة لابن أبي زيد القيرواني (  ط. دار الغرب )')],
 'b37': [('minhaj', 'طبعة دار المنهج (كذا في المصدر)', None, 'دار المنهج', 'أومختصر أبي شجاع والتقريب متن الغاية (ط.دار المنهج)')],
 'b51': [('bajis-arnaut', None, None, None, 'جامع العلوم والحكم ط الرسالة')],
 'b52': [('risala', None, None, None, 'سير أعلام النبلاء للذهبي. (ط. الرسالة )')],
 'b55': [('qaid', None, None, None, 'الوابل الصيب ورافع الكلم الطيب (ط. عبد الرحمن بن قائد)')],
}
txt = open(ARCH, encoding='utf-8').read()
for bid, eds in MAP.items():
    for row in eds: assert row[4] in txt, (bid, row[4])

data = json.load(open(OUT))
data['recSources'] = [s for s in data.get('recSources', []) if s['id'] != SRC['id']] + [SRC]
books = {b['id']: b for b in data['books']}
n = 0
for bid, eds in MAP.items():
    b = books[bid]
    b['opinions'] = [o for o in b.get('opinions', []) if o.get('source') != SRC['id']]
    have = {e['id']: e for e in b['editions']}
    for eid, label, editors, pub, line in eds:
        if eid not in have:
            assert label, (bid, eid)
            e = {'id': eid, 'label': label}
            if editors: e['editors'] = editors
            if pub: e['publisher'] = pub
            b['editions'].append(e); have[eid] = e
        b['opinions'].append({'edition': eid, 'stance': 'recommend', 'who': SRC['author'], 'source': SRC['id'], 'line': line, 'url': SRC['url']}); n += 1
    b['researched'] = SRC['archived']
json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=2)
print('أُضيف', n, 'ترشيحًا في', len(MAP), 'كتابًا من', SRC['site'])
