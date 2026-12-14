/* Scramjet/DexX persistence schema and per-document preferences.
 * This is the upstream DexX IndexedDB layout (dexx.01, version 1), not a
 * replacement cookie jar. The Scramjet runtime owns the records in these stores.
 */
(() => {
  const X = self.XKSW;
  X.SCRAMJET_DB_NAME = "dexx.01";
  X.SCRAMJET_DB_VERSION = 1;
  X.SCRAMJET_STORES = Object.freeze([
    "config", "cookies", "redirectTrackers", "referrerPolicies", "publicSuffixList"
  ]);
  X.openScramjetDB = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(X.SCRAMJET_DB_NAME, X.SCRAMJET_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of X.SCRAMJET_STORES) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open DexX Scramjet database"));
  });
  X.ensureScramjetDB = async () => {
    const db = await X.openScramjetDB();
    try {
      const missing = X.SCRAMJET_STORES.filter(name => !db.objectStoreNames.contains(name));
      if (missing.length) throw new Error("DexX database is missing stores: " + missing.join(", "));
      return { name: db.name, version: db.version, stores: X.SCRAMJET_STORES.slice() };
    } finally { db.close(); }
  };
  X.readScramjetStore = async name => {
    if (!X.SCRAMJET_STORES.includes(name)) throw new TypeError("Unknown Scramjet store: " + name);
    const db = await X.openScramjetDB();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(name, "readonly");
        const store = tx.objectStore(name);
        const keysRequest = store.getAllKeys();
        const valuesRequest = store.getAll();
        tx.oncomplete = () => resolve(keysRequest.result.map((key, i) => ({ key, value: valuesRequest.result[i] })));
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  };

  // Port the existing DexX N3XN_DEXX_WINDOW_SETTINGS message contract. It is
  // metadata for the active document only; no document rewriting is enabled.
  const windows = new Map();
  X.windowSettings = windows;
  self.addEventListener("message", event => {
    const data = event.data || {};
    if (data.type !== "N3XN_DEXX_WINDOW_SETTINGS" || !event.source?.id) return;
    const language = String(data.language || "en-US").slice(0, 32);
    const region = String(data.region || "US").slice(0, 8);
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/i.test(language)) return;
    const deviceProfile = String(data.deviceProfile || "auto").slice(0, 24);
    const userAgent = typeof data.userAgent === "string" && data.userAgent.length <= 512 ? data.userAgent : "";
    const settings = {
      language, region, englishFirst: data.englishFirst !== false,
      deviceProfile, userAgent, updatedAt: Date.now()
    };
    windows.set(event.source.id, settings);
    event.waitUntil?.(X.setWindowSettings(event.source.id, settings).catch(error =>
      console.warn("[XK SW] Could not persist per-window settings:", error)
    ));
    if (windows.size > 250) {
      const cutoff = Date.now() - 30 * 60 * 1000;
      for (const [clientId, prefs] of windows) if (prefs.updatedAt < cutoff) windows.delete(clientId);
    }
  });
  X.getActiveWindowSettings = async event => {
    const ids = [event?.clientId, event?.resultingClientId].filter(Boolean);
    for (const id of ids) {
      const inMemory = windows.get(id);
      if (inMemory) return inMemory;
      const stored = await X.getWindowSettings(id);
      if (stored) return stored;
    }
    return null;
  };
})();
