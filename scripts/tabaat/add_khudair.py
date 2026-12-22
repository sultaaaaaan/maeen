"""يضيف ما قاله الشيخ عبدالكريم الخضير في طبعات كتب القائمة («كيف يبني طالب العلم مكتبته»، منقول في المجلس العلمي).
النص محفوظ في sources/tabaat/archive/alukah-t106338-khudair.txt، وكل عبارة أدناه تُطابَق معه حرفيًا.
يُحسب الشيخ شخصًا واحدًا. «recommend» لما أثنى عليه صراحة، و«mention» لما ذكره بلا ثناء (لا يُحسب ترشيحًا).
"""
import json, re
OUT = 'content/projects/tabaat/editions.json'
ARCH = 'sources/tabaat/archive/alukah-t106338-khudair.txt'
SRC = {'id': 'khudair-alukah', 'title': 'اللباب في الكلام على الكتب والطبعات للشيخ عبدالكريم الخضير', 'author': 'الشيخ عبدالكريم الخضير',
       'site': 'المجلس العلمي', 'url': 'https://majles.alukah.net/archive/index.php/t-106338.html', 'archived': '2026-12-13', 'file': ARCH}
# كتاب → [(معرّف الطبعة، وصفها، المحقق، الناشر، الموقف، العبارة بنصها، ملاحظة)]
MAP = {
 'b12': [
   ('shaab', 'طبعة دار الشعب', None, 'دار الشعب', 'recommend', 'لكن من أفضل الطبعات طبعة الشَّعب', 'طُبعت عن النسخة الأزهرية، وتنقصها زيادات أضافها ابن كثير لاحقًا.'),
   ('awlad-shaykh', 'طبعة مكتبة أولاد الشيخ (١٥ جزءًا)', None, 'مكتبة أولاد الشيخ، مصر', 'recommend', 'مكتبة أولاد الشيخ بمصر هذه طبعة جيدة', None),
   ('salama-tayba', None, None, None, 'recommend', 'وطبعة السَّلامة الطَّبعة الثَّانية أفضل من الأُولى', 'رُشّحت طبعتها الثانية خاصة.'),
 ],
 'b14': [
   ('shakir-maarif', 'تحقيق أحمد شاكر، مطبعة المعارف بمصر (مجلدان)', 'أحمد شاكر', 'مطبعة المعارف، مصر', 'recommend', 'هذه أفضل الطبعات عندي لمن وجدها', None),
   ('mubarakfuri', 'طبعة الصفي المباركفوري', 'الصفي المباركفوري', None, 'recommend', 'ولعل من أفضل الطبعات الجديدة طبعة الصفي المباركفوري', None),
 ],
 'b17': [
   ('faqi', 'طبعة الشيخ حامد الفقي', 'حامد الفقي', None, 'recommend', 'أفضل طبعة لكتاب المُنتقى للمجد طبعة الشيخ حامد الفقي نفيسة', None),
   ('awadallah', None, None, None, 'recommend', 'وطبعة الشيخ طارق عوض الله أيضاً مُعتناً بها', None),
   ('hallaq', None, None, None, 'mention', 'وطبع الكتاب أيضاً بتحقيق الشيخ صبحي حسن حلاق', None),
 ],
}
txt = open(ARCH, encoding='utf-8').read()
for bid, eds in MAP.items():
    for row in eds: assert row[5] in txt, (bid, row[5])

data = json.load(open(OUT))
data['recSources'] = [s for s in data.get('recSources', []) if s['id'] != SRC['id']] + [SRC]
books = {b['id']: b for b in data['books']}
for bid, eds in MAP.items():
    b = books[bid]
    b['opinions'] = [o for o in b['opinions'] if o.get('source') != SRC['id']]
    have = {e['id']: e for e in b['editions']}
    for eid, label, editors, pub, stance, line, note in eds:
        if eid not in have:
            assert label, (bid, eid)
            e = {'id': eid, 'label': label}
            if editors: e['editors'] = editors
            if pub: e['publisher'] = pub
            b['editions'].append(e); have[eid] = e
        if note and note not in have[eid].setdefault('notes', []): have[eid]['notes'].append(note)
        b['opinions'].append({'edition': eid, 'stance': stance, 'who': SRC['author'], 'source': SRC['id'], 'line': line, 'url': SRC['url']})
    b['researched'] = SRC['archived']
json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=2)
print('أُضيف', len(MAP), 'كتب من', SRC['site'])
