export const fmt = (n) => {
  const v = Number(n);
  return (Number.isFinite(v) ? v : 0).toLocaleString('fa-IR');
};

export const money = (n) => {
  const v = Number(n);
  return '$' + (Number.isFinite(v) ? v : 0).toLocaleString('en-US');
};

/* Convert Persian digits to Latin digits. */
export const en = (t) =>
  String(t || '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

/* Digits only (used by price filters). */
export const nd = (v) => en(v).replace(/[^\d]/g, '');

export const idClean = (v) => String(v || '').slice(0, 254);

export const PWOK = (p) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

export const loadFav = () => {
  try {
    const v = JSON.parse(localStorage.getItem('velox-fav') || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
};

const KNOWN = /^(home|catalog|compare|favs|login|signup|profile|admin)$/;

/* Hash routing: #home, #catalog, #car-<id>, ... Unknown routes fall back to home. */
export const parseRoute = (hash) => {
  const raw = String(hash || '')
    .replace(/^#\/?/, '')
    .trim();
  if (!raw) return 'home';
  if (KNOWN.test(raw)) return raw;
  if (/^car-[a-z0-9][a-z0-9-]{0,39}$/.test(raw)) return raw;
  return 'home';
};

export const num = (v, d = 0) => {
  if (v === null || v === undefined || v === '') return d;
  const n = Number(en(v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : d;
};

export const int = (v, d = 0) => {
  const n = num(v, d);
  return Number.isFinite(n) ? Math.trunc(n) : d;
};

export const sortByName = (files) =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

export const uid = () => Math.random().toString(36).slice(2, 8);
