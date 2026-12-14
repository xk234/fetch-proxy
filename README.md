# XK Fetch Proxy — static branch

The `s` branch is the static GitHub Pages build for `https://s.xkfp.pages.dev/`.
It uses a root-scope Service Worker and static assets only: no Cloudflare Pages
Functions, Workers, or server-side proxy.

## Route formats

All route handlers persist a normalized target in IndexedDB, then redirect to
the clean proxy root. The selected target is sticky until cleared.

| Route | Meaning | Example |
|---|---|---|
| `/:u/<user>/<path>` | Explicit GitHub User Pages | `/:u/xk234/idk` → `https://xk234.github.io/idk/` |
| `/:/<site-url>` | General URL; scheme optional | `/:/example.com/path` |
| `/:x/<payload>` | DexX codec route | Accepts `~.b(...)`, `~.h...`, `_n3...`, `~n0`, `~u0`, `~n1`, `~n2`, percent-encoded and readable URL forms |
| `/:xc/<payload>` | Legacy selector route | Retained for old bookmarks |

A caret (`^`) may stand in for a dot (`.`) in a host, e.g.
`/:/example^com/path`. If a decoded target is a syntactically valid,
dotless GitHub account name, it is interpreted as that account's
`username.github.io` site. This also applies to `/:x/` codec payloads.

## Service Worker modules

The root `sw.js` is a small classic-script entry point. It loads:

- `xk/sw/config.js` — versions, paths, and constants
- `xk/sw/storage.js` — sticky target and IndexedDB partitions
- `xk/sw/codec.js` — DexX-compatible route decoding
- `xk/sw/routes.js` — route parsing and target normalization
- `xk/sw/compat.js` — request construction and target-origin metadata
- `xk/sw/fetch.js` — native fetch and streaming response handling
- `xk/sw/lifecycle.js` — client claiming and message protocol

The page client registers `/sw.js` with scope `/`, disables update caching,
checks the active controller's script URL, and performs one guarded reload if
the page was not controlled after activation. Status is exposed through
`html[data-xk-sw]` and the `xk-sw-status` event.

## Transport and compatibility limits

This branch currently uses native Service Worker `fetch()`. It can proxy
upstream sites only when the browser's Fetch/CORS rules permit the response.
It does not bypass CORS.

The compatibility module adds target-origin metadata and keeps an origin-keyed
cookie-partition storage interface ready for a Scramjet transport adapter.
That is **not yet full Scramjet compatibility**: native Fetch filters
`Set-Cookie`, forbids script-set `Cookie` request headers, and cannot
virtualize `document.cookie`, `location.origin`, `window.top`, frame
relationships, or the DOM URL/referrer model. Those behaviors require the
actual Scramjet runtime plus its Bare/Wisp transport and document rewriting.
The DexX codec is reused here; the full Scramjet engine is not yet wired into
this static fetch path.

COOP/COEP headers are applied to the shell and proxied responses to support
cross-origin isolation where all other resource requirements are met.
Verify `crossOriginIsolated` and `typeof SharedArrayBuffer` after the
Service Worker controls the page. Third-party resources may still be blocked
by COEP or upstream CORS.

## Deployment / testing

Deploy the `s` branch as the Pages project root. After each SW change, wait
for Pages deployment and reload the origin. In DevTools, check that
Application → Service Workers shows `/sw.js` with scope `/`, and that
`navigator.serviceWorker.controller.scriptURL` is
`https://s.xkfp.pages.dev/sw.js`.

The first visit installs the worker; a guarded reload is used to obtain
control. If another root-scope worker already owns the origin, close other
tabs for that origin and reload.

## Clear sticky target

Use the **Clear sticky host** button in the shell. It sends a message to the
verified controlling worker, clears IndexedDB state, then returns to
`/?xk.index`.
