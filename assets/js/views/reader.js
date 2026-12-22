// القارئ: عرض أقسام الكتاب مع الاستشهاد، والتمييز بين النص والملخّص، وحفظ التقدم.
import { icon } from '../core/icons.js';
import { esc, arNum } from '../core/util.js';
import { href, go } from '../core/router.js';
import { getBook, getSection, flatToc, isReadable, blockText } from '../core/content.js';
import { getPrefs, setPref, markVisited, markRead, isBookmarked, toggleBookmark } from '../core/store.js';
import { stripTashkeel, findRanges, queryTerms } from '../core/arabic.js';
import { citationText, locationFields, BLOCK_KINDS } from '../core/cite.js';
import { sheet, closeSheet, toast, copyText, applyPrefs, segmented, bindSegmented } from '../core/ui.js';

/** نص آمن مع إخفاء التشكيل (اختياريًا) وتمييز كلمات البحث */
function renderText(raw, terms, showTashkeel) {
  const text = showTashkeel ? raw : stripTashkeel(raw);
  if (!terms.length) return esc(text);
  const ranges = findRanges(text, terms);
  let out = '', pos = 0;
  for (const [s, e] of ranges) { out += esc(text.slice(pos, s)) + `<mark>${esc(text.slice(s, e))}</mark>`; pos = e; }
  return out + esc(text.slice(pos));
}

function kindLabel(type) {
  const k = BLOCK_KINDS[type];
  return k ? `<span class="blk-label">${icon(k.icon)}${esc(k.label)}${type === 'summary' ? ' — ليس من لفظ المؤلف' : ''}</span>` : '';
}

function renderBlock(block, n, ctx) {
  const t = (s) => renderText(s, ctx.terms, ctx.tashkeel);
  const cite = block.cite || block.sources
    ? `<button class="cite num" type="button" data-cite="${esc(block.id)}" aria-label="مصدر الفقرة ${arNum(n)}">${arNum(n)}</button>` : '';
  const id = `id="b-${esc(block.id)}" data-block="${esc(block.id)}"`;
  switch (block.type) {
    case 'heading': return `<h2 ${id} class="blk">${t(block.text)}</h2>`;
    case 'text': return `<p ${id} class="blk blk-text">${t(block.text)}${cite}</p>`;
    case 'list': return `<div ${id} class="blk blk-list"><ul class="prose-list">${block.items.map((it, i) => `<li>${t(it)}${i === block.items.length - 1 ? cite : ''}</li>`).join('')}</ul></div>`;
    case 'quote': case 'hadith': case 'ayah':
      return `<blockquote ${id} class="blk blk-${block.type}">${kindLabel(block.type)}<p>${t(block.text)}${cite}</p></blockquote>`;
    case 'summary': return `<aside ${id} class="blk blk-summary">${kindLabel('summary')}<p>${t(block.text)}${cite}</p></aside>`;
    case 'note': return `<aside ${id} class="blk blk-note">${kindLabel('note')}<p>${t(block.text)}</p></aside>`;
    default: return '';
  }
}

export async function reader({ params, query, refresh }) {
  const book = await getBook(params.bookId);
  if (!book || !isReadable(book)) return null;
  const toc = flatToc(book);
  const idx = toc.findIndex((t) => t.id === params.sectionId);
  if (idx === -1) return null;
  const section = await getSection(book.id, params.sectionId);
  const prev = toc[idx - 1], next = toc[idx + 1];
  const prefs = getPrefs();
  const ctx = { terms: query.q ? queryTerms(query.q) : [], tashkeel: prefs.tashkeel };
  const blocksById = Object.fromEntries(section.blocks.map((b) => [b.id, b]));

  let n = 0;
  const body = section.blocks.map((b) => renderBlock(b, (b.cite || b.sources) ? ++n : n, ctx)).join('');
  const sectionSaved = () => isBookmarked(book.id, section.id, null);

  const html = `
    <div class="reader-progress" aria-hidden="true"><span></span></div>
    <article class="reader" aria-labelledby="r-title">
      <header class="reader-head" data-collapse>
        <p class="reader-crumb">${esc(book.shortTitle || book.title)} · <span class="num">${arNum(idx + 1)} من ${arNum(toc.length)}</span></p>
        <h1 class="reader-title" id="r-title">${esc(section.title)}</h1>
      </header>
      ${book.demo ? `<div class="notice" style="margin-bottom:var(--s-6)">${icon('info')}<p><strong>محتوى تجريبي</strong> لاختبار القارئ — وثيقة المشروع، لا محتوى شرعي.</p></div>` : ''}
      <p class="reader-hint">النص أدناه منقول حرفيًا من «${esc(book.title)}» ما لم يُوسم بغير ذلك. المس الرقم بجوار الفقرة لعرض موضعها.</p>
      <div class="prose">${body}</div>
      <nav class="reader-nav" aria-label="التنقل بين الأقسام">
        ${prev ? `<a class="prev" href="${href(`/read/${book.id}/${prev.id}`)}"><span class="dir">السابق</span><span class="ttl">${esc(prev.title)}</span></a>` : '<span></span>'}
        ${next ? `<a class="next" href="${href(`/read/${book.id}/${next.id}`)}"><span class="dir">التالي</span><span class="ttl">${esc(next.title)}</span></a>` : `<a class="next" href="${href(`/book/${book.id}`)}"><span class="dir">انتهى الكتاب</span><span class="ttl">العودة إلى الفهرس</span></a>`}
      </nav>
      <div data-end-sentinel style="height:1px"></div>
    </article>
    <div class="reader-dock glass" role="toolbar" aria-label="أدوات القراءة">
      <button class="circle-btn" type="button" data-act="toc" aria-label="الفهرس">${icon('list')}</button>
      <button class="circle-btn" type="button" data-act="type" aria-label="إعدادات القراءة">${icon('textSize')}</button>
    </div>`;

  // ---------- بطاقة المصدر ----------
  function openCite(blockId) {
    const b = blocksById[blockId];
    if (!b) return;
    const kind = BLOCK_KINDS[b.type] || BLOCK_KINDS.text;
    const fields = b.cite ? locationFields(book, b.cite) : [];
    const srcLinks = (b.sources || []).map((sid) => {
      const i = section.blocks.findIndex((x) => x.id === sid);
      const sb = section.blocks[i];
      const nn = section.blocks.slice(0, i + 1).filter((x) => x.cite || x.sources).length;
      return sb ? `<li><button class="row" type="button" data-goto="${esc(sid)}"><span class="cite num" style="vertical-align:0;margin:0">${arNum(nn)}</span>
        <span class="grow row-sub" style="margin:0">${esc(blockText(sb).slice(0, 90))}…</span>${icon('chevron', 'class="chev"')}</button></li>` : '';
    }).join('');
    const saved = isBookmarked(book.id, section.id, b.id);
    const bodyHtml = `<div class="cite-card">
      <p style="text-align:center;margin-bottom:var(--s-4)"><span class="badge ${b.type === 'summary' ? '' : 'badge-tint'}">${icon(kind.icon)}${esc(kind.label)}</span>
        <span class="row-sub" style="margin-top:6px">${esc(kind.desc)}</span></p>
      <ul class="list">
        <li><div class="row"><span class="grow row-title">الكتاب</span><span class="row-value">${esc(book.title)}</span></div></li>
        ${book.author?.name ? `<li><div class="row"><span class="grow row-title">المؤلف</span><span class="row-value">${esc(book.author.name)}</span></div></li>` : ''}
        ${fields.map(([k, v]) => `<li><div class="row"><span class="grow row-title">${esc(k)}</span><span class="row-value num">${esc(v)}</span></div></li>`).join('')}
      </ul>
      ${b.type === 'summary' && srcLinks ? `<p class="group-header">مأخوذ من الفقرات</p><ul class="list">${srcLinks}</ul>` : ''}
      <div class="cite-actions">
        ${b.cite ? `<button class="btn" type="button" data-copy data-autofocus>${icon('copy')}نسخ الاستشهاد</button>` : ''}
      </div>
    </div>`;
    sheet({
      title: 'مصدر الفقرة', body: bodyHtml,
      onOpen(el) {
        el.querySelector('[data-copy]')?.addEventListener('click', async () => {
          toast((await copyText(citationText(book, b.cite))) ? 'نُسخ الاستشهاد' : 'تعذّر النسخ');
        });
        el.querySelector('[data-save-block]')?.addEventListener('click', (e) => {
          const on = toggleBookmark({ bookId: book.id, sectionId: section.id, blockId: b.id, excerpt: blockText(b) });
          e.currentTarget.setAttribute('aria-pressed', on);
          e.currentTarget.innerHTML = `${icon(on ? 'bookmarkFill' : 'bookmark')}${on ? 'محفوظة' : 'حفظ الفقرة'}`;
          toast(on ? 'حُفظت الفقرة' : 'أُزيلت من المحفوظات');
        });
        el.querySelectorAll('[data-goto]').forEach((btn) => btn.addEventListener('click', () => { closeSheet(); flash(btn.dataset.goto); }));
      },
    });
  }

  function flash(blockId) {
    const el = document.getElementById(`b-${blockId}`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.classList.add('flash');
    setTimeout(() => el.classList.remove('flash'), 1600);
  }

  function openToc() {
    sheet({
      title: book.title,
      body: `<ol class="list">${toc.map((t, i) => `<li><a class="row" href="${href(`/read/${book.id}/${t.id}`)}" ${t.id === section.id ? 'aria-current="page" style="color:var(--tint-text);font-weight:700"' : ''}>
        <span class="toc-num num">${arNum(i + 1)}</span><span class="grow row-title">${esc(t.title)}</span>${t.id === section.id ? icon('check', 'style="width:18px;height:18px;color:var(--tint)"') : ''}</a></li>`).join('')}</ol>`,
      onOpen(el) { el.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeSheet(true))); },
    });
  }

  function openType() {
    const p = getPrefs();
    sheet({
      title: 'إعدادات القراءة',
      body: `<div style="display:grid;gap:var(--s-5)">
        <div class="list"><div class="row"><div class="range">
          <span class="glyph" style="font-size:14px">ا</span>
          <input type="range" min="15" max="30" step="1" value="${p.readSize}" data-size aria-label="حجم خط القراءة" data-autofocus>
          <span class="glyph" style="font-size:24px">ا</span></div></div></div>
        <ul class="list">
          <li><div class="row"><span class="grow row-title">الخط</span>${segmented('readFont', [['thmanyah', 'ثمانية'], ['naskh', 'نسخ']], p.readFont, 'خط القراءة')}</div></li>
          <li><div class="row"><span class="grow row-title">التباعد</span>${segmented('leading', [['compact', 'متقارب'], ['comfortable', 'مريح'], ['airy', 'واسع']], p.leading, 'تباعد الأسطر')}</div></li>
          <li><div class="row"><span class="grow row-title">المظهر</span>${segmented('theme', [['system', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']], p.theme, 'المظهر')}</div></li>
          <li><label class="row"><span class="grow row-title">إظهار التشكيل</span>
            <span class="switch"><input type="checkbox" role="switch" data-tsk ${p.tashkeel ? 'checked' : ''}><span class="switch-track"></span></span></label></li>
        </ul>
      </div>`,
      onOpen(el) {
        el.querySelector('[data-size]').addEventListener('input', (e) => { setPref('readSize', Number(e.target.value)); applyPrefs(); });
        bindSegmented(el, (name, v) => { setPref(name, v); applyPrefs(); });
        el.querySelector('[data-tsk]').addEventListener('change', (e) => { setPref('tashkeel', e.target.checked); refresh({ keepScroll: true }); });
      },
    });
  }

  return {
    title: section.title,
    docTitle: `${section.title} — ${book.title}`,
    back: { href: href(`/book/${book.id}`), label: book.shortTitle || book.title },
    chrome: 'reader',
    html,
    mount(root) {
      markVisited(book.id, section.id);
      const bar = root.querySelector('.reader-progress > span');
      const art = root.querySelector('.reader');
      const onScroll = () => {
        const r = art.getBoundingClientRect();
        const total = r.height - innerHeight;
        const pct = total <= 0 ? 100 : Math.min(100, Math.max(0, (-r.top / total) * 100));
        bar.style.width = `${pct}%`;
      };
      addEventListener('scroll', onScroll, { passive: true });
      onScroll();

      const io = new IntersectionObserver((ents) => {
        if (ents.some((e) => e.isIntersecting)) { markRead(book.id, section.id); io.disconnect(); }
      });
      io.observe(root.querySelector('[data-end-sentinel]'));

      root.addEventListener('click', (e) => {
        const c = e.target.closest('[data-cite]');
        if (c) { openCite(c.dataset.cite); return; }
        const a = e.target.closest('[data-act]');
        if (!a) return;
        if (a.dataset.act === 'toc') openToc();
        if (a.dataset.act === 'type') openType();
        if (a.dataset.act === 'save') {
          const on = toggleBookmark({ bookId: book.id, sectionId: section.id, blockId: null, excerpt: section.title });
          a.setAttribute('aria-pressed', on);
          a.innerHTML = icon(on ? 'bookmarkFill' : 'bookmark');
          toast(on ? 'حُفظ القسم' : 'أُزيل من المحفوظات');
        }
      });

      const onKey = (e) => {
        if (e.target.closest('input, textarea') || document.querySelector('.sheet')) return;
        // RTL: السهم الأيسر = التالي
        if (e.key === 'ArrowLeft' && next) go(`/read/${book.id}/${next.id}`);
        if (e.key === 'ArrowRight' && prev) go(`/read/${book.id}/${prev.id}`);
      };
      addEventListener('keydown', onKey);

      if (query.b) requestAnimationFrame(() => setTimeout(() => flash(query.b), 120));
      else if (ctx.terms.length) requestAnimationFrame(() => root.querySelector('mark')?.scrollIntoView({ block: 'center' }));

      return () => { removeEventListener('scroll', onScroll); removeEventListener('keydown', onKey); io.disconnect(); };
    },
  };
}
