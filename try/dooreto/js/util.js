// Small helpers shared across modules.
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export const fa = (v) => String(v).replace(/\d/g, (d) => FA_DIGITS[+d]);

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Great-circle distance in metres. */
export function haversine(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function fmtDuration(min) {
  min = Math.max(0, Math.round(min));
  if (min < 60) return `${fa(min)} دقیقه`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${fa(h)} ساعت و ${fa(m)} دقیقه` : `${fa(h)} ساعت`;
}

export function fmtDistance(m) {
  if (m < 950) return `${fa(Math.round(m / 10) * 10 || 10)} متر`;
  const km = m / 1000;
  return `${fa(String(+km.toFixed(km < 10 ? 1 : 0)).replace(".", "٫"))} کیلومتر`;
}

export function fmtClock(date) {
  const h = String(date.getHours()).padStart(2, "0"), m = String(date.getMinutes()).padStart(2, "0");
  return fa(`${h}:${m}`);
}

/** Seeded PRNG (mulberry32) so "another route" is reproducible. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const debounce = (fn, ms) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};
