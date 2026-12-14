import { SUPABASE_URL, BUCKET } from '../lib/supabase.js';
import { num } from '../lib/utils.js';

export const ORDER = ['f296', 'p911', 'm4', 'amg', 'supra', 'r8', 'huracan', 'm720s'];

/* Storage stores relative paths; the UI always works with public URLs. */
export function publicUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${String(path)
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}

export function mapRow(r) {
  const sp = r && r.specs && typeof r.specs === 'object' ? r.specs : {};
  return {
    id: String((r && r.id) || ''),
    n: (r && r.name) || 'بدون نام',
    tg: sp.tagline || '',
    c: (r && r.category) || 'اسپرت',
    p: num(r && r.price, 0),
    hp: num(sp.hp, 0),
    s: num(sp.zero_to_100, 0),
    t: num(sp.top_speed, 0),
    e: sp.engine || '',
    y: num(sp.year, 0),
    seats: num(sp.seats, 2),
    d: (r && r.description) || '',
    br: sp.brand || '',
    photos: Array.isArray(r && r.photos) ? r.photos.filter(Boolean).map(publicUrl) : [],
    frames: Array.isArray(r && r.frames) ? r.frames.filter(Boolean).map(publicUrl) : [],
    published: !r || r.published !== false,
    created_at: (r && r.created_at) || '',
  };
}

export function mapRows(rows) {
  return sortCars((rows || []).map(mapRow).filter((c) => c.id));
}

/* Known cars keep their original order; new cars come after them, newest first. */
export function sortCars(list) {
  return [...list].sort((a, b) => {
    const ia = ORDER.indexOf(a.id);
    const ib = ORDER.indexOf(b.id);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    const ta = Date.parse(a.created_at) || 0;
    const tb = Date.parse(b.created_at) || 0;
    return tb - ta;
  });
}
