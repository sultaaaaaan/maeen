// موجّه بسيط قائم على الرابط (#/...) — يعمل على أي استضافة ثابتة دون إعدادات خادم.

const routes = [];
export function route(pattern, handler) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ re, keys, handler });
}

export function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qstr = ''] = raw.split('?');
  return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qstr)) };
}

export function href(path, query) {
  const q = query && Object.keys(query).length ? '?' + new URLSearchParams(query).toString() : '';
  return `#${path}${q}`;
}
export function go(path, query, { replace = false } = {}) {
  const h = href(path, query);
  if (replace) history.replaceState(null, '', h); else location.hash = h;
  if (replace) window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function resolve() {
  const { path, query } = parseHash();
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      return { handler: r.handler, params, query, path };
    }
  }
  return { handler: null, params: {}, query, path };
}
