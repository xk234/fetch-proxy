# XK Fetch Proxy — static branch

The `s` branch is the static GitHub Pages build for `https://s.xkfp.pages.dev/`.
It uses a root-scope Service Worker and static assets only: no Cloudflare Pages
Functions, Workers, or server-side proxy.

## Route formats

Routes normalize a destination, persist it, and redirect to the clean proxy
root. A default sticky target is retained for new browsing contexts. Existing
tabs/iframes get their own target binding so selecting a new site in one tab
does not silently change the upstream for every other tab.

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
- `xk/sw/storage.js` — global default target and per-client sticky targets
- `xk/sw/scramjet-state.js` — DexX's existing `dexx.01` cookie/runtime stores, `dexx.settings` per-site policy store, and per-window settings
- `xk/sw/codec.js` — DexX-compatible route decoding
- `xk/sw/routes.js` — route parsing and target normalization
- `xk/sw/compat.js` — request construction and target-origin metadata
- `xk/sw/fetch.js` — native fetch and streaming response handling
- `xk/sw/lifecycle.js` — client claiming and message protocol

The page client registers `/sw.js` with scope `/`, disables update caching,
checks the active controller's script URL, and performs one guarded reload if
the page was not controlled after activation.

## Scramjet state port — rewrite-free phase

The Service Worker now initializes the same DexX IndexedDB database layout
used by the existing Scramjet integration:

- `config`
- `cookies`
- `redirectTrackers`
- `referrerPolicies`
- `publicSuffixList`

The existing `dexx.settings` database and `scripts` store are also retained,
including the existing `policies` and `main` keys. The
`N3XN_DEXX_WINDOW_SETTINGS` message contract is accepted and persisted per
Service Worker client (language, region, device profile, and user-agent
preference). Cookie records remain owned by the Scramjet runtime; this port
does not invent a second cookie format or mutate the upstream Scramjet records.

**Document rewriting and Scramjet request dispatch are intentionally not
enabled yet.** Therefore this commit provides the real persistence schema and
per-window settings plumbing, but it does not yet provide working
`document.cookie`, `location.origin`, `window.top`, or other rewritten
document virtualization. Those behaviors depend on the Scramjet document
runtime and are deferred until rewriting is explicitly enabled.

## Transport and compatibility limits

This branch currently uses native Service Worker `fetch()`. It can proxy
upstream sites only when the browser's Fetch/CORS rules permit the response.
It does not bypass CORS.

Because rewriting is off, relative and root-relative navigation that stays on
the proxy origin can use the sticky target. Absolute links to the upstream
host navigate outside this proxy origin and cannot be captured by this
Service Worker without rewriting or a separate browser-level navigation
mechanism. This is an intentional limitation of the rewrite-free phase.

COOP/COEP headers are applied to the shell and proxied responses for the
current isolation setup. They do not grant cross-origin access or bypass CORS.

## Clear sticky target

Use the **Clear sticky host** button in the shell. It clears the default target
and all per-client sticky bindings, then returns to `/?xk.index`.
