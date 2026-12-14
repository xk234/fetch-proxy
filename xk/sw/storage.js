/* Durable state: default target plus browsing-context-scoped sticky targets. */
(() => {
  const X = self.XKSW;
  X.openDB = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(X.DB_NAME, X.DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(X.DB_STORE)) db.createObjectStore(X.DB_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  X.getState = async key => {
    const db = await X.openDB();
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction(X.DB_STORE).objectStore(X.DB_STORE).get(key);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  };
  X.setState = async (key, value) => {
    const db = await X.openDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(X.DB_STORE, "readwrite");
        tx.objectStore(X.DB_STORE).put(value, key);
        tx.oncomplete = resolve;
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  };
  X.getStickyTarget = async () => X.getState("target");
  X.setStickyTarget = async target => X.setState("target", target);

  // A single global target made independent browser tabs overwrite one another.
  // Keep the global value as the default for new contexts, but bind each
  // browsing context to its own target and carry it across full navigations.
  X.clientTargetKey = clientId => "client-target:" + String(clientId || "");
  X.getClientStickyTarget = async clientId => {
    if (!clientId) return null;
    const record = await X.getState(X.clientTargetKey(clientId));
    if (!record || typeof record.target !== "string") return null;
    if (Date.now() - Number(record.updatedAt || 0) > 30 * 24 * 60 * 60 * 1000) {
      await X.setState(X.clientTargetKey(clientId), null);
      return null;
    }
    return record.target;
  };
  X.setClientStickyTarget = async (clientId, target) => {
    if (!clientId) return;
    await X.setState(X.clientTargetKey(clientId), { target, updatedAt: Date.now() });
  };
  X.setStickyTargetForEvent = async (event, target) => {
    await X.setStickyTarget(target);
    const contextId = event?.resultingClientId || event?.clientId || "";
    if (contextId) await X.setClientStickyTarget(contextId, target);
  };
  X.resolveStickyTarget = async event => {
    const resultingId = event?.resultingClientId || "";
    const sourceId = event?.clientId || "";
    let target = resultingId ? await X.getClientStickyTarget(resultingId) : null;
    if (!target && sourceId) {
      target = await X.getClientStickyTarget(sourceId);
      // Carry the source document's target to the new document before its
      // subsequent subresource requests arrive under the new client ID.
      if (target && resultingId && resultingId !== sourceId) {
        await X.setClientStickyTarget(resultingId, target);
      }
    }
    if (!target) target = await X.getStickyTarget();
    // The first request in a fresh tab may inherit the global default. Pin
    // that value to the newly-created document so later selections in another
    // tab cannot change this tab's upstream.
    if (target && resultingId) await X.setClientStickyTarget(resultingId, target);
    return target;
  };
  X.clearStickyTarget = async () => {
    await X.setStickyTarget(null);
    const db = await X.openDB();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(X.DB_STORE, "readwrite");
        const store = tx.objectStore(X.DB_STORE);
        const request = store.openKeyCursor();
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return;
          if (typeof cursor.key === "string" && cursor.key.startsWith("client-target:")) cursor.delete();
          cursor.continue();
        };
        tx.oncomplete = resolve;
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  };

  // DexX's existing per-window preferences are scoped by Service Worker client
  // ID. Persist the same preference record without changing its field names.
  X.setWindowSettings = async (clientId, settings) => {
    if (!clientId || !settings) return;
    await X.setState("window-settings:" + clientId, {
      language: settings.language,
      region: settings.region,
      englishFirst: settings.englishFirst !== false,
      deviceProfile: settings.deviceProfile || "auto",
      userAgent: typeof settings.userAgent === "string" ? settings.userAgent.slice(0, 512) : "",
      updatedAt: Date.now()
    });
  };
  X.getWindowSettings = async clientId => {
    if (!clientId) return null;
    const settings = await X.getState("window-settings:" + clientId);
    if (!settings || Date.now() - Number(settings.updatedAt || 0) > 30 * 60 * 1000) return null;
    return settings;
  };
})();
