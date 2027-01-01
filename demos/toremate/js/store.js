/* localStorage erişimi. Bozuk veriyi asla kendiliğinden ezmez. */
(function () {
  "use strict";

  const KEY = "toremate.v1";
  const Core = globalThis.ToreCore;

  // status: "ok" | "corrupt" | "unavailable"
  function load() {
    let raw;
    try {
      raw = globalThis.localStorage.getItem(KEY);
    } catch {
      return { status: "unavailable", state: Core.createState(), raw: null };
    }
    if (raw === null) return { status: "ok", state: Core.createState(), raw };
    let state = null;
    try {
      // Yedek boyut sınırı burada uygulanmaz; büyük ama geçerli veri bozuk sayılmaz.
      state = Core.normalizeState(JSON.parse(raw));
    } catch {
      state = null;
    }
    return state
      ? { status: "ok", state, raw }
      : { status: "corrupt", state: Core.createState(), raw };
  }

  function save(state) {
    try {
      globalThis.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function clear() {
    try {
      globalThis.localStorage.removeItem(KEY);
      return true;
    } catch {
      return false;
    }
  }

  globalThis.ToreStore = { KEY, load, save, clear };
})();
