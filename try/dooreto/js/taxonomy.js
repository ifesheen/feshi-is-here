// Categories, interests, moods and group types, with the weights the planner uses.

export const CATS = {
  park:       { label: "پارک و بوستان",     short: "پارک",        emoji: "🌳", color: "#16A34A", interest: "nature",   dwell: [10, 25, 40], outdoor: true },
  viewpoint:  { label: "چشم‌انداز",         short: "چشم‌انداز",   emoji: "🌄", color: "#0EA5E9", interest: "nature",   dwell: 15, outdoor: true },
  museum:     { label: "موزه",              short: "موزه",        emoji: "🏛️", color: "#7C3AED", interest: "culture",  dwell: 45 },
  historic:   { label: "بنای تاریخی",       short: "تاریخ",       emoji: "🏰", color: "#CA8A04", interest: "culture",  dwell: 25, outdoor: true },
  attraction: { label: "جاذبه‌ی دیدنی",     short: "دیدنی",       emoji: "✨", color: "#0D9488", interest: "culture",  dwell: 20 },
  gallery:    { label: "گالری",             short: "گالری",       emoji: "🖼️", color: "#DB2777", interest: "art",      dwell: 30 },
  stage:      { label: "سینما و تئاتر",     short: "هنرهای نمایشی", emoji: "🎭", color: "#4F46E5", interest: "art",    dwell: 60 },
  cafe:       { label: "کافه",              short: "کافه",        emoji: "☕", color: "#8B5E3C", interest: "cafe",     dwell: 40 },
  restaurant: { label: "رستوران",           short: "غذا",         emoji: "🍽️", color: "#EA580C", interest: "food",     dwell: 60 },
  sweets:     { label: "شیرینی و بستنی",    short: "شیرینی",      emoji: "🍦", color: "#FF6B6B", interest: "sweet",    dwell: 15 },
  books:      { label: "کتاب",              short: "کتاب",        emoji: "📚", color: "#2563EB", interest: "books",    dwell: 25 },
  bazaar:     { label: "بازار و صنایع‌دستی", short: "بازار",       emoji: "🧺", color: "#65A30D", interest: "shopping", dwell: 30 },
  fun:        { label: "تفریحی",            short: "تفریح",       emoji: "🎡", color: "#C026D3", interest: "fun",      dwell: 60 },
};

export const INTERESTS = [
  { id: "nature", cat: "park",   label: "طبیعت و پارک",     emoji: "🌳" },
  { id: "culture", cat: "museum",  label: "تاریخ و فرهنگ",    emoji: "🏛️" },
  { id: "art", cat: "gallery",      label: "هنر",              emoji: "🖼️" },
  { id: "cafe", cat: "cafe",     label: "کافه‌گردی",        emoji: "☕" },
  { id: "food", cat: "restaurant",     label: "غذا",              emoji: "🍽️" },
  { id: "sweet", cat: "sweets",    label: "شیرینی و بستنی",   emoji: "🍦" },
  { id: "books", cat: "books",    label: "کتاب",             emoji: "📚" },
  { id: "shopping", cat: "bazaar", label: "بازار و خرید",     emoji: "🧺" },
  { id: "fun", cat: "fun",      label: "تفریح",            emoji: "🎡" },
];

export const MOODS = [
  { id: "calm", g: ["#34D399", "#38BDF8"],     label: "آروم",      emoji: "🌿", hint: "بدون عجله" },
  { id: "active", g: ["#FB923C", "#F43F5E"],   label: "پرانرژی",   emoji: "⚡", hint: "حوصله‌ی راه رفتن دارم" },
  { id: "romantic", g: ["#C084FC", "#F472B6"], label: "رمانتیک",   emoji: "🌙", hint: "یه قدم‌زنی خاص" },
  { id: "curious", g: ["#60A5FA", "#6366F1"],  label: "کنجکاو",    emoji: "🔍", hint: "می‌خوام یه چیزی یاد بگیرم" },
  { id: "social", g: ["#FACC15", "#FB7185"],   label: "دورهمی",    emoji: "🎈", hint: "شاد و پرحرف" },
];

export const GROUPS = [
  { id: "solo",    label: "تنها",           emoji: "🚶" },
  { id: "couple",  label: "دونفره",         emoji: "👫" },
  { id: "friends", label: "با دوستان",      emoji: "🧑‍🤝‍🧑" },
  { id: "family",  label: "با بچه‌ها",      emoji: "👨‍👩‍👧" },
];

// How well each category matches a mood (0..1).
export const MOOD_W = {
  calm:     { park: .9, viewpoint: .8, cafe: 1, books: .9, gallery: .7, museum: .5, historic: .5, sweets: .4, restaurant: .3, bazaar: .2, stage: .3, attraction: .5, fun: .1 },
  active:   { park: 1, viewpoint: 1, historic: .8, bazaar: .8, attraction: .8, fun: 1, sweets: .6, museum: .4, cafe: .3, restaurant: .4, gallery: .4, books: .2, stage: .4 },
  romantic: { viewpoint: 1, park: .8, cafe: .9, restaurant: .9, sweets: .8, gallery: .7, stage: .7, historic: .6, museum: .4, books: .5, bazaar: .3, attraction: .6, fun: .3 },
  curious:  { museum: 1, historic: 1, gallery: .9, attraction: .9, books: .8, bazaar: .8, stage: .6, viewpoint: .5, park: .4, cafe: .4, restaurant: .4, sweets: .3, fun: .4 },
  social:   { restaurant: 1, cafe: .9, sweets: .8, park: .7, bazaar: .7, fun: .9, stage: .7, attraction: .6, viewpoint: .6, museum: .3, gallery: .4, historic: .5, books: .2 },
};

// Multipliers per group type.
export const GROUP_W = {
  solo:    { books: 1.1, cafe: 1.1, gallery: 1.1, museum: 1.1, restaurant: .8, fun: .8 },
  couple:  { viewpoint: 1.2, cafe: 1.1, restaurant: 1.1, fun: .8 },
  friends: { restaurant: 1.1, fun: 1.2, bazaar: 1.1, books: .8, museum: .9 },
  family:  { park: 1.3, sweets: 1.3, fun: 1.5, attraction: 1.1, cafe: .7, gallery: .6, stage: .6, books: .6, bazaar: .8, viewpoint: .8 },
};

// Extra nudges when the group is large (5+).
export const BIG_GROUP_W = { cafe: .8, books: .7, gallery: .7, park: 1.1, restaurant: 1.1 };

export const dwellOf = (p) => {
  const d = CATS[p.c].dwell;
  return Array.isArray(d) ? d[(p.s || 1) - 1] : d;
};
