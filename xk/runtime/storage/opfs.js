/* OPFS gets a dedicated directory per upstream origin. */
(() => {
  const X = window.__XK_PROXY__, manager = navigator.storage;
  if (!X || !manager || typeof manager.getDirectory !== "function" || window.__XK_STORAGE_OPFS__) return;
  window.__XK_STORAGE_OPFS__ = true;
  const original = manager.getDirectory.bind(manager);
  const hash = value => { let h=2166136261; for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);} return (h>>>0).toString(36); };
  const bucket = "__xk_sites__";
  manager.getDirectory = async function() {
    const root = await original();
    const sites = await root.getDirectoryHandle(bucket, { create: true });
    return sites.getDirectoryHandle(hash(X.origin), { create: true });
  };
  window.__XK_OPFS_BUCKET__ = bucket + "/" + hash(X.origin);
})();