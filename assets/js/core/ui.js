// عناصر الواجهة المشتركة: المظهر، الطبقة المنبثقة، الإشعار المؤقت.
import { getPrefs } from './store.js';
import { icon } from './icons.js';
import { esc } from './util.js';

// ---------- المظهر والتفضيلات المرئية ----------
const mq = window.matchMedia('(prefers-color-scheme: dark)');
export function applyPrefs() {
  const p = getPrefs();
  const root = document.documentElement;
  const dark = p.theme === 'dark' || (p.theme === 'system' && mq.matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.setProperty('--read-size', `${p.readSize / 16}rem`);
  root.style.setProperty('--read-leading', { compact: '1.8', comfortable: '2', airy: '2.3' }[p.leading] || '2');
  root.style.setProperty('--glass-opacity', String(Math.min(1, Math.max(0, Number(p.glass ?? 0.5)))));
  root.dataset.readFont = p.readFont === 'naskh' ? 'naskh' : 'thmanyah';
  if (p.motion === 'reduce') root.dataset.motion = 'reduce'; else delete root.dataset.motion;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#000000' : '#f2f2f7';
}
mq.addEventListener?.('change', applyPrefs);

// ---------- الطبقة المنبثقة (Sheet) ----------
let openSheet = null;
export function sheet({ title, body, onOpen, label }) {
  closeSheet(true);
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const el = document.createElement('div');
  el.className = 'sheet';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', label || title);
  el.innerHTML = `
    <div class="sheet-grabber" aria-hidden="true"></div>
    <div class="sheet-head">
      <span></span>
      <h2 class="sheet-title">${esc(title)}</h2>
      <button class="sheet-close" data-close aria-label="إغلاق">${icon('close')}</button>
    </div>
    <div class="sheet-body"></div>`;
  const bodyEl = el.querySelector('.sheet-body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else bodyEl.append(body);
  document.body.append(scrim, el);
  const prevFocus = document.activeElement;
  const close = () => closeSheet();
  scrim.addEventListener('click', close);
  el.querySelector('[data-close]').addEventListener('click', close);
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') trapFocus(e, el);
  };
  document.addEventListener('keydown', onKey);
  openSheet = { scrim, el, onKey, prevFocus };
  requestAnimationFrame(() => {
    scrim.classList.add('open'); el.classList.add('open');
    (el.querySelector('[data-autofocus]') || el.querySelector('[data-close]')).focus({ preventScroll: true });
  });
  onOpen?.(el);
  return { el, close };
}
export function closeSheet(immediate = false) {
  // إزالة أي طبقة ما زالت في حركة الإغلاق عند التنقل الفوري
  if (immediate) document.querySelectorAll('.sheet:not(.open), .scrim:not(.open)').forEach((n) => n.remove());
  if (!openSheet) return;
  const { scrim, el, onKey, prevFocus } = openSheet;
  openSheet = null;
  document.removeEventListener('keydown', onKey);
  scrim.classList.remove('open'); el.classList.remove('open');
  el.inert = true; scrim.style.pointerEvents = 'none';
  const remove = () => { scrim.remove(); el.remove(); };
  if (immediate) remove(); else setTimeout(remove, 420);
  if (prevFocus && document.contains(prevFocus)) prevFocus.focus({ preventScroll: true });
}
function trapFocus(e, root) {
  const f = [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// ---------- الإشعار المؤقت ----------
let toastEl, toastTimer;
export function toast(message) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast glass';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.append(toastEl);
  }
  toastEl.innerHTML = `${icon('checkCircle', 'style="width:20px;height:20px;color:var(--green);position:relative"')}<span style="position:relative">${esc(message)}</span>`;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/** نسخ إلى الحافظة مع بديل عند عدم توفر الواجهة */
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.append(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch { return false; }
  }
}

// ---------- مكونات HTML صغيرة مشتركة ----------
export function emptyState({ iconName = 'inbox', title, text, action = '' }) {
  return `<div class="empty"><div class="empty-icon">${icon(iconName)}</div>
    <p class="empty-title">${esc(title)}</p>${text ? `<p class="empty-text">${esc(text)}</p>` : ''}${action}</div>`;
}
/** العنوان الكبير — data-collapse يجعل شريط التنقل يُظهر العنوان عند تجاوزه */
export function largeTitle(title, sub) {
  return `<header class="large-title" data-collapse><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</header>`;
}
export function segmented(name, options, value, label) {
  return `<div class="segmented" role="radiogroup" aria-label="${esc(label)}" data-seg="${esc(name)}">
    ${options.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === value}" data-value="${esc(v)}">${esc(l)}</button>`).join('')}
  </div>`;
}
/** ربط أزرار التحكم المقسّم مع دعم الأسهم */
export function bindSegmented(root, onPick) {
  root.querySelectorAll('[data-seg]').forEach((seg) => {
    const btns = [...seg.querySelectorAll('button')];
    const pick = (b) => {
      btns.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      onPick(seg.dataset.seg, b.dataset.value);
    };
    btns.forEach((b, i) => {
      b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', (e) => {
        const dir = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; // RTL: اليسار = التالي
        if (!dir) return;
        e.preventDefault();
        const nb = btns[(i + dir + btns.length) % btns.length];
        btns.forEach((x) => (x.tabIndex = x === nb ? 0 : -1));
        nb.focus(); pick(nb);
      });
    });
  });
}
