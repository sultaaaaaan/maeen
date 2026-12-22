import { href } from '../core/router.js';
import { largeTitle } from '../core/ui.js';
import { getConfig } from '../core/content.js';
import { iconRow } from './parts.js';

const RULES = [
  ['source', 'blue', 'المصادر المعتمدة وحدها', 'لا يُعرض إلا ما ورد في المصادر المضافة إلى المشروع.'],
  ['quote', 'indigo', 'النص الحرفي مميَّز', 'نص المؤلف يُعرض كما هو، والملخّص يُوسم صراحةً بأنه ليس من لفظه.'],
  ['link', 'teal', 'كل معلومة إلى موضعها', 'اسم الكتاب والمؤلف والجزء والصفحة والباب، بحسب ما يتوفر في المصدر.'],
  ['shield', 'green', 'لا ترجيح ولا حكم من المنصة', 'يُعرض الخلاف بين المصادر كما ورد، ويُصرَّح بغياب المعلومة إن لم توجد.'],
  ['info', 'orange', 'حقوق النشر', 'لا يُتاح نص كتاب للعامة قبل التحقق من حقوقه؛ تُعرض بياناته فقط.'],
];

export async function about() {
  const cfg = await getConfig();
  return {
    title: 'المنهج العلمي',
    back: { href: href('/settings'), label: 'الإعدادات' },
    html: `${largeTitle('المنهج العلمي', 'قواعد ثابتة تحكم كل ما يُعرض في المنصة.')}
      <div class="settings">
        <ul class="list has-icons">
          ${RULES.map(([i, c, t, s]) => `<li>${iconRow({ iconName: i, color: c, title: t, sub: s, chevron: false })}</li>`).join('')}
        </ul>
        ${cfg.showDemoContent ? `
        <section class="group" aria-labelledby="g-doc">
          <h2 class="group-header" id="g-doc">المرجع</h2>
          <ul class="list has-icons"><li>${iconRow({ href: href('/book/project-guide'), iconName: 'doc', color: 'gray', title: 'وثيقة المشروع', sub: 'النص الكامل لهذه الضوابط — تجريبي' })}</li></ul>
        </section>` : ''}
      </div>`,
  };
}
