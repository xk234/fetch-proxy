/* IndexedDB database names are partitioned by upstream origin. */
(() => {
  const X = window.__XK_PROXY__, idb = window.indexedDB;
  if (!X || !idb || window.__XK_STORAGE_IDB__) return;
  window.__XK_STORAGE_IDB__ = true;
  const hash = value => { let h=2166136261; for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);} return (h>>>0).toString(36); };
  const prefix = "__xk_" + hash(X.origin) + "__";
  const open = idb.open.bind(idb), del = idb.deleteDatabase.bind(idb);
  try {
    idb.open = function(name, version) { return arguments.length > 1 ? open(prefix + String(name), version) : open(prefix + String(name)); };
    idb.deleteDatabase = name => del(prefix + String(name));
    if (typeof idb.databases === "function") {
      const databases = idb.databases.bind(idb);
      idb.databases = async () => (await databases()).filter(db => db.name?.startsWith(prefix)).map(db => ({...db, name: db.name.slice(prefix.length)}));
    }
  } catch (error) { console.error("[XK storage] IndexedDB partition hook failed", error); }
})();