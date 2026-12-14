/* Per-upstream-origin localStorage/sessionStorage keyspaces. */
(() => {
  const X = window.__XK_PROXY__;
  if (!X || window.__XK_STORAGE_LOCAL__) return;
  window.__XK_STORAGE_LOCAL__ = true;
  const native = { local: window.localStorage, session: window.sessionStorage };
  const hash = value => { let h = 2166136261; for (const c of value) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const prefix = "__xk_site_" + hash(X.origin) + "__";
  const make = backing => new Proxy(backing, {
    get(target, prop) {
      if (prop === "length") return Array.from({length: target.length}, (_,i)=>target.key(i)).filter(k=>k && k.startsWith(prefix)).length;
      if (prop === "key") return index => {
        const keys = Array.from({length: target.length}, (_,i)=>target.key(i)).filter(k=>k && k.startsWith(prefix));
        return keys[index] == null ? null : keys[index].slice(prefix.length);
      };
      if (prop === "getItem") return key => target.getItem(prefix + String(key));
      if (prop === "setItem") return (key,value) => target.setItem(prefix + String(key), String(value));
      if (prop === "removeItem") return key => target.removeItem(prefix + String(key));
      if (prop === "clear") return () => {
        const keys = Array.from({length: target.length}, (_,i)=>target.key(i)).filter(k=>k && k.startsWith(prefix));
        keys.forEach(k=>target.removeItem(k));
      };
      if (typeof prop === "string" && !(prop in Storage.prototype)) return target.getItem(prefix + prop);
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
    set(target, prop, value) {
      if (typeof prop === "string" && !(prop in Storage.prototype)) { target.setItem(prefix + prop, String(value)); return true; }
      return Reflect.set(target, prop, value, target);
    },
    deleteProperty(target, prop) { target.removeItem(prefix + String(prop)); return true; },
    ownKeys(target) {
      return Array.from({length: target.length}, (_,i)=>target.key(i)).filter(k=>k && k.startsWith(prefix)).map(k=>k.slice(prefix.length));
    },
    getOwnPropertyDescriptor(target, prop) {
      const value = target.getItem(prefix + String(prop));
      return value === null ? undefined : { configurable: true, enumerable: true, writable: true, value };
    }
  });
  try {
    Object.defineProperty(window, "localStorage", { configurable: true, get: () => make(native.local) });
    Object.defineProperty(window, "sessionStorage", { configurable: true, get: () => make(native.session) });
  } catch (error) { console.error("[XK storage] Storage API hook failed", error); }
  window.addEventListener("storage", event => {
    if (event.key && !event.key.startsWith(prefix)) return;
    const wrapped = new StorageEvent("storage", {
      key: event.key == null ? null : event.key.slice(prefix.length),
      oldValue: event.oldValue, newValue: event.newValue,
      url: event.url, storageArea: window.localStorage
    });
    window.dispatchEvent(wrapped);
  });
})();