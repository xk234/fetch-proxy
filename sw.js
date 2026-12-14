/* XK Fetch Proxy — static GitHub Pages edition.
 * No Pages Functions/Workers. Target selection is local, then sticky routing is SW-only.
 */
const VERSION = "xk-static-2.0.0";
const DB = "xk-fetch-proxy";
const STORE = "state";
const CONTROL_PATHS = new Set(["/sw.js", "/proxy-client.js", "/manifest.webmanifest", "/favicon.ico"]);
let stickyTarget = null;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function getState(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}
async function setState(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  stickyTarget = await getState("target");
  await self.clients.claim();
})()));

function decodeTarget(payload) {
  let value = String(payload || "");
  // DexX's native readable base64url route form: ~.b(...)
  const b64 = /^~\.b\(([A-Za-z0-9_=-]+)\)$/i.exec(value);
  if (b64) {
    let encoded = b64[1].replace(/-/g, "+").replace(/_/g, "/");
    encoded += "=".repeat((4 - encoded.length % 4) % 4);
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  // DexX static route's _n3 nonce/dictionary shuffle format.
  const match = /^_n3([0-9a-f]{8})_(.*)$/i.exec(value);
  if (match) {
    const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz~-";
    let state = (parseInt(match[1], 16) ^ 0x9e3779b9) >>> 0;
    if (!state) state = 0x6d2b79f5;
    const random = () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return state >>> 0; };
    const chars = alphabet.split("");
    for (let i = chars.length - 1; i > 0; i--) {
      const j = random() % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const dictionary = chars.join("");
    let output = "";
    const input = match[2];
    for (let i = 0; i < input.length; i++) {
      if (input[i] === "%" && /^[0-9a-f]{2}$/i.test(input.slice(i + 1, i + 3))) {
        output += input.slice(i, i + 3); i += 2; continue;
      }
      const index = dictionary.indexOf(input[i]);
      if (index < 0) output += input[i];
      else output += alphabet.charAt(((index - i) % alphabet.length + alphabet.length) % alphabet.length);
    }
    return output;
  }
  // Plain URL is accepted for manually constructed routes; encode it before sharing.
  return decodeURIComponent(value);
}
function parseTargetRoute(url) {
  // :g is the short GitHub Pages route:
  //   /:g/<owner>/          -> https://<owner>.github.io/
  //   /:g/<owner>/<repo>/   -> https://<owner>.github.io/<repo>/
  // :xc remains the encoded full-target route emitted by the selector.
  const githubRoute = /^\\/:g\\/([^/]+)(?:\\/(.*))?\\/?$/i.exec(url.pathname);
  if (githubRoute) {
    try {
      const owner = decodeURIComponent(githubRoute[1]);
      const rest = (githubRoute[2] || "").split("/").filter(Boolean).map(decodeURIComponent).join("/");
      if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(owner)) {
        return { error: "Invalid GitHub Pages owner in :g route." };
      }
      const target = new URL("https://" + owner + ".github.io/" + (rest ? rest + "/" : ""));
      return { target: target.href };
    } catch (error) {
      return { error: "Invalid GitHub Pages :g route: " + String(error.message || error) };
    }
  }

  if (!url.pathname.startsWith("/:xc/")) return null;
  const payload = url.pathname.slice(5).replace(/\\/$/, "");
  if (!payload) return { error: "Missing encoded GitHub Pages target." };
  try {
    const target = new URL(decodeTarget(payload));
    if (target.protocol !== "https:" || !/(^|\\.)github\\.io$/i.test(target.hostname)) {
      return { error: "This static proxy accepts HTTPS GitHub Pages targets only (*.github.io)." };
    }
    if (target.username || target.password) return { error: "Credentials are not allowed in target URLs." };
    target.hash = "";
    if (!target.pathname.endsWith("/")) target.pathname += "/";
    return { target: target.href };
  } catch (error) {
    return { error: "Invalid DexX target route: " + String(error.message || error) };
  }
}
function isolationHeaders(headers, isDocument) {
  const result = new Headers(headers);
  result.set("Cross-Origin-Opener-Policy", "same-origin");
  result.set("Cross-Origin-Embedder-Policy", "credentialless");
  result.set("Origin-Agent-Cluster", "?1");
  result.set("X-XK-Proxy", VERSION);
  if (isDocument) result.set("Cross-Origin-Resource-Policy", "same-origin");
  return result;
}
function isNavigation(request) {
  return request.mode === "navigate" || request.destination === "document";
}
function responseWithIsolation(response, request) {
  const headers = isolationHeaders(response.headers, isNavigation(request));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
async function fetchGitHubPages(request, target) {
  const source = new URL(request.url);
  const relativePath = source.pathname.replace(/^\/+/, "");
  const upstream = new URL(relativePath + source.search, target);
  const headers = new Headers(request.headers);
  for (const name of ["host", "cookie", "origin", "referer", "content-length", "connection"]) headers.delete(name);
  const init = {
    method: request.method,
    headers,
    mode: "cors",
    credentials: "omit",
    redirect: "follow",
    cache: request.cache === "only-if-cached" ? "default" : request.cache,
    referrerPolicy: request.referrerPolicy
  };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;
  if (init.body) init.duplex = "half";
  const response = await fetch(new Request(upstream.href, init));
  // Preserve upstream bytes and content-type exactly: no HTML/CSS/JS rewriting.
  // GitHub Pages does not provide a configurable cookie jar; native upstream
  // cookies cannot be made first-party by a Service Worker.
  const headersOut = new Headers(response.headers);
  headersOut.delete("set-cookie");
  headersOut.delete("set-cookie2");
  headersOut.delete("content-length");
  headersOut.delete("content-encoding");
  headersOut.delete("cross-origin-opener-policy");
  headersOut.delete("cross-origin-embedder-policy");
  headersOut.delete("cross-origin-resource-policy");
  headersOut.delete("x-frame-options");
  headersOut.delete("content-security-policy-report-only");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: isolationHeaders(headersOut, isNavigation(request))
  });
}
self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type === "XK_CLEAR_STICKY_TARGET") {
    stickyTarget = null;
    event.waitUntil(setState("target", null));
    event.ports[0]?.postMessage({ ok: true });
  } else if (data.type === "XK_GET_STICKY_TARGET") {
    event.ports[0]?.postMessage({ ok: true, target: stickyTarget });
  }
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (CONTROL_PATHS.has(url.pathname) || url.pathname.startsWith("/__xk/")) return;
  if (url.pathname === "/" && (url.searchParams.has("xk.index") || url.searchParams.has("xk.x.n"))) {
    event.respondWith(fetch(request).then(response => responseWithIsolation(response, request)));
    return;
  }

  const selected = parseTargetRoute(url);
  if (selected) {
    event.respondWith((async () => {
      if (selected.error) return new Response(selected.error, { status: 400, headers: { "content-type": "text/plain;charset=utf-8" } });
      // Persist the full project path as well as the hostname before redirecting.
      stickyTarget = selected.target;
      await setState("target", stickyTarget);
      return Response.redirect(new URL("/", self.location.origin).href, 302);
    })());
    return;
  }

  if (stickyTarget) {
    event.respondWith(fetchGitHubPages(request, stickyTarget).catch(error =>
      new Response("GitHub Pages fetch failed: " + String(error.message || error) +
        "\n\nThis static Service Worker uses native browser fetch and cannot bypass upstream CORS.",
        { status: 502, headers: isolationHeaders({ "content-type": "text/plain;charset=utf-8", "x-xk-route": "failed" }, isNavigation(request)) })
    ));
    return;
  }

  // Also isolate the local shell response so SharedArrayBuffer can be enabled
  // after the first controlled navigation.
  if (isNavigation(request)) {
    event.respondWith(fetch(request).then(response => responseWithIsolation(response, request)));
  }
});
