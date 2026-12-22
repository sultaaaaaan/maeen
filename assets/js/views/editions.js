// مشروع «دليل الطبعات»: لكل كتاب طبعاته وما قيل فيها، منسوبًا إلى قائله مع رابطه.
// المبدأ: لا نرجّح طبعة؛ نعرض الأقوال ونحصيها، ونصرّح بحدود ما بحثنا فيه.
import { icon } from '../core/icons.js';
import { esc, arNum, countLabel } from '../core/util.js';
import { href } from '../core/router.js';
import { getProject, getProjects } from '../core/content.js';
import { normalize } from '../core/arabic.js';
import { emptyState, sheet, largeTitle } from '../core/ui.js';

const BASE = new URL('../../../content/', import.meta.url);
const cache = new Map();
export function getEditionsData(projectId) {
  if (!cache.has(projectId)) {
    cache.set(projectId, fetch(new URL(`projects/${projectId}/editions.json`, BASE))
      .then((r) => { if (!r.ok) throw new Error(`editions.json ${r.status}`); return r.json(); }));
  }
  return cache.get(projectId);
}

const STANCE = {
  recommend: { label: 'رشّحها', cls: 'st-rec', icon: 'check' },
  criticize: { label: 'انتقدها', cls: 'st-crit', icon: 'close' },
  mention: { label: 'ذكرها', cls: 'st-men', icon: 'info' },
};
const fmtDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', ...(d ? { day: 'numeric' } : {}) }).format(new Date(y, (m || 1) - 1, d || 1));
};
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

// ---------------------------------------------------------------- فهرس الكتب
export async function editionsIndex({ params, query }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getEditionsData(project.id);
  const q = (query.q || '').trim();
  const g = data.groups?.find((x) => x.id === query.g) || null;
  const books = data.books.filter((b) => (!q || normalize(`${b.title} ${b.author}`).includes(normalize(q)))
    && (!g || b.fans.some((f) => g.fans.includes(f))));
  const groupCount = (gr) => data.books.filter((b) => b.fans.some((f) => gr.fans.includes(f))).length;
  const researched = data.books.filter((b) => b.editions.length).length;

  const row = (b) => `<li><a class="row" href="${href(`/project/${project.id}/b/${b.id}`)}">
    <span class="grow"><span class="row-title">${esc(b.title)}${b.matn ? ' <span class="matn-tag">متن</span>' : ''}</span>
      <span class="row-sub">${esc(b.author)}${b.died ? ` (ت ${esc(b.died)})` : ''}</span></span>
    <span class="row-value num">${b.editions.length
      ? `${countLabel(b.editions.length, 'طبعة واحدة', 'طبعتان', 'طبعات', 'طبعة')}<br><small>${b.opinions.length ? countLabel(b.opinions.length, 'رأي واحد', 'رأيان', 'آراء', 'رأيًا') : 'لا آراء بعد'}</small>`
      : `<small>${b.searched ? 'لم نجد ترشيحًا بعد' : 'لم نبحث فيه بعد'}</small>`}</span>
    ${icon('chevron', 'class="chev"')}</a></li>`;

  // العرض: فن كبير، ثم فروعه كما وردت في القائمة
  const sections = (data.groups || [{ id: 'all', title: 'الكتب', fans: [...new Set(data.books.flatMap((b) => b.fans))] }])
    .filter((gr) => !g || gr.id === g.id)
    .map((gr) => {
      const subs = gr.fans.map((f) => ({ f, list: books.filter((b) => b.fans.includes(f)) })).filter((x) => x.list.length);
      if (!subs.length) return '';
      const n = new Set(subs.flatMap((x) => x.list.map((b) => b.id))).size;
      return `<section class="group fan-group" aria-labelledby="fg-${gr.id}">
        <h2 class="fan-title" id="fg-${gr.id}">${esc(gr.title)} <span class="num">${arNum(n)}</span></h2>
        ${subs.map(({ f, list }) => `${subs.length > 1 || f !== gr.title ? `<h3 class="group-header">${esc(f)}</h3>` : ''}
          <ul class="list">${list.map(row).join('')}</ul>`).join('')}
      </section>`;
    }).join('');

  return {
    title: project.title,
    back: { href: href('/'), label: 'الرئيسية' },
    html: `
      <header class="proj-head" data-collapse data-color="${esc(project.color || 'orange')}">
        <div>
          <p class="proj-eyebrow">${esc(project.subtitle || '')}</p>
          <h1 class="proj-title">${esc(project.title)}</h1>
          ${project.description ? `<p class="proj-desc">${esc(project.description)}</p>` : ''}
          <button class="guide-btn" type="button" data-guide>${icon('info')}<span>المصدر والمنهج</span></button>
        </div>
      </header>
      <div class="search-field" style="margin-bottom:var(--s-3)">${icon("search")}
        <input id="eq" type="search" autocomplete="off" placeholder="ابحث باسم الكتاب أو المؤلف…" value="${esc(q)}" aria-label="ابحث في الكتب"></div>
      ${data.groups ? `<nav class="chips-row" aria-label="الفنون">
        <a class="chip-link${g ? '' : ' on'}" href="${href(`/project/${project.id}`, q ? { q } : {})}">الكل <span class="num">${arNum(data.books.length)}</span></a>
        ${data.groups.map((gr) => `<a class="chip-link${g?.id === gr.id ? ' on' : ''}" href="${href(`/project/${project.id}`, { g: gr.id, ...(q ? { q } : {}) })}">${esc(gr.title)} <span class="num">${arNum(groupCount(gr))}</span></a>`).join('')}
      </nav>` : ''}
      <p class="group-footer" style="margin:0 0 var(--s-4)">بحثنا في طبعات ${countLabel(researched, 'كتاب واحد', 'كتابين', 'كتب', 'كتابًا')} من ${arNum(data.books.length)}، والبقية تُضاف تباعًا.</p>
      ${books.length ? sections : `<div class="list">${emptyState({ iconName: 'search', title: 'لا نتائج', text: 'لا كتاب بهذا الاسم في القائمة.' })}</div>`}`,
    mount(root) {
      const input = root.querySelector('#eq');
      let t;
      input.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const v = input.value.trim();
          location.replace(href(`/project/${project.id}`, { ...(g ? { g: g.id } : {}), ...(v ? { q: v } : {}) }));
        }, 250);
      });
      if (q) { input.focus(); input.setSelectionRange(q.length, q.length); }
      root.querySelector('[data-guide]').addEventListener('click', () => sheet({ title: 'المصدر والمنهج', body: method() }));
    },
  };
}

function method() {
  return `<div class="guide">
    <h3>ما الذي يقدّمه هذا المشروع؟</h3>
    <p>إذا أردت أن تقرأ كتابًا، تجد له غالبًا طبعات كثيرة من دور نشر مختلفة، وبعضها محقق على مخطوطات وبعضها لا. هنا نجمع لكل كتاب طبعاته المعروفة، وما قاله أهل العلم وطلابه والمختصون في كل طبعة، لتختار أنت على بيّنة.</p>
    <h3>من أين نجمع؟</h3>
    <p>من مقالات ومنتديات وقنوات اختارها القائمون على المشروع، تجمع ما يرشّحه طلبة العلم من الطبعات. ونحفظ نسخة من كل مصدر في ملفات المشروع للرجوع إليها.</p>
    <h3>كيف نعرض ما نجده؟</h3>
    <ul class="guide-bullets">
      <li>نعرض أمام كل طبعة عدد الأشخاص الذين رشّحوها ممن رجعنا إليهم، ونرتّب الطبعات بهذا العدد.</li>
      <li>الشخص الواحد يُحسب مرة واحدة وإن تكرر ترشيحه.</li>
      <li>إذا رشّح طبعةً اثنان فأكثر، وزادت على غيرها، قلنا: «أكثر من رجعنا إليهم يرشّحون كذا».</li>
      <li>لا نرجّح طبعة من عندنا، وإذا لم نجد شيئًا عن طبعة قلنا ذلك صراحة.</li>
    </ul>
    <h3>ما معنى علامة «متن»؟</h3>
    <p>المتن كتاب مختصر في فنه، وُضع ليحفظه طالب العلم ويدرسه على شيخ، وكتب عليه العلماء شروحًا، مثل «ثلاثة الأصول» و«الآجرومية» و«زاد المستقنع». أما الشروح والكتب المطوّلة فلا نضع عليها العلامة. ومعرفة المتن تفيدك في اختيار الطبعة: فالمتن يُطلب مضبوطًا بالشكل، صغير الحجم، يسهل حفظه.</p>
  </div>`;
}

// ---------------------------------------------------------------- صفحة الكتاب
export async function bookEditions({ params }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getEditionsData(project.id);
  const b = data.books.find((x) => x.id === params.book);
  if (!b) return null;
  const byEd = new Map(b.editions.map((e) => [e.id, []]));
  b.opinions.forEach((o) => [o.edition, ...(o.also || [])].forEach((id) => byEd.get(id)?.push(o)));
  // نعرض عدد الأشخاص فقط، بلا أسمائهم ولا مصادرهم (بطلب صاحب المشروع)؛ المصادر محفوظة في ملفات المشروع
  const who = (id, st) => new Set(byEd.get(id).filter((o) => o.stance === st).map((o) => o.who)).size;
  const recs = (id) => who(id, 'recommend');
  const crits = (id) => who(id, 'criticize');
  // مصادر الترشيح لا تُذكر للقارئ (بطلب صاحب المشروع)؛ تبقى في ملفات المشروع
  const recUrls = new Set([...(data.recSources || []).map((x) => x.url), ...b.opinions.map((o) => o.url)]);
  const usedProj = b.usedIn ? (await getProjects()).find((p) => p.id === b.usedIn.project) : null;

  const fact = (k, v) => (v ? `<div class="ed-fact"><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');
  const opinion = (o) => {
    const st = STANCE[o.stance] || STANCE.mention;
    return `<li class="op">
      <span class="op-st ${st.cls}">${icon(st.icon)}${st.label}</span>
      <div class="op-body">
        ${o.quote ? `<p class="op-quote">«${esc(o.quote)}»</p>` : ''}
        <p class="op-sum">${esc(o.summary)}${o.criterion ? ` <span class="op-crit">من جهة: ${esc(o.criterion)}</span>` : ''}</p>
        <p class="op-meta"><b>${esc(o.who)}</b>${o.whoDesc ? `، ${esc(o.whoDesc)}` : ''} · ${esc(fmtDate(o.date))}
          · <a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.platform || host(o.url))}</a></p>
      </div></li>`;
  };
  const edition = (e) => {
    const ops = byEd.get(e.id);
    const r = recs(e.id), c = crits(e.id);
    const used = b.usedIn?.edition === e.id;
    return `<article class="ed-card" id="ed-${esc(e.id)}">
      <header class="ed-head">
        <h3>${arNum(esc(e.label))}</h3>
        <div class="ed-tally">
          ${r ? `<span class="tally st-rec num">${icon('check')}رشّحها ${countLabel(r, 'شخص واحد', 'شخصان', 'أشخاص', 'شخصًا')}</span>` : ''}
          ${c ? `<span class="tally st-crit num">${icon('close')}انتقدها ${countLabel(c, 'شخص واحد', 'شخصان', 'أشخاص', 'شخصًا')}</span>` : ''}
          ${lead?.e.id === e.id ? `<span class="tally st-lead">الأكثر ترشيحًا</span>` : ''}
          ${used ? `<span class="tally st-used">معتمدة في «${esc(usedProj?.title || '')}»</span>` : ''}
        </div>
      </header>
      ${e.missing ? `<p class="ed-missing">${esc(e.missing)}</p>` : `<dl class="ed-facts">
        ${fact('التحقيق', e.editors)}${fact('الناشر', e.publisher)}${fact('المكان', e.place)}${fact('السنة', e.year)}${fact('الأجزاء', e.volumes)}
      </dl>`}
      ${e.notes?.length ? `<ul class="ed-notes">${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      ${!ops.length ? `<p class="ed-none">لم يرشّحها أحد ممن رجعنا إليهم.</p>` : !r && !c ? `<p class="ed-none">ذُكرت دون ترشيح.</p>` : ''}
      ${(e.sources = (e.sources || []).filter((x) => !recUrls.has(x.url))).length ? `<p class="ed-src">مصادر البيانات: ${e.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join('، ')}</p>` : ''}
    </article>`;
  };

  const withOps = b.editions.filter((e) => byEd.get(e.id).length);
  // «أكثر من رجعنا إليهم يرشّحون كذا»: يُحسب بعدد القائلين لا بعدد الأقوال، ولا يُقال إلا إذا زادت طبعة على غيرها بقائلَين فأكثر
  const people = new Set(b.opinions.map((o) => o.who));
  const byPeople = b.editions.map((e) => ({ e, n: new Set(byEd.get(e.id).filter((o) => o.stance === 'recommend').map((o) => o.who)).size }))
    .sort((x, y) => y.n - x.n);
  const lead = byPeople[0] && byPeople[0].n >= 2 && byPeople[0].n > (byPeople[1]?.n || 0) ? byPeople[0] : null;
  const recSources = (b.recommendedBy || []).map((id) => data.bookSources?.find((x) => x.id === id)).filter(Boolean);
  const recHtml = recSources.length ? `<section class="group" aria-labelledby="h-rec">
      <h2 class="group-header" id="h-rec">أوصى بقراءة الكتاب</h2>
      <ul class="list">${recSources.map((x) => `<li><a class="row" href="${esc(x.url)}" target="_blank" rel="noopener"><span class="grow row-title">${esc(x.title)}</span>${icon('chevron', 'class="chev"')}</a></li>`).join('')}</ul>
      <p class="group-footer">هذه توصية بالكتاب نفسه، لا بطبعة منه.</p></section>` : '';
  const order = [...b.editions].sort((x, y) => (recs(y.id) - recs(x.id)) || (crits(x.id) - crits(y.id)));

  return {
    title: b.title,
    back: { href: href(`/project/${project.id}`), label: project.title },
    html: `
      ${largeTitle(b.title, `${b.author}${b.died ? ` (ت ${b.died})` : ''}`)}
      ${b.matn ? '<p class="matn-line"><span class="matn-tag">متن</span> كتاب مختصر يُحفظ ويُدرس، وعليه شروح.</p>' : ''}

      ${!b.editions.length ? (b.searched ? `<section class="ed-summary" aria-labelledby="h-sum"><h2 id="h-sum">لم نجد ترشيحًا لطبعة منه بعد</h2>
        <p>بحثنا في المصادر التي رجعنا إليها فلم نجد من رشّح طبعة بعينها لهذا الكتاب. سنضيف ما نجده إذا وقفنا عليه.</p></section>${recHtml}` : `<section class="ed-summary" aria-labelledby="h-sum"><h2 id="h-sum">لم نبحث في طبعاته بعد</h2>
        <p>سنجمع طبعات هذا الكتاب وما قيل فيها من المصادر التي يحددها صاحب المشروع.</p></section>${recHtml}`) : `
      <section class="group" aria-labelledby="h-eds">
        <h2 class="group-header" id="h-eds">الطبعات، مرتبة بعدد من رشّحها</h2>
        ${order.map(edition).join('')}
      </section>

      ${recHtml}`}`,
    mount(root) {
      root.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault(); root.querySelector(`#${a.dataset.jump}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }));
    },
  };
}
