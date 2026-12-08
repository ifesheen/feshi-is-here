// "This week" tab: opening-hours parsing and venue/event filtering by day.
import { haversine, fa } from "./util.js";

// OSM weekday order, Monday first. JS getDay() is Sunday first.
const OSM_DAYS = { mo: 0, mon: 0, tu: 1, tue: 1, we: 2, wed: 2, th: 3, thu: 3, fr: 4, fri: 4, sa: 5, sat: 5, st: 5, su: 6, sun: 6 };
const toJs = (osmIdx) => (osmIdx + 1) % 7;
const cache = new Map();

function toMin(hhmm) { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; }

function parseTimes(t) {
  const out = [];
  for (const m of t.matchAll(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g)) {
    const a = toMin(m[1]);
    let b = toMin(m[2]);
    if (b === 0) b = 1440;
    out.push([a, b < a ? 1440 : b]); // overnight ranges are cut at midnight
  }
  return out;
}

/** @returns {Array<[number, number][]> | null} ranges per JS weekday, or null if the text can't be understood. */
export function parseHours(raw) {
  if (!raw || /[؀-ۿ]/.test(raw)) return null;
  const str = raw.toLowerCase().replace(/\s+to\s+/g, "-").replace(/\s*-\s*/g, "-").trim();
  const week = Array.from({ length: 7 }, () => []);
  if (str === "24/7") return week.map(() => [[0, 1440]]);
  let matched = false;
  for (const rule of str.split(";")) {
    const r = rule.trim();
    if (!r) continue;
    const m = /^([a-z][a-z,\- ]*?)?\s*((?:\d{1,2}:\d{2}-\d{1,2}:\d{2}[ ,]*)+|off|closed)$/.exec(r);
    if (!m) return null;
    const days = [];
    if (!m[1]) for (let i = 0; i < 7; i++) days.push(i);
    else {
      for (const tok of m[1].split(",")) {
        const [a, b] = tok.trim().split("-");
        if (!(a in OSM_DAYS) || (b && !(b in OSM_DAYS))) return null;
        let i = OSM_DAYS[a];
        const end = b ? OSM_DAYS[b] : i;
        for (let n = 0; n < 7; n++) { days.push(i); if (i === end) break; i = (i + 1) % 7; }
      }
    }
    const ranges = /^(off|closed)$/.test(m[2]) ? [] : parseTimes(m[2]);
    days.forEach((d) => { week[toJs(d)] = ranges; });
    matched = true;
  }
  return matched ? week : null;
}

/** Opening info for one place on a JS weekday: {known, ranges}. */
export function hoursOn(place, jsDay) {
  if (!place.h) return { known: false, ranges: [] };
  if (!cache.has(place.i)) cache.set(place.i, parseHours(place.h));
  const week = cache.get(place.i);
  return week ? { known: true, ranges: week[jsDay] } : { known: false, ranges: [] };
}

export const EVENT_GROUPS = [
  { id: "all", label: "همه", cats: ["gallery", "museum", "stage", "historic", "attraction"] },
  { id: "gallery", label: "گالری", cats: ["gallery"] },
  { id: "museum", label: "موزه", cats: ["museum"] },
  { id: "stage", label: "سینما و تئاتر", cats: ["stage"] },
  { id: "sights", label: "تاریخی و دیدنی", cats: ["historic", "attraction"] },
];

const FA_DAY_SHORT = ["ی", "د", "س", "چ", "پ", "ج", "ش"]; // index = JS getDay()
const FA_DAY_LONG = ["یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];
const dayNum = new Intl.DateTimeFormat("fa-IR", { day: "numeric" });
const monthName = new Intl.DateTimeFormat("fa-IR", { month: "long" });

export function weekDays(from = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    return { date, js: date.getDay(), short: FA_DAY_SHORT[date.getDay()], long: FA_DAY_LONG[date.getDay()], num: dayNum.format(date), month: monthName.format(date), iso: isoDate(date) };
  });
}

export const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const rangesText = (ranges) => fa(ranges.map(([a, b]) => `${hm(a)} تا ${b >= 1440 ? "24:00" : hm(b)}`).join("، "));

/** Venues open on a given day, plus those whose hours are unknown. Sorted by distance from `start`. */
export function listVenues(places, { day, group, start }) {
  const cats = new Set(EVENT_GROUPS.find((g) => g.id === group).cats);
  const open = [], unknown = [];
  for (const p of places) {
    if (!cats.has(p.c)) continue;
    const info = hoursOn(p, day.js);
    const d = haversine(start, { lat: p.y, lon: p.x });
    if (!info.known) unknown.push({ p, d });
    else if (info.ranges.length) open.push({ p, d, ranges: info.ranges });
  }
  const byDist = (a, b) => a.d - b.d;
  return { open: open.sort(byDist), unknown: unknown.sort(byDist) };
}

/** Optional curated events (data/events.json). Each: {id,title,venue,cat,from,to,time,url}; dates are YYYY-MM-DD. */
export async function loadEvents() {
  try {
    const r = await fetch("data/events.json");
    if (!r.ok) return [];
    const list = await r.json();
    return Array.isArray(list) ? list.filter((e) => e && e.title && e.from) : [];
  } catch {
    return [];
  }
}

export const eventsOn = (events, day) => events.filter((e) => e.from <= day.iso && day.iso <= (e.to || e.from));
