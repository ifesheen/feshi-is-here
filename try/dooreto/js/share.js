// Share links, Google Maps hand-off and GPX export.
export function encodeRoute(route, start) {
  const ids = route.stops.map((s) => s.place.i).join(",");
  return `#r=${start.lat.toFixed(5)},${start.lon.toFixed(5)}~${ids}~${route.loop ? 1 : 0}`;
}

export function decodeRoute(hash) {
  const m = /^#r=([-\d.]+),([-\d.]+)~([^~]*)~([01])$/.exec(hash || "");
  if (!m) return null;
  return { start: { lat: +m[1], lon: +m[2] }, ids: m[3].split(",").filter(Boolean), loop: m[4] === "1" };
}

export function shareUrl(route, start) {
  return location.origin + location.pathname + encodeRoute(route, start);
}

export function googleMapsUrl(route, start) {
  const pts = route.stops.map((s) => `${s.place.y},${s.place.x}`);
  const origin = `${start.lat},${start.lon}`;
  const dest = route.loop ? origin : pts[pts.length - 1];
  const via = route.loop ? pts : pts.slice(0, -1);
  const q = new URLSearchParams({ api: "1", origin, destination: dest, travelmode: "walking" });
  if (via.length) q.set("waypoints", via.slice(0, 9).join("|"));
  return `https://www.google.com/maps/dir/?${q}`;
}

export function placeMapsUrl(p) {
  return `https://www.google.com/maps/search/?api=1&query=${p.y},${p.x}`;
}

const xml = (s) => String(s).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]));

export function toGpx(route, geometry, name) {
  const wpts = route.stops.map((s) => `<wpt lat="${s.place.y}" lon="${s.place.x}"><name>${xml(s.place.n)}</name></wpt>`).join("");
  const trk = geometry.map(([la, lo]) => `<trkpt lat="${la}" lon="${lo}"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Dooreto" xmlns="http://www.topografix.com/GPX/1/1">` +
    `${wpts}<trk><name>${xml(name)}</name><trkseg>${trk}</trkseg></trk></gpx>`;
}

export function download(filename, text, type = "application/gpx+xml") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
