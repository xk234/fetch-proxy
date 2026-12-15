# DexX FetchProxy — modular static branch

Static deployment for `https://dexxf.pages.dev`. No Pages Functions or Workers.

## Routing and sessions
DexX-compatible target routes remain supported. Each selected target receives a random session ID. Session records bind target URL and upstream origin to Service Worker client IDs. Explicit fetch, popup, and link routes carry the session ID and exact upstream URL. Popups receive independent session IDs, so opening another target does not retarget the parent tab.

## Runtime layout
- `xk/sw/`: route parsing, session persistence, request construction, HTML injection, error responses, lifecycle.
- `xk/runtime/session.js`: `window.__XK_PROXY__` metadata and route helpers.
- `xk/runtime/storage/`: origin-keyed local/session storage, IndexedDB, OPFS, script cookie jar, CacheStorage, BroadcastChannel.
- `xk/runtime/network.js`: fetch/XHR/sendBeacon, links, forms, popups, Worker and SharedWorker routing.
- `xk/runtime/worker.js`: worker-side IndexedDB, OPFS, CacheStorage, BroadcastChannel, and fetch partitioning.
- `xk/runtime/service-workers.js` and `service-worker-worker.js`: per-site virtual Service Worker registration, lifecycle, messaging, and fetch-event bridge.
- `xk/errors/`: animated HTML failure console with trace, copy, and retry controls.
- `js/` and `eruda/`: N3XN Eruda runtime files copied from `xk234/n3xn-vfs` branch `beta`.

## HTML injection policy
The FetchProxy Service Worker injects only bootstrap metadata and runtime script tags into HTML documents, with the Service Worker compatibility bootstrap placed before page scripts. It does not rewrite upstream JavaScript or CSS, transform application code, replace documents, or modify page base/srcdoc behavior.

## Isolation boundary
The injected runtime partitions localStorage, sessionStorage, IndexedDB names, OPFS directories, CacheStorage names, BroadcastChannel names, script-visible `document.cookie`, Web Locks, and instrumented Worker/SharedWorker contexts by upstream origin. Site Service Workers use an origin-partitioned virtual compatibility runtime. Classic and module scripts run in dedicated worker contexts; install, activate, message, and fetch events are bridged, and fetch handlers can respond to proxied page fetches. CacheStorage, IndexedDB, OPFS, and worker fetch are partitioned by upstream origin. Registrations persist per upstream origin and scope. This is best-effort compatibility, not a native ServiceWorkerGlobalScope: push/background sync, notifications, navigation preload, full Client/WindowClient APIs, opaque response fidelity, and streaming or very large request/response bodies are not fully supported. The worker host emulates core ServiceWorkerGlobalScope APIs but is not a native ServiceWorkerGlobalScope. Registration updates re-fetch the worker script with a cache-busting URL; full browser update-check semantics are not reproduced. The virtual runtime is page-client-backed: it is available while a proxied page is open, cannot reliably run after all pages close, and cannot provide true browser/OS background execution or control an installed PWA outside the proxy. Fetch interception depends on the browser delivering the request to FetchProxy's root controller and on the owning page client being alive.

The virtual Service Worker layer is not a browser-native origin boundary. Server-issued \`Set-Cookie\` cannot be read through ordinary Fetch, and browser-managed storage or APIs that run before/in uninstrumented contexts are not fully virtualized. The transport remains native Fetch and subject to upstream CORS. Do not treat this static mode as a complete security boundary or as full Scramjet compatibility.

## Default page
The browser-home UI is removed. The root is blank (204) when no target is selected; use a target route.


## Cloudflare Pages entry routes
- `index.html` is intentionally minimal and loads `proxy-client.js`, which registers `/sw.js` at the root scope.
- `404.html` also loads the registration client so direct deep links can establish the root Service Worker.
- `offline.html`, `favicon.svg`, `manifest.webmanifest`, `robots.txt`, `_headers`, and `_redirects` are static Pages assets/configuration only.
- No Pages Functions, `_worker.js`, or server-side runtime is required.

## DexX settings surface
Proxied HTML receives the DexX FetchProxy settings toggle and a compact Global / This Window panel. It reuses the N3XN Eruda stylesheet and palette, persists the same global and per-site preference keys used by DexX window controls, and sends `N3XN_DEXX_WINDOW_SETTINGS` to the root Service Worker. The worker applies a stored language preference to `Accept-Language` only when its recorded upstream origin matches the active session. Native User-Agent and platform spoofing remain browser-restricted.
