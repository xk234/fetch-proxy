# XK Fetch Proxy — Service Worker edition (branch s)

This branch is the static-hosting / Service Worker variant. The original Cloudflare Pages Function implementation remains unchanged on \`main\`. The Pages Function entrypoint has been removed from this branch.

## Routes

- \`/:/example.com/path\` — normal rewritten route.
- \`/:n/example.com/path\` — no-rewrite route.
- \`/:g/octocat/project/\` — GitHub Pages shortcut for \`https://octocat.github.io/project/\`.
- After selecting a target, ordinary same-origin paths are resolved against the sticky target origin.

## Request routing

- Requests with a body smaller than 5 MiB are offered to the Wisp bridge first.
- Requests at or above 5 MiB go directly to the Service Worker's native fetch strategy rotation.
- If no Wisp adapter answers, the SW falls back to native fetch.
- Native browser fetch still obeys CORS. A Service Worker cannot bypass upstream CORS; \`no-cors\` creates opaque responses that cannot be read or rewritten. The large direct-fetch lane therefore only works against origins that permit browser CORS.

## Wisp bridge status

\`proxy-client.js\` implements the SW-to-window MessageChannel contract. A page must provide \`window.__XK_WISP_FETCH__({url, method, headers, body})\` and return \`{status, statusText, headers, buffer}\`, where \`buffer\` is an ArrayBuffer.

**The DexX Wisp transport adapter is not bundled/connected yet.** DexX's current transport depends on its Scramjet controller, Bare-Mux SharedWorker, WASM assets, and its own root-scope Service Worker. Those pieces must be integrated into this SW rather than merely importing \`offline-proxy.js\`; two independent root-scope Service Workers cannot control the same page at once.

## Deploy

Serve over HTTPS (GitHub Pages or another static HTTPS host). The root \`sw.js\` registers at scope \`/\`. This branch does not use Cloudflare Pages Functions, Workers, or KV namespaces.
