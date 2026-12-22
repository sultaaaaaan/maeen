// معالجة النص العربي: إزالة التشكيل، توحيد الحروف للبحث، وتمييز المطابقات.

const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/; // حركات وعلامات وتطويل
const TASHKEEL_G = new RegExp(TASHKEEL.source, 'g');
const FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه' };

/** إزالة التشكيل للعرض (عند اختيار القارئ إخفاءه) — لا تُعدّل المصدر */
export function stripTashkeel(text) {
  return String(text).replace(TASHKEEL_G, '');
}

/** تطبيع حرف واحد للبحث؛ يُعيد '' إن كان الحرف يُحذف */
function foldChar(ch) {
  if (TASHKEEL.test(ch)) return '';
  return FOLD[ch] ?? ch.toLowerCase();
}

/** تطبيع نص كامل للبحث */
export function normalize(text) {
  let out = '';
  for (const ch of String(text)) out += foldChar(ch);
  return out.replace(/\s+/g, ' ').trim();
}

/** تطبيع مع خريطة تعيد كل موضع في النص المطبّع إلى موضعه في الأصل */
function normalizeWithMap(text) {
  let norm = '';
  const map = [];
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    const f = foldChar(s[i]);
    for (let k = 0; k < f.length; k++) { norm += f[k]; map.push(i); }
  }
  return { norm, map };
}

/** إيجاد مواضع الكلمات المبحوث عنها في النص الأصلي */
export function findRanges(text, terms) {
  const { norm, map } = normalizeWithMap(text);
  const ranges = [];
  for (const term of terms) {
    if (!term) continue;
    let from = 0;
    while (true) {
      const at = norm.indexOf(term, from);
      if (at === -1) break;
      const start = map[at];
      const lastIdx = map[at + term.length - 1];
      // امتداد النهاية لتشمل علامات التشكيل الملاصقة لآخر حرف
      let end = lastIdx + 1;
      while (end < text.length && TASHKEEL.test(text[end])) end++;
      ranges.push([start, end]);
      from = at + term.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}

/** تقسيم الاستعلام إلى كلمات مطبّعة */
export function queryTerms(q) {
  return normalize(q).split(' ').filter((t) => t.length >= 2 || /\d/.test(t));
}
