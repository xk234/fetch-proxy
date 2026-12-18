/* DexX FetchProxy Wisp fallback bridge.
 * The service worker asks the owning window to fetch only after native fetch fails.
 * Each window owns its own Libcurl/Wisp connections; URLs are never rewritten here.
 */
(() => {
  if (window.__dexxWispBridge) return;
  const WISP_SERVERS = [
  "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/",
  "wss://definitelyscience.com/wisp/",
  "wss://mages.io/wisp/",
  "wss://lichology.com/wisp/",
  "wss://motor-cycle-part.org/wisp/",
  "wss://wisp.terbiumon.top/wisp/",
  "wss://anura.pro/",
  "wss://nebulaproxy.io/wisp/",
  "wss://invisiproxy.com/wisp/",
  "wss://english.algebra.teacher.vocabulary.homework.forwardersoft.com/wisp/",
  "wss://dash.goip.de/wisp/",
  "wss://wisp.rhw.one/wisp/",
  "wss://area.forwardersoft.com/wisp/",
  "wss://truf.the-nest.at/wisp/",
  "wss://thoughts.forwardersoft.com/wisp/",
  "wss://wisp.mercurywork.shop/"
];
  const HEALTH_KEY = "dexx.wisp.health.v1";
  const PREFERRED_KEY = "dexx.wisp.preferred.v1";
  const COOLDOWN_MS = 90_000;
  const REQUEST_TIMEOUT_MS = 32_000;
  const transports = new Map();
  const clientId = (() => {
    try { return crypto.randomUUID(); } catch (_) { return Date.now().toString(36) + Math.random().toString(36).slice(2); }
  })();
  let modulePromise = null;
  let health = {};
  try { health = JSON.parse(localStorage.getItem(HEALTH_KEY) || "{}") || {}; } catch (_) {}
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("dexx-wisp-health-v1") : null;
  channel?.addEventListener("message", event => {
    const item = event.data;
    if (!item || typeof item.url !== "string" || !item.health) return;
    health[item.url] = item.health;
    saveHealth();
  });
  function saveHealth() {
    try { localStorage.setItem(HEALTH_KEY, JSON.stringify(health)); } catch (_) {}
  }
  function publishHealth(url, value) {
    health[url] = value;
    saveHealth();
    try { channel?.postMessage({ url, health: value }); } catch (_) {}
  }
  function timeout(promise, ms, label) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(label + " timed out")), ms); })
    ]).finally(() => clearTimeout(timer));
  }
  async function loadTransportModule() {
    if (!modulePromise) modulePromise = import("/wisp/libcurl.mjs");
    return modulePromise;
  }
  async function getTransport(url) {
    if (transports.has(url)) return transports.get(url);
    const pending = (async () => {
      const module = await loadTransportModule();
      if (typeof module.default !== "function") throw new Error("Local Libcurl Wisp transport is unavailable");
      const transport = new module.default({ wisp: url });
      await timeout(transport.init(), 22_000, "Wisp initialization");
      return transport;
    })();
    transports.set(url, pending);
    try { return await pending; }
    catch (error) { transports.delete(url); throw error; }
  }
  function candidates() {
    const preferred = (() => { try { return localStorage.getItem(PREFERRED_KEY); } catch (_) { return null; } })();
    const all = [...new Set([preferred, ...WISP_SERVERS].filter(Boolean))];
    const now = Date.now();
    const ready = all.filter(url => !health[url]?.failedAt || now - health[url].failedAt >= COOLDOWN_MS);
    return ready.length ? ready : all;
  }
  function toArrayBuffer(value) {
    if (value instanceof ArrayBuffer) return value;
    if (ArrayBuffer.isView(value)) return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
    if (value == null) return new ArrayBuffer(0);
    return new TextEncoder().encode(String(value)).buffer;
  }
  async function requestViaWisp(request) {
    let lastError = null;
    for (const url of candidates()) {
      try {
        const transport = await getTransport(url);
        const headers = {};
        for (const [key, value] of request.headers || []) {
          if (!/^(host|content-length|connection|transfer-encoding|upgrade)$/i.test(key)) headers[key] = value;
        }
        const result = await timeout(
          transport.request(new URL(request.url), request.method || "GET", request.body || null, headers, null),
          REQUEST_TIMEOUT_MS,
          "Wisp resource request"
        );
        if (!result || !Number.isInteger(result.status) || result.status < 200 || result.status > 599) {
          throw new Error("Wisp returned an invalid HTTP response");
        }
        const responseHeaders = [];
        for (const [name, values] of Object.entries(result.headers || {})) {
          for (const value of Array.isArray(values) ? values : [values]) responseHeaders.push([name, String(value)]);
        }
        const body = [204, 205, 304].includes(result.status) ? null : toArrayBuffer(result.body);
        try { localStorage.setItem(PREFERRED_KEY, url); } catch (_) {}
        publishHealth(url, { healthy: true, checkedAt: Date.now(), latency: null });
        return { status: result.status, statusText: result.statusText || "", headers: responseHeaders, body, server: url };
      } catch (error) {
        lastError = error;
        transports.delete(url);
        publishHealth(url, { healthy: false, failedAt: Date.now(), reason: String(error?.message || error) });
        console.warn("[DexX Wisp] Endpoint failed; trying next:", url, error);
      }
    }
    throw lastError || new Error("No Wisp servers are configured");
  }
  window.__dexxWispBridge = { clientId, servers: WISP_SERVERS.slice(), transports };
  navigator.serviceWorker?.addEventListener("message", event => {
    const message = event.data || {};
    if (message.type !== "DEXX_WISP_FETCH" || !event.ports?.[0]) return;
    const port = event.ports[0];
    requestViaWisp(message.request || {}).then(result => {
      const transfer = result.body ? [port, result.body] : [port];
      port.postMessage({ ok: true, ...result }, result.body ? [result.body] : []);
      port.close();
    }).catch(error => {
      try { port.postMessage({ ok: false, error: String(error?.message || error) }); } catch (_) {}
      try { port.close(); } catch (_) {}
    });
  });
  console.info("[DexX Wisp] Fallback bridge ready for this window; endpoints:", WISP_SERVERS.length);
})();
