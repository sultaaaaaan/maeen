// مشروع «شجرة النسب»: شجرة عائلة النبي ﷺ من كتاب «الجوهرة في نسب النبي وأصحابه العشرة» للبُرّي.
// الشجرة الأساسية: الأقارب إلى الدرجة الثالثة، والزوجات، والأولاد، وأزواج البنات، والأحفاد.
// الشجرة الكاملة تضيف عمود النسب إلى عدنان وأمهات الأعمام وأبناء العمومة. وفي صفحة كل اسم: ترجمته بنص الكتاب.
// الصلات المكتوبة (عمّه، جدّه…) وترتيب الشجرة من عملنا، ولا نعرض أرقام صفحات الكتاب (بطلب صاحب المشروع).
import { icon } from '../core/icons.js';
import { esc } from '../core/util.js';
import { href } from '../core/router.js';
import { getProject } from '../core/content.js';
import { sheet } from '../core/ui.js';

const BASE = new URL('../../../content/', import.meta.url);
const cache = new Map();
export function getNasab(pid) {
  if (!cache.has(pid)) {
    cache.set(pid, fetch(new URL(`projects/${pid}/tree.json`, BASE))
      .then((r) => { if (!r.ok) throw new Error(`tree.json ${r.status}`); return r.json(); })
      .then((d) => { d.byId = new Map(d.people.map((p) => [p.id, p])); return d; }));
  }
  return cache.get(pid);
}

const UNCLES = ['harith', 'abutalib', 'zubayr-am', 'hamza', 'abbas', 'dirar', 'muqawwim', 'abulahab', 'ghaydaq'];
const AUNTS = ['atika', 'umayma', 'bayda', 'barra-am', 'safiyya-am', 'arwa'];
// في الشجرة الكاملة: أولاد عبد المطلب مجموعين على أمهاتهم كما ذكرهن الكتاب
const BY_MOTHER = [
  ['fatima-amr', ['abutalib', 'atika', 'umayma', 'bayda', 'barra-am', 'arwa']],
  ['hala', ['hamza', 'muqawwim', 'ghaydaq', 'safiyya-am']],
  ['nutayla', ['abbas', 'dirar']],
  ['samra', ['harith']],
  ['lubna', ['abulahab']],
  [null, ['zubayr-am']],
];
const DAUGHTERS = ['zaynab', 'ruqayya', 'ummkulthum', 'fatima'];
const pHref = (pid, id) => href(`/project/${pid}/p/${id}`);
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"');

// ---------- البحث عن الصلة: أقصر طريق بين الشخص والنبي ﷺ ----------
function pathTo(d, from, to = 'prophet') {
  const nb = (p) => [...(p.parents || []), ...(p.children || []), ...(p.spouses || [])];
  const prev = new Map([[from, null]]);
  const q = [from];
  while (q.length) {
    const id = q.shift();
    if (id === to) break;
    for (const n of nb(d.byId.get(id))) if (!prev.has(n)) { prev.set(n, id); q.push(n); }
  }
  if (!prev.has(to)) return [];
  const out = [];
  for (let c = to; c; c = prev.get(c)) out.unshift(c);
  return out;
}

// ---------- عُقد الشجرة ----------
function node(d, id, cls = '', n = d.byId.get(id).n) {
  const p = d.byId.get(id);
  const num = n ? `<span class="nb-n" aria-hidden="true">${n}</span>` : '';
  const badge = p.badge ? `<small class="nb-badge">${esc(p.badge)}</small>` : '';
  return `<button type="button" class="nb-node${p.f ? ' f' : ''}${cls ? ' ' + cls : ''}" data-id="${id}" aria-label="${n ? `${n}. ` : ''}${esc(p.full)}، ${esc(p.rel || '')}${p.badge ? '، ' + esc(p.badge) : ''}">${num}${esc(p.short)}${badge}</button>`;
}
const couple = (d, a, b, anchor, extra = '') => `<div class="nb-couple" data-a="${anchor}">${node(d, a)}<span class="nb-ring" aria-hidden="true"></span>${node(d, b)}${extra}</div>`;

// ---------- بطاقة أسرة: الشخص، ثم كل زوج وأولادهما بسهم واضح ----------
const RINGS = '<svg class="nb-tie" viewBox="0 0 22 12" aria-hidden="true"><circle cx="8" cy="6" r="4.5"/><circle cx="14" cy="6" r="4.5"/></svg>';
const down = (cap) => `<span class="nb-down" aria-hidden="true"><svg viewBox="0 0 12 18"><path d="M6 1v14M1.5 10.5 6 15l4.5-4.5"/></svg></span><span class="nb-down-cap">${cap}</span>`;
/** me: HTML الشخص. spouses: [{html, kids:[html]}]. kids: أولاده إن لم يُنسبوا إلى زوج. */
function famCard(me, spouses = [], kids = [], { single = 'أولاده', many = false } = {}) {
  const kidsHTML = (ks, cap) => ks.length ? `${down(cap)}<div class="nb-kids">${ks.join('')}</div>` : '';
  return `<div class="nb-card${many ? ' many' : ''}"${many ? ` style="--n:${Math.min(spouses.length, 4)}"` : ''}>
    <div class="nb-card-me">${me}</div>
    ${spouses.map((sp) => `<div class="nb-sp">${RINGS}${sp.html}${kidsHTML(sp.kids || [], sp.kids?.length > 1 ? 'أولادهما' : 'ولدهما')}</div>`).join('')}
    ${spouses.length && kids.length
      ? `<div class="nb-sp nb-rest-kids"><span class="nb-down-cap">${single}</span><div class="nb-kids">${kids.join('')}</div></div>`
      : kidsHTML(kids, single)}
  </div>`;
}

function treeHTML(d) {
  const chain = d.chain.map((id) => node(d, id, 'sm')).join('<i class="nb-arrow" aria-hidden="true"></i>');
  const kids = d.byId.get('prophet').children;
  const of = (m) => kids.filter((k) => d.byId.get(k).parents.includes(m));
  const daughterCard = (id) => {
    const dg = d.byId.get(id);
    const hs = dg.spouses || [];
    return famCard(node(d, id), hs.map((h, i) => ({
      html: node(d, h, h === 'utba' || h === 'utayba' ? 'prev' : '', hs.length > 1 ? i + 1 : null),
      kids: (dg.children || []).filter((k) => d.byId.get(k).parents.includes(h)).map((k) => node(d, k, 'sm')),
    })));
  };
  return `
  <div class="nb-tree" data-tree>
    <svg class="nb-lines" aria-hidden="true"></svg>

    <div class="nb-row nb-chainrow full-only" data-a="chain">
      <span class="nb-cap">عمود النسب إلى عدنان</span>
      <div class="nb-chain">${chain}</div>
    </div>

    <div class="nb-row" data-a="r-hashim">${couple(d, 'hashim', 'salma', 'hashim')}</div>

    <div class="nb-row nb-sides">
      ${couple(d, 'abdulmuttalib', 'fatima-amr', 'pgp', `<span class="nb-other full-only">${['hala', 'nutayla', 'samra', 'lubna'].map((x) => node(d, x, 'sm')).join('')}</span>`)}
      ${couple(d, 'wahb', 'barra-uzza', 'mgp')}
        <div class="nb-box" data-a="kin">
          <div class="core-only">
            <span class="nb-cap">أعمامه</span><div class="nb-wrap">${UNCLES.map((x) => node(d, x)).join('')}</div>
            <span class="nb-cap">عمّاته</span><div class="nb-wrap">${AUNTS.map((x) => node(d, x)).join('')}</div>
          </div>
          <div class="full-only">
            ${[['أعمامه', UNCLES], ['عمّاته', AUNTS]].map(([cap, xs]) => `<span class="nb-cap">${cap}</span>
              <div class="nb-cards nb-kin-cards">${xs.map((x) => {
                const o = d.byId.get(x);
                const mom = BY_MOTHER.find(([, ys]) => ys.includes(x))?.[0];
                const me = `${node(d, x)}<small class="nb-mom-note">${mom ? `أمه${o.f ? 'ا' : ''} ${esc(d.byId.get(mom).short)}` : 'لم تُذكر أمه'}</small>`;
                return famCard(me, [], (o.children || []).map((k) => node(d, k, 'sm')), { single: o.f ? 'أولادها' : 'أولاده' });
              }).join('')}</div>`).join('')}
          </div>
        </div>
      <div class="nb-par nb-ab">${node(d, 'abdullah')}</div>
      <div class="nb-par nb-mat">${node(d, 'amina')}</div>
    </div>

    <div class="nb-row"><div data-a="self">${node(d, 'prophet', 'self')}</div></div>

    <div class="nb-row">
      <div class="nb-box" data-a="wives">
        <span class="nb-cap">زوجاته</span>
        <div class="nb-wrap">${d.byId.get('prophet').spouses.map((w) => node(d, w)).join('')}${node(d, 'mariya', 'concubine')}</div>
      </div>
    </div>

    <div class="nb-row nb-kids">
      <div class="nb-box" data-a="kids-khadija"><span class="nb-cap">أولاده من خديجة</span>
        <span class="nb-sub">بنوه</span>
        <div class="nb-wrap">${of('khadija').filter((k) => !d.byId.get(k).f).map((k) => node(d, k)).join('')}</div>
        <span class="nb-sub">بناته وأزواجهن وأولادهن</span>
        <div class="nb-cards nb-daughters">${DAUGHTERS.map(daughterCard).join('')}</div>
      </div>
      <div class="nb-box nb-kids-side" data-a="kids-mariya"><span class="nb-cap">ومن مارية</span>
        <div class="nb-cards">${of('mariya').map((k) => famCard(node(d, k))).join('')}</div>
      </div>
    </div>
  </div>`;
}

// الخطوط: من أسفل العنصر الأول إلى أعلى الثاني
const EDGES = [
  ['chain', 'hashim'], ['hashim', 'pgp'], ['pgp', 'kin'], ['pgp', 'id:abdullah'], ['mgp', 'id:amina'],
  ['id:abdullah', 'id:amina', 'h'], ['pair:abdullah:amina', 'self'], ['self', 'wives'], ['id:khadija', 'kids-khadija'], ['id:mariya', 'kids-mariya'],
];
function drawLines(tree) {
  const svg = tree.querySelector('.nb-lines');
  const box = tree.getBoundingClientRect();
  const el = (k) => {
    if (k.startsWith('id:')) return tree.querySelector(`.nb-couple [data-id="${k.slice(3)}"], .nb-par [data-id="${k.slice(3)}"], .nb-box [data-id="${k.slice(3)}"]`);
    if (k.startsWith('kid:')) return tree.querySelector(`[data-a^="kids-"] [data-id="${k.slice(4)}"]`);
    return tree.querySelector(`[data-a="${k}"]`);
  };
  const vis = (e) => e && e.offsetParent !== null;
  const narrow = box.width < 620;
  const rect = (k) => {
    if (k.startsWith('pair:')) {
      const [, a, b] = k.split(':');
      const A = el('id:' + a), Bn = el('id:' + b);
      if (!vis(A) || !vis(Bn)) return null;
      const ra = A.getBoundingClientRect(), rb = Bn.getBoundingClientRect();
      const x = (ra.left + ra.right + rb.left + rb.right) / 4, y = (ra.top + ra.bottom) / 2;
      return { r: { left: x, right: x, width: 0, top: y, bottom: y }, row: A.closest('.nb-row') };
    }
    const e = el(k);
    return vis(e) ? { r: e.getBoundingClientRect(), row: e.closest('.nb-row') } : null;
  };
  let out = '';
  for (const [a, b, kind] of EDGES) {
    const A = rect(a), Bq = rect(b);
    if (!A || !Bq) continue;
    if (b === 'kin' && narrow) continue; // في الشاشة الضيقة يأتي صندوق الأعمام تحت الوالدين
    const ra = A.r, rb = Bq.r;
    if (kind === 'h') { // رابط الزواج بين عنصرين متجاورين
      const [r1, r2] = ra.left < rb.left ? [ra, rb] : [rb, ra];
      const y = (ra.top + ra.bottom) / 2 - box.top;
      out += `<path class="tie" d="M${r1.right - box.left} ${y}H${r2.left - box.left}"/>`;
      continue;
    }
    const x1 = ra.left + ra.width / 2 - box.left, y1 = ra.bottom - box.top;
    const x2 = rb.left + rb.width / 2 - box.left, y2 = rb.top - box.top;
    // ينعطف الخط في الفراغ بين الصفين، لا تحت العنصر مباشرة، حتى لا يمر بصندوق مجاور
    const rowB = A.row && A.row !== Bq.row ? A.row.getBoundingClientRect().bottom - box.top : null;
    const ym = rowB != null && y2 > rowB + 6 ? rowB + (y2 - rowB) / 2 : Math.min(y1 + 16, (y1 + y2) / 2);
    const r = Math.max(0, Math.min(8, Math.abs(x2 - x1) / 2, (y2 - ym) / 2, (ym - y1)));
    const s = Math.sign(x2 - x1);
    out += Math.abs(x2 - x1) < 1
      ? `<path d="M${x1} ${y1}V${y2}"/>`
      : `<path d="M${x1} ${y1}V${ym - r}Q${x1} ${ym} ${x1 + s * r} ${ym}H${x2 - s * r}Q${x2} ${ym} ${x2} ${ym + r}V${y2}"/>`;
  }
  svg.setAttribute('width', box.width);
  svg.setAttribute('height', box.height);
  svg.innerHTML = out;
}

// ---------- لوحة الاسم المختار (صغيرة) ----------
function panelHTML(d, pid, id) {
  const p = d.byId.get(id);
  return `<div class="nb-panel-in">
    <div class="nb-panel-row">
      <b>${esc(p.short)}</b>${p.rel ? `<span class="nb-rel">${esc(p.rel)}</span>` : ''}
      <a class="nb-go" href="${pHref(pid, id)}">التفاصيل ${icon('chevronNext')}</a>
      <button class="nb-x" type="button" data-clear aria-label="إلغاء الاختيار">${icon('close')}</button>
    </div>
  </div>`;
}
// وسم القرابة فوق كل قريب مباشر، بالنسبة إلى الاسم المختار
const tagOf = (p, kin, sel) => (sel.parents || []).includes(kin.id) ? (kin.f ? 'أمه' : 'أبوه')
  : (sel.spouses || []).includes(kin.id) ? (kin.f ? 'زوجته' : 'زوجها') : (kin.f ? 'بنته' : 'ابنه');

function method(d) {
  const b = d.book;
  return `<div class="guide">
    <h3>المصدر</h3>
    <p>كتاب «${esc(b.title)}» لـ${esc(b.author)} (ت ${esc(b.died)})، تحقيق ${esc(b.editor)}، ${esc(b.publisher)}، الطبعة ${esc(b.edition)}. أخذنا نصه من <a href="${esc(b.shamela)}" target="_blank" rel="noopener">المكتبة الشاملة</a>، وهو المصدر الوحيد لهذا المشروع.</p>
    <h3>كيف بنينا الشجرة؟</h3>
    <ul class="guide-bullets">
      <li>الأسماء والقرابات مأخوذة مما ذكره الكتاب. أما ترتيب الشجرة وعبارات الصلة مثل «عمّه» و«جدّه الرابع» فمن عملنا للتوضيح.</li>
      <li>الشجرة الأساسية تعرض الأقارب إلى الدرجة الثالثة، والزوجات، والأولاد، وأزواج البنات، والأحفاد. والشجرة الكاملة تضيف عمود النسب إلى عدنان، وأمهات الأعمام، وأبناء العمومة.</li>
      <li>في صفحة كل اسم ننقل ما في الكتاب عنه بنصه، ونتحقق آليًا من مطابقة كل فقرة لنص الكتاب، ونلوّن اسم صاحب الصفحة حيث ورد.</li>
      <li>الأرقام الصغيرة في الدوائر ترتيب نصّ عليه الكتاب: الزوجات على سياقه (خديجة، ثم سودة، ثم عائشة…)، وأزواج البنات على ترتيب زواجهن، وأولاد أبي طالب على ما ذكره من أعمارهم. وإذا لم يذكر الكتاب إلا الأكبر وضعنا له رقم 1 وحده وتركنا الباقين بلا ترقيم، كالحارث في الأعمام وزينب في البنات. وما لم يذكر الكتاب ترتيبه لم نرقّمه، كأولاد النبي ﷺ الذكور.</li>
      <li>نعرض أبناء العمومة (الدرجة الرابعة) في «الشجرة كاملة».</li>
      <li>لا نعرض ما في الكتاب عن الخيل، ولا ما خرج عن شجرة العائلة.</li>
      <li>الشجرة تكتب الاسم مختصرًا، والاسم الكامل في صفحته.</li>
    </ul>
  </div>`;
}

const mark = `<svg class="nb-mark" viewBox="0 0 120 44" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M60 12V22M24 22H96M24 22V32M60 22V32M96 22V32"/></g><circle cx="60" cy="8" r="6" fill="currentColor"/>${[24, 60, 96].map((x) => `<circle cx="${x}" cy="36" r="5" fill="var(--bg)" stroke="currentColor" stroke-width="2"/>`).join('')}</svg>`;

const MODE_KEY = 'maeen.nasab.full';
// العرض: '0' الأساسية، '1' الكاملة، 'c' شجرة الخلفاء
const getView = () => { try { const v = localStorage.getItem(MODE_KEY); return v === '1' || v === 'c' ? v : '0'; } catch { return '0'; } };
const setView = (v) => { try { localStorage.setItem(MODE_KEY, v); } catch { /* لا شيء */ } };

// ---------- شجرة الخلفاء الأربعة ----------
let C_PID = '';
function cNode(x, extra = '') {
  const cls = x.cls === 'prophet' ? ' self' : x.cls === 'caliph' ? ' caliph' : x.wife ? ' wife' : '';
  const inner = `${x.n ? `<span class="nb-n">${x.n}</span>` : ''}${esc(x.name)}${x.note && !x.kids ? `<small class="nb-note2">${esc(x.note)}</small>` : ''}`;
  return x.id ? `<a class="nb-node link${cls}${extra}" href="${pHref(C_PID, x.id)}">${inner}</a>` : `<span class="nb-node${cls}${extra}">${inner}</span>`;
}
function ocTree(x) {
  // الأبناء يُعكسون لأن الشجرة تُرسم من اليسار، فيظهر الأول في اليمين
  const kids = x.kids ? `<ul>${[...x.kids].reverse().map(ocTree).join('')}</ul>` : '';
  return `<li><div class="oc-cell">${cNode(x)}${x.note && x.kids ? `<small class="oc-note">${esc(x.note)}</small>` : ''}</div>${kids}</li>`;
}
function caliphsHTML(d, pid) {
  C_PID = pid;
  const c = d.caliphs;
  const fam = (f) => famCard(cNode({ name: f.name, cls: 'caliph' }),
    f.spouses.map((sp) => ({ html: cNode(sp), kids: (sp.kids || []).map((k) => cNode(k, ' sm')) })),
    (f.kids || []).map((k) => cNode(k, ' sm')), { single: 'وأولاد آخرون' });
  return `<section class="nb-caliphs" aria-label="شجرة الخلفاء الأربعة">
    <div class="oc-scroll"><div class="oc"><ul>${ocTree(c.tree)}</ul></div></div>
    <p class="nb-famnote"><span class="lg-c"></span>الخلفاء الأربعة <span class="lg-p"></span>النبي ﷺ. السلاسل كما ذكرها الكتاب في أول باب كل خليفة، ونسب عمر على أول ما ذكره فيه.</p>
    <h2 class="mt-h2 nb-c-h">أسرهم</h2>
    <div class="nb-cards nb-c-fams">${c.families.map(fam).join('')}</div>
    <p class="nb-famnote">الأزواج هنا من نص الكتاب على أنهن أمهات أولاد بأعيانهم، ثم «أولاد آخرون» لم يُسمِّ الكتاب أمهاتهم في هذا الموضع. الرقم في أزواج عثمان ترتيب نص عليه الكتاب، والذهبي لزوجات النبي ﷺ.</p>
  </section>`;
}

export async function nasabHome(ctx) {
  const pid = ctx.params.id;
  const [project, d] = await Promise.all([getProject(pid), getNasab(pid)]);
  if (!project) return null;
  const view = getView();
  return {
    title: project.title,
    back: { href: href('/'), label: 'الرئيسية' },
    html: `
      <section class="nb-hero">
        ${mark}
        <h1 class="nb-title" data-collapse>${esc(project.title).replace('ﷺ', '<span class="pbuh">ﷺ</span>')}</h1>
        <p class="nb-tag">اضغط على أي اسم ليتضح أقاربه وصلته بالنبي ﷺ، ثم افتح صفحته لتقرأ ترجمته.</p>
        <button class="guide-btn" type="button" data-guide>${icon('info')}<span>المصدر والمنهج</span></button>
        <div class="mt-seg nb-seg" role="radiogroup" aria-label="تفصيل الشجرة">
          <button type="button" role="radio" data-full="0" aria-checked="${view === '0'}"><span class="w">الشجرة </span>الأساسية</button>
          <button type="button" role="radio" data-full="1" aria-checked="${view === '1'}"><span class="w">الشجرة </span>كاملة</button>
          <button type="button" role="radio" data-full="c" aria-checked="${view === 'c'}">الخلفاء الأربعة</button>
        </div>
      </section>
      <div class="nb-scroll${view === '1' ? ' is-full' : ''}" data-scroll${view === 'c' ? ' hidden' : ''}>${treeHTML(d)}</div>
      <div data-caliphs${view === 'c' ? '' : ' hidden'}>${caliphsHTML(d, pid)}</div>
      <div class="nb-panel glass" data-panel hidden></div>`,
    mount(root) {
      const scroll = root.querySelector('[data-scroll]');
      const tree = root.querySelector('[data-tree]');
      const panel = root.querySelector('[data-panel]');
      document.body.append(panel); // خارج الصفحة المتحركة حتى يثبت في أسفل الشاشة
      const redraw = () => requestAnimationFrame(() => drawLines(tree));
      redraw();
      const ro = new ResizeObserver(redraw);
      ro.observe(tree);
      document.fonts?.ready.then(redraw);

      const centerOc = () => requestAnimationFrame(() => {
        const sc = root.querySelector('.oc-scroll');
        if (!sc || sc.scrollWidth <= sc.clientWidth) return;
        sc.scrollLeft = (getComputedStyle(sc).direction === 'rtl' ? -1 : 1) * (sc.scrollWidth - sc.clientWidth) / 2;
      });
      if (view === 'c') centerOc();
      root.querySelector('[data-guide]').addEventListener('click', () => sheet({ title: 'المصدر والمنهج', body: method(d) }));
      root.querySelector('.nb-seg').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const v = b.dataset.full;
        setView(v);
        scroll.hidden = v === 'c';
        root.querySelector('[data-caliphs]').hidden = v !== 'c';
        scroll.classList.toggle('is-full', v === '1');
        if (v === 'c') { clear(); centerOc(); }
        root.querySelectorAll('.nb-seg button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        redraw();
      });

      const clear = () => {
        tree.classList.remove('has-sel');
        tree.querySelectorAll('.nb-node').forEach((n) => { n.classList.remove('sel', 'kin', 'onpath'); delete n.dataset.tag; });
        panel.hidden = true;
      };
      const select = (id) => {
        const p = d.byId.get(id);
        const kin = new Set([...(p.parents || []), ...(p.children || []), ...(p.spouses || [])]);
        const path = new Set(pathTo(d, id));
        tree.classList.add('has-sel');
        tree.querySelectorAll('.nb-node').forEach((n) => {
          const x = n.dataset.id;
          n.classList.toggle('sel', x === id);
          n.classList.toggle('kin', kin.has(x));
          n.classList.toggle('onpath', path.has(x) && x !== id && !kin.has(x));
          if (kin.has(x)) n.dataset.tag = tagOf(null, d.byId.get(x), p); else delete n.dataset.tag;
        });

        panel.innerHTML = panelHTML(d, pid, id);
        panel.hidden = false;
        // إن غطّت اللوحة الاسم المختار، مرّر الصفحة حتى يظهر فوقها
        const r = [...tree.querySelectorAll('.nb-node.sel')].find((n) => n.offsetParent)?.getBoundingClientRect();
        const limit = panel.getBoundingClientRect().top - 24;
        if (r && (r.bottom > limit || r.top < 70)) window.scrollBy({ top: r.top - Math.max(90, (limit - r.height) / 2), behavior: 'smooth' });
      };
      tree.addEventListener('click', (e) => {
        const n = e.target.closest('.nb-node');
        if (!n) return;
        if (n.classList.contains('sel')) clear(); else select(n.dataset.id);
      });
      panel.addEventListener('click', (e) => { if (e.target.closest('[data-clear]')) clear(); });
      const onDoc = (e) => { if (!panel.hidden && !panel.contains(e.target) && !e.target.closest('.nb-node')) clear(); };
      document.addEventListener('click', onDoc);
      const onKey = (e) => { if (e.key === 'Escape' && !panel.hidden && !document.querySelector('.sheet')) clear(); };
      document.addEventListener('keydown', onKey);
      return () => { ro.disconnect(); document.removeEventListener('keydown', onKey); document.removeEventListener('click', onDoc); panel.remove(); };
    },
  };
}

// ---------- شجرة أسرة الشخص كما في ترجمته ----------
function familyHTML(d, pid, p) {
  const fam = p.family;
  const one = (x, cls = '') => {
    const inner = `${x.n ? `<span class="nb-n">${x.n}</span>` : ''}${esc(x.name)}${x.note ? `<small class="nb-note2">${esc(x.note)}</small>` : ''}`;
    const c = `nb-node${cls ? ' ' + cls : ''}${x.self ? ' self-sm' : ''}${x.wife ? ' wife' : ''}`;
    return x.id && !x.self ? `<a class="${c} link" href="${pHref(pid, x.id)}">${inner}</a>` : `<span class="${c}">${inner}</span>`;
  };
  const member = (x) => x.spouses || x.kids
    ? famCard(one(x), (x.spouses || []).map((sp) => ({ html: one(sp), kids: (sp.kids || []).map((k) => one(k, 'sm')) })), (x.kids || []).map((k) => one(k, 'sm')), { single: x.kidsLabel || 'أولاده', many: (x.spouses || []).length >= 2 })
    : null;
  const top = fam.top.length === 2
    ? `<div class="nb-couple" data-a="top">${one(fam.top[0])}${RINGS}${one(fam.top[1])}</div>`
    : fam.top.length ? `<div class="nb-mom" data-a="top">${one(fam.top[0])}${fam.topNote ? `<span class="nb-cap">${esc(fam.topNote)}</span>` : ''}</div>` : '';
  return `<section class="nb-famtree" aria-labelledby="h-fam">
    <h2 id="h-fam" class="mt-h2">${p.f ? 'أسرتها' : 'أسرته'}</h2>
    <div class="nb-tree nb-mini" data-tree>
      <svg class="nb-lines" aria-hidden="true"></svg>
      ${top ? `<div class="nb-row">${top}</div>` : ''}
      <div class="nb-row nb-fgroups">${fam.groups.map((g, gi) => {
        const cards = g.members.map(member).filter(Boolean);
        const chips = g.members.filter((x) => !member(x)).map((x) => one(x));
        const many = g.members.some((x) => (x.spouses || []).length >= 2);
        return `<div class="nb-box nb-fgroup${many ? ' full' : cards.length >= 3 ? ' wide' : ''}" data-a="g${gi}"${g.nolink ? ' data-nolink' : ''}>
          <div class="nb-fhead">${g.head ? one(g.head, 'par') : ''}<span class="nb-cap">${esc(g.label)}</span></div>
          ${cards.length ? `<div class="nb-cards">${cards.join('')}</div>` : ''}
          ${chips.length ? `<div class="nb-wrap">${chips.join('')}</div>` : ''}
        </div>`;
      }).join('')}</div>
    </div>
    <p class="nb-famnote">الأسماء والصلات من ترجمته في الكتاب، والرسم من عملنا. الأرقام ترتيب الأزواج كما ذكره الكتاب، واللون الذهبي لزوجات النبي ﷺ.</p>
  </section>`;
}
function drawFamily(root, fam) {
  const tree = root.querySelector('.nb-mini');
  if (!tree) return () => {};
  const draw = () => {
    const svg = tree.querySelector('.nb-lines'), box = tree.getBoundingClientRect();
    const topEl = tree.querySelector('[data-a="top"]');
    if (!topEl || box.width < 620) { svg.innerHTML = ''; return; }
    const mom = topEl.getBoundingClientRect();
    const x1 = mom.left + mom.width / 2 - box.left, y1 = mom.bottom - box.top;
    let out = '';
    fam.groups.forEach((g, i) => {
      const el = tree.querySelector(`[data-a="g${i}"]`);
      if (el.hasAttribute('data-nolink')) return;
      const r = el.getBoundingClientRect();
      const x2 = r.left + r.width / 2 - box.left, y2 = r.top - box.top, ym = (y1 + y2) / 2;
      out += Math.abs(x2 - x1) < 1 ? `<path d="M${x1} ${y1}V${y2}"/>` : `<path d="M${x1} ${y1}V${ym}H${x2}V${y2}"/>`;
    });
    svg.setAttribute('width', box.width); svg.setAttribute('height', box.height); svg.innerHTML = out;
  };
  const ro = new ResizeObserver(() => requestAnimationFrame(draw));
  ro.observe(tree);
  document.fonts?.ready.then(draw);
  return () => ro.disconnect();
}

// ---------- صفحة الاسم ----------
export async function nasabPerson(ctx) {
  const pid = ctx.params.id;
  const [project, d] = await Promise.all([getProject(pid), getNasab(pid)]);
  const p = d.byId.get(ctx.params.person);
  if (!project || !p) return null;
  const chips = (ids, num, noWifeN) => ids.map((x, i) => {
    if (!d.byId.has(x)) return `<span class="nb-chip plain">${esc(x)}</span>`;
    const o = d.byId.get(x);
    const n = num ? (ids.length > 1 ? i + 1 : null) : (noWifeN && o.tier === 'wife' ? null : o.n);
    return `<a class="nb-chip${o.f ? ' f' : ''}" href="${pHref(pid, x)}">${n ? `<span class="nb-n">${n}</span>` : ''}${esc(o.short)}</a>`;
  }).join('');
  const isWife = p.tier === 'wife';
  const kids = p.children || [];
  const rels = [];
  if (p.parents?.length) rels.push(['والداه', chips(p.parents)]);
  if (p.id === 'prophet') rels.push(['زوجاته', chips([...p.spouses, 'mariya'])]);
  else if (p.spouses?.length) rels.push([p.f ? (p.spouses.length > 1 ? 'أزواجها' : 'زوجها') : (p.spouses.length > 1 ? 'زوجاته' : 'زوجته'), chips(p.spouses, p.f)]);
  if (isWife && p.id !== 'mariya') rels.push(['أزواجها قبله ﷺ', p.before ? chips(p.before) : `<span class="nb-none">${esc(p.beforeNote || 'لم يذكر الكتاب لها زوجًا قبله')}</span>`]);
  if (isWife) rels.push(['أولادها منه ﷺ', kids.length ? chips(kids, false, true) : '<span class="nb-none">لم يكن لها منه ولد</span>']);
  else if (kids.length) rels.push([p.f ? 'أولادها' : 'أولاده', chips(kids, false, true)]);
  const bdRow = (kind, label) => {
    const xs = (p.bd || []).filter((b) => b.kind === kind);
    if (xs.length) rels.push([label, xs.map((b) => `<p class="nb-bd-q">${b.alt ? '<span class="nb-bd-or">وقيل</span>' : ''}«${esc(b.text)}»</p>`).join(''), 'nb-bd']);
  };
  bdRow('b', p.f ? 'مولدها' : 'مولده');
  bdRow('d', p.f ? 'وفاتها' : 'وفاته');
  const path = p.id === 'prophet' ? [] : pathTo(d, p.id);
  const body = (p.text || []).map((t) => `<p class="${t.poem ? 'nb-poem' : ''}">${t.html}</p>`).join('');
  return {
    title: p.short,
    back: { href: href(`/project/${pid}`), label: project.title },
    html: `
      <header class="nb-person-head">
        <a class="nb-eyebrow" href="${href(`/project/${pid}`)}">${esc(project.title)}</a>
        <h1 data-collapse>${esc(p.full)}</h1>
        ${p.rel ? `<span class="nb-rel big">${esc(p.rel)}</span>` : ''}
        ${path.length > 1 ? `<p class="nb-path" aria-label="الصلة">${path.map((x) => x === p.id ? `<span>${esc(d.byId.get(x).short)}</span>` : `<a href="${pHref(pid, x)}">${esc(d.byId.get(x).short)}</a>`).join('<i aria-hidden="true">←</i>')}</p>` : ''}
      </header>
      ${rels.length ? `<section class="nb-rels">${rels.map(([l, h, cls]) => cls ? `<div class="${cls}"><span class="nb-cap">${l}</span>${h}</div>` : `<div><span class="nb-cap">${l}</span><div class="nb-wrap">${h}</div></div>`).join('')}</section>` : ''}
      ${p.family ? familyHTML(d, pid, p) : ''}
      ${p.note ? `<p class="nb-note"><span class="mt-tags">تلخيص</span>${esc(p.note)}</p>` : ''}
      <section aria-labelledby="h-said">
        <h2 id="h-said" class="mt-h2">${p.f ? 'ترجمتها' : 'ترجمته'}</h2>
        <blockquote class="nb-said prose">${body}</blockquote>
      </section>`,
    mount(root) { return p.family ? drawFamily(root, p.family) : undefined; },
  };
}
