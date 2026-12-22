// طبقة المحتوى: تقرأ ملفات JSON من مجلد content/ — منفصلة تمامًا عن الواجهة.
// لإضافة كتاب: أنشئ مجلده وأضف معرّفه إلى content/books/index.json (انظر docs/CONTENT-FORMAT.md).

const BASE = new URL('../../../content/', import.meta.url);
const cache = new Map();

async function getJSON(path) {
  if (cache.has(path)) return cache.get(path);
  const p = fetch(new URL(path, BASE), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`تعذّر تحميل ${path} (${r.status})`);
    return r.json();
  });
  cache.set(path, p);
  p.catch(() => cache.delete(path));
  return p;
}

let config;
export async function getConfig() {
  config ??= await getJSON('config.json');
  return config;
}

export async function getProjects() {
  const data = await getJSON('projects.json');
  return [...data.projects].sort((a, b) => a.order - b.order);
}
export async function getProject(id) {
  return (await getProjects()).find((p) => p.id === id) || null;
}

/** جميع الكتب المتاحة (مع استبعاد التجريبية إذا عُطّلت) */
export async function getBooks() {
  const [cfg, idx] = await Promise.all([getConfig(), getJSON('books/index.json')]);
  const books = await Promise.all(idx.books.map((id) => getJSON(`books/${id}/book.json`).catch(() => null)));
  return books.filter((b) => b && (cfg.showDemoContent || !b.demo));
}
export async function getBook(id) {
  return (await getBooks()).find((b) => b.id === id) || null;
}
/** كتب مشروع معيّن */
export async function getProjectBooks(projectId) {
  return (await getBooks()).filter((b) => b.project === projectId);
}
export async function getSection(bookId, sectionId) {
  return getJSON(`books/${bookId}/sections/${sectionId}.json`);
}

/** هل نص الكتاب متاح للعامة؟ (مراعاة حقوق النشر) */
export function isReadable(book) {
  return Boolean(book?.rights?.public);
}

/** ترتيب الأقسام المسطّح للتنقل بين السابق والتالي */
export function flatToc(book) {
  const out = [];
  const walk = (items, depth) => items.forEach((it) => { out.push({ ...it, depth }); if (it.children) walk(it.children, depth + 1); });
  walk(book.toc || [], 0);
  return out;
}

/** نص قابل للبحث من كتلة */
export function blockText(block) {
  if (block.type === 'list') return (block.items || []).join(' ');
  return block.text || '';
}
