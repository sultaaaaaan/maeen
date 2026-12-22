// التخزين المحلي للتفضيلات والمحفوظات والتقدم.
// يعمل على جهاز القارئ فقط؛ يتحول لاحقًا إلى حساب مستخدم عند إضافة الخادم.

const KEY = 'maarifa:v1';
const DEFAULTS = {
  prefs: { theme: 'system', readSize: 19, leading: 'comfortable', tashkeel: true, motion: 'system', glass: 0.5, readFont: 'thmanyah' },
  bookmarks: [],   // [{ id, bookId, sectionId, blockId, excerpt, at }]
  progress: {},    // { [bookId]: { read: [sectionId], last: { sectionId, at } } }
  people: [],      // قائمتي: [{ project, id, at }]
};

let memory = null; // نسخة في الذاكرة إن تعذّر التخزين المحلي

function load() {
  if (memory) return memory;
  let data = null;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { data = null; }
  memory = {
    prefs: { ...DEFAULTS.prefs, ...(data?.prefs || {}) },
    bookmarks: Array.isArray(data?.bookmarks) ? data.bookmarks : [],
    progress: data?.progress && typeof data.progress === 'object' ? data.progress : {},
    people: Array.isArray(data?.people) ? data.people : [],
  };
  return memory;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* التخزين غير متاح: تبقى البيانات للجلسة فقط */ }
  listeners.forEach((fn) => fn(memory));
}

const listeners = new Set();
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

// ---------- التفضيلات ----------
export const getPrefs = () => load().prefs;
export function setPref(key, value) { load().prefs[key] = value; save(); }

// ---------- المحفوظات ----------
export const getBookmarks = () => [...load().bookmarks].sort((a, b) => b.at - a.at);
export const isBookmarked = (bookId, sectionId, blockId) =>
  load().bookmarks.some((b) => b.bookId === bookId && b.sectionId === sectionId && b.blockId === blockId);

export function toggleBookmark({ bookId, sectionId, blockId, excerpt }) {
  const s = load();
  const i = s.bookmarks.findIndex((b) => b.bookId === bookId && b.sectionId === sectionId && b.blockId === blockId);
  if (i >= 0) { s.bookmarks.splice(i, 1); save(); return false; }
  s.bookmarks.push({ id: `${bookId}/${sectionId}/${blockId || ''}`, bookId, sectionId, blockId, excerpt: String(excerpt || '').slice(0, 220), at: Date.now() });
  save();
  return true;
}
export function removeBookmark(id) {
  const s = load();
  s.bookmarks = s.bookmarks.filter((b) => b.id !== id);
  save();
}

// ---------- التقدم ----------
export const getProgress = (bookId) => load().progress[bookId] || { read: [], last: null };
export function markVisited(bookId, sectionId) {
  const s = load();
  const p = s.progress[bookId] || { read: [], last: null };
  p.last = { sectionId, at: Date.now() };
  s.progress[bookId] = p;
  save();
}
export function markRead(bookId, sectionId) {
  const s = load();
  const p = s.progress[bookId] || { read: [], last: null };
  if (!p.read.includes(sectionId)) { p.read.push(sectionId); s.progress[bookId] = p; save(); }
}
export function lastReading() {
  const entries = Object.entries(load().progress).filter(([, p]) => p.last);
  entries.sort((a, b) => b[1].last.at - a[1].last.at);
  return entries.map(([bookId, p]) => ({ bookId, ...p }));
}
export function resetAll() {
  memory = structuredClone(DEFAULTS);
  save();
}

// ---------- قائمتي (الصحابة المحفوظون) ----------
export const getMyPeople = () => [...load().people].sort((a, b) => b.at - a.at);
export const isMine = (project, id) => load().people.some((x) => x.project === project && x.id === id);
export function toggleMine(project, id) {
  const s = load();
  const i = s.people.findIndex((x) => x.project === project && x.id === id);
  if (i >= 0) { s.people.splice(i, 1); save(); return false; }
  s.people.push({ project, id, at: Date.now() }); save(); return true;
}

// ---------- حالة آخر قائمة تراجم (للرجوع إلى التصنيف نفسه) — للجلسة فقط ----------
let listState = null;
export const setListState = (st) => { listState = st; };
export const getListState = () => listState;
