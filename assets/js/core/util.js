// أدوات عامة صغيرة

/** تهريب النص قبل إدراجه في HTML — يُستخدم مع كل نص قادم من المحتوى أو المستخدم */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** الأرقام في الواجهة بالأرقام العربية (0 1 2 3…) بطلب صاحب المشروع؛ النصوص المنقولة تبقى كما في مصدرها */
export function arNum(n) {
  return String(n).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/** صيغة العدد مع المعدود (مبسّطة لما يحتاجه الموقع) */
export function countLabel(n, one, two, few, many) {
  if (n === 0) return `لا ${many}`;
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${arNum(n)} ${few}`;
  return `${arNum(n)} ${many}`;
}

export const qs = (sel, root = document) => root.querySelector(sel);
export const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

export function debounce(fn, ms = 200) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
