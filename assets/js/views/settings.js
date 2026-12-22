import { icon } from '../core/icons.js';
import { esc, arNum } from '../core/util.js';
import { href } from '../core/router.js';
import { getPrefs, setPref, resetAll } from '../core/store.js';
import { largeTitle, segmented, bindSegmented, applyPrefs, toast } from '../core/ui.js';
import { stripTashkeel } from '../core/arabic.js';
import { getConfig } from '../core/content.js';
import { iconRow } from './parts.js';

// نص المعاينة: جملة من وثيقة المشروع (البند 12) — لا محتوى شرعي
const SAMPLE = 'الإبداعُ في عرضِ المعرفةِ، لا في اختراعِها.';

const rowIcon = (name, color) => `<span class="row-icon" style="--ic:var(--${color})">${icon(name)}</span>`;

export async function settings({ refresh }) {
  const p = getPrefs();
  const cfg = await getConfig();
  const glassPct = Math.round((p.glass ?? 0.5) * 100);
  return {
    title: 'الإعدادات',
    html: `${largeTitle('الإعدادات')}
    <div class="settings">
      <section class="group" aria-labelledby="g-look" style="margin-top:0">
        <h2 class="group-header" id="g-look">المظهر</h2>
        <ul class="list has-icons">
          <li><div class="row glass-row">${rowIcon('glass', 'teal')}<span class="row-title">الزجاج</span>
            <input class="glass-range" type="range" min="0" max="100" step="5" value="${glassPct}" data-glass aria-label="درجة عتامة الزجاج: من شفاف إلى معتم">
            <div class="glass-demo" aria-hidden="true"><div class="glass num" data-glass-val>${arNum(glassPct)}٪</div></div>
          </div></li>
          <li><label class="row">${rowIcon('motion', 'pink')}<span class="grow"><span class="row-title">تقليل الحركة</span><span class="row-sub">إيقاف الانتقالات والحركات</span></span>
            <span class="switch"><input type="checkbox" role="switch" data-motion ${p.motion === 'reduce' ? 'checked' : ''}><span class="switch-track"></span></span></label></li>
        </ul>
        <p class="group-footer">الزجاج من «شفاف» إلى «معتم»: كلما زادت العتامة زاد وضوح النص فوق الأشرطة العائمة.</p>
      </section>

      <section class="group" aria-labelledby="g-read">
        <h2 class="group-header" id="g-read">القراءة</h2>
        <div class="list"><p class="prose preview-text" data-preview>${esc(p.tashkeel ? SAMPLE : stripTashkeel(SAMPLE))}</p></div>
        <ul class="list has-icons" style="margin-top:12px">
          <li><div class="row">${rowIcon('textSize', 'blue')}<div class="range"><span class="glyph" style="font-size:14px">ا</span>
            <input type="range" min="15" max="30" step="1" value="${p.readSize}" data-size aria-label="حجم خط القراءة">
            <span class="glyph" style="font-size:24px">ا</span></div></div></li>
          <li><div class="row">${rowIcon('font', 'orange')}<span class="grow row-title">الخط</span>
            ${segmented('readFont', [['thmanyah', 'ثمانية'], ['naskh', 'نسخ']], p.readFont, 'خط القراءة')}</div></li>
          <li><div class="row">${rowIcon('leading', 'green')}<span class="grow row-title">التباعد</span>
            ${segmented('leading', [['compact', 'متقارب'], ['comfortable', 'مريح'], ['airy', 'واسع']], p.leading, 'تباعد الأسطر')}</div></li>
          <li><label class="row">${rowIcon('harakat', 'purple')}<span class="grow row-title">إظهار التشكيل</span>
            <span class="switch"><input type="checkbox" role="switch" data-tsk ${p.tashkeel ? 'checked' : ''}><span class="switch-track"></span></span></label></li>
        </ul>
      </section>

      <section class="group" aria-labelledby="g-about">
        <h2 class="group-header" id="g-about">عن المنصة</h2>
        <ul class="list has-icons">
          <li>${iconRow({ href: href('/about'), iconName: 'shield', color: 'gray', title: 'المنهج العلمي' })}</li>
        </ul>
      </section>

      <section class="group" aria-labelledby="g-data">
        <h2 class="group-header" id="g-data">البيانات</h2>
        <div class="list"><button class="row row-danger" type="button" data-reset>مسح المحفوظات والتقدم والإعدادات</button></div>
        <p class="group-footer">تُحفظ بياناتك على هذا المتصفح فقط. الإصدار <span class="num">${esc(cfg.version)}</span></p>
      </section>
    </div>`,
    mount(root) {
      const preview = root.querySelector('[data-preview]');
      const glassVal = root.querySelector('[data-glass-val]');
      bindSegmented(root, (name, v) => { setPref(name, v); applyPrefs(); });
      root.querySelector('[data-size]').addEventListener('input', (e) => { setPref('readSize', Number(e.target.value)); applyPrefs(); });
      root.querySelector('[data-glass]').addEventListener('input', (e) => {
        setPref('glass', Number(e.target.value) / 100); applyPrefs();
        glassVal.textContent = `${arNum(e.target.value)}٪`;
      });
      root.querySelector('[data-tsk]').addEventListener('change', (e) => {
        setPref('tashkeel', e.target.checked);
        preview.textContent = e.target.checked ? SAMPLE : stripTashkeel(SAMPLE);
      });
      root.querySelector('[data-motion]').addEventListener('change', (e) => { setPref('motion', e.target.checked ? 'reduce' : 'system'); applyPrefs(); });
      root.querySelector('[data-reset]').addEventListener('click', (e) => {
        const btn = e.currentTarget;
        if (btn.dataset.confirm !== '1') { btn.dataset.confirm = '1'; btn.textContent = 'اضغط مرة أخرى للتأكيد — لا يمكن التراجع'; return; }
        resetAll(); applyPrefs(); toast('مُسحت البيانات'); refresh();
      });
    },
  };
}
