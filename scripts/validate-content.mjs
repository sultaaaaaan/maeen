#!/usr/bin/env node
// مدقق المحتوى: يتحقق من بنية ملفات الكتب، ومن وجود استشهاد لكل كتلة منقولة،
// ومن أن كل نص حرفي موجود فعلًا في النص المصدري (sources/<bookId>.txt) إن وُجد.
// التشغيل: node scripts/validate-content.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const C = (p) => join(ROOT, 'content', p);
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const errors = [], warnings = [];
const VERBATIM = new Set(['text', 'list', 'quote', 'ayah', 'hadith']);
const TYPES = new Set([...VERBATIM, 'summary', 'note', 'heading']);

const cfg = read(C('config.json'));
for (const k of ['siteName', 'thmanyahFont', 'showDemoContent', 'version']) if (!(k in cfg)) errors.push(`config.json: الحقل ${k} مفقود`);

const projects = read(C('projects.json')).projects;
const projIds = new Set(projects.map((p) => p.id));
if (projIds.size !== projects.length) errors.push('projects.json: معرّفات مكررة');
for (const p of projects) for (const k of ['id', 'title', 'order']) if (p[k] == null) errors.push(`projects.json/${p.id}: الحقل ${k} مفقود`);

const idx = read(C('books/index.json'));
let blocksChecked = 0, verbatimChecked = 0;
for (const id of idx.books) {
  const dir = C(`books/${id}`);
  if (!existsSync(join(dir, 'book.json'))) { errors.push(`${id}: book.json غير موجود`); continue; }
  const book = read(join(dir, 'book.json'));
  const where = `books/${id}`;
  if (book.id !== id) errors.push(`${where}: المعرّف لا يطابق اسم المجلد`);
  for (const k of ['title', 'author', 'rights', 'toc']) if (!book[k]) errors.push(`${where}: الحقل ${k} مفقود`);
  if (typeof book.rights?.public !== 'boolean') errors.push(`${where}: rights.public يجب أن يكون true أو false صراحةً`);
  if (book.project != null && !projIds.has(book.project)) errors.push(`${where}: مشروع غير معروف "${book.project}"`);

  const srcPath = join(ROOT, 'sources', `${id}.txt`);
  const source = existsSync(srcPath) ? readFileSync(srcPath, 'utf8').normalize('NFC') : null;
  if (!source && !book.demo) warnings.push(`${where}: لا يوجد نص مصدري في sources/ — تعذّر التحقق الآلي من مطابقة النصوص`);

  const walk = (items) => items.flatMap((t) => [t, ...(t.children ? walk(t.children) : [])]);
  const seenIds = new Set();
  for (const t of walk(book.toc)) {
    const sp = join(dir, 'sections', `${t.id}.json`);
    if (!existsSync(sp)) { errors.push(`${where}: ملف القسم ${t.id} غير موجود`); continue; }
    const sec = read(sp);
    const bIds = new Set(sec.blocks.map((b) => b.id));
    for (const b of sec.blocks) {
      blocksChecked++;
      const at = `${where}/${t.id}#${b.id}`;
      if (seenIds.has(b.id)) errors.push(`${at}: معرّف كتلة مكرر`);
      seenIds.add(b.id);
      if (!TYPES.has(b.type)) errors.push(`${at}: نوع غير معروف "${b.type}"`);
      if (VERBATIM.has(b.type)) {
        const c = b.cite || {};
        if (c.page == null && c.loc == null) errors.push(`${at}: نص منقول بلا موضع (page أو loc)`);
        if (source) {
          const parts = b.type === 'list' ? b.items : [b.text];
          for (const s of parts) {
            verbatimChecked++;
            if (!source.includes(String(s).normalize('NFC'))) errors.push(`${at}: النص غير مطابق للمصدر: «${String(s).slice(0, 50)}…»`);
          }
        }
      }
      if (b.type === 'summary') {
        if (!b.sources?.length && !b.cite) errors.push(`${at}: ملخّص بلا إحالة إلى مصدره`);
        (b.sources || []).forEach((s) => bIds.has(s) || errors.push(`${at}: إحالة إلى كتلة غير موجودة "${s}"`));
      }
    }
  }
}

// ---------- بيانات التراجم (أسماء فقط) ----------
let peopleChecked = 0, peopleTextParas = 0, refsChecked = 0;
for (const proj of projects) {
  const pp = C(`projects/${proj.id}/people.json`);
  if (!existsSync(pp)) continue;
  const data = read(pp);
  const srcFile = join(ROOT, 'sources', data.source.file || '');
  const src = data.source.file && existsSync(srcFile) ? readFileSync(srcFile, 'utf8').normalize('NFC') : null;
  if (!src) warnings.push(`projects/${proj.id}/people.json: النص المصدري غير موجود — تعذّرت مطابقة الأسماء`);
  const bareSrc = src ? src.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, '') : null;
  const seen = new Set();
  // نصوص التراجم: كل فقرة يجب أن تكون سطرًا بلفظه في النص المصدري
  const lines = src ? new Set(src.split('\n')) : null;
  const tdir = C(`projects/${proj.id}/texts`);
  let parasChecked = 0;
  const buckets = new Map();
  for (const p of data.people) {
    if (p.tb == null) { errors.push(`projects/${proj.id}/people#${p.id}: لا ملف نص`); continue; }
    if (!buckets.has(p.tb)) {
      const f = join(tdir, `${p.tb}.json`);
      buckets.set(p.tb, existsSync(f) ? read(f) : null);
      if (!buckets.get(p.tb)) errors.push(`projects/${proj.id}/texts/${p.tb}.json مفقود`);
    }
    const paras = buckets.get(p.tb)?.[p.id];
    if (!paras) { errors.push(`projects/${proj.id}/people#${p.id}: نص الترجمة مفقود`); continue; }
    for (const [, , t] of paras) {
      parasChecked++;
      if (lines && !lines.has(t.normalize('NFC'))) errors.push(`projects/${proj.id}/people#${p.id}: فقرة غير مطابقة للمصدر: «${t.slice(0, 40)}…»`);
    }
    // الإحالات: الفقرة والموضع والترجمة المحال إليها موجودة، ولا يحيل أحد إلى نفسه
    for (const [i, a, b, tid] of p.r || []) {
      refsChecked++;
      const t = paras[i]?.[2];
      if (!t || !(a >= 0 && b > a && b <= t.length)) errors.push(`projects/${proj.id}/people#${p.id}: إحالة خارج النص`);
      if (!data.people.some((q) => q.id === tid) || tid === p.id) errors.push(`projects/${proj.id}/people#${p.id}: إحالة إلى ترجمة غير صالحة ${tid}`);
    }
  }
  peopleTextParas += parasChecked;
  for (const p of data.people) {
    peopleChecked++;
    const at = `projects/${proj.id}/people#${p.n}`;
    if (seen.has(`${p.n}|${p.i}`)) errors.push(`${at}: ترجمة مكررة`);
    seen.add(`${p.n}|${p.i}`);
    for (const k of ['n', 'nm', 'c', 'v', 'p', 'i']) if (p[k] == null || p[k] === '') errors.push(`${at}: الحقل ${k} مفقود`);
    if (src && p.f !== 2 && !src.includes(String(p.nm).normalize('NFC'))) errors.push(`${at}: الاسم غير موجود بلفظه في المصدر: «${p.nm}»`);
    for (const [who, place] of p.mx || []) {
      if (bareSrc && !bareSrc.includes(`يجتمع هو و${who === 'رسول الله ﷺ' ? '' : who}`.replace(/و$/, 'و'))) errors.push(`${at}: عبارة الالتقاء غير موجودة في المصدر`);
    }
    for (const [tid, text] of p.ev || []) {
      if (src && !text.split('\n').every((t) => src.includes(t.normalize('NFC')))) errors.push(`${at}: نص الدليل «${tid}» غير مطابق للمصدر`);
    }
    for (const [tid] of p.t || []) if (!data.categories.some((c) => c.id === tid)) errors.push(`${at}: تصنيف غير معروف ${tid}`);
  }
}

warnings.forEach((w) => console.log('تنبيه:', w));
if (errors.length) { errors.forEach((e) => console.error('خطأ:', e)); console.error(`\n✗ ${errors.length} خطأ`); process.exit(1); }
// دليل الطبعات: كل رأي منسوب برابط، ويشير إلى طبعة موجودة، والاقتباس الحرفي قصير
let edBooks = 0, edOpinions = 0;
for (const proj of projects.filter((p) => p.datasets?.includes('editions'))) {
  const f = join(ROOT, 'content', 'projects', proj.id, 'editions.json');
  if (!existsSync(f)) { errors.push(`projects/${proj.id}/editions.json مفقود`); continue; }
  const d = read(f);
  for (const b of d.books) {
    edBooks++;
    const ids = new Set(b.editions.map((e) => e.id));
    for (const e of b.editions) if (!e.missing && !e.sources?.length && !b.opinions.some((o) => o.source && [o.edition, ...(o.also || [])].includes(e.id))) errors.push(`${proj.id}/${b.id}/${e.id}: طبعة بلا مصدر`);
    for (const o of b.opinions) {
      edOpinions++;
      for (const id of [o.edition, ...(o.also || [])]) if (!ids.has(id)) errors.push(`${proj.id}/${b.id}: رأي يشير إلى طبعة غير موجودة ${id}`);
      if (!/^https:\/\//.test(o.url || '')) errors.push(`${proj.id}/${b.id}: رأي بلا رابط (${o.who})`);
      if (!o.who || !(o.date || o.source)) errors.push(`${proj.id}/${b.id}: رأي ناقص البيانات`);
      if (o.source && !d.recSources?.some((x) => x.id === o.source)) errors.push(`${proj.id}/${b.id}: مصدر غير مسجّل ${o.source}`);
      if (o.quote && o.quote.split(/\s+/).length >= 15) errors.push(`${proj.id}/${b.id}: اقتباس طويل (${o.who})`);
    }
  }
}
console.log(`✓ المحتوى سليم — دليل الطبعات: ${edBooks} كتاب و${edOpinions} رأيًا موثّقًا — ${refsChecked} إحالة مربوطة صالحة — ${projects.length} مشروع، ${peopleChecked} ترجمة طوبقت أسماؤها و${peopleTextParas} فقرة من نصوصها مع المصدر، ${idx.books.length} كتاب، ${blocksChecked} كتلة، ${verbatimChecked} نصًا حرفيًا طوبق مع المصدر.`);
