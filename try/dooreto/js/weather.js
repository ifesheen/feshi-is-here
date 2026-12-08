// Current weather + sunrise/sunset from Open-Meteo (no API key). Failure is non-fatal.
const LABELS = [
  [[0], "صاف", "☀️"], [[1, 2], "کمی ابری", "🌤️"], [[3], "ابری", "☁️"], [[45, 48], "مه‌آلود", "🌫️"],
  [[51, 53, 55, 56, 57], "نم‌نم باران", "🌦️"], [[61, 63, 65, 66, 67], "بارانی", "🌧️"],
  [[71, 73, 75, 77, 85, 86], "برفی", "🌨️"], [[80, 81, 82], "رگبار", "🌧️"], [[95, 96, 99], "رعد و برق", "⛈️"],
];

export async function getWeather(lat, lon) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
      `&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const d = await (await fetch(url, { signal: ctrl.signal })).json();
    clearTimeout(t);
    const code = d.current.weather_code;
    const hour = (iso) => { const x = new Date(iso); return x.getHours() + x.getMinutes() / 60; };
    const [, label, icon] = LABELS.find(([codes]) => codes.includes(code)) || [0, "نامشخص", "🌡️"];
    return {
      temp: Math.round(d.current.temperature_2m), code, label, icon,
      rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code),
      snow: [71, 73, 75, 77, 85, 86].includes(code),
      sunrise: hour(d.daily.sunrise[0]), sunset: hour(d.daily.sunset[0]),
    };
  } catch {
    return null;
  }
}
