# XK Fetch Proxy — modular static branch

Static deployment for \`https://s.xkfp.pages.dev/\`. No Pages Functions or Workers.

## Routing and sessions

- Existing DexX-compatible target routes remain supported: \`/:u/\`, \/:/\`, \/:x/\`, and \/:xc/\`.
- Each selected target receives a random session ID.
- Session records bind target URL and upstream origin to Service Worker client IDs.
- Explicit fetch, popup, and link routes carry the session ID and exact upstream URL.
- The Service Worker keeps independent client bindings so selecting a site in one tab does not replace another tab's target.

## Runtime layout

- \`xk/sw/\`: routing, session persistence, request construction, HTML injection, error responses, lifecycle.
- \`xk/runtime/session.js\`: \`window.__XK_PROXY__\` contract and route helpers.
- \`xk/runtime/storage/\`: origin-keyed local/session storage, IndexedDB, OPFS, script cookie jar, CacheStorage, and BroadcastChannel partitions.
- \`xk/runtime/network.js\`: fetch/XHR/sendBeacon, links, forms, popups, and WebSocket route adapter.
- \`xk/errors/\`: animated HTML failure console with expandable diagnostics and copy/retry actions.
- \`js/\` and \`eruda/\`: exact N3XN Eruda runtime files copied from \`xk234/n3xn-vfs\` branch \`beta\`.

## HTML injection policy

The Service Worker injects the runtime scripts and a base route into HTML documents. It does not rewrite upstream JavaScript or CSS source files. The injected document includes a \`xk-proxy-runtime-notes\` template and \`window.__XK_PROXY__\` metadata.

## Storage isolation status and limits

The page runtime partitions common web storage APIs by the upstream origin: localStorage, sessionStorage, IndexedDB database names, OPFS directory roots, CacheStorage names, BroadcastChannel names, and script-visible \`document.cookie\`.

This is not equivalent to a browser-native origin boundary. Server-issued \`Set-Cookie\` cannot be read through ordinary Fetch, and native Service Worker registrations, uninstrumented worker contexts, Web Locks, and browser-managed origin state cannot all be isolated by a page script alone. The current transport also uses native Fetch and remains subject to upstream CORS. Do not treat this static mode as a complete security boundary or as full Scramjet compatibility.

## Default page

There is no browser-home UI. The root is blank when no target is selected; use a target route or a link that selects one.
