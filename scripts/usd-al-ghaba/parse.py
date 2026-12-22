"""تحليل صفحات «أسد الغابة» من الشاملة إلى تراجم: الرقم، العنوان، الرموز، الاسم الكامل، الموضع.
لا يُنشر نص التراجم؛ يُحفظ محليًا للتحقق والوسم فقط.
"""
import re, html, json, os, glob

VOLS = [(1, 1), (408, 2), (1259, 3), (1852, 4), (2345, 5), (2838, 6), (3275, 7)]
AR = '٠١٢٣٤٥٦٧٨٩'

def vol_of(page_id):
    v = 1
    for start, n in VOLS:
        if page_id >= start: v = n
    return v

def to_int(s):
    return int(''.join(str(AR.index(c)) if c in AR else c for c in s))

def clean(frag):
    frag = re.sub(r'<a href="#p\d+".*?</a>', '', frag, flags=re.S)
    frag = re.sub(r'<[^>]+>', '', frag)
    return html.unescape(frag).replace(' ', ' ').strip()

def page_paras(path):
    s = open(path, encoding='utf-8').read()
    m = re.search(r'<div class="nass" data-page-id="(\d+)" data-page-num="(\d+)">(.*?)</div>', s, re.S)
    if not m: return None
    pid, pnum, body = int(m.group(1)), int(m.group(2)), m.group(3)
    paras = []
    for p in re.findall(r'<p>(.*?)</p>', body, re.S):
        is_head = bool(re.match(r'\s*<span[^>]*class="anchor"[^>]*></span>\s*<span class="c4">', p))
        t = clean(p)
        if t: paras.append((is_head, t))
    return pid, pnum, paras

HEAD = re.compile(r'^\[\s*([0-9٠-٩]+)\s*-\s*(.+?)\s*\]$')
CODES = re.compile(r'^((?:[بدعس]\s*){1,4}):\s*')

def load_pages(folder='html'):
    files = sorted(glob.glob(f'{folder}/*.html'), key=lambda f: int(re.search(r'(\d+)\.html', f).group(1)))
    for f in files:
        r = page_paras(f)
        if r: yield r

def build_entries(folder='html'):
    entries, sections, cur, section, section_pid = [], [], None, None, 0
    for pid, pnum, paras in load_pages(folder):
        vol = vol_of(pid)
        for is_head, t in paras:
            if is_head:
                m = HEAD.match(t)
                if m:
                    cur = dict(num=to_int(m.group(1)), heading=m.group(2).strip(), vol=vol, page=pnum, pageId=pid,
                               section=section, secPid=section_pid, paras=[])
                    entries.append(cur)
                    continue
                if t.startswith('[') and t.endswith(']'):
                    title = t.strip('[]').strip()
                    # عنوان بنيوي (باب/حرف/كتاب/ذكر…، أو أسماء القبائل في قسم المبهمين) يُنهي الترجمة،
                    # أما العناوين الداخلية في التراجم الطويلة («وفاته»، «خلافته»…) فتبقى ضمنها
                    structural = re.match(r'^(باب|حرف|كتاب|ذكر|أسماء|فصل)', title) or 3204 <= pid < 3233
                    if structural:
                        section = title; section_pid = pid
                        sections.append(dict(title=title, vol=vol, page=pnum, pageId=pid))
                        cur = None
                        continue
            if cur is not None:
                cur['paras'].append(t)
                cur.setdefault('ppages', []).append(pnum)
    return entries, sections

if __name__ == '__main__':
    E, S = build_entries()
    print('entries', len(E), 'sections', len(S))
    for e in E[:5] + E[-3:]:
        print(e['num'], e['vol'], e['page'], e['heading'], '|', (e['paras'][0] if e['paras'] else '')[:140])
