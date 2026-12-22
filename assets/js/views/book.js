import { icon } from '../core/icons.js';
import { esc, arNum, countLabel } from '../core/util.js';
import { href } from '../core/router.js';
import { getBook, getProject, flatToc, isReadable } from '../core/content.js';
import { getProgress } from '../core/store.js';

export async function bookView({ params }) {
  const book = await getBook(params.id);
  if (!book) return null;
  const project = book.project ? await getProject(book.project) : null;
  const toc = flatToc(book);
  const prog = getProgress(book.id);
  const readable = isReadable(book);
  const startId = prog.last?.sectionId || toc[0]?.id;
  const pct = toc.length ? Math.round((prog.read.length / toc.length) * 100) : 0;

  const meta = [
    ['المؤلف', book.author?.name],
    ['المشروع', project?.title],
    ['التصنيف', book.category],
    ['المحقق', book.edition?.editor],
    ['الناشر', book.edition?.publisher],
    ['الطبعة', book.edition?.edition],
    ['سنة النشر', book.edition?.year && arNum(book.edition.year)],
    ['الصيغة', book.edition?.format],
    ['الأقسام', countLabel(toc.length, 'قسم واحد', 'قسمان', 'أقسام', 'قسمًا')],
  ].filter(([, v]) => v);

  const back = project
    ? { href: href(`/project/${project.id}`), label: project.title }
    : { href: href('/about'), label: 'المنهج' };

  return {
    title: book.shortTitle || book.title,
    back,
    html: `
      <header class="book-head" data-collapse>
        <div class="book-cover" data-color="${esc(project?.color || 'indigo')}" aria-hidden="true">${esc(book.shortTitle || book.title)}</div>
        <div>
          <h1>${esc(book.title)}</h1>
          <p>${esc(book.author?.name || '')}</p>
          ${book.demo ? `<p style="margin-top:8px"><span class="badge">${icon('flask')}تجريبي</span></p>` : ''}
        </div>
      </header>

      <div class="book-actions">
        ${readable && startId ? `<a class="btn btn-filled" href="${href(`/read/${book.id}/${startId}`)}">${icon('library')}${prog.last ? 'تابع القراءة' : 'ابدأ القراءة'}</a>` : ''}
        ${prog.read.length ? `<span class="btn" style="pointer-events:none;color:var(--label-2)"><span class="num">أنجزت ${arNum(pct)}٪</span></span>` : ''}
      </div>

      ${book.demo ? `<div class="notice" style="margin-top:var(--s-4)">${icon('info')}<p><strong>محتوى تجريبي.</strong> ${esc(book.demoNote || '')}</p></div>` : ''}
      ${!readable ? `<div class="notice" style="margin-top:var(--s-4)">${icon('shield')}<p><strong>النص غير متاح للعامة.</strong> ${esc(book.rights?.note || 'تُعرض بيانات الكتاب فقط إلى حين التحقق من حقوق النشر.')}</p></div>` : ''}

      <section class="group" aria-labelledby="h-toc">
        <h2 class="group-header" id="h-toc">الفهرس</h2>
        <ol class="list toc">
          ${toc.map((t, i) => {
            const done = prog.read.includes(t.id);
            const inner = `<span class="toc-num num">${arNum(i + 1)}</span>
              <span class="grow" style="padding-inline-start:${t.depth * 16}px"><span class="row-title">${esc(t.title)}</span>
              ${t.loc ? `<span class="row-sub">${esc(book.citationUnit || '')} ${arNum(t.loc)}</span>` : ''}</span>
              ${done ? icon('checkCircle', 'class="done" aria-label="مقروء"') : ''}
              ${readable ? icon('chevron', 'class="chev"') : ''}`;
            return `<li>${readable ? `<a class="row" href="${href(`/read/${book.id}/${t.id}`)}">${inner}</a>` : `<div class="row">${inner}</div>`}</li>`;
          }).join('')}
        </ol>
      </section>

      <section class="group" aria-labelledby="h-meta">
        <h2 class="group-header" id="h-meta">بيانات الكتاب</h2>
        <ul class="list">${meta.map(([k, v]) => `<li><div class="row"><span class="grow row-title">${esc(k)}</span><span class="row-value">${esc(v)}</span></div></li>`).join('')}</ul>
      </section>`,
  };
}
