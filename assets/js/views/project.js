// صفحة المشروع: غلافه، وإحصاءاته، ومصادره.
import { icon } from '../core/icons.js';
import { esc, arNum } from '../core/util.js';
import { href } from '../core/router.js';
import { getProject, getProjectBooks, flatToc } from '../core/content.js';
import { getProgress } from '../core/store.js';
import { emptyState } from '../core/ui.js';
import { getPeopleData } from '../core/people.js';

export async function projectView({ params }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const books = await getProjectBooks(project.id);
  const sections = books.reduce((n, b) => n + flatToc(b).length, 0);
  const read = books.reduce((n, b) => n + getProgress(b.id).read.length, 0);
  const people = project.datasets?.includes('people') ? await getPeopleData(project.id) : null;
  const tribesCount = people ? [...people.tribes.values()].filter((t) => t.people.length >= 2).length : 0;

  return {
    title: project.title,
    back: { href: href('/'), label: 'المشاريع' },
    html: `
      <header class="project-hero" data-color="${esc(project.color || 'indigo')}" data-collapse>
        <span class="pc-mark" style="position:absolute;top:24px;inset-inline-start:24px;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.4)" aria-hidden="true">${icon(project.icon || 'project', 'style="width:28px;height:28px"')}</span>
        <p style="margin:0 0 4px;font-weight:600">${esc(project.status || 'مشروع')}</p>
        <h1>${esc(project.title)}</h1>
        ${project.description ? `<p>${esc(project.description)}</p>` : ''}
      </header>

      ${people ? `
      <section class="group" aria-labelledby="h-explore">
        <h2 class="group-header" id="h-explore">استكشف الصحابة في «${esc(people.source.title)}»</h2>
        <div class="tiles">
          <a class="tile wide" href="${href(`/project/${project.id}/people`)}" data-color="indigo"><span class="t-icon">${icon('list')}</span>
            <span><b class="num">${arNum(people.people.length)}</b><br><span>ترجمة — الأسماء كما وردت</span></span></a>
          <a class="tile" href="${href(`/project/${project.id}/tribes`)}" data-color="teal"><span class="t-icon">${icon('glass')}</span>
            <span><b class="num">${arNum(tribesCount)}</b><br><span>نسبة وقبيلة</span></span></a>
          ${people.categories.filter((c) => c.count).map((c) => `<a class="tile" href="${href(`/project/${project.id}/people`, { f: c.id })}" data-color="${esc(c.color)}">
            <span class="t-icon">${icon(c.icon || 'layers')}</span><span><b class="num">${arNum(c.count)}</b><br><span>${esc(c.title)}</span></span></a>`).join('')}
        </div>
      </section>` : project.mock ? '' : `
      <div class="stats">
        <div class="stat"><b class="num">${arNum(books.length)}</b><span>المصادر</span></div>
        <div class="stat"><b class="num">${arNum(sections)}</b><span>الأقسام</span></div>
        <div class="stat"><b class="num">${arNum(read)}</b><span>قرأت منها</span></div>
      </div>`}

      <section class="group" aria-labelledby="h-sources">
        <h2 class="group-header" id="h-sources">المصادر</h2>
        ${people ? `<ul class="list"><li><div class="row"><span class="grow"><span class="row-title">${esc(people.source.title)}</span><span class="row-sub">${esc(people.source.author)} — ${esc(people.source.edition)}</span></span></div></li></ul>
          <p class="group-footer">تُعرض الأسماء ومواضعها فقط، دون نص التراجم.</p>`
          : books.length
          ? `<ul class="list">${books.map((b) => `<li><a class="row" href="${href(`/book/${b.id}`)}">
              <span class="grow"><span class="row-title">${esc(b.title)}</span><span class="row-sub">${esc(b.author?.name || '')}</span></span>
              ${icon('chevron', 'class="chev"')}</a></li>`).join('')}</ul>`
          : `<div class="list">${emptyState({ iconName: 'library', title: 'لا مصادر بعد', text: 'ستظهر هنا كتب هذا المشروع ومصادره فور إضافتها، وكل ما يُعرض فيه منسوب إليها.' })}</div>`}
      </section>`,
  };
}
