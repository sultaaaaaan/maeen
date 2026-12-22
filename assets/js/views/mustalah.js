// مشروع «مصطلح الحديث»: بحث على طريقة محركات البحث، وصفحة لكل مصطلح فيها تعريفه ومثاله من الكتاب،
// والفرق بينه وبين ما يشبهه. النص المنقول يُعرض كما هو، وما كتبناه نحن موسوم «تلخيص».
// المصدر يُذكر مرة واحدة في صفحة المشروع (بطلب صاحب المشروع)، وفي صفحات المصطلحات أرقام الصفحات فقط.
import { icon } from '../core/icons.js';
import { esc, arNum } from '../core/util.js';
import { href, go } from '../core/router.js';
import { getProject } from '../core/content.js';
import { normalize } from '../core/arabic.js';
import { sheet } from '../core/ui.js';

const BASE = new URL('../../../content/', import.meta.url);
const cache = new Map();
export function getTermsData(pid) {
  if (!cache.has(pid)) {
    cache.set(pid, fetch(new URL(`projects/${pid}/terms.json`, BASE))
      .then((r) => { if (!r.ok) throw new Error(`terms.json ${r.status}`); return r.json(); })
      .then(prepare));
  }
  return cache.get(pid);
}

const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const stripAl = (w) => w.replace(/^(وال|فال|بال|كال|ال)/, '');
function prepare(d) {
  d.byId = new Map(d.terms.map((t) => [t.id, t]));
  d.groupById = new Map(d.groups.map((g) => [g.id, g]));
  d.terms.forEach((t, i) => {
    t.i = i;
    t.nName = normalize(t.name.replace(/[«»:]/g, ''));
    t.nAka = t.aka.map((a) => normalize(a));
    t.nDef = normalize(plain(t.def.map((x) => x.html).join(' ')));
    t.defText = plain(t.def.map((x) => x.html).join(' '));
  });
  return d;
}

/** البحث: الاسم أولًا ثم الأسماء الأخرى ثم نص التعريف؛ «ال» التعريف لا تمنع المطابقة */
export function searchTerms(d, q) {
  const nq = normalize(q).replace(/[«»"]/g, '').trim();
  if (!nq) return [];
  const words = nq.split(' ').map(stripAl).filter(Boolean);
  const scored = [];
  for (const t of d.terms) {
    const names = [t.nName, ...t.nAka];
    const bare = names.map((n) => n.split(' ').map(stripAl).join(' '));
    const nqBare = words.join(' ');
    let s = 0;
    if (names.includes(nq) || bare.includes(nqBare)) s = 100;
    else if (bare.some((n) => n.startsWith(nqBare))) s = 80;
    else if (words.every((w) => bare.some((n) => n.includes(w)))) s = 60;
    else if (words.every((w) => t.nDef.includes(w))) s = 20;
    if (s) scored.push({ t, s: s - t.name.length / 100 });
  }
  return scored.sort((a, b) => b.s - a.s).map((x) => x.t);
}

const pageLink = (x) => `https://shamela.ws/book/21581/${x.pid}${x.p ? `#${x.p}` : ''}`;
const pg = (items) => {
  const ps = [...new Map(items.map((x) => [x.pg, x])).values()];
  return `<span class="mt-pg">${ps.map((x) => `<a href="${pageLink(x)}" target="_blank" rel="noopener" aria-label="الصفحة ${arNum(x.pg)} في الكتاب">ص ${arNum(x.pg)}</a>`).join('، ')}</span>`;
};
const paras = (items) => items.map((x) => `<p class="mt-q${x.poem ? ' poem' : ''}">${x.html}</p>`).join('');
const termHref = (pid, id, vs) => href(`/project/${pid}/t/${id}`, vs ? { vs } : undefined);

// ---------- مربع البحث (مشترك) ----------
function searchBox({ big = false, value = '' } = {}) {
  return `<form class="mt-search${big ? ' big' : ''}" role="search" data-mt-search autocomplete="off">
      <div class="mt-field glass">
        ${icon('search')}
        <input type="search" name="q" value="${esc(value)}" placeholder="${big ? 'ابحث عن مصطلح: المرسل، الشاذ، المتواتر…' : 'ابحث عن مصطلح آخر'}"
          aria-label="ابحث عن مصطلح" role="combobox" aria-expanded="false" aria-controls="mt-list" aria-autocomplete="list" enterkeyhint="search" spellcheck="false">
        ${big ? '<kbd aria-hidden="true">/</kbd>' : ''}
      </div>
      <ul class="mt-list" id="mt-list" role="listbox" hidden></ul>
    </form>`;
}

function bindSearch(root, d, pid) {
  const form = root.querySelector('[data-mt-search]');
  if (!form) return () => {};
  const input = form.querySelector('input');
  const list = form.querySelector('.mt-list');
  let hits = [], cur = -1;
  const hl = (text, q) => {
    const words = normalize(q).split(' ').map(stripAl).filter((w) => w.length > 1);
    let out = esc(text);
    if (!words.length) return out;
    // تمييز تقريبي: يكفي هنا تمييز الكلمة كما كُتبت في الاسم
    for (const w of words) {
      const re = new RegExp(`(${[...w].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\u064B-\\u0652]*').join('')})`, 'g');
      out = out.replace(re, '<mark>$1</mark>');
    }
    return out;
  };
  const render = () => {
    const q = input.value;
    hits = searchTerms(d, q).slice(0, 8);
    cur = hits.length ? 0 : -1;
    if (!q.trim()) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    list.innerHTML = hits.length
      ? hits.map((t, i) => `<li role="option" id="mt-opt-${i}" aria-selected="${i === cur}"><a href="${termHref(pid, t.id)}">
          <span class="mt-hit-name">${hl(t.name, q)}</span>
          <span class="mt-hit-def">${esc(t.defText.slice(0, 90))}${t.defText.length > 90 ? '…' : ''}</span>
          <span class="mt-hit-group">${esc(d.groupById.get(t.group).title)}</span></a></li>`).join('')
      : `<li class="mt-none" role="presentation">لا يوجد في الكتاب مصطلح بهذا الاسم. جرّب كلمة أقصر، مثل «منقطع» أو «حسن».</li>`;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', cur >= 0 ? `mt-opt-${cur}` : '');
  };
  const move = (k) => {
    if (!hits.length) return;
    cur = (cur + k + hits.length) % hits.length;
    list.querySelectorAll('[role="option"]').forEach((li, i) => li.setAttribute('aria-selected', String(i === cur)));
    input.setAttribute('aria-activedescendant', `mt-opt-${cur}`);
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', () => input.value.trim() && render());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') { list.hidden = true; input.setAttribute('aria-expanded', 'false'); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = hits[cur] || searchTerms(d, input.value)[0];
    if (t) go(`/project/${pid}/t/${t.id}`);
    else render();
  });
  const outside = (e) => { if (!form.contains(e.target)) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); } };
  const slash = (e) => {
    if (e.key === '/' && !/input|textarea/i.test(document.activeElement?.tagName)) { e.preventDefault(); input.focus(); }
  };
  document.addEventListener('pointerdown', outside);
  document.addEventListener('keydown', slash);
  return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', slash); };
}

// ---------- الصفحة الرئيسية للمشروع ----------
const FEATURED = ['mutawatir', 'hasan', 'mursal', 'shudhudh', 'mawdu'];
const PAIRS = [['munqati', 'maqtu'], ['sahih', 'hasan'], ['mursal', 'muallaq']];
const mark = `<svg class="mt-mark" viewBox="0 0 120 24" aria-hidden="true"><path d="M8 12H112" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="0 0"/>${[8, 34, 60, 86, 112].map((x, i) => `<circle cx="${x}" cy="12" r="${i === 4 ? 7 : 5}" fill="${i === 4 ? 'currentColor' : 'var(--bg)'}" stroke="currentColor" stroke-width="2"/>`).join('')}</svg>`;

export async function termsHome(ctx) {
  const pid = ctx.params.id;
  const [project, d] = await Promise.all([getProject(pid), getTermsData(pid)]);
  if (!project) return null;
  const featured = FEATURED.map((id) => d.byId.get(id)).filter(Boolean);
  const b = d.book;
  return {
    title: project.title,
    back: { href: href('/'), label: 'الرئيسية' },
    html: `
      <section class="mt-hero" data-color="${esc(project.color || 'teal')}">
        ${mark}
        <h1 class="mt-title" data-collapse>${esc(project.title)}</h1>
        <p class="mt-tag">ابحث عن المصطلح، واعرف تعريفه ومثاله، وقارنه بما يشبهه.</p>
        <button class="guide-btn" type="button" data-guide>${icon('info')}<span>المصدر والمنهج</span></button>
        ${searchBox({ big: true })}
        <div class="mt-suggest" aria-label="اقتراحات">
          <span class="mt-suggest-label">جرّب</span>
          ${featured.map((t) => `<a class="mt-chip" href="${termHref(pid, t.id)}">${esc(t.name)}</a>`).join('')}
        </div>
        <div class="mt-suggest mt-pairs" aria-label="مصطلحات يكثر الخلط بينها">
          <span class="mt-suggest-label">ما الفرق بين</span>
          ${PAIRS.map(([a, c]) => `<a class="mt-chip pair" href="${termHref(pid, a, c)}">${esc(d.byId.get(a).name)} <i>و</i> ${esc(d.byId.get(c).name)}</a>`).join('')}
        </div>
      </section>

      <section class="mt-map" aria-labelledby="h-map">
        <h2 id="h-map" class="mt-h2">المصطلحات بترتيب الكتاب <span>${arNum(d.terms.length)} مصطلحًا</span></h2>
        <div class="mt-groups">
          ${d.groups.map((g, gi) => {
            const ts = d.terms.filter((t) => t.group === g.id);
            return `<article class="mt-group" id="g-${g.id}">
              <header><span class="mt-gnum">${arNum(gi + 1)}</span><div><h3>${esc(g.title)}</h3><p>${esc(g.sub)}</p></div></header>
              <div class="mt-pills">${ts.map((t) => `<a href="${termHref(pid, t.id)}">${esc(t.name)}</a>`).join('')}</div>
            </article>`;
          }).join('')}
        </div>
      </section>

`,
    mount: (root) => {
      const off = bindSearch(root, d, pid);
      root.querySelector('[data-guide]').addEventListener('click', () => sheet({ title: 'المصدر والمنهج', body: method(d) }));
      if (ctx.query?.g) setTimeout(() => { const el = root.querySelector(`#g-${CSS.escape(ctx.query.g)}`); if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); } }, 300);
      return off;
    },
  };
}

// ---------- المصدر والمنهج (الطريقة الموحدة في كل المشاريع) ----------
function method(d) {
  const b = d.book;
  return `<div class="guide">
    <h3>المصدر</h3>
    <p>كتاب «${esc(b.title)}» للشيخ ${esc(b.author)} (ت ${esc(arNum(b.died))})، ${esc(b.publisher)}، الطبعة ${esc(arNum(b.edition))}. أخذنا نصه من <a href="${esc(b.shamela)}" target="_blank" rel="noopener">المكتبة الشاملة</a>، وهو المصدر الوحيد لهذا المشروع.</p>
    <h3>كيف نعرض المصطلح؟</h3>
    <ul class="guide-bullets">
      <li>التعريف والمثال وما في الكتاب عن المصطلح منقولة بنصها، ونتحقق آليًا من مطابقة كل مقطع لنص الكتاب.</li>
      <li>نقارن كل مصطلح بمصطلحين على الأكثر مما يتصل به في الكتاب، بعرض تعريفيهما جنبًا إلى جنب، ولا نكتب بينهما فرقًا من عندنا.</li>
      <li>حواشي المحقق (تخريج الأحاديث) لا نعرضها، لأنها ليست من كلام المؤلف.</li>
      <li>رتّبنا المصطلحات في مجموعات على ترتيب الكتاب، وأسماء المجموعات من عملنا.</li>
      <li>الكتاب غير مشكول، فالحركات على أسماء المصطلحات من عملنا لتسهيل قراءتها.</li>
      <li>رسم سلسلة الإسناد مأخوذ من مثال الكتاب نفسه. أما رسم عدد الرواة فتوضيح من عندنا للتعريف.</li>
    </ul>
  </div>`;
}

// ---------- الرسوم التوضيحية ----------
const CHAIN_OPTS = [['mursal', 'المرسل'], ['muallaq', 'المعلق'], ['mudal', 'المعضل'], ['munqati', 'المنقطع']];
function chainVis(d, pid, which) {
  const c = d.chain;
  const sel = which === 'all' ? 'mursal' : which;
  return `<section class="mt-vis" aria-labelledby="h-vis" data-chain data-sel="${sel}">
    <h2 id="h-vis" class="mt-h2">على مثال الكتاب</h2>
    <p class="mt-vis-intro">إسناد البخاري لحديث «إنما الأعمال بالنيات»، وماذا يُسمّى إذا حُذف منه راوٍ أو أكثر:</p>
    <div class="mt-seg" role="radiogroup" aria-label="اختر نوع السقط">
      ${CHAIN_OPTS.map(([k, l]) => `<button type="button" role="radio" data-k="${k}" aria-checked="${k === sel}">${l}</button>`).join('')}
    </div>
    <ol class="mt-chain">
      ${c.nodes.map((n, i) => `<li data-i="${i}" class="${i === 0 ? 'edge-start' : i === c.nodes.length - 1 ? 'edge-end' : ''}"><span>${esc(n)}</span></li>`).join('')}
    </ol>
    <p class="mt-q mt-chain-line" aria-live="polite"></p>
  </section>`;
}
function bindChain(root, d) {
  const box = root.querySelector('[data-chain]');
  if (!box) return;
  const c = d.chain;
  const show = (k) => {
    box.dataset.sel = k;
    const drops = new Set(c.drops[k]);
    box.querySelectorAll('.mt-chain li').forEach((li) => li.classList.toggle('dropped', drops.has(Number(li.dataset.i))));
    box.querySelectorAll('.mt-seg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === k)));
    box.querySelector('.mt-chain-line').innerHTML = c.lines[k];
  };
  box.querySelector('.mt-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.k); });
  show(box.dataset.sel);
}

const COUNT = [['mashhur', 3, 'ثلاثة فأكثر'], ['aziz', 2, 'اثنان فقط'], ['gharib', 1, 'واحد فقط']];
function countVis(pid, cur) {
  return `<section class="mt-vis" aria-labelledby="h-vis">
    <h2 id="h-vis" class="mt-h2">رسم يوضح التعريف</h2>
    <p class="mt-vis-intro">الآحاد تنقسم باعتبار عدد رواتها إلى ثلاثة أقسام:</p>
    <div class="mt-count">
      ${COUNT.map(([id, n, l]) => `<a href="${termHref(pid, id)}" class="${id === cur ? 'on' : ''}" ${id === cur ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 120 90" aria-hidden="true">
          <circle cx="60" cy="14" r="9" class="src"/>
          ${Array.from({ length: n }, (_, i) => { const x = n === 1 ? 60 : n === 2 ? 38 + i * 44 : 22 + i * 38; return `<path d="M60 23 L${x} 64"/><circle cx="${x}" cy="72" r="8"/>`; }).join('')}
          ${n === 3 ? '<text x="112" y="76">…</text>' : ''}
        </svg>
        <b>${esc({ mashhur: 'المشهور', aziz: 'العزيز', gharib: 'الغريب' }[id])}</b><span>${l}</span></a>`).join('')}
    </div>
    <p class="mt-note">رسم توضيحي من عندنا لعدد الرواة في التعريف، وليس من الكتاب.</p>
  </section>`;
}

// ---------- صفحة المصطلح ----------
export async function termView(ctx) {
  const pid = ctx.params.id;
  const [project, d] = await Promise.all([getProject(pid), getTermsData(pid)]);
  const t = d.byId.get(ctx.params.term);
  if (!project || !t) return null;
  const g = d.groupById.get(t.group);
  const prev = d.terms[t.i - 1], next = d.terms[t.i + 1];
  const rows = [
    ['التعريف', t.def, 'def'],
    ...(t.ex.length ? [['المثال', t.ex, 'ex']] : []),
    ...t.more.map((m) => [m.title, m.body, 'more', m.links]),
  ];
  const vis = !t.vis ? '' : t.vis.startsWith('chain') ? chainVis(d, pid, t.vis.slice(6)) : countVis(pid, t.id);

  const rel = t.rel.map((r) => {
    const o = d.byId.get(r.id);
    return `<article class="mt-cmp" id="vs-${o.id}">
      <header><h3>${esc(t.voc)} <i>و</i> ${esc(o.voc)}</h3><a class="mt-open" href="${termHref(pid, o.id)}">${esc(o.name)} ${icon('chevronNext')}</a></header>
      <div class="mt-cmp-grid" role="table" aria-label="مقارنة ${esc(t.name)} و${esc(o.name)}">
        <div role="row" class="mt-cmp-head"><span role="columnheader">${esc(t.voc)}</span><span role="columnheader">${esc(o.voc)}</span></div>
        <div role="row" class="mt-cmp-def">
          <div role="cell"><span class="mt-cell-label">${esc(t.voc)}</span>${paras(t.def)}</div>
          <div role="cell"><span class="mt-cell-label">${esc(o.voc)}</span>${paras(o.def)}</div>
        </div>
      </div>
    </article>`;
  }).join('');

  return {
    title: t.name,
    back: { href: href(`/project/${pid}`), label: project.title },
    docTitle: t.name,
    html: `
      <div class="mt-top">${searchBox()}</div>
      <header class="mt-term-head" data-collapse>
        <a class="mt-eyebrow" href="${href(`/project/${pid}`, { g: g.id })}">${esc(g.title)}</a>
        <h1>${esc(t.voc)}</h1>
        ${t.aka.length ? `<p class="mt-aka">ويُقال أيضًا: ${t.aka.map((a) => `<span>${esc(a)}</span>`).join('، ')}</p>` : ''}
      </header>

      <section class="mt-card" aria-label="بطاقة المصطلح">
        <table class="mt-table">
          <tbody>
            ${rows.map(([label, body, kind, links]) => `<tr class="row-${kind}">
              <th scope="row">${esc(label)}</th>
              <td>${paras(body)}${links?.length ? `<p class="mt-sublinks"><span>صفحة كل قسم:</span>${links.map((id) => `<a href="${termHref(pid, id)}">${esc(d.byId.get(id).name)}</a>`).join('')}</p>` : ''}</td></tr>`).join('')}
          </tbody>
        </table>
      </section>

      ${vis}

      ${t.rel.length ? `<section class="mt-related" aria-labelledby="h-rel">
        <h2 id="h-rel" class="mt-h2">قارنه بما يشبهه</h2>
        ${rel}
      </section>` : ''}

      <nav class="mt-pager" aria-label="المصطلح السابق والتالي بترتيب الكتاب">
        ${prev ? `<a class="prev" href="${termHref(pid, prev.id)}"><small>السابق</small><b>${esc(prev.name)}</b></a>` : '<span></span>'}
        ${next ? `<a class="next" href="${termHref(pid, next.id)}"><small>التالي</small><b>${esc(next.name)}</b></a>` : '<span></span>'}
      </nav>`,
    mount: (root) => {
      const off = bindSearch(root, d, pid);
      bindChain(root, d);
      // روابط داخل الصفحة: لا نغيّر مسار التطبيق
      const jump = (id) => { const el = root.querySelector(`#${CSS.escape(id)}`); if (el) { el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); } };
      root.addEventListener('click', (e) => { const a = e.target.closest('[data-jump]'); if (a) { e.preventDefault(); jump(a.dataset.jump); } });
      if (ctx.query?.vs) setTimeout(() => jump(`vs-${ctx.query.vs}`), 350);
      return off;
    },
  };
}
