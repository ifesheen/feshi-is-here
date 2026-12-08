// Walking directions from the public OSM foot router, with a straight-line fallback.
import { haversine } from "./util.js";
import { DETOUR } from "./planner.js";

const ENDPOINT = "https://routing.openstreetmap.de/routed-foot/route/v1/foot/";
const cache = new Map();

/** @returns {{geometry:[number,number][], legs:{distance:number,duration:number,steps:any[],estimated?:boolean}[], source:'osm'|'estimate'}} */
export async function walkingRoute(points, speedMPerMin) {
  const key = points.map((p) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`).join(";");
  if (cache.has(key)) return cache.get(key);
  let result;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    const coords = points.map((p) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
    const res = await fetch(`${ENDPOINT}${coords}?overview=full&geometries=geojson&steps=true`, { signal: ctrl.signal });
    clearTimeout(timer);
    const data = await res.json();
    if (data.code !== "Ok" || !data.routes?.[0]) throw new Error(data.code || "no route");
    const r = data.routes[0];
    result = {
      source: "osm",
      waypoints: (data.waypoints || []).map((w) => ({ lat: w.location[1], lon: w.location[0] })),
      geometry: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
      legs: r.legs.map((l) => ({
        distance: l.distance,
        duration: (l.distance / speedMPerMin) * 60, // use the user's pace, not the router's
        steps: l.steps || [],
      })),
    };
  } catch (e) {
    result = fallback(points, speedMPerMin);
  }
  cache.set(key, result);
  return result;
}

function fallback(points, speed) {
  const legs = [];
  for (let i = 1; i < points.length; i++) {
    const m = haversine(points[i - 1], points[i]) * DETOUR;
    legs.push({ distance: m, duration: (m / speed) * 60, steps: [], estimated: true });
  }
  return { source: "estimate", geometry: points.map((p) => [p.lat, p.lon]), legs };
}

const MOD = {
  left: "چپ", right: "راست", "slight left": "کمی به چپ", "slight right": "کمی به راست",
  "sharp left": "تند به چپ", "sharp right": "تند به راست", straight: "مستقیم", uturn: "دور",
};

/** Persian instruction for an OSRM step. */
export function instruction(step) {
  const m = step.maneuver || {};
  const name = step.name ? ` در ${step.name}` : "";
  const mod = m.modifier;
  switch (m.type) {
    case "depart": return `شروع کن${step.name ? ` از ${step.name}` : ""}`;
    case "arrive": return "به مقصد رسیدی";
    case "roundabout": case "rotary": return `وارد میدان شو و از خروجی ${m.exit || ""} برو${name}`.replace("  ", " ");
    case "turn": case "end of road": case "fork": case "off ramp": case "on ramp": case "merge": case "new name": case "continue": default:
      if (!mod || mod === "straight") return `مستقیم ادامه بده${name}`;
      if (mod === "uturn") return "دور بزن";
      if (mod.startsWith("slight")) return `${MOD[mod]} بپیچ${name}`;
      if (mod.startsWith("sharp")) return `${MOD[mod]} بپیچ${name}`;
      return `به ${MOD[mod]} بپیچ${name}`;
  }
}
