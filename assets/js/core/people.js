// بيانات التراجم ومحرّك القرابة المستنتجة من سلاسل النسب كما وردت في الكتاب.
// المبدأ: لا قرابة إلا بتطابق ثلاث حلقات متتالية على الأقل (السلف المشترك واثنان فوقه)،
// مع اتساق بقية السلسلتين بعد ذلك. يُعرض كل ما يُستنتج بوصفه «مستنتجًا من النسب».
import { normalize } from './arabic.js';

const BASE = new URL('../../../content/', import.meta.url);
const cache = new Map();

export async function getPeopleData(projectId) {
  if (!cache.has(projectId)) {
    cache.set(projectId, fetch(new URL(`projects/${projectId}/people.json`, BASE))
      .then((r) => { if (!r.ok) throw new Error(`people.json ${r.status}`); return r.json(); })
      .then(prepare));
  }
  return cache.get(projectId);
}

const MIN_MATCH = 3;

/** تطبيع حلقة نسب للمقارنة: بلا تشكيل، وتوحيد الهمزات، و«أبي/أبا» = «أبو» */
export function normLink(s) {
  return normalize(s).split(' ').map((w) => (w === 'ابي' || w === 'ابا' ? 'ابو' : w)).join(' ');
}

export function prepare(data) {
  const people = data.people;
  const byNum = new Map();
  const byId = new Map();
  const windows = new Map(); // مفتاح ثلاث حلقات ← [{p, d}]
  people.forEach((p) => {
    if (!byNum.has(p.n)) byNum.set(p.n, p);
    byId.set(p.id, p);
    p.cn = p.c.map(normLink);
    p.q = normalize(`${p.nm} ${p.h}`);      // نص البحث
    for (let d = 0; d + MIN_MATCH <= p.cn.length; d++) {
      const key = p.cn.slice(d, d + MIN_MATCH).join('|');
      if (!windows.has(key)) windows.set(key, []);
      windows.get(key).push({ p, d });
    }
  });
  const tribes = new Map();
  people.forEach((p) => (p.ns || []).forEach((n) => {
    const k = normalize(n);
    if (!tribes.has(k)) tribes.set(k, { label: n, people: [] });
    tribes.get(k).people.push(p);
  }));
  const d = { ...data, byNum, byId, windows, tribes, projectId: null };
  return d;
}

/** صيغة القرابة بحسب بُعد كل طرف عن السلف المشترك (i للشخص، j للقريب) */
export function relationLabel(i, j, female) {
  const f = (m, w) => (female ? w : m);
  if (i === 0 && j === 0) return 'نسب مطابق تمامًا';
  if (i === 0 && j === 1) return f('ابنه', 'ابنته');
  if (i === 0 && j === 2) return f('حفيده', 'حفيدته');
  if (i === 1 && j === 0) return 'أبوه';
  if (i === 2 && j === 0) return 'جدّه';
  if (i === 1 && j === 1) return f('أخوه لأبيه', 'أخته لأبيه');
  if (i === 1 && j === 2) return f('ابن أخيه', 'بنت أخيه');
  if (i === 2 && j === 1) return f('عمّه', 'عمّته');
  if (i === 2 && j === 2) return f('ابن عمه', 'بنت عمه');
  return 'يلتقيان في النسب';
}

/** كل الأقارب المستنتجين لشخص، مجمّعين بحسب موضع السلف المشترك في سلسلته */
export function relativesOf(data, person) {
  const seen = new Map(); // رقم القريب ← أقرب التقاء
  const a = person.cn;
  for (let i = 0; i + MIN_MATCH <= a.length; i++) {
    const list = data.windows.get(a.slice(i, i + MIN_MATCH).join('|')) || [];
    for (const { p: b, d: j } of list) {
      if (b === person) continue;
      // اتساق بقية السلسلتين بعد نقطة الالتقاء
      const len = Math.min(a.length - i, b.cn.length - j);
      let ok = true;
      for (let k = MIN_MATCH; k < len; k++) if (a[i + k] !== b.cn[j + k]) { ok = false; break; }
      if (!ok) continue;
      // النزول إلى أقرب سلف مشترك (قد يتطابق ما تحت نافذة البحث)
      let ii = i, jj = j;
      while (ii > 0 && jj > 0 && a[ii - 1] === b.cn[jj - 1]) { ii--; jj--; }
      // المرأة لا تكون أبًا في سلسلة نسب غيرها
      if ((person.g === 'f' && ii === 0 && jj > 0) || (b.g === 'f' && jj === 0 && ii > 0)) continue;
      const prev = seen.get(b.n);
      if (!prev || ii + jj < prev.i + prev.j) seen.set(b.n, { p: b, i: ii, j: jj });
    }
  }
  const byDepth = new Map();
  for (const r of seen.values()) {
    if (r.i === 0 && r.j === 0) r.same = true;
    r.label = relationLabel(r.i, r.j, r.p.g === 'f');
    if (!byDepth.has(r.i)) byDepth.set(r.i, []);
    byDepth.get(r.i).push(r);
  }
  for (const list of byDepth.values()) list.sort((x, y) => x.j - y.j || x.p.n - y.p.n);
  return byDepth; // i ← قائمة
}

export function searchPeople(data, q) {
  const terms = normalize(q).split(' ').filter(Boolean);
  if (!terms.length) return data.people;
  return data.people.filter((p) => terms.every((t) => p.q.includes(t)));
}

// ------------------------------------------------------------------ نصوص التراجم
const textCache = new Map();
export async function getEntryText(projectId, person) {
  const key = `${projectId}/${person.tb}`;
  if (!textCache.has(key)) {
    textCache.set(key, fetch(new URL(`projects/${projectId}/texts/${person.tb}.json`, BASE))
      .then((r) => { if (!r.ok) throw new Error(`texts ${r.status}`); return r.json(); }));
  }
  const bucket = await textCache.get(key);
  return bucket[person.id] || [];
}

// ------------------------------------------------------------------ التمييز داخل النص
const TASH = /[\u0610-\u061A\u064B-\u065F\u0670\u0640]/;
const FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه' };
/** نص مطبّع مع خريطة المواضع إلى الأصل */
function foldMap(text) {
  let norm = ''; const map = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (TASH.test(ch)) continue;
    norm += FOLD[ch] ?? ch; map.push(i);
  }
  norm = norm.replace(/(^|[^\p{L}])اب[يا](?=\s)/gu, '$1ابو');
  return { norm, map };
}

/** مقاطع «…» التي سبقتها نسبة صريحة إلى النبي ﷺ — حديث نبوي */
export function hadithRanges(text) {
  const out = [];
  const re = /«[^«»]*»/g; let m;
  while ((m = re.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 70), m.index).replace(/[\u064B-\u0652\u0670]/g, '');
    if (/ﷺ|رسول الله|النبي/.test(before)) out.push([m.index, m.index + m[0].length, 'hadith']);
  }
  return out;
}
export function quranRanges(text) {
  const out = []; const re = /﴿[^﴾]*﴾/g; let m;
  while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length, 'ayah']);
  return out;
}

/** مواضع اسم صاحب الترجمة في النص.
 *  يُميَّز الاسم إذا طابق اسم الصفحة كاملًا، أو كان جزءًا منه بحلقتين على الأقل (فلان بن فلان) لا تليه حلقة مخالفة،
 *  أو كان اسم الصفحة جزءًا منه. ولا يُميَّز الاسم المفرد لاشتراك الناس فيه. */
export function nameRanges(text, person) {
  const links = person.cn;
  if (!links.length) return [];
  const { norm, map } = foldMap(text);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const CONN = '(?:بن|ابن|بنت|ابنه)';
  const PREFIX = new Set(['ابو', 'ام', 'عبد', 'ذو', 'ذي', 'ابن']);
  const linkPat = (link) => {
    const w = link.split(' ').map(esc);
    const min = PREFIX.has(link.split(' ')[0]) && w.length > 1 ? 2 : 1;
    let pat = w.slice(0, min).join('\\s+');
    let tail = '';
    for (let k = w.length - 1; k >= min; k--) tail = `(?:\\s+${w[k]}${tail})?`;
    return pat + tail;
  };
  const firstWords = (link) => { const w = link.split(' '); return PREFIX.has(w[0]) && w.length > 1 ? `${w[0]} ${w[1]}` : w[0]; };
  const out = [];
  const tried = [];
  // المرشحات: من الاسم الكامل نزولًا إلى حلقتين؛ والاسم ذو الحلقة الواحدة يُقبل كاملًا بنسبته فقط
  if (links.length >= 2) for (let k = links.length; k >= 2; k--) tried.push(k);
  const fullSingle = links.length === 1 ? normalizeName(person.nm) : null;
  const taken = [];
  const free = (a, b) => !taken.some(([x, y]) => a < y && b > x);
  const pushRange = (a, b) => {
    taken.push([a, b]);
    let end = map[b - 1] + 1;
    while (end < text.length && TASH.test(text[end])) end++;
    out.push([map[a], end, 'self']);
  };
  for (const k of tried) {
    const pat = new RegExp(`(?<![\\p{L}])${links.slice(0, k).map(linkPat).join(`\\s+${CONN}\\s+`)}(?![\\p{L}])`, 'gu');
    let m;
    while ((m = pat.exec(norm))) {
      const a = m.index, b = a + m[0].length;
      if (!free(a, b)) continue;
      // حلقة تالية مخالفة تعني شخصًا آخر
      const nx = norm.slice(b).match(new RegExp(`^\\s+${CONN}\\s+(\\S+(?:\\s+\\S+)?)`, 'u'));
      if (nx && k < links.length && !nx[1].startsWith(firstWords(links[k]))) continue;
      pushRange(a, b);
    }
  }
  if (fullSingle) {
    const pat = new RegExp(`(?<![\\p{L}])${esc(fullSingle)}(?![\\p{L}])`, 'gu'); let m;
    while ((m = pat.exec(norm))) if (free(m.index, m.index + m[0].length)) pushRange(m.index, m.index + m[0].length);
  }
  return out;
}
function normalizeName(s) { return foldMap(s).norm.replace(/\s+/g, ' ').trim(); }

/** تحويل النص إلى HTML آمن مع طبقات التمييز (الأحاديث، الآيات، اسم الصاحب) */
export function markup(text, ranges, esc) {
  const cuts = new Set([0, text.length]);
  ranges.forEach(([a, b]) => { cuts.add(a); cuts.add(b); });
  const pts = [...cuts].sort((x, y) => x - y);
  let html = '';
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1];
    const cover = ranges.filter(([x, y]) => x <= a && y >= b);
    const cls = cover.map((r) => r[2]);
    const link = cover.find((r) => r[3]);
    let t = esc(text.slice(a, b));
    if (cls.length) t = `<span class="${[...new Set(cls)].map((c) => `hl-${c}`).join(' ')}">${t}</span>`;
    html += link ? `<a class="ref" href="${esc(link[3])}" title="${esc(link[4] || '')}">${t}</a>` : t;
  }
  return html;
}

// ------------------------------------------------------------------ استكمال السلاسل القصيرة
/** تُستكمل سلسلة قصيرة بسلسلة أطول إذا طابقتها في آخر ثلاث حلقات، وكانت كل الاستكمالات المرشحة متسقة.
 *  النتيجة في p.ecn (مطبّعة) وp.ec (للعرض) وp.ext (عدد الحلقات المضافة). تُكرّر حتى الاستقرار. */
export function extendChains(data) {
  if (data._extended) return;
  // الاستكمال محسوب مسبقًا وقت البناء (p.x: حلقات العرض المضافة)
  data.people.forEach((p) => {
    p.ec = p.x ? p.c.concat(p.x) : p.c;
    p.ecn = p.x ? p.cn.concat(p.x.map(normLink)) : p.cn;
    p.ext = p.x ? p.x.length : 0;
  });
  data._extended = true;
}

// ------------------------------------------------------------------ بين صحابيين
/** أقرب التقاء بين سلسلتين: ثلاث حلقات متطابقة على الأقل واتساق ما بعدها */
function align(a, b) {
  let best = null;
  for (let i = 0; i + 3 <= a.length; i++) for (let j = 0; j + 3 <= b.length; j++) {
    if (a[i] !== b[j] || a[i + 1] !== b[j + 1] || a[i + 2] !== b[j + 2]) continue;
    const len = Math.min(a.length - i, b.length - j);
    let ok = true; for (let k = 3; k < len; k++) if (a[i + k] !== b[j + k]) { ok = false; break; }
    if (!ok) continue;
    let ii = i, jj = j; while (ii > 0 && jj > 0 && a[ii - 1] === b[jj - 1]) { ii--; jj--; }
    if (!best || ii + jj < best.i + best.j) best = { i: ii, j: jj };
  }
  return best;
}
export function meetBetween(data, a, b) {
  let r = align(a.cn, b.cn);
  if (r) return { ...r, extended: false, aChain: a.c, bChain: b.c, label: relationLabel(r.i, r.j, b.g === 'f') };
  extendChains(data);
  r = align(a.ecn, b.ecn);
  if (r) return { ...r, extended: true, aChain: a.ec, bChain: b.ec, label: relationLabel(r.i, r.j, b.g === 'f') };
  return null;
}

// ------------------------------------------------------------------ شجرة الأنساب
/** تُبنى من السلاسل (بعد الاستكمال) معكوسة من الأعلى نزولًا. جذر كل فرع هو أعلى ثلاث حلقات مجتمعة،
 *  حتى لا يجتمع تحت اسم واحد أشخاص مختلفون اتفقت أسماؤهم. */
export function buildTree(data) {
  if (data._tree) return data._tree;
  extendChains(data);
  const root = { key: '', name: '', kids: new Map(), people: [], count: 0, depth: 0 };
  let skipped = 0;
  for (const p of data.people) {
    const chain = p.ecn, disp = p.ec;
    if (chain.length < 3) { skipped++; continue; }
    const L = chain.length;
    const rootKey = chain.slice(L - 3).reverse().join('<');
    if (!root.kids.has(rootKey)) root.kids.set(rootKey, { key: rootKey, name: disp[L - 1], sub: `${disp[L - 2]} بن ${disp[L - 1]}`, kids: new Map(), people: [], count: 0, depth: 1, parent: root, top: [disp[L - 1], disp[L - 2], disp[L - 3]] });
    let node = root.kids.get(rootKey); node.count++;
    if (L === 3) { node.people.push(p); root.count++; continue; }
    for (let k = L - 4; k >= 0; k--) {
      const key = `${node.key}>${chain[k]}`;
      if (!node.kids.has(key)) node.kids.set(key, { key, name: disp[k], kids: new Map(), people: [], count: 0, depth: node.depth + 1, parent: node });
      node = node.kids.get(key); node.count++;
    }
    node.people.push(p);
    root.count++;
  }
  const index = new Map();
  (function walk(n) { index.set(n.key, n); n.kids.forEach(walk); })(root);
  data._tree = { root, index, skipped };
  return data._tree;
}
