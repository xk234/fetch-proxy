/* IndexedDB state: sticky target plus an isolated cookie metadata store for the future Scramjet transport. */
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
  X.clearStickyTarget = async () => X.setState("target", null);

  // Cookie metadata is partitioned by upstream origin. This is storage plumbing,
  // not a browser-visible cookie implementation: native Fetch filters Set-Cookie
  // and forbids script-controlled Cookie headers. The Scramjet/Bare transport
  // adapter must own actual cookie injection and document.cookie virtualization.
  X.readCookiePartition = async origin => {
    const all = (await X.getState(X.COOKIE_STORE_KEY)) || {};
    return all[origin] || [];
  };
  X.writeCookiePartition = async (origin, records) => {
    const all = (await X.getState(X.COOKIE_STORE_KEY)) || {};
    all[origin] = Array.isArray(records) ? records : [];
    await X.setState(X.COOKIE_STORE_KEY, all);
  };
})();
