// Pure render functions: state in, HTML string out. All dynamic text goes through esc().
import { CATS, INTERESTS, MOODS, GROUPS } from "./taxonomy.js";
import { ICON, catIcon } from "./icons.js";
import { esc, fa, fmtDuration, fmtDistance, fmtClock, haversine } from "./util.js";
import { explain } from "./planner.js";
import { EVENT_GROUPS, rangesText, eventsOn } from "./events.js";

const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : null);
const cs = (cat) => `style="--c:${CATS[cat].color}"`;
const ico = (cat, cls = "") => `<span class="cat-ico ${cls}" ${cs(cat)}>${catIcon(cat, 1.9)}</span>`;
const tag = (cat) => `<span class="cat-tag" ${cs(cat)}>${CATS[cat].label}</span>`;

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return "شب بخیر";
  if (h < 12) return "صبح بخیر";
  if (h < 17) return "ظهر بخیر";
  if (h < 20) return "عصر بخیر";
  return "شب بخیر";
}

export function tabbar(view) {
  const tabs = [["plan", "بگردیم", ICON.map], ["events", "این هفته", ICON.calendar], ["profile", "پروفایل", ICON.user]];
  const active = view === "events" ? "events" : view === "profile" || view === "about" ? "profile" : "plan";
  return tabs.map(([id, label, icon]) =>
    `<button class="tab" data-act="tab" data-id="${id}" ${active === id ? 'aria-current="page"' : ""}><i>${icon}</i><span>${label}</span></button>`).join("");
}

/** Category filter strip floating over the map. */
export function legend(hidden) {
  const isolated = hidden.size > 0;
  return `<button class="lg-chip all" data-lg="all" aria-pressed="${!isolated}"><span>همه</span></button>` +
    Object.keys(CATS).map((k) => {
      const off = hidden.has(k);
      return `<button class="lg-chip ${off ? "off" : isolated ? "iso" : ""}" data-lg="${k}" ${cs(k)} aria-pressed="${!off}">${catIcon(k, 2)}<span>${CATS[k].short}</span></button>`;
    }).join("");
}

const pressed = (act, id, label, on, extra = "") => `<button class="chip" data-act="${act}" data-id="${id}" aria-pressed="${on}" ${extra}>${label}</button>`;

const title = (text, n) => `<div class="group-title"><span>${text}</span><i>${fa(n)}</i></div>`;

export function viewPlan(s) {
  const f = s.form;
  const startLabel = s.start.label || (s.start.source === "default" ? "میدان ولیعصر" : "نقطه‌ی انتخابی روی نقشه");
  const hours = f.minutes >= 60 ? fmtDuration(f.minutes) : `${fa(f.minutes)} دقیقه`;
  const pct = ((f.minutes - 30) / 270) * 100;
  return `
  <header class="hero"><span class="eyebrow">${greeting()}</span><h1>امروز کجا بریم؟</h1></header>

  <section class="group">
    ${title("مبدأ و همراهان", 1)}
    <div class="list">
      <div class="li">
        <span class="ico">${ICON.locate}</span>
        <div class="grow"><b>${esc(startLabel)}</b><small>یا روی نقشه بزن</small></div>
        <button class="btn-text" data-act="locate">موقعیت من</button>
        <button class="icon-btn" data-act="search-start" aria-label="جست‌وجوی مکان">${ICON.search}</button>
      </div>
      <div class="li"><span class="grow">چند نفرید؟</span>
        <button class="chip" data-act="kids" aria-pressed="${f.kids}">با بچه</button>
        <div class="stepper" role="group" aria-label="تعداد نفرات">
          <button data-act="size" data-id="-1" aria-label="کمتر" ${f.size <= 1 ? "disabled" : ""}>−</button>
          <b aria-live="polite">${fa(f.size)}</b>
          <button data-act="size" data-id="1" aria-label="بیشتر" ${f.size >= 12 ? "disabled" : ""}>+</button>
        </div></div>
    </div>
    ${s.outsideTehran ? `<div class="notice">این نقطه بیرون از تهرانه. دورتو فعلاً فقط جاهای تهران رو می‌شناسه.</div>` : ""}
  </section>

  <section class="group">
    ${title("حال‌وهوا", 2)}
    <div class="chips" role="group" aria-label="حال‌وهوا">
      ${MOODS.map((m) => pressed("mood", m.id, m.label, f.mood === m.id)).join("")}
    </div>
  </section>

  <section class="group">
    ${title("علایق", 3)}
    <div class="chips" role="group" aria-label="علایق">
      ${INTERESTS.map((i) => pressed("interest", i.id, `${catIcon(i.cat, 2)}${i.label}`, f.interests.has(i.id), cs(i.cat))).join("")}
    </div>
  </section>

  <section class="group">
    ${title("زمان", 4)}
    <div class="row"><span>چقدر وقت داری؟</span><span class="value">${hours}</span></div>
    <input type="range" min="30" max="300" step="15" value="${f.minutes}" data-bind="minutes" aria-label="مدت زمان" style="--pct:${pct}%">
  </section>

  <div class="cta-bar"><button class="cta" data-act="generate" ${s.outsideTehran ? "disabled" : ""}><span>مسیرمو بساز</span></button></div>`;
}

export function viewLoading() {
  return `<header class="hero"><span class="eyebrow">یه لحظه</span><h1>دارم مسیرت رو می‌چینم</h1></header>
  <div class="skeleton"><i></i><i></i><i></i></div>`;
}

export function viewEmpty() {
  return `<div class="empty"><div class="big" aria-hidden="true">🧭</div><h2>جای مناسبی پیدا نکردم</h2>
  <p>نزدیک این نقطه با این سلیقه و زمان چیزی در نیومد. زمان رو بیشتر کن، چند تا علاقه‌ی دیگه اضافه کن یا نقطه‌ی شروع رو جابه‌جا کن.</p>
  <button class="btn btn-soft" data-act="edit">تغییر ورودی‌ها</button></div>`;
}

export function viewResults(s) {
  const { routes, active } = s.results;
  const r = routes[active];
  const t = r.totals;
  const rows = r.stops.map((st, i) => {
    const p = st.place;
    const walk = `${fmtDuration(st.leg.duration / 60)} پیاده`;
    return `<div class="li">
      <span class="cat-ico" ${cs(p.c)}>${catIcon(p.c, 1.9)}<b class="num">${fa(i + 1)}</b></span>
      <div class="grow">
        <button class="name" data-act="place" data-id="${esc(p.i)}">${esc(p.n)}</button>
        <div class="meta">${CATS[p.c].label} · ${walk} · ${fmtClock(st.arrive)}</div>
        ${st.maybeClosed ? '<div class="warn">ممکنه تو این ساعت بسته باشه</div>' : ""}
      </div>
      <button class="mini" data-act="swap" data-id="${i}">${ICON.swap}عوض کن</button>
      <button class="icon-btn" data-act="remove" data-id="${i}" aria-label="حذف از مسیر">${ICON.trash}</button>
    </div>`;
  }).join("");
  return `
  <button class="back" data-act="edit">${ICON.back}تغییر ورودی‌ها</button>
  ${routes.length > 1 ? `<div class="segmented" role="tablist" aria-label="پیشنهادها">
    ${routes.map((x, i) => `<button role="tab" data-act="variant" data-id="${i}" aria-selected="${i === active}">${esc(x.label)}</button>`).join("")}</div>` : ""}

  <section class="summary">
    <div><h2>${esc(r.title)}</h2><p>${fmtClock(s.ctx.startTime)} تا ${fmtClock(r.end)}</p></div>
    <div class="sm-stats">
      <div><b>${fmtDuration(t.totalMin)}</b><span>زمان کل</span></div>
      <div><b>${fmtDistance(t.walkM)}</b><span>پیاده‌روی</span></div>
      <div><b>${fa(r.stops.length)}</b><span>توقف</span></div>
    </div>
  </section>

  ${r.source === "estimate" ? '<div class="notice">مسیریاب در دسترس نبود و زمان‌ها تخمینی هستن.</div>' : ""}
  ${s.weather?.rain || s.weather?.snow ? `<div class="notice">${s.weather.icon} الان ${s.weather.label}. چتر یادت نره.</div>` : ""}

  <div class="list stops">${rows}</div>
  <button class="add-stop" data-act="add-stop">${ICON.plus}توقف تازه</button>

  <div class="actions three">
    <button class="cta" data-act="guide"><span>شروع پیاده‌روی</span></button>
    <button class="btn btn-ghost" data-act="save">ذخیره</button>
    <button class="btn btn-ghost" data-act="share">اشتراک</button>
    <button class="btn btn-ghost" data-act="reroll">مسیر دیگه</button>
  </div>`;
}

/** Swap / add picker, shown as a modal sheet. */
export function viewPicker(s) {
  const pk = s.picker;
  const cats = Object.keys(CATS).filter((k) => pk.by[k]?.length);
  const cur = pk.idx == null ? null : s.results.routes[s.results.active].stops[pk.idx].place;
  const list = pk.by[pk.cat] || [];
  const title = cur ? `به‌جای «${esc(cur.n)}» چی بذاریم؟` : "چی اضافه کنیم؟";
  return `<div role="dialog" aria-label="${cur ? "عوض کردن توقف" : "اضافه کردن توقف"}">
    <div class="row"><h2>${title}</h2><button class="icon-btn" data-pk="close" aria-label="بستن">${ICON.close}</button></div>
    <div class="chips sm" role="group">
      ${cats.map((k) => `<button class="chip" data-pk="cat" data-id="${k}" aria-pressed="${pk.cat === k}" ${cs(k)}>${catIcon(k, 2)}${CATS[k].short}<small>${fa(pk.by[k].length)}</small></button>`).join("") || '<p class="muted">جای مناسبی نزدیک این توقف پیدا نکردم.</p>'}
    </div>
    <ul class="alts">
      ${list.map((a) => {
        const d = Math.round(a.addedMin);
        const delta = d <= 0 ? "روی مسیرته" : `${fa(d)} دقیقه بیشتر`;
        const extra = [a.p.k, a.p.o ? "فضای باز" : ""].filter(Boolean).join(" · ");
        return `<li><button class="alt" data-pk="pick" data-id="${esc(a.p.i)}">${ico(a.p.c)}
          <span class="alt-main"><b>${esc(a.p.n)}</b><small>${esc([CATS[a.p.c].label, extra].filter(Boolean).join(" · "))}</small></span>
          <span class="alt-delta ${d <= 0 ? "good" : ""}">${delta}</span></button></li>`;
      }).join("")}
    </ul></div>`;
}

export function viewPlace(s) {
  const p = s.placeView.place;
  const d = haversine(s.start, { lat: p.y, lon: p.x });
  const inRoute = s.results?.routes?.[s.results.active]?.stops.some((x) => x.place.i === p.i);
  const hasRoute = !!s.results?.routes?.length;
  const url = p.w && safeUrl(p.w);
  return `
  <button class="back" data-act="back">${ICON.back}برگشت</button>
  <div class="place-head">${ico(p.c, "lg")}<div><span class="ph-cat">${CATS[p.c].label}</span><h2>${esc(p.n)}</h2></div></div>
  <div class="list"><div class="li col kv">
    <div><span>فاصله</span><span>${fmtDistance(d * 1.3)} پیاده</span></div>
    ${p.k ? `<div><span>نوع غذا</span><span>${esc(p.k)}</span></div>` : ""}
    <div><span>ساعت کار</span>${p.h ? `<span class="ltr">${esc(p.h)}</span>` : '<span class="muted">ثبت نشده</span>'}</div>
    ${url ? `<div><span>سایت</span><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="ltr">${esc(url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 32))}</a></div>` : ""}
  </div></div>
  <div class="actions">
    ${hasRoute ? (inRoute
      ? `<button class="btn btn-ghost full" data-act="remove-place" data-id="${esc(p.i)}">حذف از مسیر</button>`
      : `<button class="cta" data-act="add-place" data-id="${esc(p.i)}"><span>اضافه به مسیر</span></button>`) : ""}
    <button class="btn btn-ghost" data-act="fav" data-id="${esc(p.i)}">${s.favs.has(p.i) ? "ذخیره شده" : "علاقه‌مندی"}</button>
    <button class="btn btn-ghost" data-act="place-maps" data-id="${esc(p.i)}">نقشه‌ی گوگل</button>
  </div>`;
}

export function viewGuide(s) {
  const g = s.guide, r = g.route;
  const total = r.stops.length + (r.loop ? 1 : 0);
  const stop = r.stops[g.i];
  const targetName = stop ? stop.place.n : "نقطه‌ی شروع";
  const pct = Math.min(100, Math.round((g.i / total) * 100));
  if (g.done) {
    return `<div class="empty"><div class="big" aria-hidden="true">🎉</div><h2>پیاده‌روی تموم شد</h2>
      <p>${fa(r.stops.length)} جا رو دیدی و ${fmtDistance(r.totals.walkM)} راه رفتی. خسته نباشی!</p>
      <button class="cta" data-act="finish-guide"><span>برگشت</span></button></div>`;
  }
  if (g.arrived && stop) {
    const next = r.stops[g.i + 1];
    return `<div style="display:grid;gap:10px">
      <div class="arrived"><span class="small">رسیدی</span>
        <div class="row">${ico(stop.place.c, "lg")}<h2 style="flex:1">${esc(stop.place.n)}</h2></div>
        <p class="small">حدود ${fmtDuration(stop.dwell)} اینجا وقت بذار.</p></div>
      <button class="cta" data-act="next-stop"><span>${next ? `بریم ${esc(next.place.n)}` : r.loop ? "برگشت به شروع" : "تموم شد"}</span></button>
      <button class="btn btn-ghost" data-act="stop-guide">${ICON.stop}توقف راهنما</button></div>`;
  }
  const dist = g.distToTarget != null ? fmtDistance(g.distToTarget) : "…";
  const ins = g.instr || (g.pos ? "مسیر رو دنبال کن" : "منتظر موقعیتت هستم…");
  return `<div style="display:grid;gap:10px">
    <div class="row"><span class="hint">توقف ${fa(Math.min(g.i + 1, r.stops.length))} از ${fa(r.stops.length)}</span><span class="hint">${g.remainMin != null ? "حدود " + fmtDuration(g.remainMin) + " مونده" : ""}</span></div>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="guide-now"><span class="small">مقصد بعدی: ${esc(targetName)}</span>
      <span class="dist">${dist}</span><span class="instr">${esc(ins)}</span></div>
    ${g.sim ? '<div class="notice info">حالت نمایشی روشنه و موقعیت شبیه‌سازی می‌شه.</div>' : !g.gps ? '<div class="notice">به موقعیت مکانی دسترسی ندارم. می‌تونی حالت نمایشی رو امتحان کنی یا دسترسی رو از تنظیمات مرورگر بدی.</div>' : ""}
    <div class="actions" style="margin-top:4px">
      <button class="btn btn-soft" data-act="arrive-now">${ICON.flag}رسیدم</button>
      <button class="btn btn-ghost" data-act="demo">${ICON.play}${g.sim ? "توقف نمایش" : "حالت نمایشی"}</button>
      <button class="btn btn-ghost full" data-act="stop-guide">${ICON.stop}پایان راهنما</button>
    </div>
  </div>`;
}

export function viewEvents(s) {
  const ev = s.ev;
  const day = ev.days[ev.day];
  const todays = eventsOn(ev.events, day);
  const { open, unknown } = ev.list;
  const venue = ({ p, d }, when) => `<button class="venue" data-act="place" data-id="${esc(p.i)}" ${cs(p.c)}>${ico(p.c)}
    <span class="grow"><b>${esc(p.n)}</b><small>${CATS[p.c].label} · ${fmtDistance(d * 1.3)} پیاده</small></span>${when ? `<span class="when">${esc(when)}</span>` : ""}</button>`;
  return `
  <header class="hero"><span class="eyebrow">${esc(day.long)} ${fa(day.num)} ${esc(day.month)}</span><h1>این هفته کجا باز است؟</h1></header>
  <div class="days" role="group" aria-label="روز هفته">
    ${ev.days.map((d, i) => `<button class="day ${d.js === 5 ? "fri" : ""} ${i === 0 ? "today" : ""}" data-act="ev-day" data-id="${i}" aria-pressed="${i === ev.day}"><small>${d.short}</small><b>${d.num}</b></button>`).join("")}
  </div>
  <div class="chips scroll" style="margin-top:12px" role="group" aria-label="دسته">
    ${EVENT_GROUPS.map((g) => pressed("ev-cat", g.id, g.label, ev.group === g.id)).join("")}
  </div>

  ${todays.length ? `<section class="group">${title("رویدادها", 1)}${todays.map((e) => `
    <div class="event-card"><b>${esc(e.title)}</b><small>${esc([e.venue, e.time].filter(Boolean).join(" · "))}</small></div>`).join("")}</section>` : ""}

  <section class="group">
    ${title(`باز در ${esc(day.long)}`, todays.length ? 2 : 1).replace("</span>", ` <em class="count">${fa(open.length)}</em></span>`)}
    ${open.length ? open.slice(0, ev.limit).map((v) => venue(v, rangesText(v.ranges))).join("") : `<p class="hint">برای این روز و دسته جایی با ساعت کار ثبت‌شده پیدا نکردم.</p>`}
    ${open.length > ev.limit ? `<button class="btn btn-ghost" style="margin-top:12px" data-act="ev-more">نمایش بیشتر</button>` : ""}
  </section>

  ${unknown.length ? `<section class="group">
    ${title("ساعت کار ثبت نشده", todays.length ? 3 : 2).replace("</span>", ` <em class="count">${fa(unknown.length)}</em></span>`)}
    ${ev.showUnknown ? unknown.slice(0, 40).map((v) => venue(v, "")).join("") : `<button class="btn btn-ghost" data-act="ev-unknown">نشان بده</button>`}
  </section>` : ""}
  <p class="hint" style="margin-top:16px">ساعت‌ها از OpenStreetMap می‌آید و ممکن است کامل نباشد. برنامه‌ی نمایشگاه‌ها و اجراها هنوز به دورتو وصل نیست.</p>`;
}

export function viewProfile(s) {
  const pr = s.profile;
  const saved = s.saved;
  const favs = [...s.favs].map((id) => s.placeMap.get(id)).filter(Boolean);
  const initial = (pr.name || "د").trim().charAt(0) || "د";
  return `
  <div class="me"><span class="avatar" aria-hidden="true">${esc(initial)}</span>
    <div style="flex:1;min-width:0"><input type="text" value="${esc(pr.name)}" data-bind="name" maxlength="24" placeholder="اسمت رو بنویس" aria-label="نام"><small>مسافر دورتو</small></div></div>
  <div class="pstats">
    <div><b>${fa(pr.walks)}</b><span>پیاده‌روی</span></div>
    <div><b>${fa((pr.meters / 1000).toFixed(1).replace(".0", "").replace(".", "٫"))}</b><span>کیلومتر</span></div>
    <div><b>${fa(saved.length)}</b><span>مسیر ذخیره</span></div>
  </div>

  <section class="group">
    ${title("مسیرهای ذخیره‌شده", 1)}
    ${saved.length ? `<div class="list">${saved.map((x) => `
      <div class="li"><div class="grow"><b>${esc(x.name)}</b><small>${fa(x.ids.length)} توقف · ${x.loop ? "رفت‌وبرگشت" : "یک‌طرفه"}</small></div>
        <button class="btn-text" data-act="open-saved" data-id="${esc(x.id)}">باز کردن</button>
        <button class="icon-btn" data-act="del-saved" data-id="${esc(x.id)}" aria-label="حذف">${ICON.trash}</button></div>`).join("")}</div>`
      : `<p class="hint">هنوز مسیری ذخیره نکردی.</p>`}
  </section>

  <section class="group">
    ${title("جاهای دلخواه", 2)}
    ${favs.length ? `<div class="list">${favs.map((p) => `
      <div class="li">${ico(p.c)}<div class="grow"><button class="name" style="border:0;background:none;padding:0;text-align:start;font-weight:500;width:100%;font-size:.98rem" data-act="place" data-id="${esc(p.i)}">${esc(p.n)}</button><small>${CATS[p.c].label}</small></div>
        <button class="icon-btn heart on" data-act="fav" data-id="${esc(p.i)}" aria-label="حذف از علاقه‌مندی‌ها">${ICON.heart}</button></div>`).join("")}</div>`
      : `<p class="hint">با زدن «علاقه‌مندی» در صفحه‌ی هر مکان، اینجا جمع می‌شود و دورتو تو مسیرهای بعدی بیشتر پیشنهادش می‌دهد.</p>`}
  </section>

  <section class="group">
    ${title("تنظیمات", 3)}
    <div class="list">
      <div class="li"><span class="grow">سرعت راه رفتن</span>
        <div class="segmented inline" role="group">${[["slow", "آروم"], ["normal", "معمولی"], ["fast", "تند"]].map(([id, l]) => `<button data-act="pace" data-id="${id}" aria-pressed="${s.form.pace === id}">${l}</button>`).join("")}</div></div>
      <div class="li"><span class="grow">مسیر</span>
        <div class="segmented inline" role="group">${[["1", "رفت‌وبرگشت"], ["0", "یک‌طرفه"]].map(([id, l]) => `<button data-act="loop" data-id="${id}" aria-pressed="${s.form.loop === (id === "1")}">${l}</button>`).join("")}</div></div>
    </div>
  </section>

  <div class="actions" style="margin-top:20px">
    <button class="btn btn-ghost" data-act="about">درباره‌ی دورتو</button>
    <button class="btn btn-ghost" data-act="clear-data">پاک کردن داده‌ها</button>
  </div>`;
}

export function viewAbout(s) {
  return `
  <button class="back" data-act="tab" data-id="profile">${ICON.back}برگشت</button>
  <header class="hero"><h1>درباره‌ی دورتو</h1><p class="muted">دورتو یعنی «اطراف تو»</p></header>
  <p class="muted" style="margin-top:10px">جاهای تهران رو با حال‌وهوا، تعداد نفرات، علایق، ساعت و آب‌وهوا می‌سنجه و بینشون یه مسیر پیاده می‌چینه. ساعت کار جاها همیشه تو داده نیست و دورتو فقط حدس می‌زنه، پس قبل از رفتن چک کن.</p>
  <section class="group"><div class="group-title">رنگ‌ها</div>
    <div class="list"><div class="legend-grid">${Object.keys(CATS).map((k) => `<div class="lg-row">${ico(k)}<span>${CATS[k].label}</span></div>`).join("")}</div></div></section>
  <p class="hint" style="margin-top:14px">داده‌ی ${fa(s.places.length)} مکان از <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · مسیریابی: routing.openstreetmap.de · آب‌وهوا: Open-Meteo · فونت: ایران‌یکان</p>
  <p style="margin-top:14px"><button class="btn-text" data-act="clear-data">پاک کردن داده‌های ذخیره‌شده</button></p>`;
}
