import { icon, logo } from '../core/icons.js';
import { esc, arNum } from '../core/util.js';
import { href } from '../core/router.js';
import { getProjects, getBooks, getConfig, flatToc } from '../core/content.js';
import { lastReading, getPrefs, setPref } from '../core/store.js';
import { applyPrefs } from '../core/ui.js';
import { getPeopleData } from '../core/people.js';
import { projectCard } from './parts.js';
import { getEditionsData } from './editions.js';
import { getTermsData } from './mustalah.js';
import { getNasab } from './nasab.js';

export async function home() {
  const [cfg, projects, books] = await Promise.all([getConfig(), getProjects(), getBooks()]);
  const counts = await Promise.all(projects.map(async (p) => {
    if (p.datasets?.includes('people')) {
      const d = await getPeopleData(p.id).catch(() => null);
      return d ? { n: d.people.length, label: 'ترجمة' } : null;
    }
    if (p.datasets?.includes('editions')) {
      const d = await getEditionsData(p.id).catch(() => null);
      return d ? { n: d.books.length, label: 'كتاب' } : null;
    }
    if (p.datasets?.includes('terms')) {
      const d = await getTermsData(p.id).catch(() => null);
      return d ? { n: d.terms.length, label: 'مصطلحًا' } : null;
    }
    if (p.datasets?.includes('nasab')) {
      const d = await getNasab(p.id).catch(() => null);
      return d ? { n: d.people.length, label: 'اسمًا' } : null;
    }
    return { n: books.filter((b) => b.project === p.id).length, label: 'مصدرًا' };
  }));

  const recent = lastReading()
    .map((r) => ({ ...r, book: books.find((b) => b.id === r.bookId) }))
    .filter((r) => r.book && !r.book.demo)
    .slice(0, 3);

  const theme = getPrefs().theme || 'system';
  return {
    title: '',
    html: `
      <section class="brand-hero" data-collapse>
        <div class="app-icon">${logo(64)}</div>
        <div class="brand-text">
          <div class="brand-row">
            <h1 class="brand-name">${esc(cfg.siteName)}</h1>
            <button type="button" class="about-q" data-about aria-expanded="false" aria-controls="about-pop" aria-label="من نحن؟">؟</button>
          </div>
          ${cfg.siteVerse ? `<p class="brand-verse"><span class="ayah"><span class="orn">﴿</span>${esc(cfg.siteVerse.text)}<span class="orn">﴾</span></span> <span class="ayah-ref">[${esc(cfg.siteVerse.ref)}]</span></p>` : `<p class="brand-tag">${esc(cfg.siteTagline)}</p>`}
        </div>
        <div class="theme-switch glass" role="radiogroup" aria-label="السمة" data-theme-switch>
          ${[['light', 'sun', 'فاتح'], ['system', 'auto', 'تلقائي'], ['dark', 'moon', 'داكن']].map(([v, ic, l]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${theme === v}" aria-label="${l}" title="${l}">${ic === 'auto' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>' : icon(ic)}</button>`).join('')}
        </div>
        <div class="about-pop glass" id="about-pop" role="dialog" aria-label="من نحن" hidden>
          <p>اثنان من طلبة العلم، هدفنا أن نقرّب كتب العلم لمن يطلبها. نبني في «مَعين» مشاريع وأدوات معرفية لطلبة العلم الشرعي، ننقل فيها عن الكتب بأمانة، ونُحيل كل معلومة إلى موضعها، ونترك للقارئ أن ينظر ويفهم.</p>
          <p class="about-sign">نسأل الله الإخلاص والسداد.</p>
        </div>
      </section>

      <section class="section" aria-labelledby="h-projects">
        <div class="section-head"><h2 class="section-title" id="h-projects">المشاريع</h2></div>
        <div class="grid grid-cards">${projects.map((p, i) => projectCard(p, counts[i])).join('')}</div>
      </section>

      ${recent.length ? `
      <section class="section" aria-labelledby="h-continue">
        <div class="section-head"><h2 class="section-title" id="h-continue">تابع القراءة</h2></div>
        <ul class="list">${recent.map(({ book, read, last }) => {
          const toc = flatToc(book);
          const sec = toc.find((t) => t.id === last.sectionId);
          const pct = toc.length ? Math.round((read.length / toc.length) * 100) : 0;
          return `<li><a class="row" href="${href(`/read/${book.id}/${last.sectionId}`)}"><span class="grow">
            <span class="row-title">${esc(sec?.title || '')}</span><span class="row-sub">${esc(book.title)} · ${arNum(pct)}٪</span></span>${icon('chevron', 'class="chev"')}</a></li>`;
        }).join('')}</ul>
      </section>` : ''}`,
    mount: (root) => {
      const btn = root.querySelector('[data-about]');
      const pop = root.querySelector('#about-pop');
      const setOpen = (o) => { pop.hidden = !o; btn.setAttribute('aria-expanded', String(o)); };
      btn.addEventListener('click', () => setOpen(pop.hidden));
      const outside = (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) setOpen(false); };
      const esc_ = (e) => { if (e.key === 'Escape' && !pop.hidden) { setOpen(false); btn.focus(); } };
      document.addEventListener('pointerdown', outside);
      document.addEventListener('keydown', esc_);
      const sw = root.querySelector('[data-theme-switch]');
      sw.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        setPref('theme', b.dataset.v); applyPrefs();
        sw.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      });
      return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc_); };
    },
  };
}
