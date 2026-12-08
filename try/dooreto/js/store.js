// localStorage wrapper. Every access is guarded: storage can be blocked or full.
const get = (k, d) => { try { const v = localStorage.getItem("dooreto." + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem("dooreto." + k, JSON.stringify(v)); } catch { /* ignore */ } };

export const store = {
  prefs: () => get("prefs", {}),
  setPrefs: (p) => set("prefs", p),
  saved: () => get("saved", []),
  setSaved: (s) => set("saved", s),
  favs: () => new Set(get("favs", [])),
  setFavs: (s) => set("favs", [...s]),
  profile: () => ({ name: "", walks: 0, meters: 0, ...get("profile", {}) }),
  setProfile: (p) => set("profile", p),
  seen: () => get("seen", false),
  setSeen: () => set("seen", true),
  clear: () => { try { Object.keys(localStorage).filter((k) => k.startsWith("dooreto.")).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ } },
};
