# XK Fetch Proxy — Static GitHub Pages edition

Branch: `s` ("static"). Intended deployment: Cloudflare Pages static assets at [https://s.xkfp.pages.dev/](https://s.xkfp.pages.dev/). It uses **no Cloudflare Pages Functions, Workers, server endpoints, or KV**. All proxy routing happens in the browser's Service Worker.

## GitHub Pages target selection

Enter one of these in the address bar:

- `https://username.github.io/`
- `https://username.github.io/repository/`
- `username/repository`

The UI creates a DexX-compatible `~.b(...)` encoded route under `/:xc/`. The Service Worker decodes and validates an HTTPS `*.github.io` target, persists its full base URL (including a project site's repository path) in IndexedDB, then redirects to the clean proxy root. The hostname is not left in the visible proxy URL. Later requests resolve relative paths against that sticky target.

The sticky target is shared by tabs in this origin. Use **Clear sticky host** to clear it.

## Fetch and game compatibility

- Native Service Worker `fetch()` with CORS; no Wisp, no server relay, and no HTML/CSS/JS rewriting.
- Streams response bodies through without text conversion, preserving binary assets, WASM, audio/video, and range requests.
- Keeps request methods, query strings, most request headers, and request bodies.
- Adds `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` so controlled pages can become cross-origin isolated and use `SharedArrayBuffer` where the browser and game permit it.
- The first visit installs the Service Worker. Reload once if `navigator.serviceWorker.controller` is not available yet.

## Browser security limits

This is a **GitHub Pages fetch proxy**, not a general CORS bypass. The upstream must allow the browser's CORS fetch. `no-cors` responses are opaque and cannot be exposed as normal page content. GitHub Pages is the intended upstream class.

The Service Worker cannot change the browser's real security origin to the upstream origin. It also cannot turn upstream cookies into native first-party cookies or read forbidden `Set-Cookie` headers. Scramjet's virtual browser/cookie compatibility layer is a separate future runtime integration; it is not silently claimed as implemented here.

COEP isolation can block third-party game assets that are loaded directly from unrelated origins and do not opt into CORS/CORP. Assets requested through the sticky GitHub Pages path are fetched through this proxy. Some games may still need their external dependencies hosted alongside the project or otherwise made COEP-compatible.

## Deployment

Deploy branch `s` as static assets with the project root as the Pages build output. The root `sw.js` is registered with scope `/`. No build command or server-side runtime is required.
