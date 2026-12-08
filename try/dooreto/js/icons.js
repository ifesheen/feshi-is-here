// Stroke icons (24px grid, currentColor).
const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ICON = {
  locate: svg('<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/>'),
  map: svg('<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>'),
  bookmark: svg('<path d="M6.5 3.5h11v17L12 16.5l-5.5 4v-17Z"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.1"/>'),
  back: svg('<path d="m9 5 7 7-7 7"/>'),
  heart: svg('<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"/>'),
  swap: svg('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
  share: svg('<path d="M12 15V3.5M8 7l4-3.5L16 7"/><path d="M5 12v7.5h14V12"/>'),
  walk: svg('<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 2.5-6.5L9.5 12l2-4.5 3.5 2.5 2.5.5M11.5 15 15 17l1 4"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5-12-7.5Z"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>'),
  download: svg('<path d="M12 3.5v11M8 11l4 3.5 4-3.5"/><path d="M5 19.5h14"/>'),
  external: svg('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5.5H4.5V6H10"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  trash: svg('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7"/>'),
};

const CAT_PATHS = {
  park: '<path d="M12 21v-5"/><path d="M12 16c-3.5 0-6-2.2-6-5 0-1.6.8-3 2-3.8C8.3 4.9 10 3.5 12 3.5s3.7 1.4 4 3.7c1.2.8 2 2.2 2 3.8 0 2.8-2.5 5-6 5Z"/>',
  viewpoint: '<path d="m3 19 6-10 4 6 2-3 6 7H3Z"/><circle cx="17.5" cy="6.5" r="1.5"/>',
  museum: '<path d="M3 9.5 12 4l9 5.5M5.5 10.5v6.5M9.8 10.5v6.5M14.2 10.5v6.5M18.5 10.5v6.5M3.5 20h17M4.5 17.5h15"/>',
  historic: '<path d="M5 20V9l3 1.5V7l4-3 4 3v3.5L19 9v11M5 20h14M10 20v-4.5a2 2 0 0 1 4 0V20"/>',
  attraction: '<path d="m11 3.5 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z"/><path d="M18.5 16.5v3.5M16.8 18.2h3.4"/>',
  gallery: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
  stage: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h13A1.5 1.5 0 0 1 20 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5V14a2 2 0 0 0 0-4V8.5Z"/><path d="M14 8v1.5M14 11.2v1.6M14 14.5V16"/>',
  cafe: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1.2 1.2 1.3 1.2 2.5M12.3 3.5c0 1.2 1.2 1.3 1.2 2.5"/>',
  restaurant: '<path d="M6 3.5v6.5a2 2 0 0 0 4 0V3.5M8 12v8.5M16.5 20.5v-17c-2.2 1.2-3.2 3.7-3.2 6.5v2.5h3.2"/>',
  sweets: '<path d="M7.5 11.5a4.5 4.5 0 1 1 9 0"/><path d="M6.8 11.5h10.4L12 21l-5.2-9.5Z"/>',
  books: '<path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5Z"/><path d="M5 17a3 3 0 0 1 3-3h10M9.5 8h5"/>',
  bazaar: '<path d="M5.5 8h13l-1 12h-11l-1-12Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  fun: '<circle cx="12" cy="10.5" r="6.5"/><circle cx="12" cy="10.5" r="1.4"/><path d="M12 4v13M5.5 10.5h13M7.4 5.9l9.2 9.2M16.6 5.9l-9.2 9.2M8 21l4-4 4 4"/>',
};
/** Category glyph; stroke follows currentColor so it can sit on any chip or pin. */
export const catIcon = (cat, sw = 1.9) => svg(CAT_PATHS[cat] || CAT_PATHS.attraction).replace('stroke-width="1.8"', `stroke-width="${sw}"`);

ICON.sparkle = svg('<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 15.5v4M17 17.5h4"/>');
ICON.layers = svg('<path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>');
ICON.flag = svg('<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>');
ICON.check = svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>');
ICON.calendar = svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>');
ICON.user = svg('<circle cx="12" cy="8.5" r="3.7"/><path d="M4.8 20c.6-3.6 3.4-5.6 7.2-5.6s6.6 2 7.2 5.6"/>');
