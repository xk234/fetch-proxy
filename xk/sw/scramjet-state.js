/* Scramjet/DexX persistence schemas and per-document preferences.
 * Database/store names and settings keys are ported from xk234/dexx.
 * The Scramjet runtime owns cookie and redirect/referrer records in dexx.01.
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
    let db = await X.openScramjetDB();
    let missing = X.SCRAMJET_STORES.filter(name => !db.objectStoreNames.contains(name));
    if (missing.length) {
      db.close();
      await new Promise((resolve, reject) => {
        const deletion = indexedDB.deleteDatabase(X.SCRAMJET_DB_NAME);
        deletion.onsuccess = resolve;
        deletion.onerror = () => reject(deletion.error || new Error("Could not repair DexX database"));
        deletion.onblocked = () => reject(new Error("DexX database repair is blocked by another open tab"));
      });
      db = await X.openScramjetDB();
      missing = X.SCRAMJET_STORES.filter(name => !db.objectStoreNames.contains(name));
    }
    try {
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

  // Existing DexX per-site policy and userscript records live in the separate
  // dexx.settings database, scripts store, under "policies" and "main".
  X.DEXX_SETTINGS_DB_NAME = "dexx.settings";
  X.DEXX_SETTINGS_DB_VERSION = 1;
  X.DEXX_SETTINGS_STORE = "scripts";
  X.openDexxSettingsDB = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(X.DEXX_SETTINGS_DB_NAME, X.DEXX_SETTINGS_DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(X.DEXX_SETTINGS_STORE)) {
        request.result.createObjectStore(X.DEXX_SETTINGS_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open DexX settings database"));
  });
  X.readDexxSettingsValue = async key => {
    const db = await X.openDexxSettingsDB();
    try {
      if (!db.objectStoreNames.contains(X.DEXX_SETTINGS_STORE)) return null;
      return await new Promise((resolve, reject) => {
        const request = db.transaction(X.DEXX_SETTINGS_STORE, "readonly")
          .objectStore(X.DEXX_SETTINGS_STORE).get(key);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  };
  X.writeDexxSettingsValue = async (key, value) => {
    const db = await X.openDexxSettingsDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(X.DEXX_SETTINGS_STORE, "readwrite");
        tx.objectStore(X.DEXX_SETTINGS_STORE).put(value, key);
        tx.oncomplete = resolve;
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  };
  let policyCache = null;
  let policyCacheAt = 0;
  X.readDexxPolicies = async (force = false) => {
    if (!force && policyCache && Date.now() - policyCacheAt < 1500) return policyCache;
    policyCache = await X.readDexxSettingsValue("policies") || {};
    policyCacheAt = Date.now();
    return policyCache;
  };
  X.invalidateDexxPolicies = () => { policyCacheAt = 0; };

  // Port the existing N3XN_DEXX_WINDOW_SETTINGS message contract. These are
  // per-document preferences, not a substitute for document origin rewriting.
  const windows = new Map();
  X.windowSettings = windows;
  self.addEventListener("message", event => {
    const data = event.data || {};
    if (data.type === "N3XN_DEXX_POLICY_UPDATED") {
      X.invalidateDexxPolicies();
      return;
    }
    if (data.type !== "N3XN_DEXX_WINDOW_SETTINGS" || !event.source?.id) return;
    const language = String(data.language || "en-US").slice(0, 32);
    const region = String(data.region || "US").slice(0, 8);
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/i.test(language)) return;
    const deviceProfile = String(data.deviceProfile || "auto").slice(0, 24);
    const userAgent = typeof data.userAgent === "string" && data.userAgent.length <= 512 ? data.userAgent : "";
    let targetOrigin = "";
    try { const parsed = new URL(String(data.targetOrigin || "")); if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return; targetOrigin = parsed.origin; } catch (_) { return; }
    const settings = {
      language, region, englishFirst: data.englishFirst !== false,
      deviceProfile, userAgent, targetOrigin, scope: "window", updatedAt: Date.now()
    };
    windows.set(event.source.id, settings);
    event.waitUntil(X.setWindowSettings(event.source.id, settings).catch(error =>
      console.warn("[DexX FetchProxy] Could not persist per-window settings:", error)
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
