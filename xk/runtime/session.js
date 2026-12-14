/* XK runtime session contract. Loaded before upstream page scripts. */
(() => {
  if (window.__XK_PROXY__) return;
  const boot = document.currentScript;
  const target = new URL(boot?.dataset.xkTarget || location.href);
  const sessionId = boot?.dataset.xkSession || "unbound";
  const origin = target.origin;
  const enc = value => {
    const bytes = new TextEncoder().encode(String(value));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  };
  const decode = value => {
    let raw = String(value).replace(/-/g, "+").replace(/_/g, "/");
    raw += "=".repeat((4 - raw.length % 4) % 4);
    const binary = atob(raw), bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };
  const routeURL = (value, base = target.href) => {
    const absolute = new URL(value instanceof Request ? value.url : String(value), base);
    if (!/^https?:$/.test(absolute.protocol)) return String(value);
    return "/__xk__/r/" + encodeURIComponent(sessionId) + "/" + enc(absolute.href);
  };
  const baseURL = "/__xk__/b/" + encodeURIComponent(sessionId) + "/" + enc(target.href) + "/";
  const api = {
    version: "xk-runtime-1.0.0",
    sessionId, target: target.href, origin, hostname: target.hostname,
    routeURL, baseURL, encode: enc, decode,
    getTarget() { return target.href; },
    getSession() { return { id: sessionId, target: target.href, origin }; },
    open(value, name, features) { return window.open(routeURL(value), name, features); },
    note(type, detail) {
      window.dispatchEvent(new CustomEvent("xk-proxy-event", { detail: { type, detail, sessionId, target: target.href } }));
    }
  };
  Object.defineProperty(window, "__XK_PROXY__", { value: api, configurable: false, writable: false });
  window.__XK_TARGET_ORIGIN__ = origin;
  window.__XK_SESSION_ID__ = sessionId;
  document.documentElement?.setAttribute("data-xk-session", sessionId);
  document.documentElement?.setAttribute("data-xk-target-origin", origin);
})();