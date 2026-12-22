// «قائمتي» داخل المشروع: الصحابة الذين أضافهم القارئ من هذا المشروع وحده.
import { icon } from '../core/icons.js';
import { esc, arNum } from '../core/util.js';
import { href } from '../core/router.js';
import { getProject } from '../core/content.js';
import { getMyPeople, toggleMine } from '../core/store.js';
import { getPeopleData } from '../core/people.js';
import { largeTitle, emptyState, toast } from '../core/ui.js';

export async function mineView({ params, refresh }) {
  const project = await getProject(params.id);
  if (!project) return null;
  const data = await getPeopleData(project.id);
  const people = getMyPeople().filter((m) => m.project === project.id).map((m) => data.byId.get(m.id)).filter(Boolean);

  return {
    title: 'قائمتي',
    back: { href: href(`/project/${project.id}`), label: project.title },
    html: `${largeTitle('قائمتي', `من أضفتهم من «${esc(project.title)}»، محفوظون على هذا المتصفح.`)}
      ${people.length ? `<section class="group" style="margin-top:0">
          <h2 class="group-header"><span class="num">${arNum(people.length)}</span></h2>
          <ul class="list">${people.map((p) => `<li><div class="row">
            <a class="grow" href="${href(`/project/${project.id}/person/${p.id}`)}">
              <span class="row-title">${esc(p.nm)}</span>
              <span class="row-sub num">الجزء ${arNum(p.v)}، الصفحة ${arNum(p.p)} · الترجمة ${arNum(p.n)}</span></a>
            <button class="circle-btn" type="button" data-unmine="${esc(p.id)}" aria-label="أزل من قائمتي" style="color:var(--red-text)">${icon('trash')}</button>
          </div></li>`).join('')}</ul>
        </section>`
      : emptyState({ iconName: 'bookmark', title: 'قائمتك فارغة', text: 'افتح صفحة أي صحابي واضغط «أضف إلى قائمتي» لتجده هنا.', action: `<a class="btn" href="${href(`/project/${project.id}`)}">تصفّح «${esc(project.title)}»</a>` })}`,
    mount(root) {
      root.querySelectorAll('[data-unmine]').forEach((btn) => btn.addEventListener('click', () => {
        toggleMine(project.id, btn.dataset.unmine); toast('أُزيل من قائمتك'); refresh({ keepScroll: true });
      }));
    },
  };
}
