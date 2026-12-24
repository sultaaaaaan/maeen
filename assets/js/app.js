// نقطة الدخول: الهيكل العام (شريط التنقل + شريط التبويب العائم)، وتشغيل الصفحات.
import { icon } from './core/icons.js';
import { esc } from './core/util.js';
import { route, resolve, href } from './core/router.js';
import { applyPrefs, closeSheet, emptyState } from './core/ui.js';
import { getConfig, getProject } from './core/content.js';

import { home } from './views/home.js';
import { projectView } from './views/project.js';
import { bookView } from './views/book.js';
import { reader } from './views/reader.js';
import { mineView } from './views/saved.js';
import { settings } from './views/settings.js';
import { about } from './views/about.js';
import { editionsIndex, bookEditions } from './views/editions.js';
import { termsHome, termView } from './views/mustalah.js';
import { nasabHome, nasabPerson } from './views/nasab.js';
import { peopleIndex, personView, tribesView, compareView, treeView } from './views/people.js';

route('/', home);
route('/project/:id', async (ctx) => {
  const p = await getProject(ctx.params.id);
  if (p?.datasets?.includes('people')) return peopleIndex(ctx);
  if (p?.datasets?.includes('editions')) return editionsIndex(ctx);
  if (p?.datasets?.includes('terms')) return termsHome(ctx);
  if (p?.datasets?.includes('nasab')) return nasabHome(ctx);
  return projectView(ctx);
});
route('/book/:id', bookView);
route('/read/:bookId/:sectionId', reader);
route('/settings', settings);
route('/about', about);
route('/project/:id/people', peopleIndex); // رابط قديم
route('/project/:id/person/:n', personView);
route('/project/:id/tribes', tribesView);
route('/project/:id/compare', compareView);
route('/project/:id/tree', treeView);
route('/project/:id/mine', mineView);
route('/project/:id/b/:book', bookEditions);
route('/project/:id/t/:term', termView);
route('/project/:id/p/:person', nasabPerson);

const TABS = [
  { path: '/', label: 'المشاريع', icon: 'project', match: (p) => p === '/' || p.startsWith('/project') || p.startsWith('/book') || p.startsWith('/read') },
  { path: '/settings', label: 'الإعدادات', icon: 'gear', match: (p) => p.startsWith('/settings') || p.startsWith('/about') },
];
// عمق كل مسار لتحديد اتجاه حركة الانتقال (دخول أو رجوع)
const depth = (p) => (p.startsWith('/read') || /\/person\//.test(p) ? 3 : p.startsWith('/book') || /\/(tribes|compare|tree|mine|t|b|p)\//.test(p + '/') ? 2 : p.startsWith('/project') || p.startsWith('/about') ? 1 : 0);

function shell(cfg) {
  document.getElementById('app').innerHTML = `
    <a class="skip-link" href="#main">تخطَّ إلى المحتوى</a>
    <header class="navbar" data-navbar>
      <div class="nav-start" data-nav-start></div>
      <div class="nav-title" data-nav-title aria-hidden="true"></div>
      <div class="nav-end"></div>
    </header>
    <main id="main" class="main" tabindex="-1"></main>
    <div class="tabdock" data-tabdock>
      <nav class="tabbar glass" aria-label="التنقل الرئيسي">
        ${TABS.map((t) => `<a class="tab" href="${href(t.path)}" data-tab="${t.path}">${icon(t.icon)}<span>${esc(t.label)}</span></a>`).join('')}
      </nav>
    </div>`;
  document.documentElement.dataset.site = cfg.siteName;
}

function markTabs(path) {
  document.querySelectorAll('[data-tab]').forEach((a) => {
    const t = TABS.find((x) => x.path === a.dataset.tab);
    const on = t ? t.match(path) : path.startsWith(a.dataset.tab);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

// ---------- شريط التنقل: زر الرجوع والعنوان المنطوي ----------
let collapseObserver = null;
function setupNavbar(view) {
  const bar = document.querySelector('[data-navbar]');
  const start = bar.querySelector('[data-nav-start]');
  bar.querySelector('[data-nav-title]').textContent = view.title || '';
  start.innerHTML = view.back
    ? `<a class="circle-btn glass back-btn" href="${view.back.href}" aria-label="رجوع إلى ${esc(view.back.label)}">${icon('chevronPrev')}</a>`
    : '';
  collapseObserver?.disconnect();
  bar.classList.remove('scrolled', 'always');
  const target = document.querySelector('#main [data-collapse]');
  if (!target) { if (view.title) bar.classList.add('always'); return; }
  collapseObserver = new IntersectionObserver(([e]) => {
    bar.classList.toggle('scrolled', !e.isIntersecting);
  }, { rootMargin: '-56px 0px 0px 0px' });
  collapseObserver.observe(target);
}

let cleanup = null;
let renderToken = 0;
let siteName = '';
let firstRender = true;
let lastPath = '/';

async function render({ keepScroll = false } = {}) {
  const token = ++renderToken;
  const main = document.getElementById('main');
  const { handler, params, query, path } = resolve();
  closeSheet(true);
  markTabs(path);
  const y = scrollY;

  let view = null, error = null;
  try { view = handler ? await handler({ params, query, refresh: (o) => render(o) }) : null; }
  catch (e) { error = e; console.error(e); }
  if (token !== renderToken) return; // تجاوزه تنقل أحدث

  cleanup?.(); cleanup = null;
  if (!view) {
    view = {
      title: error ? 'خطأ' : 'غير موجود',
      back: { href: href('/'), label: 'المشاريع' },
      html: emptyState(error
        ? { iconName: 'info', title: 'تعذّر تحميل الصفحة', text: 'حدث خطأ أثناء تحميل المحتوى. أعد المحاولة، وإن تكرر فالملف المطلوب غير متاح.', action: `<a class="btn" href="${href('/')}">العودة إلى المشاريع</a>` }
        : { iconName: 'search', title: 'الصفحة غير موجودة', text: 'الرابط غير صحيح أو أن المحتوى لم يعد متاحًا.', action: `<a class="btn" href="${href('/')}">العودة إلى المشاريع</a>` }),
    };
  }
  const dir = depth(path) < depth(lastPath) ? 'back' : 'forward';
  lastPath = path;
  main.innerHTML = `<div class="view" data-dir="${dir}">${view.html}</div>`;
  if (keepScroll) main.firstElementChild.style.animation = 'none';
  document.title = view.docTitle || view.title ? `${view.docTitle || view.title} · ${siteName}` : siteName;
  document.querySelector('[data-tabdock]').hidden = view.chrome === 'reader';
  const res = await view.mount?.(main.firstElementChild); // جذر الصفحة نفسها، يُستبدل عند التنقل فلا تتراكم المستمعات
  if (typeof res === 'function') cleanup = res;
  const restoreY = Number(main.firstElementChild.dataset.restoreY || 0);
  if (keepScroll) scrollTo(0, y);
  else if (restoreY) { main.firstElementChild.style.animation = 'none'; scrollTo(0, restoreY); }
  else if (!query.b) scrollTo(0, 0);
  setupNavbar(view);
  // نقل التركيز إلى المحتوى بعد التنقل فقط (لقارئات الشاشة)، لا عند أول تحميل
  if (!firstRender && !keepScroll && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
  firstRender = false;
}

async function boot() {
  applyPrefs();
  let cfg;
  try { cfg = await getConfig(); }
  catch (e) {
    document.getElementById('app').innerHTML = `<main class="main">${emptyState({ iconName: 'info', title: 'تعذّر تحميل إعدادات الموقع', text: 'تأكد من تشغيل الموقع عبر خادم ويب (وليس بفتح الملف مباشرة). انظر README.' })}</main>`;
    console.error(e);
    return;
  }
  siteName = cfg.siteName;
  const thm = document.getElementById('thmanyah-css');
  if (thm) thm.disabled = !cfg.thmanyahFont;
  shell(cfg);
  addEventListener('hashchange', () => render());
  if (!location.hash) history.replaceState(null, '', href('/'));
  await render();
  document.documentElement.classList.add('ready');
}

boot();
