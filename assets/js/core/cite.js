// صياغة الاستشهاد من بيانات الكتاب والكتلة — لا تُختلق أي قيمة: ما لم يرد في البيانات لا يظهر.
import { arNum } from './util.js';

/** حقول الموضع بالترتيب: [التسمية، القيمة] */
export function locationFields(book, cite = {}) {
  const f = [];
  if (cite.volume != null) f.push(['الجزء', arNum(cite.volume)]);
  if (cite.chapter) f.push(['الباب', cite.chapter]);
  if (cite.page != null) f.push(['الصفحة', arNum(cite.page)]);
  if (cite.loc != null) f.push([book.citationUnit || 'الموضع', arNum(cite.loc)]);
  if (cite.para != null) f.push(['الفقرة', arNum(cite.para)]);
  return f;
}

/** نص استشهاد كامل قابل للنسخ */
export function citationText(book, cite = {}) {
  const loc = locationFields(book, cite).map(([k, v]) => `${k} ${v}`).join('، ');
  const parts = [`«${book.title}»`];
  if (book.author?.name) parts.push(book.author.name);
  if (book.edition?.publisher) parts.push(book.edition.publisher);
  if (loc) parts.push(loc);
  return parts.join('، ') + '.';
}

export const BLOCK_KINDS = {
  text: { label: 'نص المصدر', desc: 'منقول حرفيًا من الكتاب', icon: 'quote' },
  list: { label: 'نص المصدر', desc: 'منقول حرفيًا من الكتاب', icon: 'quote' },
  quote: { label: 'نص منقول', desc: 'منقول حرفيًا من المصدر', icon: 'quote' },
  ayah: { label: 'آية', desc: 'منقولة حرفيًا من المصدر', icon: 'quote' },
  hadith: { label: 'حديث', desc: 'منقول حرفيًا من المصدر', icon: 'quote' },
  summary: { label: 'ملخّص', desc: 'إعادة صياغة موجزة — ليست من لفظ المؤلف', icon: 'summary' },
  note: { label: 'تنبيه', desc: 'ملاحظة تحريرية من المنصة', icon: 'info' },
};
