// مشروع «خير الناس»: فهرس التراجم، وصفحة الصحابي، والأدوات (بين صحابيين، شجرة الأنساب، النسب والقبائل).
import { icon } from '../core/icons.js';
import { esc, arNum, countLabel, debounce } from '../core/util.js';
import { href, parseHash } from '../core/router.js';
import { getProject } from '../core/content.js';
import { getPeopleData, relativesOf, searchPeople, getEntryText, hadithRanges, quranRanges, nameRanges, markup, meetBetween, buildTree, extendChains } from '../core/people.js';
import { normalize, stripTashkeel } from '../core/arabic.js';
import { largeTitle, emptyState, sheet, closeSheet, toast, copyText } from '../core/ui.js';
import { isMine, toggleMine, setListState, getListState } from '../core/store.js';

const SHAMELA = (pageId) => `https://shamela.ws/book/1110/${pageId}`;
const DEPTH_COLORS = ['var(--blue)', 'var(--indigo)', 'var(--teal)', 'var(--green)', 'var(--orange)', 'var(--pink)', 'var(--purple)'];
const depthColor = (d) => DEPTH_COLORS[Math.min(d, DEPTH_COLORS.length - 1)];
const DEPTH_NAME = ['', 'الأب', 'الجد', 'الجد الثاني', 'الجد الثالث', 'الجد الرابع', 'الجد الخامس', 'الجد السادس', 'الجد السابع', 'الجد الثامن', 'الجد التاسع', 'الجد العاشر'];
const depthName = (d) => DEPTH_NAME[d] || `الجد ${arNum(d - 1)}`;
const ORDINAL = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر'];

/** موضع السلف المشترك من الشخص */
const genLabel = (g) => (g === 0 ? 'هو نفسه' : g === 1 ? 'أبوه' : g === 2 ? 'جدّه' : `جدّه في الجيل ${ORDINAL[g] || arNum(g)}`);
const loc = (p) => `الجزء ${arNum(p.v)}، الصفحة ${arNum(p.p)}`;
/** وصلات السلسلة: «بنت» بعد اسم المرأة فقط، و«بن» لما بعدها */
const joiner = (p, idx) => p.cj?.[idx] || (idx === 1 && p.g === 'f' ? 'بنت' : 'بن');
const shortName = (p) => p.c.slice(0, 3).map((l, i) => (i ? `${joiner(p, i)} ${l}` : l)).join(' ');
const personHref = (pid, p) => href(`/project/${pid}/person/${p.id}`);

function personRow(p, pid, extra = '') {
  return `<li><a class="row" href="${personHref(pid, p)}">
    <span class="grow"><span class="row-title">${esc(p.nm)}</span>
      <span class="row-sub">${loc(p)} · الترجمة ${arNum(p.n)}${p.ns?.length ? ` · ${esc(p.ns.join(' '))}` : ''}</span></span>
    ${extra}${icon('chevron', 'class="chev"')}</a></li>`;
}

// ================================================================ الفهرس (صفحة المشروع)
/** «أ، وب، وج» */
const joinAr = (xs) => xs.map((x, i) => (i ? `و${x}` : x)).join('، ');

const ALPHABET = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و', 'ي'];
const SECTIONS = [['men', 'الأسماء'], ['kunya', 'الكنى'], ['mubham', 'من لم يُسمَّ'], ['women', 'الصحابيات'], ['kunya-f', 'كنى الصحابيات'], ['mubham-f', 'من لم تُسمَّ']];
const SECTION_TITLE = Object.fromEntries(SECTIONS);

function filterDefs(data) {
  const secCount = (id) => data.people.filter((p) => p.s === id).length;
  return {
    sections: SECTIONS.map(([id, title]) => ({ id: `s:${id}`, title, count: secCount(id), test: (p) => p.s === id })),
    cats: data.categories.filter((c) => !c.section && c.count)
      .map((c) => ({ id: c.id, title: c.title, color: c.color, icon: c.icon, count: c.count, criterion: c.criterion, test: (p) => p.t?.some((t) => t[0] === c.id) })),
  };
}

// ================================================================ دليل الكتاب للقارئ المبتدئ
// ما نُسب فيه إلى المصنف من مقدمته (ج١ ص١١٠–١١٢)، ولا تُذكر المواضع للقارئ لأنه شرح عام؛ الأعداد تُحسب من البيانات
function sourceGuide(data) {
  const src = data.source;
  const vols = Math.max(...data.people.map((p) => p.v));
  const secs = SECTIONS.map(([id, title]) => {
    const ps = data.people.filter((p) => p.s === id);
    const first = ps.reduce((a, p) => (!a || p.v < a.v || (p.v === a.v && p.p < a.p) ? p : a), null);
    return { title, n: ps.length, first };
  }).filter((x) => x.n);
  const SEC_DESC = {
    'الأسماء': 'الرجال المعروفون بأسمائهم، وهو أكبر الأقسام.',
    'الكنى': 'الرجال المشهورون بكناهم، مثل «أبو هريرة».',
    'من لم يُسمَّ': 'رجال لم تُعرف أسماؤهم، فذُكروا بآبائهم أو قبائلهم، مثل «ابن فلان» أو «رجل من بني فلان».',
    'الصحابيات': 'النساء المعروفات بأسمائهن.',
    'كنى الصحابيات': 'النساء المشهورات بكناهن، مثل «أم سلمة».',
    'من لم تُسمَّ': 'نساء لم تُعرف أسماؤهن.',
  };
  return `<div class="guide">
    <h3>الكتاب في سطرين</h3>
    <p>«${esc(src.title)}» كتاب يعرّف بالصحابة رضي الله عنهم، ألّفه ${esc(src.author)}. يذكر عن كل صحابي اسمه ونسبه، وشيئًا من خبره، وما رُوي عنه.</p>

    <h3>ما معنى «ترجمة»؟</h3>
    <p>الترجمة في كتب العلماء هي الكلام المكتوب عن شخص واحد. فكل صحابي في الكتاب له «ترجمة»، وفي هذا المشروع ${arNum(data.people.length)} ترجمة. وصفحة كل صحابي هنا تعرض ترجمته.</p>

    <h3>من أين جمع ابن الأثير كتابه؟</h3>
    <p>يقول في مقدمته إنه جمع بين أربعة كتب سبقته في أسماء الصحابة، لأن كل مؤلف منهم ذكر أسماء لم يذكرها الآخر، وزاد عليها من غيرها. وأصحاب هذه الكتب:</p>
    <ul class="list guide-list">
      ${Object.entries(data.codes).map(([ch, name]) => `<li><div class="row"><span class="guide-letter">${esc(ch)}</span><span class="grow row-title">${esc(name)}</span></div></li>`).join('')}
    </ul>
    <p>ووضع على أول كل ترجمة حرف من أخرجها من هؤلاء، وكتب في آخرها «أخرجه فلان». فإذا قال «أخرجه الثلاثة» قصد ابن منده وأبا نعيم وابن عبد البر. وإذا لم يضع على الترجمة حرفًا فهي ليست في كتبهم، بل من زياداته هو. ونبّه إلى أن هذه الحروف قد تسقط عند النسخ، ولهذا كان يكتب الأسماء صريحة في آخر كل ترجمة أيضًا.</p>
    <p>في هذا المشروع لا نعرض الحروف، بل نكتب أسماء أصحابها في «المصدر» أسفل صفحة كل صحابي.</p>

    <h3>كيف رتّب الكتاب؟</h3>
    <p>رتّبه على حروف الهجاء (أ، ب، ت، ث…)، لا في الحرف الأول من الاسم فقط، بل في الحرف الثاني والثالث كذلك، ثم في اسم الأب والجد. وفي الكنى يرتّب على الاسم الذي بعد «أبو»، فيُقدّم «أبا داود» على «أبي رافع». وجعل من لم تُعرف أسماؤهم في آخر الرجال وآخر النساء.</p>
    <p>ولذلك ينقسم الكتاب ستة أقسام، كل قسم مرتّب على الحروف، وتجدها في الشريط الجانبي:</p>
    <ul class="list guide-list">
      ${secs.map((x) => `<li><div class="row"><span class="grow"><span class="row-title">${esc(x.title)}</span><span class="row-sub">${esc(SEC_DESC[x.title] || '')}</span></span>
        <span class="row-value num guide-val">${arNum(x.n)} ترجمة</span></div></li>`).join('')}
    </ul>

    <h3>الطبعة التي نعتمدها</h3>
    <p>الكتاب مطبوع طبعات عدة، تختلف فيها أرقام الصفحات. ونحن نعتمد هذه الطبعة: ${esc(src.edition)}. وهي في ${arNum(vols)} أجزاء (مجلدات).</p>
    <ul class="list guide-list">
      <li><div class="row"><span class="grow"><span class="row-title">الجزء</span><span class="row-sub">رقم المجلد من المجلدات السبعة.</span></span></div></li>
      <li><div class="row"><span class="grow"><span class="row-title">الصفحة</span><span class="row-sub">رقم الصفحة في ذلك المجلد من هذه الطبعة، فتستطيع أن تفتح الكتاب المطبوع وتجد النص في موضعه.</span></span></div></li>
      <li><div class="row"><span class="grow"><span class="row-title">رقم الترجمة</span><span class="row-sub">رقّم المحققان التراجم بالتسلسل من أول الكتاب إلى آخره. هذا الترقيم منهما لا من ابن الأثير، ويستعمله الباحثون للإحالة، فيقولون مثلًا: «أُسْد الغابة، رقم 1973». وفي الطبعة رقمان تكرر كل منهما لترجمتين مختلفتين، فميّزنا بينهما في الروابط.</span></span></div></li>
    </ul>

    <h3>المكتبة الشاملة</h3>
    <p><a href="https://shamela.ws/book/1110" target="_blank" rel="noopener">المكتبة الشاملة</a> موقع على الإنترنت يضم نصوص كتب أهل العلم مكتوبةً، لا مصوّرة. أخذنا نص الكتاب منها، وأرقام صفحاته فيها موافقة لهذه الطبعة المطبوعة.</p>
    <p>وفي أسفل صفحة كل صحابي رابط «افتح النص في المكتبة الشاملة». يفتح الصفحة نفسها هناك، فتقارن ما نعرضه بالأصل بنفسك.</p>

    <h3>ما الذي نضيفه نحن؟</h3>
    <p>لا نضيف إلى كلام المصنف شيئًا، ولا نرجّح ولا نحكم. عملنا في العرض فقط:</p>
    <ul class="guide-bullets">
      <li>نلوّن الحديث النبوي واسم الصحابي.</li>
      <li>نربط إحالات المصنف بالتراجم التي يحيل إليها.</li>
      <li>نستنتج القرابة من تطابق سلاسل النسب، ونصفها بأنها مستنتجة.</li>
    </ul>
  </div>`;
}

const TOOLS = (pid) => [
  ['compare', 'بين صحابيَّين', 'link', 'indigo', href(`/project/${pid}/compare`)],
  ['tree', 'شجرة الأنساب', 'tree', 'green', href(`/project/${pid}/tree`)],
  ['tribes', 'النِّسَب والقبائل', 'glass', 'teal', href(`/project/${pid}/tribes`)],
  ['mine', 'قائمتي', 'bookmark', 'orange', href(`/project/${pid}/mine`)],
];

function sidebarHtml(project, data, defs, active) {
  const link = (id, title, count, extra = '') => {
    const on = (active || '') === (id || '');
    return `<li><a class="side-item${on ? ' on' : ''}" href="${href(`/project/${project.id}`, id ? { f: id } : {})}"${on ? ' aria-current="true"' : ''}>
      ${extra}<span class="grow">${esc(title)}</span><span class="side-n num">${arNum(count)}</span></a></li>`;
  };
  return `
    <p class="side-head">الأدوات</p>
    <ul class="side-list">${TOOLS(project.id).map(([, t, ic, c, h]) => `<li><a class="side-item" href="${h}"><span class="side-ic" style="--ic:var(--${c})">${icon(ic)}</span><span class="grow">${esc(t)}</span></a></li>`).join('')}</ul>
    <p class="side-head">الكتاب</p>
    <ul class="side-list">${link('', 'جميع التراجم', data.people.length)}${defs.sections.map((d) => link(d.id, d.title, d.count)).join('')}</ul>
    <p class="side-head">التصنيفات</p>
    <ul class="side-list">${defs.cats.map((d) => link(d.id, d.title, d.count, `<span class="side-dot" style="background:var(--${esc(d.color)})"></span>`)).join('')}</ul>`;
}

export async function peopleIndex({ params, query }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getPeopleData(project.id);
  const defs = filterDefs(data);
  const f = [...defs.sections, ...defs.cats].find((d) => d.id === query.f);
  const tribe = query.t ? data.tribes.get(query.t) : null;
  let base = data.people;
  if (f) base = base.filter(f.test);
  if (tribe) base = tribe.people;
  const letters = ALPHABET.filter((l) => base.some((p) => p.l === l));
  const L = letters.includes(query.l) ? query.l : null;
  const heading = tribe ? tribe.label : f ? f.title : 'جميع التراجم';
  const qs = (extra) => ({ ...(query.f ? { f: query.f } : {}), ...(query.t ? { t: query.t } : {}), ...extra });

  return {
    title: project.title,
    back: { href: href('/'), label: 'الرئيسية' },
    html: `
      <header class="proj-head" data-collapse data-color="${esc(project.color || 'indigo')}">
        <div>
          <p class="proj-eyebrow">${esc(data.source.title)} · ${esc(data.source.author)}</p>
          <h1 class="proj-title">${esc(project.title)}</h1>
          ${project.description ? `<p class="proj-desc">${esc(project.description)}</p>` : ''}
          <button class="guide-btn" type="button" data-guide>${icon('info')}<span>المصدر والمنهج</span></button>
        </div>
        <button class="btn btn-small side-toggle" type="button" data-side aria-label="التصنيفات والأدوات">${icon('filter')}التصنيفات</button>
      </header>
      <div class="people-layout">
        <aside class="side" aria-label="الأدوات والتصنيفات">${sidebarHtml(project, data, defs, tribe ? null : query.f)}</aside>
        <div class="people-main">
          <div class="search-top">
            <form class="search-field" role="search" data-form>${icon('search')}
              <label for="pq" class="visually-hidden">ابحث في الأسماء</label>
              <input id="pq" type="search" placeholder="ابحث في ${esc(heading)}…" autocomplete="off" value="${esc(query.q || '')}">
            </form>
            ${letters.length > 1 ? `<nav class="letters" aria-label="الحروف بترتيب المصنف">
              <a class="letter${L ? '' : ' on'}" href="${href(`/project/${project.id}`, qs({}))}">الكل</a>
              ${letters.map((l) => `<a class="letter${l === L ? ' on' : ''}" href="${href(`/project/${project.id}`, qs({ l }))}" aria-label="حرف ${l}">${l}</a>`).join('')}
            </nav>` : ''}
          </div>
          <div class="list-head">
            <h2>${esc(heading)}${L ? ` — حرف ${L}` : ''}</h2>
            <span class="num" data-count></span>
          </div>
          ${f?.criterion ? `<p class="criterion">${esc(f.criterion)}</p>` : ''}
          ${tribe ? `<p class="criterion">كل من وردت في اسمه النسبة «${esc(tribe.label)}» في مطلع ترجمته.</p>` : ''}
          <ul class="list" data-list></ul>
          <div data-more style="height:1px"></div>
        </div>
      </div>`,
    mount(root) {
      root.querySelector('[data-guide]')?.addEventListener('click', () => sheet({ title: 'المصدر والمنهج', body: sourceGuide(data) }));
      const list = root.querySelector('[data-list]');
      const count = root.querySelector('[data-count]');
      const input = root.querySelector('#pq');
      const pool = L ? base.filter((p) => p.l === L) : base;
      let rows = [], shown = 0, lastGroup = null;
      const PAGE = 150;
      const groupOf = (p) => (p.l ? `${SECTION_TITLE[p.s]} · حرف ${p.l}` : (p.sec || SECTION_TITLE[p.s]));
      const more = () => {
        const next = rows.slice(shown, shown + PAGE);
        let html = '';
        for (const p of next) {
          const g = groupOf(p);
          if (g !== lastGroup && !input.value.trim()) { html += `<li class="list-group"><span>${esc(g)}</span></li>`; lastGroup = g; }
          html += personRow(p, project.id);
        }
        list.insertAdjacentHTML('beforeend', html);
        shown += next.length;
      };
      let myHash = location.hash;   // رابط هذه القائمة (يتغير الرابط قبل التنظيف عند مغادرتها)
      let lastY = scrollY;
      const remember = () => setListState({ project: project.id, hash: myHash, label: heading, ids: rows.map((p) => p.id), shown, y: lastY });
      const run = (q) => {
        rows = q ? searchPeople({ people: pool }, q) : pool;
        list.innerHTML = ''; shown = 0; lastGroup = null;
        count.textContent = arNum(rows.length);
        if (!rows.length) { list.innerHTML = `<li>${emptyState({ iconName: 'search', title: 'لا نتائج', text: 'لم يرد هذا في أسماء التراجم المعروضة.' })}</li>`; }
        else more();
        remember();
      };
      const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && shown < rows.length) { more(); remember(); } }, { rootMargin: '800px' });
      io.observe(root.querySelector('[data-more]'));
      input.addEventListener('input', debounce(() => {
        const q = input.value.trim();
        history.replaceState(null, '', href(`/project/${project.id}`, qs({ ...(L ? { l: L } : {}), ...(q ? { q } : {}) })));
        myHash = location.hash;
        run(q);
      }, 180));
      root.querySelector('[data-form]').addEventListener('submit', (e) => e.preventDefault());
      root.querySelector('[data-side]').addEventListener('click', () => {
        sheet({ title: 'الأدوات والتصنيفات', body: `<div class="side side-sheet">${sidebarHtml(project, data, defs, tribe ? null : query.f)}</div>`,
          onOpen: (el) => el.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeSheet(true))) });
      });
      // الرجوع من صفحة صحابي: استعادة ما كان معروضًا وموضع التمرير
      const prev = getListState();
      run((query.q || '').trim());
      if (prev && prev.hash === location.hash && prev.y) {
        while (shown < Math.min(prev.shown, rows.length)) more();
        root.dataset.restoreY = String(prev.y);
      } else {
        root.querySelector('.letters .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      }
      const onScroll = () => { lastY = scrollY; remember(); };
      addEventListener('scroll', onScroll, { passive: true });
      return () => { io.disconnect(); removeEventListener('scroll', onScroll); };
    },
  };
}

// ================================================================ النسب والقبائل
export async function tribesView({ params }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getPeopleData(project.id);
  const list = [...data.tribes.entries()].map(([k, v]) => ({ k, ...v })).filter((t) => t.people.length >= 2)
    .sort((a, b) => b.people.length - a.people.length);
  const max = list[0]?.people.length || 1;
  return {
    title: 'النِّسَب والقبائل',
    back: { href: href(`/project/${project.id}`), label: project.title },
    html: `${largeTitle('النِّسَب والقبائل', 'مأخوذة من النسبة الواردة في مطلع كل ترجمة، وحجم كل دائرة بعدد من نُسبوا إليها.')}
      <div class="tribes">
        ${list.map((t, i) => {
          const r = Math.sqrt(t.people.length / max);
          return `<a class="tribe" href="${href(`/project/${project.id}`, { t: t.k })}" style="--r:${(0.55 + r * 1.45).toFixed(2)};--c:${DEPTH_COLORS[i % DEPTH_COLORS.length]}">
            <span class="tribe-name">${esc(t.label)}</span><span class="tribe-n num">${arNum(t.people.length)}</span></a>`;
        }).join('')}
      </div>`,
  };
}

// ================================================================ صفحة الصحابي
const EV_TITLE = { ten: 'العشرة المبشرون بالجنة', wives: 'من تزوجهن النبي ﷺ' };

export async function personView({ params }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getPeopleData(project.id);
  const p = data.byId.get(params.n) || data.byNum.get(Number(params.n));
  if (!p) return null;
  const [rel, paras] = [relativesOf(data, p), await getEntryText(project.id, p).catch(() => null)];
  const total = [...rel.values()].reduce((n, l) => n + l.length, 0);
  const cats = (p.t || []).map(([id, page, pageId, vol, note]) => ({ c: data.categories.find((c) => c.id === id), page, pageId, vol, note })).filter((x) => x.c);
  const codeNames = (p.k || '').split('').map((ch) => data.codes[ch]).filter(Boolean);
  const firstDepth = [...rel.keys()].sort((a, b) => a - b)[0];

  // الرجوع والتنقل داخل القائمة التي جاء منها القارئ
  const ls = getListState();
  const fromList = ls && ls.project === project.id && ls.ids.includes(p.id) ? ls : null;
  const order = fromList ? fromList.ids : data.people.map((x) => x.id);
  const k = order.indexOf(p.id);
  const prev = data.byId.get(order[k - 1]), next = data.byId.get(order[k + 1]);
  const backHref = fromList ? fromList.hash : href(`/project/${project.id}`);
  const backLabel = fromList ? fromList.label : project.title;

  const chainHtml = p.c.map((link, d) => {
    const n = rel.get(d)?.length || 0;
    const seg = `<button type="button" class="nl${n ? ' has' : ''}" data-d="${d}" style="--dc:${depthColor(d)}" aria-label="${esc(link)}${d ? ` — ${depthName(d)}` : ''}${n ? `: ${arNum(n)} من الأقارب` : ''}">
      <span class="nl-t">${esc(link)}</span>${n ? `<span class="nl-n num">${arNum(n)}</span>` : ''}</button>`;
    return (d ? `<span class="nj">${joiner(p, d)}</span>` : '') + seg;
  }).join('') + (p.ns || []).map((n) => `<a class="nisba" href="${href(`/project/${project.id}`, { t: normalize(n) })}">${esc(n)}</a>`).join('');

  // خاتمة الإخراج («أخرجه الثلاثة.»، «أخرجه أبو عمر مختصرًا.») تُنقل إلى «المصدر»؛ ما بعده كلامٌ للمصنف يبقى في النص
  const CLOSING = /^أخرج(?:ه|ها|اه|هما|هم)\s+(?:(?:الثلاثة|ثلاثتهم|ابن منده|أبو نعيم|أبو عمر|أبو موسى|مختصرا|مطولا|كذا|أيضا|و)[،\s]*)+\.?$/;
  const closing = new Map();
  (paras || []).forEach(([, , t], i) => { const u = stripTashkeel(t).trim(); if (CLOSING.test(u)) closing.set(i, t.trim()); });
  const pages = [...new Set((paras || []).map(([pg]) => pg))];
  const pagesText = pages.length > 2 ? `الصفحات من ${arNum(pages[0])} إلى ${arNum(pages[pages.length - 1])}`
    : pages.length === 2 ? `الصفحتان ${arNum(pages[0])} و${arNum(pages[1])}` : `الصفحة ${arNum(pages[0] ?? p.p)}`;

  const srcRows = [
    ['الكتاب', esc(data.source.title)],
    ['الموضع', `الجزء ${arNum(p.v)}، ${pagesText}`],
    ['رقم الترجمة', arNum(p.n)],
    ['القسم', esc(SECTION_TITLE[p.s] || '') + (p.sec ? ` — ${esc(p.sec)}` : '')],
    p.h && !normalize(p.nm).startsWith(normalize(p.h).replace(/ ﵄| ﵁| ﵂/g, '')) ? ['عنوان المحققَين', esc(p.h)] : null,
    [p.g === 'f' ? 'أخرجها قبل المصنف' : 'أخرجه قبل المصنف', codeNames.length ? esc(joinAr(codeNames)) : closing.size ? '' : 'بلا رمز، وهو في اصطلاح المصنف من زياداته', [...closing.values()].map((t) => `وفي آخر النص: «${esc(t)}»`).join('<br>')],
    ...cats.filter((x) => x.c.id !== 'added' && !x.c.section).map(({ c, page, vol }) => [`دليل «${esc(c.title)}»`, `الجزء ${arNum(vol || p.v)}، الصفحة ${arNum(page)}`]),
    ...(p.mx || []).map(([who, , page]) => [`التقاؤه بـ${esc(who)}`, `الصفحة ${arNum(page)}`]),
  ].filter(Boolean);

  // نص الترجمة: فقرات مع فواصل الصفحات، وتمييز الحديث والآيات واسم الصاحب
  let textHtml = '';
  if (paras?.length) {
    const body = paras.map(([page, pageId, t], pi) => {
      const ranges = [...hadithRanges(t), ...quranRanges(t), ...nameRanges(t, p)];
      // إحالات المصنف إلى تراجم أخرى، وما صرّح به من قرابة، تُربط بترجمة صاحبها
      (p.r || []).forEach(([i, a, b, tid]) => {
        const q = i === pi && data.byId.get(tid);
        if (q) ranges.push([a, b, 'ref', personHref(project.id, q), `ترجمة ${q.nm}`]);
      });
      const marker = '';
      // العناوين الداخلية في التراجم الطويلة («[إسلامه]»، «[وفاته]») تُعرض عناوين فرعية
      if (/^\[[^\]]{1,60}\]$/.test(t.trim())) return `${marker}<h3 class="entry-sub">${esc(t.trim().slice(1, -1))}</h3>`;
      // رموز المصنف في أول الترجمة («ب د ع:») تُعرض بأسماء أصحابها؛ النص المحفوظ لا يتغير
      if (closing.has(pi)) return '';
      const cm = /^((?:[دعبس]\s?){1,4})\s*:\s*/.exec(t);
      if (cm) {
        const cut = cm[0].length;
        const rest = ranges.filter((r) => r[1] > cut).map((r) => [Math.max(r[0], cut) - cut, r[1] - cut, ...r.slice(2)]);
        return `${marker}<p>${markup(t.slice(cut), rest, esc)}</p>`;
      }
      return `${marker}<p>${markup(t, ranges, esc)}</p>`;
    }).join('');
    textHtml = `
      <section class="group entry" aria-labelledby="g-text">
        <h2 class="group-header" id="g-text">النص الوارد في كتاب ${esc(data.source.titleFull || data.source.title)}</h2>
        <div class="entry-text prose">${body}</div>
      </section>`;
  }

  // الاقتباس الذي يرد بنصه في الترجمة نفسها لا يُكرَّر؛ يبقى ما نُقل من ترجمة أخرى
  const ownLines = new Set((paras || []).map((x) => x[2]));
  const evShown = (p.ev || []).filter(([, text]) => !text.split('\n').every((l) => ownLines.has(l)));

  const mine = isMine(project.id, p.id);
  return {
    title: shortName(p),
    docTitle: p.nm,
    back: { href: backHref, label: backLabel },
    html: `
      <header class="person-head" data-collapse>
        <div class="person-tools">
          <button class="tool-btn" type="button" data-copy>${icon('copy')}<span>نسخ الاسم</span></button>
          <button class="tool-btn" type="button" data-copy-link>${icon('link')}<span>نسخ الرابط</span></button>
        </div>
        <h1 class="visually-hidden">${esc(p.nm)}</h1>
        <div class="chain" role="group" aria-label="سلسلة النسب كما وردت في الكتاب">${chainHtml}</div>
        <p class="chain-hint">${total ? 'مرّر على أي اسم في النسب لترى أقاربه' : 'لا أقارب مستنتَجين من النسب في تراجم الكتاب'}
          <button class="info-btn" type="button" data-info aria-label="عن هذه الصفحة">${icon('info')}</button></p>
        ${cats.filter((x) => !x.c.section).length ? `<div class="pills">${cats.filter((x) => !x.c.section).map(({ c }) => `<a class="pill" href="${href(`/project/${project.id}`, { f: c.id })}" style="--pc:var(--${esc(c.color)})">${esc(c.title)}</a>`).join('')}</div>` : ''}
        <div class="person-actions">
          <button class="btn btn-small" type="button" data-mine aria-pressed="${mine}">${icon(mine ? 'bookmarkFill' : 'bookmark')}<span>${mine ? 'في قائمتي' : 'أضف إلى قائمتي'}</span></button>
          <a class="btn btn-small" href="${href(`/project/${project.id}/compare`, { a: p.id })}">${icon('link')}قارن نسبه بصحابي آخر</a>
        </div>
      </header>

      ${p.f ? `<div class="notice" style="margin-bottom:var(--s-4)">${icon('info')}<p>${p.f === 1 ? `عنوان المحققَين «${esc(p.h)}» يخالف الاسم في مطلع الترجمة؛ المعروض لفظ المصنف.` : 'لا يبدأ مطلع الترجمة باسم صريح، فالمعروض عنوان المحققَين.'}</p></div>` : ''}

      <section class="kin" aria-live="polite" data-kin></section>

      ${evShown.map(([tid, text, vol, page, pageId, note]) => `
      <section class="group evidence" aria-label="${esc(EV_TITLE[tid] || '')}">
        <h2 class="group-header">${esc(EV_TITLE[tid] || '')} — كما ورد في الكتاب</h2>
        <blockquote class="ev-quote prose">${text.split('\n').map((t) => `<p>${markup(t, [...hadithRanges(t), ...quranRanges(t), ...nameRanges(t, p)], esc)}</p>`).join('')}</blockquote>
        <p class="ev-cite"><span>«${esc(data.source.title)}»، الجزء ${arNum(vol)}، الصفحة ${arNum(page)}${note ? ` — ${esc(note)}` : ''}</span>
          <a href="${SHAMELA(pageId)}" target="_blank" rel="noopener">الموضع في المكتبة الشاملة</a></p>
      </section>`).join('')}

      ${p.mx?.length ? `<section class="group" aria-labelledby="g-mx"><h2 class="group-header" id="g-mx">ما نصّ عليه المصنف من التقاء النسب</h2>
        <ul class="list">${p.mx.map(([who, at]) => `<li><div class="row"><span class="grow row-title">يجتمع هو و${esc(who)} في ${esc(at)}</span></div></li>`).join('')}</ul></section>` : ''}

      ${textHtml}

      <section class="group" aria-labelledby="g-src"><h2 class="group-header" id="g-src">المصدر</h2>
        <ul class="list">
          ${srcRows.map(([k2, v, sub]) => `<li><div class="row src-row"><span class="grow"><span class="row-title">${k2}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span><span class="row-value num">${v}</span></div></li>`).join('')}
          <li><a class="row" href="${SHAMELA(p.i)}" target="_blank" rel="noopener"><span class="grow row-title" style="color:var(--tint-text)">افتح النص في المكتبة الشاملة</span>${icon('chevron', 'class="chev"')}</a></li>
        </ul>
      </section>

      <nav class="reader-nav" aria-label="التنقل بين التراجم">
        ${prev ? `<a class="prev" href="${personHref(project.id, prev)}"><span class="dir">السابق</span><span class="ttl">${esc(shortName(prev))}</span></a>` : '<span></span>'}
        ${next ? `<a class="next" href="${personHref(project.id, next)}"><span class="dir">التالي</span><span class="ttl">${esc(shortName(next))}</span></a>` : ''}
      </nav>
      ${fromList ? `<p class="group-footer" style="text-align:center">التنقل داخل «${esc(fromList.label)}» · ${arNum(k + 1)} من ${arNum(order.length)}</p>` : ''}`,

    mount(root) {
      const kin = root.querySelector('[data-kin]');
      const segs = [...root.querySelectorAll('.nl')];
      let pinned = firstDepth ?? null;
      const show = (d) => {
        segs.forEach((s) => {
          const on = Number(s.dataset.d) === d;
          s.classList.toggle('active', on);
          s.classList.toggle('dim', d != null && !on);
          s.setAttribute('aria-pressed', String(on));
        });
        const list = d == null ? null : rel.get(d);
        if (!list) {
          kin.innerHTML = d == null ? '' : `<div class="kin-card" style="--dc:${depthColor(d)}"><p class="kin-title">${d === 0 ? 'لا ذرية له في تراجم الكتاب بنسب متصل' : `لا أحد في تراجم الكتاب يلتقي معه في «${esc(p.c[d])}» تحديدًا`}</p></div>`;
          return;
        }
        const groups = new Map();
        list.forEach((r) => { if (!groups.has(r.label)) groups.set(r.label, []); groups.get(r.label).push(r); });
        kin.innerHTML = `<div class="kin-card" style="--dc:${depthColor(d)}">
          <p class="kin-title">${d === 0 ? 'من ذريته في تراجم الكتاب' : `يلتقون معه في <b>${esc(p.c[d])}</b> <span class="kin-depth">${depthName(d)}</span>`}</p>
          ${[...groups.entries()].map(([label, rs]) => `<p class="kin-label"><span class="kin-count num">${arNum(rs.length)}</span>${esc(label)}</p>
            <ul class="list">${rs.slice(0, 60).map((r) => `<li><a class="row" href="${personHref(project.id, r.p)}">
              <span class="grow"><span class="row-title">${esc(r.p.nm)}</span><span class="row-sub num">${loc(r.p)}${r.j > 1 && d > 0 ? ` · ${esc(p.c[d])} ${depthName(r.j)} له` : ''}</span></span>${icon('chevron', 'class="chev"')}</a></li>`).join('')}
            ${rs.length > 60 ? `<li><div class="row"><span class="row-sub">و${arNum(rs.length - 60)} غيرهم</span></div></li>` : ''}</ul>`).join('')}
        </div>`;
      };
      segs.forEach((s) => {
        const d = Number(s.dataset.d);
        s.addEventListener('mouseenter', () => show(d));
        s.addEventListener('focus', () => show(d));
        s.addEventListener('click', () => { pinned = d; show(d); });
      });
      root.querySelector('.chain').addEventListener('mouseleave', () => show(pinned));
      root.querySelector('[data-mine]').addEventListener('click', (e) => {
        const on = toggleMine(project.id, p.id);
        const b = e.currentTarget;
        b.setAttribute('aria-pressed', String(on));
        b.innerHTML = `${icon(on ? 'bookmarkFill' : 'bookmark')}<span>${on ? 'في قائمتي' : 'أضف إلى قائمتي'}</span>`;
        toast(on ? 'أُضيف إلى قائمتك' : 'أُزيل من قائمتك');
      });
      root.querySelector('[data-copy]').addEventListener('click', async () => {
        toast(await copyText(p.nm) ? 'نُسخ الاسم كاملًا' : 'تعذّر النسخ');
      });
      root.querySelector('[data-copy-link]').addEventListener('click', async () => {
        const url = location.href.split('#')[0] + personHref(project.id, p);
        toast(await copyText(url) ? 'نُسخ رابط الصفحة' : 'تعذّر النسخ');
      });
      root.querySelector('[data-info]').addEventListener('click', () => sheet({
        title: 'عن هذه الصفحة',
        body: `<ul class="list" style="margin-bottom:12px">
          <li><div class="row"><span class="grow"><span class="row-title">الاسم</span><span class="row-sub">كما ورد في مطلع الترجمة بلفظ المصنف.</span></span></div></li>
          <li><div class="row"><span class="grow"><span class="row-title">القرابة</span><span class="row-sub">مستنتجة آليًا من تطابق ثلاث حلقات نسب متتالية أو أكثر كما وردت في الكتاب، وقد يتشابه نسبان لشخصين مختلفين. لا تشمل القرابة من جهة الأم.</span></span></div></li>
        </ul>`,
      }));
      show(pinned);
    },
  };
}

// ================================================================ بين صحابيين
function picker(data, name, label, value) {
  return `<div class="picker" data-picker="${name}">
    <label class="picker-label" for="pk-${name}">${esc(label)}</label>
    <div class="search-field">${icon("search")}
      <input id="pk-${name}" type="search" autocomplete="off" placeholder="اكتب اسمًا…" value="${value ? esc(value.nm) : ''}" role="combobox" aria-expanded="false" aria-controls="pl-${name}"></div>
    <ul class="list picker-list" id="pl-${name}" role="listbox" hidden></ul>
  </div>`;
}

export async function compareView({ params, query }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getPeopleData(project.id);
  extendChains(data);
  const A = data.byId.get(query.a), B = data.byId.get(query.b);
  let result = '';
  if (A && B && A !== B) {
    const r = meetBetween(data, A, B);
    if (!r) {
      result = `<div class="list">${emptyState({ iconName: 'link', title: 'لم يُعثر على التقاء', text: 'لا يلتقي نسباهما في ثلاث حلقات متتالية فيما ورد في تراجم الكتاب.' })}</div>`;
    } else {
      const anc = r.aChain[r.i];
      const ancA = r.aChain.slice(0, r.i).map((x, k) => ({ x, k, ext: k >= A.c.length })).reverse();
      const ancB = r.bChain.slice(0, r.j).map((x, k) => ({ x, k, ext: k >= B.c.length })).reverse();
      const top = r.aChain.slice(r.i, r.i + 3);
      const col = (list, P) => `<ol class="lineage">${list.map(({ x, k, ext }) => `<li class="${k === 0 ? 'me' : ''}${ext ? ' ext' : ''}">${k === 0 ? `<a href="${personHref(project.id, P)}">${esc(x)}</a>` : esc(x)}</li>`).join('')}</ol>`;
      const rel = r.i === 0 || r.j === 0 || (r.i <= 2 && r.j <= 2) ? r.label : null;
      result = `
        <div class="meet">
          <div class="meet-top">
            <span class="meet-kicker">يلتقيان في</span>
            <span class="meet-anc">${esc(anc)}</span>
            <span class="meet-up">${top.slice(1).map(esc).join(' بن ')}${top.length > 1 ? ' …' : ''}</span>
          </div>
          <div class="meet-cols">
            <div><p class="meet-dist">${esc(genLabel(r.i))}</p>${col(ancA, A)}</div>
            <div><p class="meet-dist">${esc(genLabel(r.j))}</p>${col(ancB, B)}</div>
          </div>
          ${rel ? `<p class="meet-rel">${esc(B.c[0])}: <b>${esc(rel)}</b> لـ${esc(A.c[0])}</p>` : ''}
          ${r.extended ? `<p class="meet-note">${icon('info')} اكتملت إحدى السلسلتين أو كلتاهما بسلسلة أطول في الكتاب تطابقها في ثلاث حلقات (الأسماء الباهتة)، فهذا التقاء مستنتج.</p>` : `<p class="meet-note">${icon('info')} مستنتج من تطابق سلسلتي النسب كما وردتا في ترجمتيهما.</p>`}
        </div>`;
    }
  }
  return {
    title: 'بين صحابيَّين',
    back: { href: href(`/project/${project.id}`), label: project.title },
    html: `${largeTitle('بين صحابيَّين', 'اختر اسمين لترى أين يلتقي نسباهما وكم يبعد كل منهما عن الجد المشترك.')}
      <div class="pickers">${picker(data, 'a', 'الأول', A)}<span class="pickers-and" aria-hidden="true">${icon('link')}</span>${picker(data, 'b', 'الثاني', B)}</div>
      <div class="compare-result" aria-live="polite">${result}</div>`,
    mount(root) {
      root.querySelectorAll('[data-picker]').forEach((box) => {
        const name = box.dataset.picker;
        const input = box.querySelector('input');
        const listEl = box.querySelector('.picker-list');
        const pick = (id) => {
          const qs = { a: query.a, b: query.b, [name]: id };
          location.hash = href(`/project/${project.id}/compare`, Object.fromEntries(Object.entries(qs).filter(([, v]) => v)));
        };
        const render = () => {
          const q = input.value.trim();
          if (q.length < 2) { listEl.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
          const hits = searchPeople(data, q).slice(0, 8);
          listEl.innerHTML = hits.length ? hits.map((p) => `<li role="option"><button class="row" type="button" data-id="${esc(p.id)}"><span class="grow"><span class="row-title">${esc(p.nm)}</span><span class="row-sub">${loc(p)}</span></span></button></li>`).join('')
            : '<li><div class="row"><span class="row-sub">لا نتائج</span></div></li>';
          listEl.hidden = false; input.setAttribute('aria-expanded', 'true');
        };
        input.addEventListener('input', debounce(render, 150));
        input.addEventListener('focus', () => { if (input.value && !(name === 'a' ? A : B)) render(); });
        listEl.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) pick(b.dataset.id); });
      });
      if (!A) root.querySelector('#pk-a').focus({ preventScroll: true });
      else if (!B) root.querySelector('#pk-b').focus({ preventScroll: true });
    },
  };
}

// ================================================================ شجرة الأنساب
export async function treeView({ params, query }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getPeopleData(project.id);
  const { root, index, skipped } = buildTree(data);
  const node = query.k ? index.get(query.k) : root;
  if (!node) return null;
  const path = [];
  for (let n = node; n && n !== root; n = n.parent) path.unshift(n);
  // اختصار السلاسل ذات الفرع الواحد: يُعرض المسار في صف واحد وينتقل الرابط إلى أول تفرّع
  const squash = (n) => { const names = [n.name]; let t = n; while (t.kids.size === 1 && !t.people.length) { t = [...t.kids.values()][0]; names.push(t.name); } return { ...n, target: t, names }; };
  const kids = [...node.kids.values()].filter((n) => node !== root || n.count >= 3).sort((a, b) => b.count - a.count).map(squash);
  const max = kids[0]?.count || 1;
  const nodeHref = (n) => href(`/project/${project.id}/tree`, n === root ? {} : { k: n.key });
  const title = node === root ? 'شجرة الأنساب' : node.name;

  return {
    title,
    back: node === root ? { href: href(`/project/${project.id}`), label: project.title } : { href: nodeHref(node.parent), label: node.parent === root ? 'الفروع' : node.parent.name },
    html: `
      ${node === root ? largeTitle('شجرة الأنساب', 'تنزل من أعلى ما ورد في سلاسل النسب إلى الصحابة. كل فرع يبدأ بأعلى ثلاثة أجداد اتفقت عليهم سلاسله.') : `
      <header class="tree-head" data-collapse>
        <nav class="crumbs" aria-label="المسار"><a href="${nodeHref(root)}">الفروع</a>${path.map((n) => `<span aria-hidden="true">›</span>${n === node ? `<span aria-current="page">${esc(n.name)}</span>` : `<a href="${nodeHref(n)}">${esc(n.name)}</a>`}`).join('')}</nav>
        <h1 class="tree-title">${esc(node.name)}</h1>
        ${node.top ? `<p class="tree-sub">${esc(node.top.slice().reverse().join(' بن '))}</p>` : ''}
        <p class="tree-sub num">${countLabel(node.count, 'صحابي واحد', 'صحابيان', 'صحابة', 'صحابيًا')} في هذا الفرع</p>
      </header>`}
      ${node.people.length ? `<section class="group" aria-labelledby="g-here"><h2 class="group-header" id="g-here">${node === root ? '' : `${esc(node.name)} نفسه`}</h2>
        <ul class="list">${node.people.map((p) => personRow(p, project.id, p.ext ? '<span class="badge" title="استُكملت سلسلته من ترجمة أخرى">مستكمل</span>' : '')).join('')}</ul></section>` : ''}
      ${kids.length ? `<section class="group" aria-labelledby="g-kids"><h2 class="group-header" id="g-kids">${node === root ? 'الفروع الكبرى' : `أبناؤه في السلاسل`}</h2>
        <ul class="list branches">${kids.map((n) => `<li><a class="row" href="${nodeHref(n.target)}">
          <span class="grow"><span class="row-title">${n.top ? `${esc(n.name)} <span class="row-sub" style="display:inline">← ${esc(n.top[1])} ← ${esc(n.top[2])}</span>` : n.names.length > 1 ? `${esc(n.names[0])} <span class="row-sub" style="display:inline">← ${n.names.slice(1, 6).map(esc).join(' ← ')}${n.names.length > 6 ? ' …' : ''}</span>` : esc(n.name)}</span>
            <span class="bar" style="--w:${Math.max(4, Math.round((n.count / max) * 100))}%"></span></span>
          <span class="row-value num">${arNum(n.count)}</span>${icon('chevron', 'class="chev"')}</a></li>`).join('')}</ul></section>` : ''}
      ${node === root ? `<p class="group-footer">بُنيت من سلاسل النسب في مطالع التراجم، وتُستكمل السلسلة القصيرة بسلسلة أطول تطابقها في ثلاث حلقات. لا تظهر هنا ${arNum(skipped)} ترجمة سلسلتها أقل من ثلاث حلقات، ولا الفروع التي تضم أقل من ثلاثة.</p>` : ''}`,
  };
}

// إعادة تصدير للاستعمال في صفحة «قائمتي»
export { personRow, shortName, loc };
export function parseHere() { return parseHash(); }
